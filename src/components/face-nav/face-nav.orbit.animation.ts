/**
 * Turns a ring of four toward the shown face by the shorter way round.
 *
 * @param spin - How far the ring has turned, in degrees.
 * @param face - The face to bring to the top, 0 to 3.
 * @returns The next turn, which is never more than half a circle away.
 */
function ringSpin(spin: number, face: number): number {
	const away = ((((face * 90 - spin) % 360) + 540) % 360) - 180;
	return spin + away;
}

export { ringSpin };
