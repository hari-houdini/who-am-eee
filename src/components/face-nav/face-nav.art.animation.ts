import { createRandom } from "../../shared/utils/math.utils";
import type { FaceFrame, FaceId } from "./face-nav.types";

/** A full turn. */
const TAU = Math.PI * 2;

/** Fixed places for the streaks and slivers, so every visit looks the same. */
const SCATTER = (() => {
	const random = createRandom(7);
	return Array.from({ length: 34 }, () => [random(), random(), random()]);
})();

/** Fills the picture with a glow about a point. */
function glow(
	ctx: CanvasRenderingContext2D,
	frame: FaceFrame,
	x: number,
	y: number,
	radius: number,
	tint: string,
): void {
	const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
	fill.addColorStop(0, tint);
	fill.addColorStop(1, "transparent");
	ctx.fillStyle = fill;
	ctx.fillRect(0, 0, frame.width, frame.height);
}

/** Strokes one straight line. */
function ray(
	ctx: CanvasRenderingContext2D,
	x0: number,
	y0: number,
	x1: number,
	y1: number,
): void {
	ctx.beginPath();
	ctx.moveTo(x0, y0);
	ctx.lineTo(x1, y1);
	ctx.stroke();
}

/** The Gate: a slit door of light in a lattice of diamonds, slivers going by. */
function blades(ctx: CanvasRenderingContext2D, frame: FaceFrame): void {
	const { width, height, time, pull, tints } = frame;
	const cx = width / 2;
	const cy = height / 2;
	const size = Math.min(width, height);
	ctx.lineWidth = 0.4;
	ctx.strokeStyle = tints.main;
	const cell = size / 5;
	for (let row = -1; row * cell <= height + cell; row++) {
		for (let col = -1; col * cell <= width + cell; col++) {
			const x = col * cell + (row % 2 ? cell / 2 : 0);
			const y = row * cell;
			ctx.globalAlpha = 0.3;
			ctx.beginPath();
			ctx.moveTo(x, y - cell * 0.42);
			ctx.lineTo(x + cell * 0.42, y);
			ctx.lineTo(x, y + cell * 0.42);
			ctx.lineTo(x - cell * 0.42, y);
			ctx.closePath();
			ctx.stroke();
		}
	}
	ctx.globalAlpha = 0.75;
	glow(ctx, frame, cx, cy, size * 0.5, tints.main);
	ctx.lineWidth = 0.9;
	for (const [i, [a = 0, b = 0, c = 0]] of SCATTER.slice(0, 14).entries()) {
		// Slivers pass outward from the door, as in the flight.
		const out = (a + time * (0.1 + 0.12 * pull)) % 1;
		const side = i % 2 ? 1 : -1;
		const x = cx + side * (size * 0.08 + out * out * width * 0.55);
		const half = height * (0.04 + 0.2 * out) * (0.5 + c);
		const y = cy + (b - 0.5) * height * 0.5 * out;
		ctx.globalAlpha = out;
		ctx.strokeStyle = i % 3 ? tints.main : tints.spark;
		ray(ctx, x, y - half, x, y + half);
	}
	const door = size * (0.09 + 0.05 * pull);
	ctx.globalAlpha = 1;
	ctx.fillStyle = tints.light;
	ctx.fillRect(cx - door / 2, cy - height * 0.27, door, height * 0.54);
}

/** Eclipse: a black hole in its amber disk, ringed by the pull of its gravity. */
function infall(ctx: CanvasRenderingContext2D, frame: FaceFrame): void {
	const { width, height, time, pull, tints } = frame;
	const cx = width / 2;
	const cy = height / 2;
	const size = Math.min(width, height);
	const tilt = -0.18;
	ctx.lineWidth = 0.4;
	ctx.strokeStyle = tints.main;
	for (let i = 0; i < 7; i++) {
		// Rings drawn in toward the hole.
		const out = 1 - ((i / 7 + time * 0.07) % 1);
		ctx.globalAlpha = 0.45 * Math.sin(Math.PI * out);
		ctx.beginPath();
		ctx.arc(cx, cy, size * (0.18 + 0.62 * out), 0, TAU);
		ctx.stroke();
	}
	ctx.globalAlpha = 0.65;
	glow(ctx, frame, cx, cy, size * 0.48, tints.main);
	const disk = (from: number, to: number): void => {
		for (let i = 0; i < 6; i++) {
			const reach = size * (0.24 + i * 0.045 + 0.02 * pull);
			ctx.globalAlpha = 0.95 - i * 0.12;
			ctx.strokeStyle = i < 2 ? tints.light : i < 4 ? tints.spark : tints.main;
			ctx.lineWidth = 0.8;
			ctx.beginPath();
			ctx.ellipse(cx, cy, reach, reach * 0.17, tilt, from, to);
			ctx.stroke();
		}
	};
	const hole = size * 0.17;
	disk(Math.PI, TAU);
	ctx.globalCompositeOperation = "source-over";
	ctx.globalAlpha = 1;
	ctx.fillStyle = "#000";
	ctx.beginPath();
	ctx.arc(cx, cy, hole, 0, TAU);
	ctx.fill();
	ctx.globalCompositeOperation = "lighter";
	// Light from behind, bent over the top and under the bottom.
	for (let i = 0; i < 3; i++) {
		ctx.globalAlpha = 0.9 - i * 0.25;
		ctx.strokeStyle = i ? tints.spark : tints.light;
		ctx.lineWidth = 1.1 - i * 0.3;
		ctx.beginPath();
		ctx.arc(cx, cy, hole * (1.12 + i * 0.16), Math.PI + 0.12, TAU - 0.5);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(cx, cy, hole * (1.08 + i * 0.12), 0.5, Math.PI - 0.5);
		ctx.stroke();
	}
	disk(0, Math.PI);
	ctx.globalAlpha = 0.8;
	const bright = time * (0.9 + pull);
	glow(
		ctx,
		frame,
		cx + Math.cos(bright) * size * 0.32,
		cy + Math.abs(Math.sin(bright)) * size * 0.05,
		size * 0.14,
		tints.spark,
	);
}

/** Prism: a glass blade wrung through its turns, over waves of foil. */
function shards(ctx: CanvasRenderingContext2D, frame: FaceFrame): void {
	const { width, height, time, pull, tints } = frame;
	const cx = width / 2;
	const size = Math.min(width, height);
	ctx.lineWidth = 0.4;
	ctx.strokeStyle = tints.main;
	ctx.globalAlpha = 0.28;
	for (let i = 0; i * 4.5 <= height + 6; i++) {
		ctx.beginPath();
		for (let x = 0; x <= width + 3; x += 3) {
			const y =
				i * 4.5 +
				2.4 * Math.sin(x * 0.16 + i * 0.5 + time * 0.8) +
				1.4 * Math.sin(x * 0.07 - i * 0.3);
			if (x) ctx.lineTo(x, y);
			else ctx.moveTo(x, y);
		}
		ctx.stroke();
	}
	ctx.globalAlpha = 0.55;
	glow(ctx, frame, cx, height / 2, size * 0.48, tints.main);
	const rows = 22;
	const row = (i: number): [number, number] => {
		const t = i / rows;
		const turned = (t - 0.5) * Math.PI * 2.6 + time * (0.7 + 0.8 * pull);
		return [
			height * (0.12 + 0.76 * t),
			size * 0.25 * Math.cos(turned) * (0.45 + 0.55 * Math.sin(Math.PI * t)),
		];
	};
	for (let i = 0; i < rows; i++) {
		const [y0, w0] = row(i);
		const [y1, w1] = row(i + 1);
		ctx.beginPath();
		ctx.moveTo(cx - w0, y0);
		ctx.lineTo(cx + w0, y0);
		ctx.lineTo(cx + w1, y1);
		ctx.lineTo(cx - w1, y1);
		ctx.closePath();
		ctx.globalAlpha = 0.18 + 0.4 * (Math.abs(w0) / (size * 0.25));
		ctx.fillStyle = i % 5 === 0 ? tints.spark : tints.main;
		ctx.fill();
		ctx.globalAlpha = 0.9;
		ctx.strokeStyle = i % 4 ? tints.light : tints.spark;
		ctx.lineWidth = 0.5;
		ray(ctx, cx - w0, y0, cx - w1, y1);
		ray(ctx, cx + w0, y0, cx + w1, y1);
	}
}

/** Lightspeed: streaks pouring from a point ahead, blue ahead and red behind. */
function nebula(ctx: CanvasRenderingContext2D, frame: FaceFrame): void {
	const { width, height, time, pull, tints } = frame;
	const ahead: [number, number] = [width * 0.62, height * 0.4];
	const size = Math.min(width, height);
	const reach = Math.hypot(width, height) * 0.8;
	ctx.globalAlpha = 0.6;
	glow(ctx, frame, ahead[0], ahead[1], size * 0.55, tints.main);
	ctx.globalAlpha = 0.4;
	glow(ctx, frame, width * 0.2, height * 0.8, size * 0.6, tints.spark);
	for (const [a = 0, b = 0, c = 0] of SCATTER) {
		const angle = a * TAU;
		const out = (b + time * (0.22 + 0.4 * pull) * (0.6 + c)) % 1;
		const near = out * out * reach;
		const far = near + out * size * (0.16 + 0.22 * pull);
		const dx = Math.cos(angle);
		const dy = Math.sin(angle);
		ctx.globalAlpha = Math.min(1, out * 1.6);
		// Toward the lower left is where one has been.
		ctx.strokeStyle = dy - dx > 0 ? tints.spark : tints.main;
		ctx.lineWidth = 0.4 + out;
		ray(
			ctx,
			ahead[0] + dx * near,
			ahead[1] + dy * near,
			ahead[0] + dx * far,
			ahead[1] + dy * far,
		);
	}
	ctx.globalAlpha = 1;
	glow(ctx, frame, ahead[0], ahead[1], size * 0.16, tints.light);
}

/** How each face is pictured. */
const ART = { blades, infall, shards, nebula } as const satisfies Record<
	FaceId,
	(ctx: CanvasRenderingContext2D, frame: FaceFrame) => void
>;

/**
 * Draws one frame of a face's picture, its light added over its dark.
 *
 * @param ctx - Context scaled to CSS pixels.
 * @param face - Which face.
 * @param frame - What to draw.
 */
function drawFace(
	ctx: CanvasRenderingContext2D,
	face: FaceId,
	frame: FaceFrame,
): void {
	ctx.save();
	ctx.fillStyle = frame.tints.deep;
	ctx.fillRect(0, 0, frame.width, frame.height);
	ctx.globalCompositeOperation = "lighter";
	ART[face](ctx, frame);
	ctx.restore();
}

export { drawFace };
