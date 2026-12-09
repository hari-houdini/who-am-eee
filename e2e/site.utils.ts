/**
 * Serves `dist/` the way Cloudflare Workers Assets does, so browser tests see
 * the headers, compression and 404s that visitors get.
 */

import {
	forLocalServer,
	headersFor,
	parseHeaderRules,
} from "../src/shared/utils/headers.utils";
import { type ProbeReport, runProbe } from "./probe.utils";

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

/** Extras for measuring rather than testing. */
type Measuring = {
	/** Adds the frame probe to the page and receives what it sends. */
	report?: (report: ProbeReport) => void;
	/** Also answers other machines on the network, such as a phone. */
	lan?: boolean;
};

/**
 * Starts the built site.
 *
 * @param port - Where to listen; any free port by default.
 * @param measuring - What to add for measuring frames.
 * @returns Where it is and how to stop it.
 * @throws If `dist/` has not been built.
 */
async function serveSite(
	port = 0,
	{ report, lan }: Measuring = {},
): Promise<Site> {
	if (!(await Bun.file(`${DIST}/index.html`).exists())) {
		throw new Error("dist/ is missing: run `bun run build:prod` first");
	}
	const rulesFile = Bun.file(`${DIST}/_headers`);
	const rules = (await rulesFile.exists())
		? parseHeaderRules(await rulesFile.text())
		: [];
	const server = Bun.serve({
		port,
		hostname: lan ? "0.0.0.0" : "127.0.0.1",
		async fetch(request) {
			const path = decodeURIComponent(new URL(request.url).pathname);
			if (report && path === "/__report") {
				report((await request.json()) as ProbeReport);
				return new Response("ok");
			}
			if (report && path === "/__probe.js") {
				return new Response(`(${runProbe.toString()})();`, {
					headers: { "Content-Type": "text/javascript" },
				});
			}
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
			const sent = headersFor(rules, path);
			// A phone reaches this over plain HTTP, which must not be upgraded.
			const headers = new Headers(report ? forLocalServer(sent) : sent);
			headers.set("Content-Type", file.type);
			let body: Uint8Array<ArrayBuffer> = new Uint8Array(
				await file.arrayBuffer(),
			);
			if (report && file.type.startsWith("text/html")) {
				body = new TextEncoder().encode(
					new TextDecoder()
						.decode(body)
						.replace("<head>", '<head><script src="/__probe.js"></script>'),
				);
			}
			if (/^text\/|javascript|json|xml/.test(file.type)) {
				body = Bun.gzipSync(body);
				headers.set("Content-Encoding", "gzip");
			}
			return new Response(body, { status, headers });
		},
	});
	return { url: server.url.href, stop: () => void server.stop(true) };
}

export type { Measuring, Site };
export { serveSite, TEST_MS, WAIT_MS };
