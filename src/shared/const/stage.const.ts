/** Window event that freezes or resumes every running stage. */
const FREEZE_EVENT = "hero:freeze";

/** Window event asking a stilled stage to draw one more frame. */
const REDRAW_EVENT = "stage:redraw";

/** Jinx-world palette as linear-ish RGB triplets for shaders. */
const PAINT = {
	pink: [1.0, 0.13, 0.55],
	cyan: [0.1, 0.85, 1.0],
	violet: [0.48, 0.18, 1.0],
	acid: [0.66, 1.0, 0.16],
	amber: [1.0, 0.66, 0.1],
	bone: [1.0, 0.93, 0.86],
} as const;

/** Upper bound on device pixel ratio: fill-rate cost grows with its square. */
const MAX_DPR = 1.6;

/** Seconds without input before the stage starts steering the pointer itself. */
const IDLE_SECONDS = 3;

export { FREEZE_EVENT, IDLE_SECONDS, MAX_DPR, PAINT, REDRAW_EVENT };
