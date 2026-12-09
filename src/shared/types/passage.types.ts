/**
 * Where the visitor's eye stands relative to a face, which is where the space's
 * own camera is put. Distances are in half-widths of the cube.
 *
 * @remarks With `right`, `up`, `back`, `yaw` and `pitch` all zero the space is
 * seen from its own resting viewpoint, which is where the flight ends.
 */
type WorldView = {
	/** Eye to the right of the face's middle. */
	right: number;
	/** Eye above it. */
	up: number;
	/** Eye short of the face; zero or less once through. */
	short: number;
	/** Eye behind the point where the flight ends. */
	back: number;
	/** Turn of the eye from looking square into the face, in radians. */
	yaw: number;
	/** Tilt of the eye, positive upward, in radians. */
	pitch: number;
	/** Focal length of the lens shared with the cube. */
	lens: number;
	/** Zoom that keeps the cube clear on small screens. */
	fit: number;
};

/**
 * A box on the screen, in parts of its width and height from the bottom left
 * corner.
 */
type Pane = {
	/** Left edge. */
	x: number;
	/** Bottom edge. */
	y: number;
	/** Width. */
	w: number;
	/** Height. */
	h: number;
};

/** What the visitor is doing to the space behind a face during one frame. */
type WorldInput = {
	/** Cursor in NDC x, -1 to 1. */
	x: number;
	/** Cursor in NDC y, -1 to 1. */
	y: number;
	/** Whether a real cursor is over the space. */
	active: boolean;
	/** Whether the visitor is holding, which the light-speed space answers. */
	held: boolean;
	/** Whether motion is stopped. */
	frozen: boolean;
	/** How the space is being looked into. */
	view: WorldView;
	/** The only part of the screen it will be seen in; all of it if absent. */
	pane?: Pane | undefined;
};

/**
 * The four spaces, alive inside the cube's own graphics context.
 *
 * @remarks Faces are numbered 0 front, 1 right, 2 back, 3 left. Every call
 * leaves the context in its default state, so the caller must bind its own.
 */
type Worlds = {
	/**
	 * Sizes what each space is drawn into.
	 *
	 * @param width - Pixel width.
	 * @param height - Pixel height.
	 */
	resize: (width: number, height: number) => void;
	/**
	 * Builds a space and compiles its shaders in the background.
	 *
	 * @param face - Which face's space.
	 * @returns Whether it can now be drawn without freezing the page.
	 */
	prepare: (face: number) => boolean;
	/**
	 * Moves one space on and draws it, building it first if need be.
	 *
	 * @param face - Which face's space.
	 * @param dt - Seconds elapsed.
	 * @param input - What the visitor is doing.
	 */
	draw: (face: number, dt: number, input: WorldInput) => void;
	/**
	 * @param face - Which face's space.
	 * @returns Its last picture, or `null` before it has one.
	 */
	texture: (face: number) => WebGLTexture | null;
	/**
	 * @param face - Which face's space.
	 * @param pane - Part of the screen to be seen; all of it if absent.
	 * @returns Whether its last picture has all of that part.
	 */
	holds: (face: number, pane?: Pane) => boolean;
	/** Frees every space. */
	dispose: () => void;
};

/** Makes the {@link Worlds} for a context; handed to the cube by the page. */
type WorldsFactory = (
	canvas: HTMLCanvasElement,
	gl: WebGL2RenderingContext,
) => Worlds;

export type { Pane, WorldInput, Worlds, WorldsFactory, WorldView };
