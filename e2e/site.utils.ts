/**
 * Serves `dist/` the way Cloudflare Workers Assets does, so browser tests see
 * the headers, compression and 404s that visitors get.
 */

import {
	headersFor,
	parseHeaderRules,
} from "../src/shared/utils/headers.utils";

/** Folder the production build writes. */
const DIST = `${import.meta.dir}/../dist`;

/** Longest a test waits for the page to reach a state, in milliseconds. */
const WAIT_MS = 30_000;

/** Longest a whole browser test may run, in milliseconds. */
const TEST_MS = 90_000;

/** A running copy of the built site. */
type Site = {
	/** Address of the home page, ending in `/`. */
	url: string;
	/** Closes it. */
	stop: () => void;
};

/**
 * Starts the built site.
 *
 * @param port - Where to listen; any free port by default.
 * @returns Where it is and how to stop it.
 * @throws If `dist/` has not been built.
 */
async function serveSite(port = 0): Promise<Site> {
	if (!(await Bun.file(`${DIST}/index.html`).exists())) {
		throw new Error("dist/ is missing: run `bun run build:prod` first");
	}
	const rulesFile = Bun.file(`${DIST}/_headers`);
	const rules = (await rulesFile.exists())
		? parseHeaderRules(await rulesFile.text())
		: [];
	const server = Bun.serve({
		port,
		async fetch(request) {
			const path = decodeURIComponent(new URL(request.url).pathname);
			let file = Bun.file(`${DIST}${path === "/" ? "/index.html" : path}`);
			let status = 200;
			if (
				path.includes("..") ||
				path === "/_headers" ||
				!(await file.exists())
			) {
				file = Bun.file(`${DIST}/404.html`);
				status = 404;
			}
			const headers = new Headers(headersFor(rules, path));
			headers.set("Content-Type", file.type);
			let body: Uint8Array<ArrayBuffer> = new Uint8Array(
				await file.arrayBuffer(),
			);
			if (/^text\/|javascript|json|xml/.test(file.type)) {
				body = Bun.gzipSync(body);
				headers.set("Content-Encoding", "gzip");
			}
			return new Response(body, { status, headers });
		},
	});
	return { url: server.url.href, stop: () => void server.stop(true) };
}

export type { Site };
export { serveSite, TEST_MS, WAIT_MS };
