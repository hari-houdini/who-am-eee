import { MARK_EDGE } from "../../shared/const/mark.const";
import type { HomeFrame } from "./home-button.types";

/**
 * Wake, the Home button's mark: hairlines that trail from the right and gather
 * to a point of light on the left, drawn tighter when reached for. Colours add
 * as light.
 *
 * @param ctx - Context scaled to CSS pixels.
 * @param frame - What to draw.
 */
function drawWake(ctx: CanvasRenderingContext2D, frame: HomeFrame): void {
	const { width, height, time, pull, tints } = frame;
	const hues = [tints.cool, tints.light, tints.rose, tints.gold];
	const strands = 13;
	ctx.clearRect(0, 0, width, height);
	ctx.save();
	ctx.globalCompositeOperation = "lighter";
	ctx.lineCap = "round";
	ctx.lineWidth = 0.65;
	ctx.globalAlpha = 0.75;
	for (let i = 0; i < strands; i++) {
		const k = i / (strands - 1);
		const stroke = ctx.createLinearGradient(MARK_EDGE, 0, width, 0);
		stroke.addColorStop(0, tints.light);
		stroke.addColorStop(0.4, hues[Math.floor(k * 3.99)] as string);
		stroke.addColorStop(1, "transparent");
		ctx.strokeStyle = stroke;
		ctx.beginPath();
		for (let step = 0; step <= 36; step++) {
			const u = step / 36;
			const x = MARK_EDGE + 2 + u * (width - MARK_EDGE * 2 - 2);
			const y =
				height / 2 +
				(k - 0.5) * height * (0.68 - 0.24 * pull) * u ** 0.8 +
				2.1 * u * Math.sin(u * 6 + time * 2.6 + k * 3.2);
			if (step) ctx.lineTo(x, y);
			else ctx.moveTo(x, y);
		}
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
	ctx.fillStyle = tints.light;
	ctx.beginPath();
	ctx.arc(MARK_EDGE + 2, height / 2, 1.1 + pull, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

export { drawWake };
