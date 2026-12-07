import { describe, expect, test } from "bun:test";
import { createRandom, toWorld } from "./math.utils";

describe("createRandom", () => {
	test("repeats for the same seed and stays in range", () => {
		const a = createRandom(4);
		const b = createRandom(4);
		const first = a();
		expect(first).toBe(b());
		expect(first).toBeGreaterThanOrEqual(0);
		expect(first).toBeLessThan(1);
	});
});

describe("toWorld", () => {
	const rect = { left: 0, top: 0, width: 200, height: 100 };
	test("maps corners with y up and x scaled by aspect", () => {
		expect(toWorld(0, 0, rect)).toEqual([-2, 1]);
		expect(toWorld(200, 100, rect)).toEqual([2, -1]);
	});
	test("returns the origin for an empty box", () => {
		expect(toWorld(5, 5, { ...rect, width: 0 })).toEqual([0, 0]);
	});
});
