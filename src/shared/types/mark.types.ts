/** Colours of a control's mark, as CSS colour strings. */
type Tints = {
	/** The white at its core. */
	light: string;
	/** Cold fringe. */
	cool: string;
	/** Middle fringe. */
	rose: string;
	/** Warm fringe. */
	gold: string;
};

/** What every drawing of a control's mark depends on. */
type MarkFrame = {
	/** Width in CSS pixels. */
	width: number;
	/** Height in CSS pixels. */
	height: number;
	/** Seconds of the mark's own motion. */
	time: number;
	/** The colours it is made of. */
	tints: Tints;
};

export type { MarkFrame, Tints };
