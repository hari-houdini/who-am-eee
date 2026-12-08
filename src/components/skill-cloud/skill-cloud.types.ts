/** A point about a cloud's centre: x right, y up, z toward the visitor. */
type Point = readonly [number, number, number];

/** Everything drawn for one helix. */
type Body = {
	/** Short lines: place, phase and weight for each end. */
	lines: Float32Array;
	/** Points of light: place, phase and size for each. */
	motes: Float32Array;
};

export type { Body, Point };
