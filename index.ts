import index from "./index.html";
import {
	forLocalServer,
	headersFor,
	parseHeaderRules,
} from "./src/shared/utils/headers.utils";

/**
 * The security headers of `public/_headers`, for the static files served here.
 *
 * @remarks
 * Bun's HTML-import routes do not accept custom `Response` wrappers, so the
 * main page (`/`) is served without them by the dev server.
 */
const SECURITY_HEADERS = forLocalServer(
	headersFor(parseHeaderRules(await Bun.file("./public/_headers").text()), "/"),
);

/**
 * Serves a file from the `./public` directory.
 *
 * @param req - Incoming request whose pathname maps directly to a file
 *   under `./public` (e.g. `/fonts/passero-one-400.ttf`).
 * @returns File response with long-term cache headers, or 404 if there is none.
 */
async function servePublicFile(req: Request): Promise<Response> {
	const file = Bun.file(`./public${new URL(req.url).pathname}`);
	if (!(await file.exists())) {
		return new Response("Not found", {
			status: 404,
			headers: SECURITY_HEADERS,
		});
	}
	return new Response(file, {
		headers: {
			...SECURITY_HEADERS,
			// Fonts and images never change path between deploys.
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
}

/**
 * Serves favicon assets from the root-level `./favicon/` directory.
 * Kept separate from {@link servePublicFile} because Bun's HTML bundler
 * resolves root-relative `/favicon/...` hrefs from the project root, not
 * from `./public/`, so the files must live at `<root>/favicon/`.
 *
 * @param req - Incoming request whose pathname maps to a file under `./favicon/`.
 * @returns File response, or 404 if the file does not exist.
 */
async function serveFaviconFile(req: Request): Promise<Response> {
	const url = new URL(req.url);
	const file = Bun.file(`.${url.pathname}`);
	if (!(await file.exists())) {
		return new Response("Not found", {
			status: 404,
			headers: SECURITY_HEADERS,
		});
	}
	return new Response(file, {
		headers: {
			...SECURITY_HEADERS,
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
}

/** The dev server: the home page and its self-hosted static files. */
const server = Bun.serve({
	port: Bun.env.PORT ? Number(Bun.env.PORT) : 3000,
	routes: {
		"/": index,
		"/favicon/*": serveFaviconFile,
		"/fonts/*": servePublicFile,
		"/vendor/*": servePublicFile,
		"/images/*": servePublicFile,
	},
});

console.log(`Listening on ${server.url}`);
