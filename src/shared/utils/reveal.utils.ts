import type { CardPose, MotionSpec } from "../types/cards.types";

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
	order: MotionSpec["order"],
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
 * Bends a resting pose towards where the card comes from or goes to.
 *
 * @param motion - Which intro and outro.
 * @param pose - The card's resting place in the Fan.
 * @param t - Eased progress: `0` away, `1` at rest.
 * @param side - `-1` for a card left of the chosen one, `1` for the right.
 * @returns A pose between the two.
 */
function revealPose(
	motion: MotionSpec["id"],
	pose: CardPose,
	t: number,
	side: -1 | 1,
): CardPose {
	const u = 1 - t;
	switch (motion) {
		case "rise":
			return {
				...pose,
				y: pose.y + u * 3.6,
				scale: pose.scale * (0.9 + 0.1 * t),
				opacity: pose.opacity * unit(t * 2.4),
			};
		case "deal":
			return {
				...pose,
				x: pose.x - u * 3.4,
				y: pose.y + u * 0.5,
				rz: pose.rz * t - u * 14,
				ry: pose.ry - u * 28,
				opacity: pose.opacity * unit(t * 3),
			};
		case "unfold":
			return {
				...pose,
				y: pose.y * t,
				rz: pose.rz * t,
				ry: pose.ry * t,
				scale: pose.scale * (0.94 + 0.06 * t),
				opacity: pose.opacity * unit(t * 5),
			};
		case "drift":
			return {
				...pose,
				x: pose.x + side * u * 4.2,
				y: pose.y + u * 0.6,
				ry: pose.ry + side * u * 62,
				opacity: pose.opacity * unit(t * 2.2),
			};
		case "bloom":
			return {
				...pose,
				z: pose.z - u * 10,
				y: pose.y + u * 0.5,
				ry: pose.ry + side * u * 26,
				opacity: pose.opacity * unit(t * 1.8),
			};
	}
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
