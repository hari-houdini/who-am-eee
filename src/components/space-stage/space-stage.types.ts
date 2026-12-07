import type { Camera, Group, WebGLRenderer } from "three";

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

/** What a builder is given. */
type BuildContext = {
	/** Seeded random source, so the layout is the same every visit. */
	rand: () => number;
	/** Renderer, for builders that bake textures. */
	renderer: WebGLRenderer;
	/** The scene camera, for builders that face it. */
	camera: Camera;
};

export type { BuildContext, World };
