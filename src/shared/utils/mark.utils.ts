import { MARK, MARK_EDGE } from "../const/mark.const";
import type { Tints } from "../types/mark.types";

/**
 * @param u - Place along a mark, 0 to 1.
 * @returns How freely it may move there: nothing at the ends, all in the middle.
 */
function envelope(u: number): number {
	return Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 2;
}

/**
 * Eases a value toward another, the same whatever the frame rate.
 *
 * @param value - Where it is.
 * @param target - Where it is going.
 * @param dt - Seconds elapsed.
 * @returns Where it has got to, snapped once there is no difference to see.
 */
function approach(value: number, target: number, dt: number): number {
	const next = value + (target - value) * (1 - Math.exp(-dt * 4.5));
	return Math.abs(target - next) < 0.003 ? target : next;
}

/**
 * Strokes a curve from one end of a mark to the other.
 *
 * @param ctx - Where to draw.
 * @param width - Width of the mark.
 * @param rise - Height of the curve at a place from 0 to 1.
 */
function trace(
	ctx: CanvasRenderingContext2D,
	width: number,
	rise: (u: number) => number,
): void {
	ctx.beginPath();
	for (let i = 0; i <= 48; i++) {
		const u = i / 48;
		const x = MARK_EDGE + u * (width - MARK_EDGE * 2);
		if (i) ctx.lineTo(x, rise(u));
		else ctx.moveTo(x, rise(u));
	}
	ctx.stroke();
}

/**
 * Sizes a mark's canvas for the screen's pixel density.
 *
 * @param canvas - The mark.
 */
function prepareMark(canvas: HTMLCanvasElement): void {
	const scale = Math.min(3, window.devicePixelRatio || 1);
	canvas.width = MARK.width * scale;
	canvas.height = MARK.height * scale;
	canvas.getContext("2d")?.scale(scale, scale);
}

/**
 * @param element - Any element that inherits the page's tokens.
 * @returns The light the marks are made of, shared with the loading screen.
 */
function readTints(element: Element): Tints {
	const token = getComputedStyle(element);
	const tint = (name: string) => `rgb(${token.getPropertyValue(name).trim()})`;
	return {
		light: token.getPropertyValue("--loud").trim(),
		cool: tint("--boot-cyan"),
		rose: tint("--boot-rose"),
		gold: tint("--boot-gold"),
	};
}

/**
 * A frame loop that sleeps when there is nothing left to move.
 *
 * @param frame - Draws one frame from the seconds elapsed, nothing for the
 * first after waking, and the frame time in ms; returns whether another is
 * wanted.
 * @param longest - Most seconds one frame is told have passed, so that nothing
 * jumps after a stall.
 * @returns Controls: `run` wakes it, `halt` stops it at once.
 */
function createLoop(
	frame: (dt: number, now: number) => boolean,
	longest = 0.05,
): {
	run(): void;
	halt(): void;
} {
	let id = 0;
	let last = 0;
	const step = (now: number): void => {
		const dt = last ? Math.min(longest, Math.max(0, now - last) / 1000) : 0;
		last = now;
		id = frame(dt, now) ? requestAnimationFrame(step) : 0;
	};
	return {
		run() {
			if (id) return;
			last = 0;
			id = requestAnimationFrame(step);
		},
		halt() {
			if (id) cancelAnimationFrame(id);
			id = 0;
		},
	};
}

export { approach, createLoop, envelope, prepareMark, readTints, trace };
