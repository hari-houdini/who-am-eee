/**
 * Counts what each frame asks of the machine. The numbers come from the calls
 * the page makes, so they are the same on a fast computer and a slow one.
 */

/** What one stretch of frames cost, per frame. */
type FrameCost = {
	/** Frames the browser painted while counting. */
	frames: number;
	/** Animation callbacks run each frame. */
	callbacks: number;
	/** WebGL draw calls each frame. */
	draws: number;
	/** Millions of pixels shaded each frame by full-screen WebGL passes. */
	megapixels: number;
	/** Canvases redrawn through the 2D context each frame. */
	canvases: number;
	/** Median milliseconds between frames. */
	median: number;
	/** 95th percentile of milliseconds between frames. */
	p95: number;
};

/**
 * Runs in the page before any of its own code: wraps the animation and drawing
 * calls with counters and leaves `window.measureFrames(count)` behind.
 *
 * @remarks
 * Handed to the browser as source text, so it must not use anything outside
 * its own body.
 */
function installFrameProbe(): void {
	const tally = { callbacks: 0, draws: 0, pixels: 0, canvases: 0 };
	const raf = window.requestAnimationFrame.bind(window);
	window.requestAnimationFrame = (callback) =>
		raf((now) => {
			tally.callbacks++;
			callback(now);
		});
	const gl = WebGL2RenderingContext.prototype as unknown as Record<
		string,
		(...args: number[]) => void
	>;
	for (const name of [
		"drawArrays",
		"drawElements",
		"drawArraysInstanced",
		"drawElementsInstanced",
	]) {
		const draw = gl[name] as (...args: number[]) => void;
		gl[name] = function (
			this: WebGL2RenderingContext,
			...args: number[]
		): void {
			tally.draws++;
			// One bare triangle is a pass over the whole viewport.
			if (name === "drawArrays" && args[2] === 3) {
				const view = this.getParameter(this.VIEWPORT) as Int32Array;
				tally.pixels += (view[2] ?? 0) * (view[3] ?? 0);
			}
			draw.apply(this, args);
		};
	}
	const clear = CanvasRenderingContext2D.prototype.clearRect;
	CanvasRenderingContext2D.prototype.clearRect = function (...args) {
		tally.canvases++;
		clear.apply(this, args);
	};
	Object.assign(window, {
		measureFrames: (count: number) =>
			new Promise((resolve) => {
				const gaps: number[] = [];
				const start = { ...tally };
				let last = 0;
				const step = (now: number): void => {
					if (last) gaps.push(now - last);
					else Object.assign(start, tally);
					last = now;
					if (gaps.length < count) {
						raf(step);
						return;
					}
					gaps.sort((a, b) => a - b);
					const each = (key: keyof typeof tally): number =>
						(tally[key] - start[key]) / count;
					resolve({
						frames: count,
						callbacks: each("callbacks"),
						draws: each("draws"),
						megapixels: each("pixels") / 1e6,
						canvases: each("canvases"),
						median: gaps[Math.floor(count / 2)] ?? 0,
						p95: gaps[Math.floor(count * 0.95)] ?? 0,
					});
				};
				raf(step);
			}),
	});
}

export type { FrameCost };
export { installFrameProbe };
