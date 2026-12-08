import { describe, expect, test } from "bun:test";
import { REVEAL } from "../const/cards.const";
import { poseFor } from "./cards.utils";
import {
	cardProgress,
	easeInOutCubic,
	easeOutExpo,
	revealPose,
	revealRank,
	shapeProgress,
	unit,
} from "./reveal.utils";

describe("unit", () => {
	test("holds a number between 0 and 1", () => {
		expect(unit(-1)).toBe(0);
		expect(unit(0.3)).toBe(0.3);
		expect(unit(4)).toBe(1);
	});
});

describe("easing", () => {
	test("both start at 0 and end at 1", () => {
		expect(easeOutExpo(0)).toBeCloseTo(0, 2);
		expect(easeOutExpo(1)).toBe(1);
		expect(easeInOutCubic(0)).toBe(0);
		expect(easeInOutCubic(1)).toBe(1);
	});
	test("ease-out is quick early, ease-in-out is soft early", () => {
		expect(easeOutExpo(0.2)).toBeGreaterThan(0.7);
		expect(easeInOutCubic(0.2)).toBeLessThan(0.1);
		expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
	});
	test("shapeProgress picks the curve by direction", () => {
		expect(shapeProgress(0.2, true)).toBe(easeOutExpo(0.2));
		expect(shapeProgress(0.2, false)).toBe(easeInOutCubic(0.2));
	});
});

describe("revealRank", () => {
	test("centre goes outwards from the chosen card", () => {
		expect(revealRank(3, 3, 7, "centre")).toBe(0);
		expect(revealRank(1, 3, 7, "centre")).toBe(2);
		expect(revealRank(6, 0, 7, "centre")).toBe(6);
	});
	test("left and right go from one end", () => {
		expect(revealRank(0, 3, 7, "left")).toBe(0);
		expect(revealRank(0, 3, 7, "right")).toBe(6);
	});
});

describe("cardProgress", () => {
	test("the first card starts at once, the last starts late and ends with the run", () => {
		expect(cardProgress(0.1, 0, 6, 0.08)).toBeGreaterThan(0);
		expect(cardProgress(0.1, 6, 6, 0.08)).toBe(0);
		expect(cardProgress(1, 6, 6, 0.08)).toBe(1);
		expect(cardProgress(1, 0, 6, 0.08)).toBe(1);
	});
	test("nothing has started at 0", () => {
		for (let rank = 0; rank <= 6; rank++) {
			expect(cardProgress(0, rank, 6, 0.08)).toBe(0);
		}
	});
});

describe("revealPose", () => {
	const rest = poseFor(4, 3, "mosaic");
	test("lands exactly on the resting pose", () => {
		expect(revealPose(rest, 1)).toEqual(rest);
	});
	test("starts unseen and shut: no fan angle, no drop", () => {
		const shut = revealPose(rest, 0);
		expect(shut.opacity).toBe(0);
		expect(shut.rz).toBe(0);
		expect(shut.y).toBe(0);
	});
	test("opens in between", () => {
		const half = revealPose(rest, 0.5);
		expect(half.rz).toBeCloseTo(rest.rz / 2);
		expect(half.opacity).toBe(rest.opacity);
	});
});

describe("REVEAL", () => {
	test("the outro is shorter and the stagger leaves room to play", () => {
		expect(REVEAL.outro).toBeLessThanOrEqual(REVEAL.intro);
		expect(REVEAL.stagger * 6).toBeLessThan(0.8);
	});
});
