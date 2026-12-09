/**
 * Sums on the part of the screen a space is drawn in. No graphics, so testable
 * anywhere.
 */
import type { Pane } from "../../shared/types/passage.types";

/**
 * Drawn beyond what is asked, in parts of the screen: for the glow and the
 * speed smear, which reach past their source, and for the slow sway of the cube
 * between one redraw and the next.
 */
const MARGIN = 0.12;

/** All of the screen. */
const WHOLE = { x: 0, y: 0, w: 1, h: 1 } as const;

/**
 * @param pane - The part that will be seen.
 * @returns The part to draw, wider by {@link MARGIN} on every side.
 */
function paddedPane({ x, y, w, h }: Pane): Pane {
	const left = Math.max(0, x - MARGIN);
	const foot = Math.max(0, y - MARGIN);
	return {
		x: left,
		y: foot,
		w: Math.min(1, x + w + MARGIN) - left,
		h: Math.min(1, y + h + MARGIN) - foot,
	};
}

/**
 * @param drawn - The part a picture has.
 * @param need - The part wanted; all of the screen if absent.
 * @returns Whether the picture has all of it.
 */
function covers(drawn: Pane, need: Pane = WHOLE): boolean {
	const spare = 1e-6;
	return (
		drawn.x <= need.x + spare &&
		drawn.y <= need.y + spare &&
		drawn.x + drawn.w >= need.x + need.w - spare &&
		drawn.y + drawn.h >= need.y + need.h - spare
	);
}

export { covers, paddedPane };
