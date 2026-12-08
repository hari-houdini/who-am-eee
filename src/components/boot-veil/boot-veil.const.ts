/** How long the sweep takes, in seconds, when everything is ready in good time. */
const SWEEP_SECONDS = 3.2;

/** Shortest and longest the last stretch of the sweep may take, in seconds. */
const LANDING_SECONDS = { min: 1, max: 2.6 } as const;

/** Where the sweep levels off while it waits. */
const CEILING = 0.94;

/** Seconds for the waiting sweep to get halfway to {@link CEILING}. */
const PACE = 1.6;

/** Seconds of waiting sweep laid down in advance; past {@link PATIENCE_MS}. */
const CREEP_SECONDS = 26;

/** Points a second along the sweep's keyframes. */
const SAMPLES = 30;

/** How long the lift takes, in milliseconds; matches the stylesheet. */
const LEAVE_MS = 2400;

/** How long it takes for those who ask for less motion: a plain fade. */
const STILL_LEAVE_MS = 500;

/** Longest anyone is kept waiting before the screen lifts anyway. */
const PATIENCE_MS = 25000;

/** Height of one line of the counting strip, in em; matches the stylesheet. */
const DIGIT_EM = 1.25;

export {
	CEILING,
	CREEP_SECONDS,
	DIGIT_EM,
	LANDING_SECONDS,
	LEAVE_MS,
	PACE,
	PATIENCE_MS,
	SAMPLES,
	STILL_LEAVE_MS,
	SWEEP_SECONDS,
};
