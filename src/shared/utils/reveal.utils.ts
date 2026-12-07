import type { CardPose, RevealSpec } from "../types/cards.types";

/**
 * Clamps to the unit range.
 *
 * @param value - Any number.
 * @returns The number held between 0 and 1.
 */
function unit(value: number): number {
	return Math.max(0, Math.min(1, value));
}

/**
 * Exponential ease-out: a fast start that settles for a long time.
 *
 * @param t - Progress, 0 to 1.
 * @returns Eased progress.
 */
function easeOutExpo(t: number): number {
	return t >= 1 ? 1 : 1 - 2 ** (-10 * t);
}

/**
 * Cubic ease-in-out: soft at both ends.
 *
 * @param t - Progress, 0 to 1.
 * @returns Eased progress.
 */
function easeInOutCubic(t: number): number {
	return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/**
 * Ranks a card by when it goes in the run.
 *
 * @param index - The card.
 * @param active - The chosen card.
 * @param count - Number of cards.
 * @param order - Which card goes first.
 * @returns `0` for the first card, up to `count - 1` for the last.
 */
function revealRank(
	index: number,
	active: number,
	count: number,
	order: RevealSpec["order"],
): number {
	if (order === "left") return index;
	if (order === "right") return count - 1 - index;
	return Math.min(count - 1, Math.abs(index - active));
}

/**
 * Splits the run's progress into one card's share, so each card starts a little
 * after the one before and every card is done together at the end.
 *
 * @param progress - Progress of the whole run, 0 to 1.
 * @param rank - The card's place in the run, from {@link revealRank}.
 * @param span - Highest rank.
 * @param stagger - Share of the run each rank trails the last.
 * @returns The card's own progress, 0 to 1, before any easing.
 */
function cardProgress(
	progress: number,
	rank: number,
	span: number,
	stagger: number,
): number {
	const window = 1 - span * stagger;
	return unit((progress - rank * stagger) / window);
}

/**
 * Eases a card's own progress: a long exponential settle going in, a soft
 * symmetrical curve going out.
 *
 * @param t - The card's progress, 0 to 1.
 * @param entering - `true` for the intro, `false` for the outro.
 * @returns Eased progress.
 */
function shapeProgress(t: number, entering: boolean): number {
	return entering ? easeOutExpo(t) : easeInOutCubic(t);
}

/**
 * Bends a resting pose towards a shut hand: every card folds back on the one
 * beneath it, flat and a little small, and fades in at once.
 *
 * @param pose - The card's resting place in the Fan.
 * @param t - Eased progress: `0` shut, `1` at rest.
 * @returns A pose between the two.
 */
function revealPose(pose: CardPose, t: number): CardPose {
	return {
		...pose,
		y: pose.y * t,
		rz: pose.rz * t,
		ry: pose.ry * t,
		scale: pose.scale * (0.94 + 0.06 * t),
		opacity: pose.opacity * unit(t * 5),
	};
}

export {
	cardProgress,
	easeInOutCubic,
	easeOutExpo,
	revealPose,
	revealRank,
	shapeProgress,
	unit,
};
