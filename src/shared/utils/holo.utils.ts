import { REACH, TILT_X_MAX, TILT_Y_MAX } from "../const/holo.const";

/**
 * Places the pointer on the card.
 *
 * @param clientX - Pointer x in CSS pixels.
 * @param clientY - Pointer y in CSS pixels.
 * @param rect - Bounding box of the card.
 * @returns `[x, y]`, each `-1` at the card's edge and `1` at the opposite edge,
 *   `y` down; `[0, 0]` for a card with no size.
 */
function pointerOnCard(
	clientX: number,
	clientY: number,
	rect: { left: number; top: number; width: number; height: number },
): [number, number] {
	if (rect.width === 0 || rect.height === 0) return [0, 0];
	return [
		((clientX - rect.left) / rect.width) * 2 - 1,
		((clientY - rect.top) / rect.height) * 2 - 1,
	];
}

/**
 * How awake the foil is for a pointer position: full over the card, fading to
 * nothing a little beyond its edge.
 *
 * @param x - Pointer x from {@link pointerOnCard}.
 * @param y - Pointer y from {@link pointerOnCard}.
 * @returns `0` to `1`, eased.
 */
function wakefulness(x: number, y: number): number {
	const over = Math.hypot(
		Math.max(0, Math.abs(x) - 1),
		Math.max(0, Math.abs(y) - 1),
	);
	const p = Math.max(0, 1 - over / REACH);
	return p * p * (3 - 2 * p);
}

/**
 * Works out how far the card turns towards the pointer.
 *
 * @param x - Pointer x from {@link pointerOnCard}.
 * @param y - Pointer y from {@link pointerOnCard}.
 * @param hover - Foil wakefulness from {@link wakefulness}.
 * @returns `[rotateX, rotateY]` in degrees: the card dips towards the pointer.
 */
function tiltFor(x: number, y: number, hover: number): [number, number] {
	const cx = Math.max(-1, Math.min(1, x));
	const cy = Math.max(-1, Math.min(1, y));
	return [-cy * TILT_X_MAX * hover, cx * TILT_Y_MAX * hover];
}

/**
 * Chases a target independent of frame rate.
 *
 * @param current - Value now.
 * @param target - Value to reach.
 * @param rate - Chase speed per second; higher is snappier.
 * @param dt - Frame time in seconds.
 * @returns The new value.
 */
function approach(
	current: number,
	target: number,
	rate: number,
	dt: number,
): number {
	return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * Drifts a light slowly round the card, for a chosen card nobody is pointing at.
 *
 * @param seconds - Time since the page began.
 * @returns `[x, y]` in the same range as {@link pointerOnCard}.
 */
function idleLight(seconds: number): [number, number] {
	return [Math.sin(seconds * 0.55) * 0.7, Math.sin(seconds * 0.37 + 1.2) * 0.6];
}

export { approach, idleLight, pointerOnCard, tiltFor, wakefulness };
