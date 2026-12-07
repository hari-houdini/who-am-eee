import type { NameLine, Spot } from "../../shared/types/wall.types";

/** Hidden notes on a wide wall, clear of the bomb's corner. */
const WIDE_SPOTS = [
	[0.2, 0.17],
	[0.5, 0.15],
	[0.7, 0.8],
	[0.82, 0.45],
	[0.46, 0.85],
	[0.8, 0.22],
] as const satisfies readonly Spot[];

/** Hidden notes on a tall wall. */
const TALL_SPOTS = [
	[0.5, 0.15],
	[0.5, 0.22],
	[0.5, 0.67],
	[0.4, 0.72],
	[0.5, 0.28],
	[0.55, 0.62],
] as const satisfies readonly Spot[];

/** The name on a wide wall: one line across. */
const WIDE_LINES = [
	{ text: "Hari", x: 0.22, y: 0.56, width: 0.32 },
	{ text: "Houdini", x: 0.69, y: 0.56, width: 0.5 },
] as const satisfies readonly NameLine[];

/** The name on a tall wall: stacked, slightly staggered. */
const TALL_LINES = [
	{ text: "Hari", x: 0.42, y: 0.4, width: 0.68 },
	{ text: "Houdini", x: 0.52, y: 0.53, width: 0.9 },
] as const satisfies readonly NameLine[];

export { TALL_LINES, TALL_SPOTS, WIDE_LINES, WIDE_SPOTS };
