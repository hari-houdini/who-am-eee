import { describe, expect, test } from "bun:test";
import {
	coldFace,
	drawingsFor,
	mayWarm,
	type Sight,
	traceFor,
} from "./base.schedule.animation";

/**
 * @param over - What differs from a resting view of faces 0 and 1.
 * @returns The faces drawn.
 */
function faces(over: Partial<Sight> = {}): number[] {
	return drawingsFor({
		front: 0,
		seen: [0, 1],
		moving: false,
		count: 1,
		empty: () => false,
		...over,
	}).map((drawing) => drawing.face);
}

describe("coldFace", () => {
	test("prepares the face ahead first, then the rest in order", () => {
		expect(coldFace(2, new Set())).toBe(2);
		expect(coldFace(2, new Set([2]))).toBe(0);
		expect(coldFace(2, new Set([2, 0, 1]))).toBe(3);
	});

	test("has none left once all four are done", () => {
		expect(coldFace(2, new Set([0, 1, 2, 3]))).toBeUndefined();
	});
});

describe("mayWarm", () => {
	test("is every fourth frame", () => {
		expect([1, 2, 3, 4, 8].map(mayWarm)).toEqual([
			false,
			false,
			false,
			true,
			true,
		]);
	});
});

describe("drawingsFor", () => {
	test("leads the face ahead and moves a side face two frames at once", () => {
		expect(
			drawingsFor({
				front: 0,
				seen: [0, 1],
				moving: true,
				count: 1,
				empty: () => false,
			}),
		).toEqual([
			{ face: 0, pace: 1, led: true },
			{ face: 1, pace: 2, led: false },
		]);
	});

	test("draws a resting side face every other frame", () => {
		expect(faces({ count: 1 })).toEqual([0, 1]);
		expect(faces({ count: 2 })).toEqual([0]);
	});

	test("draws a side face with no picture at once", () => {
		expect(faces({ count: 2, empty: (face) => face === 1 })).toEqual([0, 1]);
	});

	test("refills one emptied face out of sight every twentieth frame", () => {
		const empty = (face: number): boolean => face > 1;
		expect(faces({ count: 40, empty })).toEqual([0, 2]);
		expect(faces({ count: 41, empty })).toEqual([0, 1]);
	});

	test("does not refill a face it is already drawing", () => {
		expect(faces({ count: 20, empty: (face) => face === 0 })).toEqual([0]);
	});
});

describe("traceFor", () => {
	test("traces every frame once the loading screen is gone", () => {
		expect(traceFor(false, 99, false, false)).toBe("trace");
	});

	test("behind it, traces the first frame and one with every space", () => {
		expect(traceFor(true, 1, false, false)).toBe("trace");
		expect(traceFor(true, 2, false, false)).toBe("skip");
		expect(traceFor(true, 20, true, false)).toBe("last");
		expect(traceFor(true, 21, true, true)).toBe("skip");
	});
});
