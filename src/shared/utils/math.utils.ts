/**
 * Deterministic pseudo-random generator, so scenes lay out the same every visit.
 *
 * @param seed - Any integer.
 * @returns Function yielding values in [0, 1).
 */
function createRandom(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Converts client pixel coordinates to stage world space.
 *
 * @param clientX - Pointer x in CSS pixels.
 * @param clientY - Pointer y in CSS pixels.
 * @param rect - Bounding box of the stage.
 * @returns World position: half-height 1, half-width = aspect, y up.
 */
function toWorld(
	clientX: number,
	clientY: number,
	rect: { left: number; top: number; width: number; height: number },
): [number, number] {
	if (rect.width === 0 || rect.height === 0) return [0, 0];
	const aspect = rect.width / rect.height;
	const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
	const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
	return [nx * aspect, ny];
}

export { createRandom, toWorld };
