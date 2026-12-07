import type { BlackHoleLook, EclipseId } from "../types/space.types";

/** Centre of the black hole picture in the scene. */
const HOLE_POSITION = [0, 6.2, -36] as const;

/** Width of the picture in world units; its height is half. */
const HOLE_SIZE = 64;

/** Resolution of the baked light-path texture. */
const BAKE_SIZE = [1280, 640] as const;

/** Distance of the baked camera from the hole, in Schwarzschild radii. */
const BAKE_DISTANCE = 14;

/**
 * How each Eclipse variation looks. Angles are radians, lengths are
 * Schwarzschild radii, colours are CSS hex.
 */
const ECLIPSE_LOOKS: Record<EclipseId, BlackHoleLook> = {
	gargantua: {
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
		shards: 16,
		light: 900,
	},
};

export { BAKE_DISTANCE, BAKE_SIZE, ECLIPSE_LOOKS, HOLE_POSITION, HOLE_SIZE };
