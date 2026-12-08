/** Furthest the card turns about the vertical axis, in degrees. */
const TILT_Y_MAX = 9;

/** Furthest the card turns about the horizontal axis, in degrees. */
const TILT_X_MAX = 7;

/** How quickly tilt, light and foil chase their targets, per second. */
const EASE_RATE = 10;

/** Below this distance from its target a value counts as arrived. */
const SETTLE = 0.002;

/** Longest frame step the easing will take, in seconds, so a stall never lurches. */
const MAX_STEP = 0.1;

/** How far past the card's edge, in card half-widths, the foil begins to wake. */
const REACH = 0.55;

/** Foil strength a chosen card holds when nothing is pointing at it. */
const IDLE_HOVER = 0.5;

export {
	EASE_RATE,
	IDLE_HOVER,
	MAX_STEP,
	REACH,
	SETTLE,
	TILT_X_MAX,
	TILT_Y_MAX,
};
