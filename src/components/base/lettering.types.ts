import type { Triple } from "./base.types";

/** One line of text and the box it is fitted into, in world units. */
type Block = {
	/** The words. */
	text: string;
	/** Centre of the box, across. */
	x: number;
	/** Centre of the box, up from the water. */
	y: number;
	/** Most width the words may take. */
	width: number;
	/** Most height the words may take. */
	height: number;
};

/** Where the writing is for one view of it. */
type Stance = {
	/** The middle of its foot, on the water. */
	anchor: Triple;
	/** How much of it shows, 0 to 1: it is never read back to front. */
	show: number;
	/** How far the picture slides sideways to keep it on screen. */
	shift: number;
};

export type { Block, Stance };
