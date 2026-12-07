/** A fluorescent note: what it says and how it is painted. */
type Note = {
	/** What it says. */
	text: string;
	/** Size relative to the shorter canvas edge. */
	size: number;
	/** Rotation in radians. */
	tilt: number;
	/** CSS colour of the fluorescent paint. */
	color: string;
};

/** Where something sits, as fractions of width and height from the top left. */
type Spot = readonly [number, number];

/** One line of the graffiti name. */
type NameLine = {
	/** Text to paint. */
	text: string;
	/** Centre as a fraction of canvas width. */
	x: number;
	/** Baseline as a fraction of canvas height. */
	y: number;
	/** Maximum width as a fraction of canvas width. */
	width: number;
};

/**
 * What is painted on a wall.
 *
 * @remarks `spots` pairs with the shared notes by index.
 */
type WallLayout = {
	/** The name. */
	lines: readonly NameLine[];
	/** One position per hidden note. */
	spots: readonly Spot[];
};

/** How the wall is lit in one frame. Positions are in uv space, y up. */
type WallView = {
	/** Seconds since start. */
	time: number;
	/** Lamp horizontal position. */
	u: number;
	/** Lamp vertical position. */
	v: number;
	/** 0 to 1: how far the whole wall is lit, revealing every note. */
	flood?: number;
	/** Dark patch as u, v and radius (fraction of height). */
	shadow?: readonly [number, number, number];
};

export type { NameLine, Note, Spot, WallLayout, WallView };
