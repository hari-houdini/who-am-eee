import { GLYPHS } from "./title.glyphs.const";
import { capHeight } from "./title.layout.animation";
import type { Block, Segment } from "./title.types";

/** Distances are only kept this far from a stroke, in screen half-heights. */
const REACH = 0.12;

/** Straight pieces an arc is cut into. */
const ARC_STEPS = 20;

/**
 * Lays lines of capitals out as straight segments, each knowing how far through
 * its line it lies so that light can travel along the words.
 *
 * @param blocks - Words and boxes.
 * @returns The segments.
 */
function segmentsOf(blocks: readonly Block[]): Segment[] {
	return blocks.flatMap((block) => {
		const size = capHeight(block.text, block.width, block);
		const letters = [...block.text].map((letter) => GLYPHS[letter]);
		const total =
			letters.reduce((sum, glyph) => sum + (glyph?.width ?? 0), 0) +
			block.tracking * (letters.length - 1);
		let left = block.x - (total * size) / 2;
		const bottom = block.y - size / 2;
		const runs: (readonly [number, number])[][] = [];
		for (const glyph of letters) {
			if (!glyph) continue;
			const place = (x: number, y: number) =>
				[left + x * size, bottom + y * size] as const;
			for (const part of glyph.parts) {
				if ("line" in part) {
					runs.push(part.line.map(([x, y]) => place(x, y)));
					continue;
				}
				const [cx, cy, rx, ry, from, to] = part.arc;
				runs.push(
					Array.from({ length: ARC_STEPS + 1 }, (_, step) => {
						const turn = from + ((to - from) * step) / ARC_STEPS;
						const angle = (turn * Math.PI) / 180;
						return place(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle));
					}),
				);
			}
			left += (glyph.width + block.tracking) * size;
		}
		const width = Math.max(total * size, 1e-6);
		const along = (x: number) =>
			Math.max(0, Math.min(1, (x - block.x) / width + 0.5));
		return runs.flatMap((run) =>
			run.slice(1).map(([bx, by], i) => {
				const [ax, ay] = run[i] as readonly [number, number];
				return { ax, ay, bx, by, from: along(ax), to: along(bx) };
			}),
		);
	});
}

/**
 * Measures, for every pixel of a picture the size of the screen, how far it is
 * from the nearest stroke.
 *
 * @param segments - The letters.
 * @param width - Pixels across.
 * @param height - Pixels up; the first row is the bottom.
 * @returns Two numbers a pixel: distance in screen half-heights, no more than
 * {@link REACH}, and how far through its line the nearest stroke is.
 */
function distanceField(
	segments: readonly Segment[],
	width: number,
	height: number,
): Float32Array {
	const field = new Float32Array(width * height * 2);
	for (let i = 0; i < field.length; i += 2) field[i] = REACH;
	const aspect = width / height;
	const unit = 2 / height;
	const column = (x: number) => Math.floor((x + aspect) / unit);
	const row = (y: number) => Math.floor((y + 1) / unit);
	for (const { ax, ay, bx, by, from, to } of segments) {
		const length = Math.hypot(bx - ax, by - ay);
		if (length === 0) continue;
		const ux = (bx - ax) / length;
		const uy = (by - ay) / length;
		const x0 = Math.max(0, column(Math.min(ax, bx) - REACH));
		const x1 = Math.min(width - 1, column(Math.max(ax, bx) + REACH));
		const y0 = Math.max(0, row(Math.min(ay, by) - REACH));
		const y1 = Math.min(height - 1, row(Math.max(ay, by) + REACH));
		for (let y = y0; y <= y1; y++) {
			const py = (y + 0.5) * unit - 1 - ay;
			for (let x = x0; x <= x1; x++) {
				const px = (x + 0.5) * unit - aspect - ax;
				const along = px * ux + py * uy;
				const aside = Math.abs(px * uy - py * ux);
				const beyond = Math.max(-along, along - length, 0);
				const far = Math.hypot(aside, beyond);
				const at = (y * width + x) * 2;
				if (far >= (field[at] as number)) continue;
				const part = Math.max(0, Math.min(1, along / length));
				field[at] = far;
				field[at + 1] = from + (to - from) * part;
			}
		}
	}
	return field;
}

export { distanceField, REACH, segmentsOf };
