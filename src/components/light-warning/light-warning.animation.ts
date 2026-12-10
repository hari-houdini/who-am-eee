/**
 * How far one slow change has got: a long exponential ease-out, already moving
 * from its first frame and settling without a bump.
 *
 * @param elapsed - Milliseconds since it began; negative before.
 * @param duration - Milliseconds it takes.
 * @returns 0 before it begins, 1 once done.
 */
function settle(elapsed: number, duration: number): number {
	if (elapsed <= 0) return 0;
	if (elapsed >= duration) return 1;
	const t = elapsed / duration;
	return (1 - 2 ** (-10 * t)) / (1 - 2 ** -10);
}

/**
 * How far a departure has got: gentle at first, so nothing jumps as it starts.
 *
 * @param elapsed - Milliseconds since it began; negative before.
 * @param duration - Milliseconds it takes.
 * @returns 0 before it begins, 1 once done.
 */
function depart(elapsed: number, duration: number): number {
	if (elapsed <= 0) return 0;
	if (elapsed >= duration) return 1;
	const t = elapsed / duration;
	return t * t * (3 - 2 * t);
}

/**
 * @param elapsed - Milliseconds the words have been up.
 * @param hold - Milliseconds they stay.
 * @returns How much of their time is left, from 1 down to 0.
 */
function remaining(elapsed: number, hold: number): number {
	if (hold <= 0) return 0;
	return Math.min(1, Math.max(0, 1 - elapsed / hold));
}

export { depart, remaining, settle };
