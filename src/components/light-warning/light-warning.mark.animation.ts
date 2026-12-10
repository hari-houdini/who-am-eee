import type { NoteFrame } from "./light-warning.types";

/**
 * Sets a context up for hairlines that add as light, and clears it.
 *
 * @param ctx - Context scaled to CSS pixels.
 * @param frame - Its size.
 */
function begin(ctx: CanvasRenderingContext2D, frame: NoteFrame): void {
	ctx.clearRect(0, 0, frame.width, frame.height);
	ctx.save();
	ctx.globalCompositeOperation = "lighter";
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	ctx.lineWidth = 0.75;
}

/**
 * Umbra, the note's mark: a dark round, known only by the crescent of light round its edge.
 *
 * @param ctx - Context scaled to CSS pixels.
 * @param frame - What to draw.
 */
function drawUmbra(ctx: CanvasRenderingContext2D, frame: NoteFrame): void {
	const { width, height, time, pull, tints } = frame;
	const cx = width / 2;
	const cy = height / 2;
	const turn = time * 0.25;
	begin(ctx, frame);
	const hues = [tints.light, tints.gold, tints.rose, tints.cool];
	for (const [i, hue] of hues.entries()) {
		const radius = 8.5 + i * 1.3 + pull * 0.6;
		ctx.globalAlpha = 0.85 - i * 0.18;
		ctx.strokeStyle = hue;
		ctx.beginPath();
		ctx.arc(cx, cy, radius, turn - 1.1 + i * 0.12, turn + 1.1 - i * 0.12);
		ctx.stroke();
	}
	ctx.globalAlpha = 0.25;
	ctx.strokeStyle = tints.cool;
	ctx.beginPath();
	ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
	ctx.stroke();
	ctx.restore();
}

export { drawUmbra };
