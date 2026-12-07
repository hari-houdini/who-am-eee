import { GLYPHS, TRACKING } from "./glyphs.const";
import type { Block } from "./lettering.types";

/** A point on the screen, in screen units. */
type Point = readonly [number, number];

/** The words as strokes: runs of points, and the corners where stars sit. */
type Strokes = { runs: Point[][]; stars: Point[] };

/**
 * Lays a line of capitals out as strokes, as large as its box allows.
 *
 * @param block - Words and box.
 * @returns Runs of points along every stroke, and the ends of the straight ones.
 */
function strokesOf(block: Block): Strokes {
	const letters = [...block.text].map((letter) => GLYPHS[letter]);
	const total =
		letters.reduce((sum, glyph) => sum + (glyph?.width ?? 0), 0) +
		TRACKING * (letters.length - 1);
	const size = Math.min(block.height, block.width / total);
	let left = block.x - (total * size) / 2;
	const bottom = block.y - size / 2;
	const runs: Point[][] = [];
	const stars = new Map<string, Point>();
	for (const glyph of letters) {
		if (!glyph) continue;
		const place = (x: number, y: number): Point => [
			left + x * size,
			bottom + y * size,
		];
		for (const part of glyph.parts) {
			if ("line" in part) {
				const run = part.line.map(([x, y]) => place(x, y));
				runs.push(run);
				for (const point of run) {
					stars.set(`${point[0].toFixed(4)},${point[1].toFixed(4)}`, point);
				}
				continue;
			}
			const [cx, cy, rx, ry, from, to] = part.arc;
			runs.push(
				Array.from({ length: 25 }, (_, step) => {
					const angle = ((from + ((to - from) * step) / 24) * Math.PI) / 180;
					return place(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle));
				}),
			);
		}
		left += (glyph.width + TRACKING) * size;
	}
	return { runs, stars: [...stars.values()] };
}

/**
 * Spreads particles evenly along the strokes.
 *
 * @param runs - Runs of points.
 * @param count - How many particles.
 * @returns Three numbers each: x, y and how far along all the strokes it is,
 * from 0 to 1, for light to travel by.
 */
function pointsAlong(
	runs: readonly (readonly Point[])[],
	count: number,
): Float32Array {
	const legs = runs.flatMap((run) =>
		run.slice(1).map((to, i) => {
			const from = run[i] as Point;
			return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
		}),
	);
	const total = legs.reduce((sum, leg) => sum + leg.length, 0);
	if (total === 0) return new Float32Array(0);
	const points = new Float32Array(count * 3);
	let leg = 0;
	let before = 0;
	for (let n = 0; n < count; n++) {
		const along = ((n + 0.5) / count) * total;
		while (leg < legs.length - 1 && before + (legs[leg]?.length ?? 0) < along) {
			before += legs[leg]?.length ?? 0;
			leg++;
		}
		const { from, to, length } = legs[leg] as (typeof legs)[number];
		const t = length ? (along - before) / length : 0;
		points.set(
			[
				from[0] + (to[0] - from[0]) * t,
				from[1] + (to[1] - from[1]) * t,
				along / total,
			],
			n * 3,
		);
	}
	return points;
}

export type { Point, Strokes };
export { pointsAlong, strokesOf };
