/** Where the dial is in its life. */
type DialMode = "closed" | "charging" | "open";

/** Dial state between inputs. */
type DialState = {
	/** Current mode. */
	mode: DialMode;
	/** A short tap just happened, so a second one may open the dial. */
	tapped: boolean;
};

/**
 * Anything that can move the dial.
 *
 * @remarks `activate` is a keyboard or assistive-technology click, which needs
 * no holding.
 */
type DialInput =
	| "down"
	| "up"
	| "elapsed"
	| "cancel"
	| "dismiss"
	| "activate"
	| "forget";

/** What changed, as announced to the scene. */
type DialPhase = "charge" | "cancel" | "open" | "close";

/** Result of one input. */
type DialStep = {
	/** The next state. */
	state: DialState;
	/** Change to announce, if any. */
	phase: DialPhase | null;
};

/**
 * Detail of the dial event.
 *
 * @remarks `points` are the link centres in client pixels, only for `open`.
 */
type DialDetail = {
	/** What changed. */
	phase: DialPhase;
	/** Link centres. */
	points: [number, number][];
};

export type { DialDetail, DialInput, DialMode, DialPhase, DialState, DialStep };
