import { describe, expect, test } from "bun:test";
import { pointsAlong, strokesOf } from "./glyphs.animation";
import { GLYPHS } from "./glyphs.const";
import { NAME, TITLE } from "./lettering.const";

const box = { text: NAME, x: 0, y: 0.5, width: 2, height: 0.2 };

describe("strokesOf", () => {
	test("has a letter for everything it must write", () => {
		for (const letter of NAME + TITLE) expect(GLYPHS[letter]).toBeDefined();
	});
	test("stays inside the box", () => {
		for (const run of strokesOf(box).runs) {
			for (const [x, y] of run) {
				expect(Math.abs(x)).toBeLessThanOrEqual(1.0001);
				expect(y).toBeGreaterThanOrEqual(0.3999);
				expect(y).toBeLessThanOrEqual(0.6001);
			}
		}
	});
	test("marks each corner once", () => {
		const { stars } = strokesOf({ ...box, text: "N" });
		expect(stars).toHaveLength(4);
	});
	test("skips letters it does not have", () => {
		expect(strokesOf({ ...box, text: "?" }).runs).toHaveLength(0);
	});
});

describe("pointsAlong", () => {
	test("spaces particles by length", () => {
		const points = pointsAlong(
			[
				[
					[0, 0],
					[3, 0],
				],
				[
					[0, 1],
					[1, 1],
				],
			],
			4,
		);
		expect([points[0], points[3], points[6], points[9]]).toEqual([
			0.5, 1.5, 2.5, 0.5,
		]);
		expect(points[10]).toBe(1);
	});
	test("places none without strokes", () => {
		expect(pointsAlong([], 5)).toHaveLength(0);
	});
});
