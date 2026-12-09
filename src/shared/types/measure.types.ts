import type { SpaceId } from "./space.types";

/**
 * Something a visitor did that is worth counting. Every visit is a view of the
 * one page, so what happens inside it has to be said separately.
 *
 * @remarks Carries no personal data: a section's name, or the host a link
 * leads to, never an address, a path or a person.
 */
type MeasureEvent =
	| {
			/** The visitor walked into a section. */
			kind: "opened";
			/** Which section. */
			section: SpaceId;
	  }
	| {
			/** The visitor followed a link off the site. */
			kind: "linked";
			/** The host it leads to, or `email` for a mail link. */
			to: string;
	  };

/** Where events go: an analytics tool's adapter, or a test's list. */
type MeasureSink = (event: MeasureEvent) => void;

export type { MeasureEvent, MeasureSink };
