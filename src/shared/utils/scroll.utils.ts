import {
	FLING_SECONDS,
	RUBBER_LIMIT,
	WHEEL_LINE_PX,
	WHEEL_MAX_STEP,
	WHEEL_PAGE_PX,
	WHEEL_PER_CARD,
} from "../const/scroll.const";

/** A value and the speed it moves at. */
type Spring = {
	/** Where it is. */
	value: number;
	/** How fast it is going, per second. */
	velocity: number;
};

/**
 * Turns a wheel event into a move of the cards.
 *
 * @param delta - `deltaX` or `deltaY` of the event.
 * @param mode - `deltaMode` of the event: 0 pixels, 1 lines, 2 pages.
 * @returns Cards to move, positive going on, never past {@link WHEEL_MAX_STEP}.
 */
function wheelCards(delta: number, mode: number): number {
	const px =
		mode === 1
			? delta * WHEEL_LINE_PX
			: mode === 2
				? delta * WHEEL_PAGE_PX
				: delta;
	const cards = px / WHEEL_PER_CARD;
	return Math.max(-WHEEL_MAX_STEP, Math.min(WHEEL_MAX_STEP, cards));
}

/**
 * Keeps a position on the cards.
 *
 * @param value - Position in cards.
 * @param count - Number of cards.
 * @returns The value held between the first and the last card.
 */
function clampPosition(value: number, count: number): number {
	return Math.max(0, Math.min(count - 1, value));
}

/**
 * Lets a drag stretch a little past either end and pushes back harder the
 * further it goes, like cloth, so the end of the line is felt.
 *
 * @param value - Position in cards, free to leave the range.
 * @param count - Number of cards.
 * @returns The position with any excess squeezed to under {@link RUBBER_LIMIT}.
 */
function rubberBand(value: number, count: number): number {
	const top = count - 1;
	if (value < 0) return -RUBBER_LIMIT * Math.tanh(-value / RUBBER_LIMIT);
	if (value > top)
		return top + RUBBER_LIMIT * Math.tanh((value - top) / RUBBER_LIMIT);
	return value;
}

/**
 * Picks the card a wheel gesture ends on. Rounding alone would send a single
 * mouse notch back where it started, so a small push still moves one card.
 *
 * @param target - Where the gesture left the cards, in cards.
 * @param origin - The card the gesture began on.
 * @param count - Number of cards.
 * @returns A whole card index.
 */
function settleOn(target: number, origin: number, count: number): number {
	const rounded = Math.round(target);
	const moved = target - origin;
	const index =
		rounded === origin && Math.abs(moved) > 0.06
			? origin + Math.sign(moved)
			: rounded;
	return Math.max(0, Math.min(count - 1, index));
}

/**
 * Carries a drag on after release, as far as its speed says.
 *
 * @param position - Where the cards were let go, in cards.
 * @param velocity - Speed at release, in cards per second.
 * @param count - Number of cards.
 * @returns A whole card index.
 */
function flingTo(position: number, velocity: number, count: number): number {
	const index = Math.round(position + velocity * FLING_SECONDS);
	return Math.max(0, Math.min(count - 1, index));
}

/**
 * Tells whether a wheel move would push the cards past an end, so the page can
 * keep the event for itself.
 *
 * @param target - Where the cards are heading, in cards.
 * @param move - Cards the event would move.
 * @param count - Number of cards.
 * @returns `true` when the cards are already at the end the event pushes towards.
 */
function atEdge(target: number, move: number, count: number): boolean {
	return (target <= 0 && move < 0) || (target >= count - 1 && move > 0);
}

/**
 * Moves a value towards a target the way a critically damped spring does:
 * quick to start, no overshoot, a long soft landing, and the speed carried
 * over from frame to frame so a change of target never jerks.
 *
 * @param current - Value and speed now.
 * @param target - Value to reach.
 * @param smoothTime - Seconds to arrive, about; longer is gentler.
 * @param dt - Frame time in seconds.
 * @returns The value and speed one frame on.
 */
function smoothDamp(
	current: Spring,
	target: number,
	smoothTime: number,
	dt: number,
): Spring {
	const omega = 2 / Math.max(0.0001, smoothTime);
	const x = omega * dt;
	const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
	const change = current.value - target;
	const carried = (current.velocity + omega * change) * dt;
	return {
		value: target + (change + carried) * decay,
		velocity: (current.velocity - omega * carried) * decay,
	};
}

export type { Spring };

/** Nearer than this to where it is heading, in cards, a fan looks still. */
const STILL = 0.02;

/**
 * The spring takes far longer to finish than the eye takes to see it stop.
 *
 * @param spring - Where the fan is.
 * @param target - Where it is heading.
 * @returns Whether it looks at rest.
 */
function looksStill(spring: Spring, target: number): boolean {
	return Math.abs(spring.value - target) < STILL;
}

export {
	atEdge,
	clampPosition,
	flingTo,
	looksStill,
	rubberBand,
	settleOn,
	smoothDamp,
	wheelCards,
};
