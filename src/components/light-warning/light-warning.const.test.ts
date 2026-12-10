import { describe, expect, test } from "bun:test";
import { NARROW_LIFT, TIMING } from "./light-warning.const";
import { UMBRA_SHADER } from "./light-warning.shader.const";

describe("UMBRA_SHADER", () => {
	test("is one whole fragment shader", () => {
		expect(UMBRA_SHADER.startsWith("#version 300 es")).toBe(true);
		expect(UMBRA_SHADER).toContain("void main()");
	});
});

describe("NARROW_LIFT", () => {
	test("lifts the sphere, but keeps it on screen", () => {
		expect(NARROW_LIFT).toBeGreaterThan(0);
		expect(NARROW_LIFT).toBeLessThan(0.5);
	});
});

describe("TIMING", () => {
	test("the sphere grows out of the dot before the words come up", () => {
		expect(TIMING.bloom).toBeLessThan(TIMING.copy);
		expect(TIMING.again).toBeGreaterThan(0);
	});

	test("long enough to read, and no change faster than a second", () => {
		expect(TIMING.hold).toBeGreaterThanOrEqual(6000);
		for (const ms of [TIMING.grow, TIMING.lift]) {
			expect(ms).toBeGreaterThanOrEqual(1000);
		}
	});
});
