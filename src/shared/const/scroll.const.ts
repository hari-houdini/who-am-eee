/** Wheel pixels that move the cards by one card. A trackpad glides; a mouse notch is about 100. */
const WHEEL_PER_CARD = 360;

/** Dragged pixels that move the cards by one card. Less than a card's width, so a flick travels. */
const DRAG_PER_CARD = 190;

/** Pixels a pointer must travel before a press counts as a drag, not a click. */
const DRAG_START_PX = 6;

/** Milliseconds without a wheel event before the cards settle on one. */
const SETTLE_MS = 120;

/** Seconds the cards take to catch up with the target: the damping. Longer is silkier and slower. */
const SMOOTH_TIME = 0.34;

/** Seconds of release speed that a flick carries on for. */
const FLING_SECONDS = 0.2;

/** Most a single wheel event may move the target, in cards, so a hard notch never skips. */
const WHEEL_MAX_STEP = 0.5;

/** How far past an end a drag may stretch, in cards, before it stops giving. */
const RUBBER_LIMIT = 0.32;

/** Longest frame step the loop trusts, in seconds, so a stalled tab does not jump. */
const MAX_FRAME = 0.05;

/** Wheel pixels per line when the browser reports lines, not pixels. */
const WHEEL_LINE_PX = 16;

/** Wheel pixels per page when the browser reports pages. */
const WHEEL_PAGE_PX = 800;

export {
	DRAG_PER_CARD,
	DRAG_START_PX,
	FLING_SECONDS,
	MAX_FRAME,
	RUBBER_LIMIT,
	SETTLE_MS,
	SMOOTH_TIME,
	WHEEL_LINE_PX,
	WHEEL_MAX_STEP,
	WHEEL_PAGE_PX,
	WHEEL_PER_CARD,
};
