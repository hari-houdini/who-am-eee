import { describe, expect, test } from "bun:test";
import {
	approach,
	idleLight,
	pointerOnCard,
	tiltFor,
	wakefulness,
} from "./holo.utils";

const RECT = { left: 100, top: 50, width: 200, height: 280 };

describe("pointerOnCard", () => {
	test("is zero at the centre and one at the far corner", () => {
		expect(pointerOnCard(200, 190, RECT)).toEqual([0, 0]);
		expect(pointerOnCard(300, 330, RECT)).toEqual([1, 1]);
		expect(pointerOnCard(100, 50, RECT)).toEqual([-1, -1]);
	});
	test("is zero for a card with no size", () => {
		expect(
			pointerOnCard(5, 5, { left: 0, top: 0, width: 0, height: 10 }),
		).toEqual([0, 0]);
		expect(
			pointerOnCard(5, 5, { left: 0, top: 0, width: 10, height: 0 }),
		).toEqual([0, 0]);
	});
});

describe("wakefulness", () => {
	test("is full over the card", () => {
		expect(wakefulness(0, 0)).toBe(1);
		expect(wakefulness(1, -1)).toBe(1);
	});
	test("fades past the edge and is gone beyond reach", () => {
		const near = wakefulness(1.2, 0);
		expect(near).toBeGreaterThan(0);
		expect(near).toBeLessThan(1);
		expect(wakefulness(3, 0)).toBe(0);
	});
});

describe("tiltFor", () => {
	test("is flat at rest and when asleep", () => {
		expect(tiltFor(0, 0, 1)).toEqual([-0, 0]);
		expect(tiltFor(0.9, 0.9, 0)).toEqual([-0, 0]);
	});
	test("turns towards the pointer", () => {
		const [rx, ry] = tiltFor(1, 1, 1);
		expect(ry).toBeGreaterThan(0);
		expect(rx).toBeLessThan(0);
	});
	test("never turns further than its limit", () => {
		const [rx, ry] = tiltFor(9, -9, 1);
		expect(Math.abs(ry)).toBeLessThanOrEqual(9);
		expect(Math.abs(rx)).toBeLessThanOrEqual(7);
	});
});

describe("approach", () => {
	test("stays put at zero time and nears the target", () => {
		expect(approach(0, 10, 5, 0)).toBe(0);
		expect(approach(0, 10, 5, 10)).toBeCloseTo(10);
	});
});

describe("idleLight", () => {
	test("stays on the card and moves", () => {
		for (const t of [0, 3, 11, 40]) {
			const [x, y] = idleLight(t);
			expect(Math.abs(x)).toBeLessThanOrEqual(1);
			expect(Math.abs(y)).toBeLessThanOrEqual(1);
		}
		expect(idleLight(0)).not.toEqual(idleLight(2));
	});
});
