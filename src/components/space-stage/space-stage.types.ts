import type { Camera, Group, Vector2, WebGLRenderer } from "three";

/**
 * A built space: its objects plus the per-frame motion that goes with them.
 *
 * @remarks `group` owns every geometry, material and light the space created,
 * so disposing the group's subtree frees the lot.
 */
type World = {
	/** Everything the space put in the scene. */
	group: Group;
	/**
	 * Moves the space on by one frame.
	 *
	 * @param time - Scene time in seconds.
	 * @param dt - Frame time in seconds.
	 */
	update: (time: number, dt: number) => void;
	/**
	 * Called around the environment bake, so a space can light its glass with
	 * panels the camera never sees and keep the glass out of its own reflection.
	 *
	 * @param baking - `true` as the bake starts, `false` once it is done.
	 */
	onBake?: (baking: boolean) => void;
	/** Frees anything `group` does not own, such as render targets. */
	dispose?: () => void;
};

/**
 * How fast the run is going and which way it leans. The stage writes it once a
 * frame; light-speed worlds read it.
 */
type Drive = {
	/** World units travelled; only ever grows while moving. */
	travel: number;
	/** How deep into the jump, 0 (cruise) to 1. */
	boost: number;
	/** Smoothed cursor, -1 to 1 each way. */
	steer: Vector2;
	/** World height of one drawing-buffer pixel at distance 1. */
	pixel: number;
};

/** What a builder is given. */
type BuildContext = {
	/** Seeded random source, so the layout is the same every visit. */
	rand: () => number;
	/** Renderer, for builders that bake textures. */
	renderer: WebGLRenderer;
	/** The scene camera, for builders that face it. */
	camera: Camera;
	/** Speed, jump and steering for worlds that move. */
	drive: Drive;
};

export type { BuildContext, Drive, World };
