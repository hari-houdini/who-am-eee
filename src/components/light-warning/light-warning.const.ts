/**
 * Milliseconds of the warning's life after the loading screen starts to lift.
 *
 * @remarks `bloom` waits for the loading screen's line to gather into its dot
 * (60% of its 2.4 s lift), so the sphere grows out of that very dot. Nothing
 * here may pulse: every change is one slow ease, well under three a second.
 */
const TIMING = {
	/** From the lift's start until the object begins to grow from the dot. */
	bloom: 1350,
	/** How long the object takes to grow. */
	grow: 2200,
	/** From the lift's start until the words begin to come up. */
	copy: 2300,
	/** How long the words stay once up, unless dismissed sooner. */
	hold: 7000,
	/** How long the warning takes to give way to the cube. */
	lift: 1900,
	/** How long a warning asked for again takes to come up. */
	again: 700,
	/** The same lift for those who ask for less motion: a plain fade. */
	stillLift: 600,
} as const;

/** Picture resolution against the screen's: soft light needs few pixels. */
const RENDER_SCALE = 0.7;

/** Highest device pixel ratio the picture is drawn at. */
const MAX_DPR = 1.5;

/**
 * Screens with no room for the words within the sphere; they stack the words
 * under it. The stylesheet uses the same query.
 */
const NARROW_QUERY = "(max-width: 40rem), (max-aspect-ratio: 4/5)";

/**
 * How far a narrow screen lifts the sphere above centre, in fractions of the
 * short side, to leave room for the words under it; `--lift` in the stylesheet.
 */
const NARROW_LIFT = 0.2;

export { MAX_DPR, NARROW_LIFT, NARROW_QUERY, RENDER_SCALE, TIMING };
