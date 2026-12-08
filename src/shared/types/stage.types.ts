/** Pointer state in stage world space (half-height 1, half-width = aspect, y up). */
type Pointer = {
	/** Horizontal position in world units. */
	x: number;
	/** Vertical position in world units. */
	y: number;
	/** Smoothed horizontal velocity, world units per second. */
	vx: number;
	/** Smoothed vertical velocity, world units per second. */
	vy: number;
	/** True while a button or finger is held. */
	down: boolean;
	/** True while no real input has arrived and the stage is steering itself. */
	auto: boolean;
};

/**
 * A renderable hero scene.
 *
 * @remarks GPU resources are not disposed one by one: the stage drops the whole
 * WebGL context on teardown.
 */
type Scene = {
	/** Called with the drawing-buffer size in device pixels. */
	resize(width: number, height: number): void;
	/** Advances and draws one frame. `time` and `dt` are in seconds. */
	frame(time: number, dt: number, pointer: Pointer): void;
	/** Removes anything the scene listens to outside its canvas. */
	destroy?(): void;
};

/** Everything a scene factory receives. */
type SceneContext = {
	/** WebGL2 context of the hero canvas. */
	gl: WebGL2RenderingContext;
	/** The hero canvas. */
	canvas: HTMLCanvasElement;
	/** Shadow root, for scenes that update their own copy. */
	root: ShadowRoot;
};

export type { Pointer, Scene, SceneContext };
