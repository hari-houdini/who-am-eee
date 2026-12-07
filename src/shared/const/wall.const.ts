import type { Note } from "../types/wall.types";

/** Spray can colours, cycled on every press or blast. */
const CANS = ["#ff2e9a", "#2be8ff", "#c4ff2b", "#ffb11f"] as const;

/** Notes only visible under the lamp. Every claim is from the owner's bio. */
const NOTES = [
	{
		text: "3 side projects. 0 finished.",
		size: 0.052,
		tilt: -0.08,
		color: "#c4ff2b",
	},
	{ text: "nobody asked for this", size: 0.047, tilt: 0.07, color: "#2be8ff" },
	{
		text: "Zoho > Warwick > Pixel Toys",
		size: 0.042,
		tilt: -0.05,
		color: "#ff2e9a",
	},
	{ text: "TypeScript. again.", size: 0.056, tilt: 0.1, color: "#ffb11f" },
	{
		text: "researches everything twice",
		size: 0.038,
		tilt: 0.02,
		color: "#2be8ff",
	},
	{
		text: "somehow still good at the job",
		size: 0.042,
		tilt: -0.02,
		color: "#ff2e9a",
	},
] as const satisfies readonly Note[];

export { CANS, NOTES };
