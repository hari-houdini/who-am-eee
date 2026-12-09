/**
 * Paints the pearl of a card's foil once, as a small picture. Blending the two
 * gradients in CSS instead made the browser redo it for every card as the fan
 * moved: about three frames a second in Mobile Safari.
 */

/** The picture's size. The gradients are soft, so a small one is enough. */
const WIDTH = 360;

/** Its height, in the card's proportions. */
const HEIGHT = 504;

/** Which colour each band of the pearl takes, then it repeats. */
const BANDS = [0, 1, 2, 3, 4] as const;

/** Share of the gradient's line that one run of the bands covers. */
const PERIOD = 0.4;

/** Runs of the bands painted, enough to pass the far corner. */
const RUNS = 3;

/** The colours turned about the middle, under the bands. */
const SWIRL = [1, 2, 4, 3, 1] as const;

/** Pictures already painted or being painted, by their colours. */
const painted = new Map<string, Promise<string | null>>();

/**
 * @returns Where each band sits on a line {@link RUNS} periods long, and which
 * colour it is.
 */
function pearlStops(): { offset: number; colour: number }[] {
	const step = PERIOD / BANDS.length;
	const total = RUNS * BANDS.length;
	return Array.from({ length: total + 1 }, (_, i) => ({
		offset: (i * step) / (RUNS * PERIOD),
		colour: BANDS[i % BANDS.length] ?? 0,
	}));
}

/**
 * Lays the swirl, then the 115 degree bands over it with `overlay`, as the
 * style sheet once did.
 *
 * @param ctx - A canvas {@link WIDTH} by {@link HEIGHT}.
 * @param colours - The five pearl colours.
 */
function paintPearl(
	ctx: CanvasRenderingContext2D,
	colours: readonly string[],
): void {
	const colour = (i: number): string => colours[i] ?? "";
	const cx = WIDTH / 2;
	const cy = HEIGHT / 2;
	// Browsers without conic gradients keep the bands alone.
	if (typeof ctx.createConicGradient === "function") {
		// CSS counts from the top, a canvas from the right.
		const swirl = ctx.createConicGradient(((40 - 90) * Math.PI) / 180, cx, cy);
		for (const [i, name] of SWIRL.entries()) {
			swirl.addColorStop(i / (SWIRL.length - 1), colour(name));
		}
		ctx.fillStyle = swirl;
		ctx.fillRect(0, 0, WIDTH, HEIGHT);
		ctx.globalCompositeOperation = "overlay";
	}
	const angle = (115 * Math.PI) / 180;
	const dx = Math.sin(angle);
	const dy = -Math.cos(angle);
	// The length of a CSS gradient line across this box.
	const line = Math.abs(WIDTH * dx) + Math.abs(HEIGHT * dy);
	const x = cx - (dx * line) / 2;
	const y = cy - (dy * line) / 2;
	const reach = line * RUNS * PERIOD;
	const bands = ctx.createLinearGradient(x, y, x + dx * reach, y + dy * reach);
	for (const stop of pearlStops()) {
		bands.addColorStop(stop.offset, colour(stop.colour));
	}
	ctx.fillStyle = bands;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/**
 * @param colours - The five pearl colours, as the card's style computes them.
 * @param createCanvas - Makes the canvas to paint on.
 * @returns The picture's address, painted once for each set of colours, or
 * `null` where there is no 2D canvas or a colour is missing.
 */
function foilUrlFor(
	colours: readonly string[],
	createCanvas: () => HTMLCanvasElement = () =>
		document.createElement("canvas"),
): Promise<string | null> {
	if (colours.length < BANDS.length || colours.some((colour) => !colour)) {
		return Promise.resolve(null);
	}
	const key = colours.join();
	const known = painted.get(key);
	if (known) return known;
	const canvas = createCanvas();
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext("2d");
	if (!ctx) return Promise.resolve(null);
	paintPearl(ctx, colours);
	const made = new Promise<string | null>((resolve) => {
		canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null));
	});
	painted.set(key, made);
	return made;
}

export { foilUrlFor, pearlStops };
