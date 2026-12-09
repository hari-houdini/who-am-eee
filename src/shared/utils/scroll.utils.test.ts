import { describe, expect, test } from "bun:test";
import {
	atEdge,
	clampPosition,
	flingTo,
	looksStill,
	rubberBand,
	settleOn,
	smoothDamp,
	wheelCards,
} from "./scroll.utils";

describe("wheelCards", () => {
	test("reads pixels, lines and pages", () => {
		expect(wheelCards(36, 0)).toBeCloseTo(0.1);
		expect(wheelCards(3, 1)).toBeCloseTo(48 / 360);
		expect(wheelCards(0.2, 2)).toBeCloseTo(0.44, 1);
	});
	test("never moves more than half a card at once, either way", () => {
		expect(wheelCards(5000, 0)).toBe(0.5);
		expect(wheelCards(-5000, 0)).toBe(-0.5);
	});
});

describe("clampPosition", () => {
	test("holds the position on the cards", () => {
		expect(clampPosition(-2, 7)).toBe(0);
		expect(clampPosition(3.4, 7)).toBe(3.4);
		expect(clampPosition(9, 7)).toBe(6);
	});
});

describe("rubberBand", () => {
	test("leaves the middle alone", () => {
		expect(rubberBand(2.5, 7)).toBe(2.5);
	});
	test("stretches past both ends, but never far", () => {
		expect(rubberBand(-5, 7)).toBeGreaterThan(-0.33);
		expect(rubberBand(-5, 7)).toBeLessThan(0);
		expect(rubberBand(11, 7)).toBeGreaterThan(6);
		expect(rubberBand(11, 7)).toBeLessThan(6.33);
	});
	test("gives more at first than later", () => {
		const first = -rubberBand(-0.1, 7);
		const next = -rubberBand(-0.2, 7) - first;
		expect(next).toBeLessThan(first);
	});
});

describe("settleOn", () => {
	test("rounds a long gesture", () => {
		expect(settleOn(3.8, 2, 7)).toBe(4);
	});
	test("a single small push still moves one card", () => {
		expect(settleOn(2.26, 2, 7)).toBe(3);
		expect(settleOn(1.7, 2, 7)).toBe(1);
		expect(settleOn(1.9, 2, 7)).toBe(1);
	});
	test("a tremor stays where it is", () => {
		expect(settleOn(2.03, 2, 7)).toBe(2);
	});
	test("stops at the ends", () => {
		expect(settleOn(6.4, 6, 7)).toBe(6);
		expect(settleOn(-0.4, 0, 7)).toBe(0);
	});
});

describe("flingTo", () => {
	test("a still release rounds", () => {
		expect(flingTo(2.4, 0, 7)).toBe(2);
	});
	test("a fast release carries on", () => {
		expect(flingTo(2.4, 8, 7)).toBe(4);
		expect(flingTo(2.4, -8, 7)).toBe(1);
	});
	test("never past the ends", () => {
		expect(flingTo(5.5, 50, 7)).toBe(6);
		expect(flingTo(0.5, -50, 7)).toBe(0);
	});
});

describe("atEdge", () => {
	test("is true only when pushing outwards at an end", () => {
		expect(atEdge(0, -0.1, 7)).toBe(true);
		expect(atEdge(0, 0.1, 7)).toBe(false);
		expect(atEdge(6, 0.1, 7)).toBe(true);
		expect(atEdge(6, -0.1, 7)).toBe(false);
		expect(atEdge(3, 0.4, 7)).toBe(false);
	});
});

describe("smoothDamp", () => {
	test("arrives without passing the target", () => {
		let state = { value: 0, velocity: 0 };
		let top = 0;
		for (let i = 0; i < 240; i++) {
			state = smoothDamp(state, 1, 0.34, 1 / 60);
			top = Math.max(top, state.value);
		}
		expect(top).toBeLessThanOrEqual(1.001);
		expect(state.value).toBeCloseTo(1, 3);
		expect(Math.abs(state.velocity)).toBeLessThan(0.001);
	});
	test("starts gently and carries speed through a change of target", () => {
		let state = { value: 0, velocity: 0 };
		state = smoothDamp(state, 1, 0.34, 1 / 60);
		const early = state.value;
		for (let i = 0; i < 12; i++) state = smoothDamp(state, 1, 0.34, 1 / 60);
		const speed = state.velocity;
		expect(early).toBeLessThan(0.02);
		expect(speed).toBeGreaterThan(0);
		state = smoothDamp(state, 0, 0.34, 1 / 60);
		expect(state.velocity).toBeGreaterThan(-speed);
	});
	test("takes the same path whatever the frame rate", () => {
		let slow = { value: 0, velocity: 0 };
		let fast = { value: 0, velocity: 0 };
		for (let i = 0; i < 30; i++) slow = smoothDamp(slow, 1, 0.34, 1 / 30);
		for (let i = 0; i < 60; i++) fast = smoothDamp(fast, 1, 0.34, 1 / 60);
		expect(fast.value).toBeCloseTo(slow.value, 2);
	});
});

describe("looksStill", () => {
	test("calls a fan still before its spring has finished", () => {
		expect(looksStill({ value: 1.99, velocity: 0.05 }, 2)).toBe(true);
		expect(looksStill({ value: 1.8, velocity: 0.5 }, 2)).toBe(false);
	});
});
