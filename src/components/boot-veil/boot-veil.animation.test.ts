import { describe, expect, test } from "bun:test";
import { creep, landing, sample } from "./boot-veil.animation";
import { CEILING, LANDING_SECONDS } from "./boot-veil.const";

describe("creep", () => {
	test("starts from rest and never reaches the ceiling", () => {
		expect(creep(0)).toEqual({ at: 0, speed: 0 });
		expect(creep(60).at).toBeLessThan(CEILING);
		expect(creep(-1).at).toBe(0);
	});
});

describe("landing", () => {
	for (const elapsed of [0, 0.4, 1.5, 3, 9, 20]) {
		test(`from ${elapsed} s keeps its speed, never goes back and rests at 1`, () => {
			const from = creep(elapsed);
			const last = landing(from, elapsed);
			const points = sample(last.seconds, last.at);
			expect(points[0]).toBeCloseTo(from.at);
			expect(points.at(-1)).toBeCloseTo(1);
			expect((last.at(0.001) - last.at(0)) / 0.001).toBeCloseTo(from.speed, 1);
			for (let i = 1; i < points.length; i++) {
				expect(points[i] ?? 0).toBeGreaterThanOrEqual(
					(points[i - 1] ?? 0) - 1e-9,
				);
				expect(points[i] ?? 0).toBeLessThanOrEqual(1 + 1e-9);
			}
			expect(last.seconds).toBeLessThanOrEqual(LANDING_SECONDS.max);
		});
	}
});

describe("sample", () => {
	test("includes both ends", () => {
		expect(sample(0, (t) => t)).toEqual([0, 0]);
		expect(sample(1, (t) => t).at(-1)).toBe(1);
	});
});
