import type { MeasureSink } from "../types/measure.types";
import { pathFor } from "./counterscale.utils";

/** Where Clarity lives and which host it records. */
type ClarityConfig = {
	/** The project's id. */
	project: string;
	/** The tag's address, before the project id. */
	tag: string;
	/** The only host whose visits are recorded. */
	host: string;
};

/**
 * Clarity's command queue, as its tag expects to find it on `window`: calls
 * made before the tag arrives wait in `q`.
 */
type ClarityQueue = ((...args: unknown[]) => void) & { q?: unknown[][] };

/** What {@link startClarity} touches on the page. */
type ClarityPage = {
	/** `location.hostname`. */
	hostname: string;
	/** Where `clarity` is put: `window`. */
	scope: { clarity?: ClarityQueue };
	/**
	 * Adds a script element to the page.
	 *
	 * @param src - The script's address.
	 */
	load: (src: string) => void;
};

/**
 * The name a Clarity custom event goes by, so recordings can be filtered by
 * section or by the link a visitor left through.
 *
 * @param path - The event's path from {@link pathFor}, such as `/journey`.
 * @returns The event name, such as `journey` or `out-github.com`.
 */
function eventName(path: string): string {
	return path.slice(1).replace("/", "-");
}

/**
 * Starts Clarity: sets up its queue, loads its tag, and hands back the sink
 * that tags each section and outbound link as a Clarity event.
 *
 * @remarks Off the real host nothing is loaded and there is no sink. The tag
 * is added by DOM API, never as an inline script. Calls made before the tag
 * arrives wait in the queue, as Clarity's own snippet arranges.
 * @param config - The project and host.
 * @param page - What it touches on the page.
 * @returns The sink for {@link MeasureSink | measure.add}, or `null`.
 */
function startClarity(
	config: ClarityConfig,
	page: ClarityPage,
): MeasureSink | null {
	if (page.hostname !== config.host) return null;
	const queue: ClarityQueue =
		page.scope.clarity ??
		((...args: unknown[]) => {
			queue.q ??= [];
			queue.q.push(args);
		});
	page.scope.clarity = queue;
	page.load(`${config.tag}${encodeURIComponent(config.project)}?ref=bwt`);
	return (event) => {
		(page.scope.clarity ?? queue)("event", eventName(pathFor(event)));
	};
}

/**
 * Adds an async script element at the end of `<head>`.
 *
 * @param src - The script's address.
 */
function loadScript(src: string): void {
	const script = document.createElement("script");
	script.async = true;
	script.src = src;
	document.head.appendChild(script);
}

export type { ClarityConfig, ClarityPage, ClarityQueue };
export { eventName, loadScript, startClarity };
