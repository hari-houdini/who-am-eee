import type { Sight } from "./ground.types";

/** A line of capitals and the box it is fitted into, in screen half-heights. */
type Block = {
	/** The words. */
	text: string;
	/** Centre, across. */
	x: number;
	/** Centre, up. */
	y: number;
	/** Cap height wanted. */
	height: number;
	/** Widest it may be; the capitals shrink to fit. */
	width: number;
	/** Space between letters, as a share of their height. */
	tracking: number;
};

/** One straight piece of a letter. */
type Segment = {
	/** Start, across. */
	ax: number;
	/** Start, up. */
	ay: number;
	/** End, across. */
	bx: number;
	/** End, up. */
	by: number;
	/** How far through the whole line it starts, 0 to 1. */
	from: number;
	/** How far through the whole line it ends. */
	to: number;
};

/** Where the words go, and how thick they are drawn. */
type Layout = {
	/** Lines of the name. */
	name: readonly Block[];
	/** Lines of the designation. */
	role: readonly Block[];
	/** Half the thickness of a stroke of the name. */
	nameWeight: number;
	/** Half the thickness of a stroke of the designation. */
	roleWeight: number;
	/** Height the name's plane tilts about. */
	anchor: number;
};

/** How much of the title is showing. */
type Reveal = {
	/** Brightness, 0 to 1. */
	level: number;
	/** How much of the outline has been drawn, 0 to 1. */
	draw: number;
};

/** What the title needs to know about the picture it is drawn over. */
type TitleFrame = {
	/** Stage time. */
	time: number;
	/** Seconds since the last frame. */
	dt: number;
	/** The camera, as the room shader builds it. */
	sight: Sight;
	/** Zoom that keeps the cube clear on narrow screens. */
	fit: number;
	/** Height of the cube's centre. */
	lift: number;
	/** Whether the visitor is outside the cube and may see the title. */
	open: boolean;
};

export type { Block, Layout, Reveal, Segment, TitleFrame };
