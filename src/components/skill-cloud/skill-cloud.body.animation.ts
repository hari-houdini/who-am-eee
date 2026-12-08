/*
 * The braid the helix is made of. It is worked out once; only the shaders move
 * it after that.
 */
import { adrift, hash, onHelix, STRIDE } from "./skill-cloud.shape.animation";
import type { Body, Point } from "./skill-cloud.types";

/** A full turn in radians. */
const TAU = Math.PI * 2;

/**
 * @param a - A vector.
 * @param b - Another.
 * @returns The vector square to both.
 */
function cross(a: Point, b: Point): Point {
	return [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0],
	];
}

/**
 * @param v - A vector.
 * @returns It, of length 1.
 */
function norm([x, y, z]: Point): Point {
	const length = Math.hypot(x, y, z) || 1;
	return [x / length, y / length, z / length];
}

/**
 * @param origin - Where to start.
 * @param terms - Directions and how far to go along each.
 * @returns Where that ends up.
 */
function step(origin: Point, ...terms: [Point, number][]): Point {
	let [x, y, z] = origin;
	for (const [v, by] of terms) {
		x += v[0] * by;
		y += v[1] * by;
		z += v[2] * by;
	}
	return [x, y, z];
}

/**
 * @param t - Along a strand, 0 to 1.
 * @param strand - `0` or `1`.
 * @returns The strand's place there, and two directions square to its run: out
 *   from the axis and along the helix's own lean.
 */
function frameAt(
	t: number,
	strand: number,
): { at: Point; out: Point; side: Point } {
	const at = onHelix(t, strand);
	const ahead = onHelix(t + 0.002, strand);
	const along = norm(step(ahead, [at, -1]));
	const out = norm([at[0], 0, at[2]]);
	return { at, out, side: norm(cross(along, out)) };
}

/**
 * @param t - Along a strand.
 * @returns 0 at its ends, 1 over most of its length.
 */
function taper(t: number): number {
	return Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, t)))) ** 0.3;
}

/** The ends of the strands overrun the outermost skills a little. */
const over = (u: number): number => u * 1.08 - 0.04;

/**
 * @returns Each strand a braid of hair-thin fibres that gather to a knot and
 *   open again as they climb, as pairs of ends of short lines.
 */
function braid(): number[] {
	const lines: number[] = [];
	const fibres = 64;
	const pieces = 130;
	for (const strand of [0, 1]) {
		for (let f = 0; f < fibres; f++) {
			const seed = f * 13 + strand * 997;
			const reach = 0.012 + hash(seed) ** 1.5 * 0.17;
			const start = hash(seed + 1) * TAU;
			const wind = (hash(seed + 2) - 0.5) * 26;
			const phase = hash(seed + 3);
			const end = (i: number): number[] => {
				const t = over(i / pieces);
				const { at, out, side } = frameAt(t, strand);
				const open = 0.16 + 0.84 * Math.abs(Math.sin(t * Math.PI * 3.5));
				const angle = start + wind * t;
				const r = reach * open * taper(i / pieces);
				return [
					...step(at, [out, Math.cos(angle) * r], [side, Math.sin(angle) * r]),
					t + phase,
					1,
				];
			};
			let last = end(0);
			for (let i = 1; i <= pieces; i++) {
				const next = end(i);
				lines.push(...last, ...next);
				last = next;
			}
		}
	}
	return lines;
}

/**
 * @param count - How many.
 * @returns That many motes adrift about the helix.
 */
function sparks(count: number): Float32Array {
	const out = new Float32Array(count * STRIDE);
	for (let i = 0; i < count; i++) out.set(adrift(i), i * STRIDE);
	return out;
}

/**
 * @param lines - The fibres' ends.
 * @returns Motes adrift, and beads of light strung along the fibres to give
 *   hair-thin lines some body.
 */
function beads(lines: readonly number[]): Float32Array {
	const out = [...sparks(500)];
	for (let i = 0; i < lines.length; i += STRIDE * 6) {
		const [x = 0, y = 0, z = 0, phase = 0] = lines.slice(i, i + 4);
		out.push(x, y, z, phase, 1.4);
	}
	return new Float32Array(out);
}

/** @returns What to draw for one helix. */
function body(): Body {
	const ends = braid();
	return { lines: new Float32Array(ends), motes: beads(ends) };
}

export { body };
