/** Depth at which streaks and solids are born, far down the run. */
const RUN_FAR = -230;

/** Depth just behind the camera where they leave. */
const RUN_NEAR = 22;

/** Length of the run. */
const RUN_SPAN = RUN_NEAR - RUN_FAR;

/** World units per second at cruise. */
const CRUISE_SPEED = 38;

/** How many times faster than cruise a full jump runs. */
const JUMP_FACTOR = 3.6;

/** Degrees the field of view opens by at a full jump. */
const JUMP_FOV = 24;

/** Chase rate into the jump, per second. */
const JUMP_RISE = 1.9;

/** Chase rate back to cruise, per second. */
const JUMP_FALL = 1.4;

/**
 * The road the visitor flies, as sums of sine waves over distance travelled,
 * each `[amplitude, frequency, phase]`. The shaders are generated from these
 * same numbers, so light, solids, water and camera all agree on every bend.
 */
const TRACK = {
	x: [
		[34, 0.0121, 0],
		[11, 0.0293, 1.7],
	],
	y: [
		[3.2, 0.0172, 0.6],
		[1.1, 0.0377, 2.9],
	],
} as const;

/** Camera roll per unit of sideways curvature, for banking into bends. */
const BANK = 13;

export {
	BANK,
	CRUISE_SPEED,
	JUMP_FACTOR,
	JUMP_FALL,
	JUMP_FOV,
	JUMP_RISE,
	RUN_FAR,
	RUN_NEAR,
	RUN_SPAN,
	TRACK,
};
