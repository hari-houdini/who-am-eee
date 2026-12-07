import { describe, expect, test } from "bun:test";
import { packLights } from "./base.animation";
import { BASE, LENS } from "./base.const";
import {
	faceYaw,
	facingFace,
	stepOrbit,
	stepTilt,
	stepYaw,
} from "./orbit.animation";

describe("faceYaw and facingFace", () => {
	test("every face can be brought forward from any angle", () => {
		for (const from of [-9, -1, 0, 2, 11]) {
			for (let face = 0; face < 4; face++) {
				const yaw = faceYaw(face, from);
				expect(facingFace(yaw)).toBe(face);
				expect(Math.abs(yaw - from)).toBeLessThanOrEqual(Math.PI + 1e-9);
			}
		}
	});
});

describe("stepOrbit", () => {
	test("eases to a goal and then clears it", () => {
		let orbit = { yaw: 0, spin: 0, goal: 1 as number | null, idle: 9 };
		for (let i = 0; i < 200; i++) orbit = stepOrbit(orbit, 1 / 60);
		expect(orbit.yaw).toBeCloseTo(1);
		expect(orbit.goal).toBeNull();
	});
	test("coasts and slows after a drag", () => {
		const next = stepOrbit({ yaw: 0, spin: 2, goal: null, idle: 0 }, 0.1);
		expect(next.yaw).toBeCloseTo(0.2);
		expect(next.spin).toBeLessThan(2);
	});
	test("drifts only after a while", () => {
		const rest = { yaw: 0, spin: 0, goal: null };
		expect(stepOrbit({ ...rest, idle: 0 }, 0.1).yaw).toBe(0);
		expect(stepOrbit({ ...rest, idle: 6 }, 0.1).yaw).toBeGreaterThan(0);
	});
});

describe("stepTilt", () => {
	const range = [-0.5, 0.6] as const;
	test("holds the chosen tilt for a while", () => {
		expect(stepTilt({ pitch: 0.4, idle: 0 }, 0.1, 3, range, 0.2).pitch).toBe(
			0.4,
		);
	});
	test("then sways inside the range", () => {
		let tilt = { pitch: 0.4, idle: 7 };
		for (let time = 0; time < 60; time += 0.1) {
			tilt = stepTilt(tilt, 0.1, time, range, 0.2);
			expect(tilt.pitch).toBeGreaterThanOrEqual(range[0]);
			expect(tilt.pitch).toBeLessThanOrEqual(range[1]);
		}
	});
});

describe("tilt", () => {
	test("shows both mirrored faces and stays above the water", () => {
		const [low, high] = BASE.tilt;
		expect(Math.sin(low) * LENS).toBeGreaterThan(BASE.floor);
		// Low enough to see the underside, high enough to see the top.
		expect(Math.sin(low) * LENS).toBeLessThan(BASE.lift - BASE.half);
		expect(Math.sin(high) * LENS).toBeGreaterThan(BASE.lift + BASE.half);
	});
});

describe("packLights", () => {
	test("gives each lamp a unit aim and a beam length", () => {
		const { from, dir, tone } = packLights([
			{ from: [0, 2, 0], to: [0, 0, 0], color: [1, 0.5, 0.25] },
		]);
		expect(Array.from(from.slice(0, 3))).toEqual([0, 2, 0]);
		expect(Array.from(dir.slice(0, 3))).toEqual([0, -1, 0]);
		expect(dir[3]).toBeCloseTo(2.3);
		expect(Array.from(tone.slice(0, 3))).toEqual([1, 0.5, 0.25]);
	});
});

describe("stepYaw", () => {
	test("moves an eighth of a turn each press", () => {
		const start = faceYaw(0, 0);
		expect(stepYaw(start, 1)).toBeCloseTo(start - Math.PI / 4);
		expect(stepYaw(start, -1)).toBeCloseTo(start + Math.PI / 4);
		expect(stepYaw(stepYaw(start, 1), -1)).toBeCloseTo(start);
	});
});
