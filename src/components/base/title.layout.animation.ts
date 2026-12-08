import { GLYPHS } from "./title.glyphs.const";
import type { Block, Layout } from "./title.types";

/** Narrower than this, words are stacked. */
const UPRIGHT = 0.9;

/**
 * The name: cap height, tracking and half stroke weight over cap height. One
 * thread of light, very widely set.
 */
const NAME = { cap: 0.13, tracking: 0.95, weight: 0.022 } as const;

/** The same for the designation. */
const ROLE = { cap: 0.03, tracking: 1.2, weight: 0.05 } as const;

/**
 * @param text - The words.
 * @param width - Widest they may be.
 * @param box - Cap height wanted and tracking.
 * @returns The cap height the line is drawn at.
 */
function capHeight(
	text: string,
	width: number,
	box: { height: number; tracking: number },
): number {
	let total = -box.tracking;
	for (const letter of text) {
		total += (GLYPHS[letter]?.width ?? 0) + box.tracking;
	}
	return Math.min(box.height, width / total);
}

/**
 * Says where the name and the designation go, keeping both clear of the cube,
 * which holds the middle of the picture.
 *
 * @param aspect - Width over height of the picture.
 * @returns Boxes in screen half-heights, and stroke weights.
 */
function layoutOf(aspect: number): Layout {
	const upright = aspect < UPRIGHT;
	const wide = aspect * 1.84;
	const line = (
		text: string,
		y: number,
		height: number,
		width: number,
		tracking: number,
	): Block => ({
		text,
		x: 0,
		y,
		height,
		width: Math.min(width, wide),
		tracking,
	});
	const fit = (blocks: readonly Block[]) =>
		Math.min(
			...blocks.map((block) => capHeight(block.text, block.width, block)),
		);

	// Stacked lines sit as close as their fitted size asks.
	const high = upright
		? capHeight("HOUDINI", wide, { height: NAME.cap, tracking: NAME.tracking })
		: NAME.cap;
	const name = upright
		? [
				line("HARI", 0.79, high, wide, NAME.tracking),
				line("HOUDINI", 0.79 - high * 1.7, high, wide, NAME.tracking),
			]
		: [line("HARI HOUDINI", 0.72, NAME.cap, 2.4, NAME.tracking)];
	// A narrow screen draws the cube smaller, so the stacked designation follows
	// its foot up, which also clears the navigation below.
	const foot = -Math.min(0.62, (aspect / 0.82) * 0.63 + 0.09);
	const role = upright
		? [
				line("SENIOR WEB", foot, ROLE.cap, wide * 0.82, ROLE.tracking),
				line("ENGINEER", foot - 0.075, ROLE.cap, wide * 0.82, ROLE.tracking),
			]
		: [line("SENIOR WEB ENGINEER", -0.71, ROLE.cap, 1.5, ROLE.tracking)];
	return {
		name,
		role,
		nameWeight: fit(name) * NAME.weight,
		roleWeight: fit(role) * ROLE.weight,
		anchor: name.reduce((sum, block) => sum + block.y, 0) / name.length,
	};
}

export { capHeight, layoutOf };
