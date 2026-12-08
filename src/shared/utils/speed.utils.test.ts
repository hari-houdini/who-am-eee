import { describe, expect, test } from "bun:test";
import {
	CRUISE_SPEED,
	JUMP_FACTOR,
	RUN_FAR,
	RUN_NEAR,
	RUN_SPAN,
} from "../const/speed.const";
import { runDepth, trackHeading, trackOffset, travelStep } from "./speed.utils";

describe("travelStep", () => {
	test("cruises with no boost and jumps with a full one", () => {
		expect(travelStep(0, 1)).toBe(CRUISE_SPEED);
		expect(travelStep(1, 1)).toBeCloseTo(CRUISE_SPEED * JUMP_FACTOR);
		expect(travelStep(1, 0)).toBe(0);
	});
});

describe("runDepth", () => {
	test("comes toward the camera and wraps to the far end", () => {
		expect(runDepth(0, 0, 1, 1)).toBe(RUN_FAR);
		expect(runDepth(0, 10, 1, 1)).toBe(RUN_FAR + 10);
		expect(runDepth(0, RUN_SPAN + 10, 1, 1)).toBeCloseTo(RUN_FAR + 10);
	});
	test("leaves the camera when the direction is negative", () => {
		expect(runDepth(0, 10, 2, -1)).toBe(RUN_NEAR - 20);
	});
	test("stays on the run for negative travel", () => {
		expect(runDepth(0, -10, 1, 1)).toBeCloseTo(RUN_NEAR - 10);
	});
});

describe("trackOffset", () => {
	test("is nothing where the viewer is", () => {
		const [x, y] = trackOffset(0, 123);
		expect(x).toBeCloseTo(0);
		expect(y).toBeCloseTo(0);
	});
	test("leaves dead ahead and bends further off", () => {
		const near = Math.abs(trackOffset(-1, 200)[0]);
		const far = Math.abs(trackOffset(-180, 200)[0]);
		expect(near).toBeLessThan(0.05);
		expect(far).toBeGreaterThan(5);
	});
});

describe("trackHeading", () => {
	test("yaw follows the slope and curve its change", () => {
		const step = 0.01;
		const a = trackHeading(60);
		const b = trackHeading(60 + step);
		const slope = (Math.tan(b.yaw) - Math.tan(a.yaw)) / step;
		expect(slope).toBeCloseTo(a.curve, 4);
	});
});
