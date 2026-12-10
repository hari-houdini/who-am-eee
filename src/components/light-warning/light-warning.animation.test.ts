import { describe, expect, test } from "bun:test";
import { depart, remaining, settle } from "./light-warning.animation";

describe("settle", () => {
	test("0 before, 1 after, rising in between", () => {
		expect(settle(-5, 100)).toBe(0);
		expect(settle(0, 100)).toBe(0);
		expect(settle(100, 100)).toBe(1);
		expect(settle(500, 100)).toBe(1);
		let last = 0;
		for (let ms = 5; ms < 100; ms += 5) {
			const value = settle(ms, 100);
			expect(value).toBeGreaterThan(last);
			expect(value).toBeLessThan(1);
			last = value;
		}
	});

	test("already moving from its first frame", () => {
		expect(settle(10, 100)).toBeGreaterThan(0.3);
	});
});

describe("depart", () => {
	test("0 before, 1 after, gentle at first", () => {
		expect(depart(-1, 100)).toBe(0);
		expect(depart(0, 100)).toBe(0);
		expect(depart(100, 100)).toBe(1);
		expect(depart(200, 100)).toBe(1);
		expect(depart(50, 100)).toBeCloseTo(0.5);
		expect(depart(10, 100)).toBeLessThan(0.05);
	});
});

describe("remaining", () => {
	test("counts down from 1 to 0 and stays within", () => {
		expect(remaining(0, 1000)).toBe(1);
		expect(remaining(250, 1000)).toBeCloseTo(0.75);
		expect(remaining(1000, 1000)).toBe(0);
		expect(remaining(5000, 1000)).toBe(0);
		expect(remaining(-10, 1000)).toBe(1);
	});

	test("no time to hold is none left", () => {
		expect(remaining(0, 0)).toBe(0);
	});
});
