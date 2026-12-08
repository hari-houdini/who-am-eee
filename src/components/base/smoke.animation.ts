import { createRandom } from "../../shared/utils/math.utils";

/** Lattice cells across the block, and how much each layer counts. */
const OCTAVES = [
	[4, 0.55],
	[8, 0.3],
	[16, 0.15],
] as const;

/**
 * A block of soft noise that repeats without seams in all three directions, so
 * smoke sampled from it has no edge anywhere.
 *
 * @param size - Voxels along each side; a multiple of 16.
 * @returns `size` cubed bytes.
 */
function smokeNoise(size: number): Uint8Array {
	const random = createRandom(7);
	const sum = new Float32Array(size * size * size);
	for (const [cells, weight] of OCTAVES) {
		const lattice = Float32Array.from({ length: cells ** 3 }, random);
		const at = (x: number, y: number, z: number): number =>
			lattice[
				(x % cells) + (y % cells) * cells + (z % cells) * cells * cells
			] ?? 0;
		const axis = Array.from({ length: size }, (_, i) => {
			const p = (i / size) * cells;
			const cell = Math.floor(p);
			const f = p - cell;
			return [cell, f * f * (3 - 2 * f)] as const;
		});
		let n = 0;
		for (const [z, fz] of axis) {
			for (const [y, fy] of axis) {
				for (const [x, fx] of axis) {
					const row = (j: number, k: number): number =>
						at(x, y + j, z + k) * (1 - fx) + at(x + 1, y + j, z + k) * fx;
					const near = row(0, 0) * (1 - fy) + row(1, 0) * fy;
					const far = row(0, 1) * (1 - fy) + row(1, 1) * fy;
					sum[n] = (sum[n] ?? 0) + (near * (1 - fz) + far * fz) * weight;
					n++;
				}
			}
		}
	}
	// Stretched about the middle so the clouds have real darks and lights.
	return Uint8Array.from(sum, (v) =>
		Math.round(Math.max(0, Math.min(1, (v - 0.5) * 1.7 + 0.5)) * 255),
	);
}

export { smokeNoise };
