import { PASSAGE_SPACES } from "../../shared/const/passage.const";
import type { BaseConfig } from "./base.types";

/**
 * Focal length of the cube's camera, and its distance from the cube at rest.
 * The spaces are seen with the same lens, so flying into one changes no lens.
 */
const LENS = 2.2;

/**
 * "Corona": a perfect mirror cube over still water, with a ring of fire in every
 * direction. The spaces are listed in the shader's face order.
 */
const BASE = {
	spaces: PASSAGE_SPACES.map((space) => space.name),
	pitch: 0.18,
	lift: 0.03,
	half: 0.42,
	floor: -0.68,
	bob: 0.025,
	smoke: 0.55,
	glow: [0, -0.07, -1],
	horizon: 0.3,
	sky: {
		dark: {
			deep: [0.003, 0.01, 0.017],
			shade: [0.026, 0.072, 0.098],
			glow: [1, 0.74, 0.38],
		},
		light: {
			deep: [0.74, 0.79, 0.81],
			shade: [0.4, 0.52, 0.6],
			glow: [1, 0.72, 0.3],
		},
	},
	tilt: [-0.19, 0.58],
	sway: 0.012,
	// No drifting round on its own: finding the words is the visitor's doing.
	drift: 0,
} as const satisfies BaseConfig;

/** Angle a chosen face is turned past head-on, so its depth shows. */
const FACE_TILT = 0.3;

export { BASE, FACE_TILT, LENS };
