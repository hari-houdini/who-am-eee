import { describe, expect, test } from "bun:test";
import { drawWake } from "./home-button.mark.animation";

/** A context that only remembers where it was asked to go. */
function recorder(): {
	ctx: CanvasRenderingContext2D;
	points: [number, number][];
} {
	const points: [number, number][] = [];
	const gradient = { addColorStop: () => {} };
	const ctx = new Proxy(
		{},
		{
			get: (_target, key) => (x: number, y: number) => {
				if (key === "lineTo" || key === "moveTo" || key === "arc") {
					points.push([x, y]);
				}
				return gradient;
			},
			set: () => true,
		},
	) as CanvasRenderingContext2D;
	return { ctx, points };
}

describe("drawWake", () => {
	test("stays within its canvas, waiting and reached for", () => {
		const tints = { light: "#fff", cool: "#0ff", rose: "#f0f", gold: "#fa0" };
		for (const pull of [0, 1]) {
			for (let time = 0; time < 12; time += 0.37) {
				const { ctx, points } = recorder();
				drawWake(ctx, { width: 56, height: 32, time, pull, tints });
				expect(points.length).toBeGreaterThan(0);
				const across = points.map(([x]) => x);
				const down = points.map(([, y]) => y);
				expect(Math.min(...across)).toBeGreaterThanOrEqual(0);
				expect(Math.max(...across)).toBeLessThanOrEqual(56);
				expect(Math.min(...down)).toBeGreaterThanOrEqual(0);
				expect(Math.max(...down)).toBeLessThanOrEqual(32);
			}
		}
	});
});
