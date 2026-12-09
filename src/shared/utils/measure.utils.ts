import type { MeasureEvent, MeasureSink } from "../types/measure.types";

/** What {@link createMeasure} gives back. */
type Measure = {
	/** Says that something happened. Never throws, never waits. */
	record: (event: MeasureEvent) => void;
	/**
	 * Sends every later event to a tool as well.
	 *
	 * @param sink - The tool's adapter.
	 */
	add: (sink: MeasureSink) => void;
};

/**
 * Makes the one place the page says what visitors did. Components say it; what
 * listens is decided elsewhere, so no tool's name appears in a component and
 * swapping tools touches one adapter.
 *
 * @remarks With no sink added, nothing is sent and nothing is stored: the page
 * counts only what a tool has been told to count. A sink that throws is
 * dropped from that event only, because counting must never break the page.
 * Walking back and forth into the same section in a row is one event.
 * @returns The recorder.
 */
function createMeasure(): Measure {
	const sinks: MeasureSink[] = [];
	let last = "";
	return {
		record(event) {
			const key = JSON.stringify(event);
			if (event.kind === "opened") {
				if (key === last) return;
				last = key;
			}
			for (const sink of sinks) {
				try {
					sink(event);
				} catch {
					// A broken tool must not break the page.
				}
			}
		},
		add(sink) {
			sinks.push(sink);
		},
	};
}

/**
 * @param link - A link the visitor followed.
 * @param here - The page's own origin.
 * @returns The event for it, or `null` for a link that stays on the site.
 */
function eventForLink(
	link: HTMLAnchorElement,
	here: string,
): MeasureEvent | null {
	if (link.protocol === "mailto:") return { kind: "linked", to: "email" };
	if (!link.hostname || link.origin === here) return null;
	return { kind: "linked", to: link.hostname };
}

/** The page's recorder. */
const measure = createMeasure();

export type { Measure };
export { createMeasure, eventForLink, measure };
