import type { BlackHoleLook } from "../types/space.types";

/** Centre of the black hole: beyond the far end of the run. */
const HOLE_POSITION = [0, 6.2, -240] as const;

/** Width of the picture before scaling, in world units; its height is half. */
const HOLE_SIZE = 64;

/** Growth of the picture, so that so far off it still fills the view. */
const HOLE_SCALE = 5.4;

/** Resolution of the baked light-path texture. */
const BAKE_SIZE = [1280, 640] as const;

/** Distance of the baked camera from the hole, in Schwarzschild radii. */
const BAKE_DISTANCE = 14;

/**
 * How the black hole looks. Angles are radians, lengths are Schwarzschild
 * radii, colours are CSS hex.
 */
const HOLE_LOOK: BlackHoleLook = {
	elevation: 0.12,
	roll: -0.16,
	span: 0.95,
	outer: 11,
	hot: "#fff1d0",
	mid: "#ffa23c",
	cool: "#8a2408",
	brightness: 1,
	doppler: 1.2,
	angular: 3.2,
	radial: 7,
	swirl: 0.55,
	speed: 0.75,
	photon: 1.1,
	light: 2160,
};

export {
	BAKE_DISTANCE,
	BAKE_SIZE,
	HOLE_LOOK,
	HOLE_POSITION,
	HOLE_SCALE,
	HOLE_SIZE,
};
