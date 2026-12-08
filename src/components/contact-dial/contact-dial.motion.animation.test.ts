import { describe, expect, test } from "bun:test";
import {
	bearing,
	partAt,
	seatFor,
	settle,
	shortest,
	spinToward,
} from "./contact-dial.motion.animation";

describe("settle", () => {
	test("runs from 0 to 1 and no further", () => {
		expect(settle(-1)).toBe(0);
		expect(settle(0.5)).toBeGreaterThan(0.5);
		expect(settle(2)).toBe(1);
	});
});

describe("partAt", () => {
	test("waits for its start and ends at rest", () => {
		expect(partAt(0.2, 0.3, 0.5)).toBe(0);
		expect(partAt(1, 0.3, 0.5)).toBe(1);
	});
});

describe("seatFor", () => {
	test("keeps every link on one circle when the plate is flat", () => {
		for (let index = 0; index < 5; index++) {
			const seat = seatFor(index, 33, 0, 0.7);
			expect(Math.hypot(seat.x, seat.y)).toBeCloseTo(0.7);
		}
	});
	test("puts a link lowest at its own turn, and flattens with the lean", () => {
		const seat = seatFor(2, -144, 60, 0.8);
		expect(seat.x).toBeCloseTo(0);
		expect(seat.y).toBeCloseTo(0.4);
	});
});

describe("spinToward", () => {
	test("settles the same however the time is cut up", () => {
		const once = spinToward(100, 6, 0.4);
		const twice = spinToward(spinToward(100, 6, 0.2), 6, 0.2);
		expect(twice).toBeCloseTo(once);
		expect(once).toBeLessThan(100);
		expect(once).toBeGreaterThan(6);
	});
});

describe("bearing", () => {
	test("runs anticlockwise from the right", () => {
		expect(bearing(1, 0)).toBeCloseTo(0);
		expect(bearing(0, -1)).toBeCloseTo(90);
		expect(bearing(0, 1)).toBeCloseTo(-90);
	});
});

describe("shortest", () => {
	test("never goes the long way round", () => {
		expect(shortest(350)).toBe(-10);
		expect(shortest(-350)).toBe(10);
		expect(shortest(20)).toBe(20);
	});
});
