import { describe, expect, test } from "bun:test";
import { drawSilk } from "./soundscape.mark.animation";

/** A context that only remembers the heights it was asked to go to. */
function recorder(): { ctx: CanvasRenderingContext2D; heights: number[] } {
	const heights: number[] = [];
	const ctx = new Proxy(
		{},
		{
			get: (_target, key) => (_x: number, y: number) => {
				if (key === "lineTo" || key === "moveTo") heights.push(y);
			},
			set: () => true,
		},
	) as CanvasRenderingContext2D;
	return { ctx, heights };
}

const frame = {
	width: 56,
	height: 32,
	time: 3.7,
	tints: { light: "#fff", cool: "#0ff", rose: "#f0f", gold: "#fa0" },
};

describe("drawSilk", () => {
	test("lies flat when silent", () => {
		const { ctx, heights } = recorder();
		drawSilk(ctx, { ...frame, life: 0 });
		expect(new Set(heights)).toEqual(new Set([16]));
	});

	test("stays within its canvas when alive", () => {
		const { ctx, heights } = recorder();
		drawSilk(ctx, { ...frame, life: 1 });
		expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
		expect(Math.max(...heights)).toBeLessThanOrEqual(32);
		expect(new Set(heights).size).toBeGreaterThan(10);
	});
});
