/**
 * Serves `dist/` the way Cloudflare Workers Assets does, so browser tests see
 * the headers, compression and 404s that visitors get.
 */

/** Folder the production build writes. */
const DIST = `${import.meta.dir}/../dist`;

/** Longest a test waits for the page to reach a state, in milliseconds. */
const WAIT_MS = 30_000;

/** Longest a whole browser test may run, in milliseconds. */
const TEST_MS = 90_000;

/** One block of a `_headers` file: a path pattern and what it adds. */
type HeaderRule = {
	/** Path, where a trailing `*` matches anything. */
	pattern: string;
	/** Header names and values for matching paths. */
	headers: [string, string][];
};

/**
 * @param source - Text of a Cloudflare `_headers` file.
 * @returns Its rules, in order.
 */
function parseHeaderRules(source: string): HeaderRule[] {
	const rules: HeaderRule[] = [];
	for (const line of source.split("\n")) {
		if (!line.trim() || line.trim().startsWith("#")) continue;
		if (!/^\s/.test(line)) {
			rules.push({ pattern: line.trim(), headers: [] });
			continue;
		}
		const colon = line.indexOf(":");
		rules
			.at(-1)
			?.headers.push([
				line.slice(0, colon).trim(),
				line.slice(colon + 1).trim(),
			]);
	}
	return rules;
}

/**
 * @param rules - Parsed rules.
 * @param path - Request path.
 * @returns Every header the matching rules add; a later rule wins.
 */
function headersFor(rules: HeaderRule[], path: string): Record<string, string> {
	const found: Record<string, string> = {};
	for (const { pattern, headers } of rules) {
		const matches = pattern.endsWith("*")
			? path.startsWith(pattern.slice(0, -1))
			: path === pattern;
		if (matches) Object.assign(found, Object.fromEntries(headers));
	}
	return found;
}

/** A running copy of the built site. */
type Site = {
	/** Address of the home page, ending in `/`. */
	url: string;
	/** Closes it. */
	stop: () => void;
};

/**
 * Starts the built site on a free port.
 *
 * @returns Where it is and how to stop it.
 * @throws If `dist/` has not been built.
 */
async function serveSite(): Promise<Site> {
	if (!(await Bun.file(`${DIST}/index.html`).exists())) {
		throw new Error("dist/ is missing: run `bun run build:prod` first");
	}
	const rulesFile = Bun.file(`${DIST}/_headers`);
	const rules = (await rulesFile.exists())
		? parseHeaderRules(await rulesFile.text())
		: [];
	const server = Bun.serve({
		port: 0,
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

export type { HeaderRule, Site };
export { headersFor, parseHeaderRules, serveSite, TEST_MS, WAIT_MS };
