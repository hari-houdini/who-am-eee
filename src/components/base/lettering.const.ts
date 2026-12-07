import type { Block } from "./lettering.types";

/** The name, as written into the landscape. */
const NAME = "HARI HOUDINI";

/** The job title that goes with it. */
const TITLE = "SENIOR WEB ENGINEER";

/**
 * The name on two lines over the title, its foot at the water: narrow and low
 * enough for the cube to cover it from where visitors arrive.
 */
const BLOCKS: readonly Block[] = [
	{ text: "HARI", x: 0, y: 0.44, width: 1.04, height: 0.17 },
	{ text: "HOUDINI", x: 0, y: 0.22, width: 1.06, height: 0.17 },
	{ text: TITLE, x: 0, y: 0.055, width: 1.08, height: 0.066 },
];

/** Widest line, which is what has to stay on screen. */
const WIDTH = 1.08;

/** Height of the stack. */
const HEIGHT = 0.525;

/**
 * Distance beyond the cube's centre, away from where visitors arrive: short of
 * the far lamps and the ring of fire.
 */
const DEPTH = 1.35;

export { BLOCKS, DEPTH, HEIGHT, NAME, TITLE, WIDTH };
