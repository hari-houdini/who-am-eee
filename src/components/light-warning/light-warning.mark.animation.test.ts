import { describe, expect, test } from "bun:test";
import { drawUmbra } from "./light-warning.mark.animation";

/** A context that only remembers where it was asked to go. */
function recorder(): {
	ctx: CanvasRenderingContext2D;
	points: [number, number][];
} {
	const points: [number, number][] = [];
	const ctx = new Proxy(
		{},
		{
			get: (_target, key) => (x: number, y: number) => {
				if (key === "lineTo" || key === "moveTo" || key === "arc") {
					points.push([x, y]);
				}
			},
			set: () => true,
		},
	) as CanvasRenderingContext2D;
	return { ctx, points };
}

describe("drawUmbra", () => {
	test("stays within its canvas, at rest and reached for", () => {
		const tints = { light: "#fff", cool: "#0ff", rose: "#f0f", gold: "#fa0" };
		for (const pull of [0, 1]) {
			for (let time = 0; time < 12; time += 0.53) {
				const { ctx, points } = recorder();
				drawUmbra(ctx, { width: 56, height: 32, time, pull, tints });
				expect(points.length).toBeGreaterThan(0);
				for (const [x, y] of points) {
					expect(x).toBeGreaterThanOrEqual(0);
					expect(x).toBeLessThanOrEqual(56);
					expect(y).toBeGreaterThanOrEqual(0);
					expect(y).toBeLessThanOrEqual(32);
				}
			}
		}
	});
});
