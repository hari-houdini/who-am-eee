import { describe, expect, test } from "bun:test";
import {
	addRipple,
	eyeRay,
	floorPoint,
	packRipples,
	walk,
} from "./ground.animation";
import { RIPPLE_SLOTS } from "./ground.shader.const";
import type { Ray } from "./ground.types";

/** A level camera two units back. */
const SIGHT = { yaw: 0, pitch: 0, dist: 2, rise: 0 };

/** A ray straight into the screen from in front. */
const AHEAD: Ray = { from: [0, 0, 2], to: [0, 0, -1] };

describe("walk", () => {
	test("a quarter turn carries depth across", () => {
		const [x, y, z] = walk([0, 1, 1], Math.PI / 2);
		expect(x).toBeCloseTo(-1);
		expect(y).toBe(1);
		expect(z).toBeCloseTo(0);
	});
});

describe("eyeRay", () => {
	test("looks at the cube through the middle of the picture", () => {
		const ray = eyeRay(SIGHT, 0, 0);
		expect(ray.from[0]).toBeCloseTo(0);
		expect(ray.from[2]).toBeCloseTo(2);
		expect(ray.to[2]).toBeCloseTo(-1);
	});

	test("tilting down lifts the eye and drops the gaze", () => {
		const ray = eyeRay({ ...SIGHT, pitch: 0.3 }, 0, 0);
		expect(ray.from[1]).toBeGreaterThan(0);
		expect(ray.to[1]).toBeLessThan(0);
	});
});

describe("floorPoint", () => {
	test("finds the floor under a downward gaze", () => {
		const at = floorPoint({ from: [0, 0, 2], to: [0, -0.6, -0.8] }, -0.6);
		expect(at?.[0]).toBeCloseTo(0);
		expect(at?.[1]).toBeCloseTo(1.2);
	});

	test("is nothing for a level or distant gaze", () => {
		expect(floorPoint(AHEAD, -0.6)).toBeNull();
		expect(
			floorPoint({ from: [0, 0, 0], to: [0, -0.03, -1] }, -0.6),
		).toBeNull();
	});
});

describe("ripples", () => {
	const one = { x: 1, z: 2, born: 3, strength: 0.5 };

	test("keeps the newest when full", () => {
		let ripples = addRipple([], one);
		for (let i = 0; i < RIPPLE_SLOTS; i++) {
			ripples = addRipple(ripples, { ...one, x: i + 10 });
		}
		expect(ripples).toHaveLength(RIPPLE_SLOTS);
		expect(ripples[0]?.x).toBe(10);
	});

	test("packs place, age and height", () => {
		const packed = packRipples([one], 4);
		expect(Array.from(packed.slice(0, 4))).toEqual([1, 2, 1, 0.5]);
		expect(packed).toHaveLength(RIPPLE_SLOTS * 4);
	});
});
