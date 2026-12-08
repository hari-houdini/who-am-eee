/**
 * Which spaces the cube prepares and draws on a given frame, and when the cube
 * itself is worth tracing. Plain decisions: no graphics, so testable anywhere.
 */

/** Frames between steps of preparing the spaces, so the loading screen moves. */
const WARM_EVERY = 4;

/** Frames between redraws of pictures that a resize emptied out of sight. */
const REFILL_EVERY = 20;

/** The four side faces. */
const FACES = [0, 1, 2, 3] as const;

/** One space to draw this frame. */
type Drawing = {
	/** Which face's. */
	face: number;
	/** How many frames' worth of time it moves on. */
	pace: 1 | 2;
	/** Whether the visitor's pointer is felt there. */
	led: boolean;
};

/** What the choice of spaces to draw rests on. */
type Sight = {
	/** The face ahead. */
	front: number;
	/** The faces in view; none from inside a space. */
	seen: readonly number[];
	/** Whether the eye is on the move. */
	moving: boolean;
	/** Frames so far. */
	count: number;
	/** Whether a face has no picture to show. */
	empty: (face: number) => boolean;
};

/**
 * @param front - The face ahead, prepared before the others.
 * @param warmed - Faces already built and drawn once.
 * @returns The next to prepare, or `undefined` once all four are.
 */
function coldFace(
	front: number,
	warmed: ReadonlySet<number>,
): number | undefined {
	return [front, ...FACES].find((face) => !warmed.has(face));
}

/**
 * @param count - Frames so far.
 * @returns Whether this frame is one to prepare a space on.
 */
function mayWarm(count: number): boolean {
	return count % WARM_EVERY === 0;
}

/**
 * The space ahead moves every frame. One seen aslant moves every other frame
 * while the eye rests. One that a resize emptied is redrawn in its turn.
 *
 * @param sight - What is in view.
 * @returns The spaces to draw, in order.
 */
function drawingsFor({ front, seen, moving, count, empty }: Sight): Drawing[] {
	const drawings: Drawing[] = [{ face: front, pace: 1, led: true }];
	for (const face of seen) {
		if (face === front) continue;
		if (moving || empty(face) || (count + face) % 2 === 0) {
			drawings.push({ face, pace: 2, led: false });
		}
	}
	if (count % REFILL_EVERY === 0) {
		const left = FACES.find(
			(face) => empty(face) && !drawings.some((d) => d.face === face),
		);
		if (left !== undefined) {
			drawings.push({ face: left, pace: 1, led: false });
		}
	}
	return drawings;
}

/**
 * Behind the loading screen nothing is seen, and tracing the cube every frame
 * would starve that screen. The first frame is traced, then one more once every
 * space is in it.
 *
 * @param veiled - Whether the loading screen is up.
 * @param count - Frames so far, this one included.
 * @param allWarm - Whether every space has been drawn.
 * @param traced - Whether the frame with every space in it has been traced.
 * @returns `trace` for an ordinary frame, `last` for that one, else `skip`.
 */
function traceFor(
	veiled: boolean,
	count: number,
	allWarm: boolean,
	traced: boolean,
): "trace" | "last" | "skip" {
	if (!veiled || count <= 1) return "trace";
	return traced || !allWarm ? "skip" : "last";
}

export type { Drawing, Sight };
export { coldFace, drawingsFor, mayWarm, traceFor };
