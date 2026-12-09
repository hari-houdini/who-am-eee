import { PASSAGE_SPACES } from "../const/passage.const";
import type { MeasureEvent, MeasureSink } from "../types/measure.types";

/** Where Counterscale lives and what it files this site under. */
type CounterscaleConfig = {
	/** The Worker's address, without a trailing slash. */
	origin: string;
	/** The site's name in the dashboard. */
	site: string;
	/** The only host whose visits are sent. */
	host: string;
};

/** What the adapter reads about the visit it starts on. */
type Landing = {
	/** `location.hostname`. */
	hostname: string;
	/** `location.search`, with its `?`. */
	search: string;
	/** `document.referrer`. */
	referrer: string;
};

/**
 * How the adapter talks to the Worker.
 *
 * @remarks Kept apart so tests run without a network, and so the page can
 * choose how to send.
 */
type CounterscaleNet = {
	/**
	 * Asks whether this browser has been seen today.
	 *
	 * @param url - The Worker's `/cache` address.
	 * @returns Its answer as text, or `undefined` when it could not be asked.
	 */
	ask: (url: string) => Promise<string | undefined>;
	/**
	 * Sends a view and does not wait for an answer.
	 *
	 * @param url - The Worker's `/collect` address with the view in its query.
	 */
	send: (url: string) => void;
};

/** The campaign tags Counterscale keeps, by the short name it sends them as. */
const CAMPAIGN = {
	utm_source: "us",
	utm_medium: "um",
	utm_campaign: "uc",
	utm_term: "ut",
	utm_content: "uco",
} as const;

/**
 * The path a view is counted under. Each section counts as a page of its own,
 * named as the page names it; a link off the site counts under `/out/`.
 *
 * @param event - What happened.
 * @returns The path, such as `/journey` or `/out/github.com`.
 */
function pathFor(event: MeasureEvent): string {
	if (event.kind === "linked") return `/out/${event.to}`;
	const name =
		PASSAGE_SPACES.find((space) => space.id === event.section)?.name ??
		event.section;
	return `/${name.toLowerCase()}`;
}

/**
 * Where a visitor came from, the way Counterscale's own tracker tells it: the
 * referring page without its query, or nothing when it is this site.
 *
 * @param host - This site's host.
 * @param referrer - `document.referrer`.
 * @returns The referrer to send.
 */
function referrerFor(host: string, referrer: string): string {
	if (!referrer || referrer.includes(host)) return "";
	return referrer.split("?")[0] ?? "";
}

/**
 * @param search - `location.search`.
 * @returns The campaign tags in it, by Counterscale's short names.
 */
function campaignOf(search: string): Record<string, string> {
	const params = new URLSearchParams(search);
	const found: Record<string, string> = {};
	for (const [tag, short] of Object.entries(CAMPAIGN)) {
		const value = params.get(tag);
		if (value) found[short] = value;
	}
	return found;
}

/**
 * Reads the Worker's answer to "seen today?".
 *
 * @param answer - The `/cache` response text.
 * @returns The hit number it gives, `1` for a first visit; `1` when the answer
 * is missing or broken, as Counterscale's tracker assumes.
 */
function hitOf(answer: string | undefined): number {
	try {
		const ht: unknown = JSON.parse(answer ?? "").ht;
		return typeof ht === "number" ? ht : 1;
	} catch {
		return 1;
	}
}

/**
 * @param config - The Worker and site.
 * @param view - The path, referrer, campaign tags and hit number to send.
 * @returns The `/collect` address carrying the view.
 */
function collectUrl(
	config: CounterscaleConfig,
	view: {
		path: string;
		referrer: string;
		campaign: Record<string, string>;
		hit: number;
	},
): string {
	const query = new URLSearchParams({
		p: view.path,
		h: `https://${config.host}`,
		r: view.referrer,
		sid: config.site,
		ht: String(view.hit),
		...view.campaign,
	});
	return `${config.origin}/collect?${query}`;
}

/**
 * Starts counting with Counterscale: sends the visit itself, then hands back
 * the sink that sends each section and outbound link.
 *
 * @remarks Off the real host (a dev server, a test run) nothing is sent and
 * there is no sink. Only the landing view carries the referrer and campaign
 * tags; later views come from the site itself. Failures are swallowed: a
 * missing count must never break the page.
 * @param config - The Worker and site.
 * @param landing - The visit it starts on.
 * @param net - How to reach the Worker.
 * @returns The sink for {@link MeasureSink | measure.add}, or `null`.
 */
function startCounterscale(
	config: CounterscaleConfig,
	landing: Landing,
	net: CounterscaleNet,
): MeasureSink | null {
	if (landing.hostname !== config.host) return null;
	const cache = `${config.origin}/cache?sid=${encodeURIComponent(config.site)}`;
	const view = (
		path: string,
		referrer: string,
		campaign: Record<string, string>,
	): void => {
		net
			.ask(cache)
			.catch(() => undefined)
			.then((answer) =>
				net.send(
					collectUrl(config, {
						path,
						referrer,
						campaign,
						hit: hitOf(answer),
					}),
				),
			)
			.catch(() => {
				// A count that fails is a count lost, nothing more.
			});
	};
	view(
		"/",
		referrerFor(config.host, landing.referrer),
		campaignOf(landing.search),
	);
	return (event) => view(pathFor(event), "", {});
}

/**
 * Reaches the Worker with `fetch`, without cookies. A send is `keepalive`, so
 * a click that leaves the page is still counted.
 */
const fetchNet: CounterscaleNet = {
	ask: (url) =>
		fetch(url, { credentials: "omit" })
			.then((response) => (response.ok ? response.text() : undefined))
			.catch(() => undefined),
	send: (url) => {
		fetch(url, { credentials: "omit", keepalive: true }).catch(() => {
			// See startCounterscale.
		});
	},
};

export type { CounterscaleConfig, CounterscaleNet, Landing };
export {
	campaignOf,
	collectUrl,
	fetchNet,
	hitOf,
	pathFor,
	referrerFor,
	startCounterscale,
};
