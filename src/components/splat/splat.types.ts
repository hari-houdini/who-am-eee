/** One throw of paint at the wall. Positions in uv space, y up. */
type Throw = {
	/** Horizontal position. */
	u: number;
	/** Vertical position. */
	v: number;
	/** Size as a fraction of wall height. */
	radius: number;
	/** A ring with a bare middle. */
	hollow: boolean;
};

export type { Throw };
