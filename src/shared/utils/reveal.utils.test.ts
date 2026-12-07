import { describe, expect, test } from "bun:test";
import { MOTIONS } from "../const/cards.const";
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
	test("every motion lands exactly on the resting pose", () => {
		for (const spec of MOTIONS) {
			expect(revealPose(spec.id, rest, 1, 1)).toEqual(rest);
		}
	});
	test("every motion starts unseen", () => {
		for (const spec of MOTIONS) {
			expect(revealPose(spec.id, rest, 0, 1).opacity).toBe(0);
		}
	});
	test("rise comes from below, bloom from behind, deal from the left", () => {
		expect(revealPose("rise", rest, 0, 1).y).toBeGreaterThan(rest.y + 2);
		expect(revealPose("bloom", rest, 0, 1).z).toBeLessThan(rest.z - 5);
		expect(revealPose("deal", rest, 0, 1).x).toBeLessThan(rest.x - 2);
	});
	test("unfold starts shut: no fan angle", () => {
		expect(revealPose("unfold", rest, 0, 1).rz).toBe(0);
	});
	test("drift comes in from the side the card is on", () => {
		expect(revealPose("drift", rest, 0, 1).x).toBeGreaterThan(rest.x);
		expect(revealPose("drift", rest, 0, -1).x).toBeLessThan(rest.x);
	});
});

describe("MOTIONS", () => {
	test("five, each with a shorter outro and a stagger that leaves room to play", () => {
		expect(MOTIONS).toHaveLength(5);
		for (const spec of MOTIONS) {
			expect(spec.outro).toBeLessThanOrEqual(spec.intro);
			expect(spec.stagger * 6).toBeLessThan(0.8);
		}
	});
});
