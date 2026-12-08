/** Fractions of full resolution to fall back through, finest first. */
const SCALES = [1, 0.85, 0.72, 0.6, 0.5] as const;

/** A frame longer than this many seconds, under about 38 a second, is slow. */
const SLOW_SECONDS = 0.026;

/** Slow frames, net of quick ones, before resolution is given up. */
const SLOW_FRAMES = 45;

/** Quick frames in a row before it is tried again. */
const QUICK_FRAMES = 600;

/**
 * Decides how finely to draw from how long frames are taking. A machine that
 * keeps up is never touched; one that does not draws fewer pixels until it
 * does, and gets them back when it can. Where fewer pixels make no frame
 * quicker, as on a display held to 30 a second, full resolution is restored
 * for good.
 *
 * @returns The `scale` to draw at, and `step`, which takes each frame's length
 * in seconds and says whether the scale has just changed.
 */
function createQuality() {
	let level = 0;
	let slow = 0;
	let quick = 0;
	/** Recent frames' length, smoothed. */
	let typical = 0;
	/** What it was when full resolution was last given up. */
	let atFull = 0;
	/** Set once resolution is known not to be what is slow. */
	let settled = false;
	/** How often each level has proved too much. */
	const failed: number[] = SCALES.map(() => 0);

	const move = (by: number): true => {
		level += by;
		slow = 0;
		quick = 0;
		return true;
	};

	return {
		get scale(): number {
			return SCALES[level] ?? 1;
		},
		step(seconds: number): boolean {
			if (settled) return false;
			typical += (seconds - typical) * (typical ? 0.1 : 1);
			if (seconds > SLOW_SECONDS) {
				slow++;
				quick = 0;
			} else {
				quick++;
				slow = Math.max(0, slow - 1);
			}
			if (slow >= SLOW_FRAMES && level < SCALES.length - 1) {
				if (level === 0) atFull = typical;
				failed[level] = (failed[level] ?? 0) + 1;
				return move(1);
			}
			// At the coarsest and no quicker for it: give the pixels back.
			if (slow >= SLOW_FRAMES && typical > atFull * 0.9) {
				settled = true;
				return move(-level);
			}
			// A level that has failed twice is not tried a third time.
			if (quick >= QUICK_FRAMES && level > 0 && (failed[level - 1] ?? 0) < 2) {
				return move(-1);
			}
			return false;
		},
	};
}

export { createQuality };
