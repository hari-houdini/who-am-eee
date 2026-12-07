/** A run of straight strokes, or part of an ellipse. */
type Part =
	| { line: readonly (readonly [number, number])[] }
	| {
			/** Centre x, centre y, radius x, radius y, from and to in degrees. */
			arc: readonly [number, number, number, number, number, number];
	  };

/** A capital drawn as strokes in a box one unit tall. */
type Glyph = {
	/** Width of the letter. */
	width: number;
	/** What it is drawn from. */
	parts: readonly Part[];
};

/**
 * Single-stroke capitals for the constellation: only the letters the name and
 * title use, so no font has to be loaded for them.
 */
const GLYPHS: Readonly<Record<string, Glyph>> = {
	" ": { width: 0.35, parts: [] },
	A: {
		width: 0.8,
		parts: [
			{
				line: [
					[0, 0],
					[0.4, 1],
					[0.8, 0],
				],
			},
			{
				line: [
					[0.16, 0.4],
					[0.64, 0.4],
				],
			},
		],
	},
	B: {
		width: 0.62,
		parts: [
			{
				line: [
					[0.32, 0],
					[0, 0],
					[0, 1],
					[0.32, 1],
				],
			},
			{ arc: [0.32, 0.76, 0.24, 0.24, 90, -90] },
			{
				line: [
					[0, 0.52],
					[0.34, 0.52],
				],
			},
			{ arc: [0.34, 0.26, 0.28, 0.26, 90, -90] },
		],
	},
	D: {
		width: 0.75,
		parts: [
			{
				line: [
					[0.25, 0],
					[0, 0],
					[0, 1],
					[0.25, 1],
				],
			},
			{ arc: [0.25, 0.5, 0.5, 0.5, 90, -90] },
		],
	},
	E: {
		width: 0.55,
		parts: [
			{
				line: [
					[0.55, 1],
					[0, 1],
					[0, 0],
					[0.55, 0],
				],
			},
			{
				line: [
					[0, 0.52],
					[0.45, 0.52],
				],
			},
		],
	},
	G: {
		width: 0.95,
		parts: [
			{ arc: [0.48, 0.5, 0.48, 0.5, 45, 360] },
			{
				line: [
					[0.96, 0.5],
					[0.56, 0.5],
				],
			},
		],
	},
	H: {
		width: 0.7,
		parts: [
			{
				line: [
					[0, 0],
					[0, 1],
				],
			},
			{
				line: [
					[0.7, 0],
					[0.7, 1],
				],
			},
			{
				line: [
					[0, 0.5],
					[0.7, 0.5],
				],
			},
		],
	},
	I: {
		width: 0.08,
		parts: [
			{
				line: [
					[0.04, 0],
					[0.04, 1],
				],
			},
		],
	},
	N: {
		width: 0.75,
		parts: [
			{
				line: [
					[0, 0],
					[0, 1],
					[0.75, 0],
					[0.75, 1],
				],
			},
		],
	},
	O: { width: 1, parts: [{ arc: [0.5, 0.5, 0.5, 0.5, 90, 450] }] },
	R: {
		width: 0.65,
		parts: [
			{
				line: [
					[0, 0],
					[0, 1],
					[0.36, 1],
				],
			},
			{ arc: [0.36, 0.74, 0.27, 0.26, 90, -90] },
			{
				line: [
					[0.36, 0.48],
					[0, 0.48],
				],
			},
			{
				line: [
					[0.32, 0.48],
					[0.65, 0],
				],
			},
		],
	},
	S: {
		width: 0.62,
		parts: [
			{ arc: [0.31, 0.74, 0.3, 0.26, 30, 270] },
			{ arc: [0.31, 0.25, 0.31, 0.23, 90, -150] },
		],
	},
	U: {
		width: 0.7,
		parts: [
			{
				line: [
					[0, 1],
					[0, 0.35],
				],
			},
			{ arc: [0.35, 0.35, 0.35, 0.35, 180, 360] },
			{
				line: [
					[0.7, 0.35],
					[0.7, 1],
				],
			},
		],
	},
	W: {
		width: 1.2,
		parts: [
			{
				line: [
					[0, 1],
					[0.3, 0],
					[0.6, 0.75],
					[0.9, 0],
					[1.2, 1],
				],
			},
		],
	},
};

/** Space between letters, as a share of their height. */
const TRACKING = 0.34;

export type { Glyph, Part };
export { GLYPHS, TRACKING };
