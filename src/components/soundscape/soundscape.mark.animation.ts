import type { MarkFrame } from "../../shared/types/mark.types";
import { envelope, trace } from "../../shared/utils/mark.utils";

/**
 * Silk, the mute button's mark: a ribbon of hairlines that twists over itself
 * while there is sound and closes into one line when there is none. Colours add
 * as light.
 *
 * @param ctx - Context scaled to CSS pixels.
 * @param frame - What to draw; `life` is 0 silent and at rest, 1 fully alive.
 */
function drawSilk(
	ctx: CanvasRenderingContext2D,
	frame: MarkFrame & { life: number },
): void {
	const { width, height, time, life, tints } = frame;
	const hues = [tints.cool, tints.light, tints.rose, tints.gold];
	const strands = 14;
	ctx.clearRect(0, 0, width, height);
	ctx.save();
	ctx.globalCompositeOperation = "lighter";
	ctx.lineCap = "round";
	ctx.lineWidth = 0.6;
	ctx.globalAlpha = 0.42;
	for (let i = 0; i < strands; i++) {
		const k = i / (strands - 1);
		ctx.strokeStyle = hues[Math.floor(k * 3.99)] as string;
		trace(
			ctx,
			width,
			(u) =>
				height / 2 +
				life *
					envelope(u) *
					height *
					(0.29 * Math.sin(u * 5.4 - time * 1.5 + k * 2.6) +
						0.13 * (k - 0.5) * Math.sin(u * 9 + time)),
		);
	}
	ctx.restore();
}

export { drawSilk };
