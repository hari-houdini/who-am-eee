import { describe, expect, test } from "bun:test";
import { PASSAGE_SPAN } from "../../shared/const/passage.const";
import { BASE, FACE_TILT } from "./base.const";
import type { Ray } from "./ground.types";
import {
	AFAR,
	doorPane,
	faceHit,
	PASSAGE_SECONDS,
	passagePose,
	SKIN,
	spaceView,
	squareYaw,
	stepPassage,
} from "./passage.animation";

describe("stepPassage", () => {
	test("stands still when going nowhere", () => {
		const passage = { face: 1, progress: 0, way: 0 } as const;
		expect(stepPassage(passage, 1)).toEqual({ passage, through: false });
	});

	test("reports the far side once", () => {
		const first = stepPassage(
			{ face: 2, progress: 0, way: 1 },
			PASSAGE_SECONDS / 2,
		);
		expect(first.through).toBe(false);
		const second = stepPassage(first.passage, PASSAGE_SECONDS);
		expect(second.through).toBe(true);
		expect(second.passage).toEqual({ face: 2, progress: 1, way: 0 });
		expect(stepPassage(second.passage, 1).through).toBe(false);
	});

	test("comes back out without reporting", () => {
		const back = stepPassage(
			{ face: 0, progress: 1, way: -1 },
			PASSAGE_SECONDS * 2,
		);
		expect(back).toEqual({
			passage: { face: 0, progress: 0, way: 0 },
			through: false,
		});
	});

	test("keeps going part way back", () => {
		const back = stepPassage(
			{ face: 0, progress: 1, way: -1 },
			PASSAGE_SECONDS / 2,
		);
		expect(back.passage.way).toBe(-1);
	});
});

describe("passagePose", () => {
	const from = { yaw: 1, pitch: 0.4 };

	test("leaves the visitor's view alone at rest", () => {
		const pose = passagePose(0, from, 2);
		expect(pose).toMatchObject({ yaw: 1, pitch: 0.4, enter: 0, turn: 0 });
		expect(pose.dist).toBeCloseTo(AFAR);
		expect(pose.dive).toBeCloseTo(1 - AFAR / BASE.half);
	});

	test("ends square on, past the face and into the space", () => {
		const pose = passagePose(1, from, 2);
		expect(pose.yaw).toBe(2);
		expect(pose.pitch).toBe(0);
		expect(pose.dist).toBeCloseTo(BASE.half + SKIN);
		expect(pose.dive).toBeCloseTo(PASSAGE_SPAN);
	});
});

describe("squareYaw", () => {
	test("puts every face dead ahead", () => {
		for (let face = 0; face < 4; face++) {
			const angle = (face * Math.PI) / 2 + FACE_TILT + squareYaw(face, 0.3);
			expect(Math.sin(angle)).toBeCloseTo(0);
			expect(Math.cos(angle)).toBeCloseTo(1);
		}
	});
});

describe("spaceView", () => {
	const lens = {
		yaw: squareYaw(0, 0),
		pitch: 0,
		dist: AFAR,
		rise: BASE.lift,
		lift: BASE.lift,
		fit: 1,
	};

	test("stands the eye straight out from a squared face", () => {
		const view = spaceView(0, lens);
		expect(view.right).toBeCloseTo(0);
		expect(view.up).toBeCloseTo(0);
		expect(view.yaw).toBeCloseTo(0);
		expect(view.short).toBeCloseTo(AFAR / BASE.half - 1);
		expect(view.back).toBeCloseTo(view.short + PASSAGE_SPAN);
	});

	test("ends the flight at the space's own viewpoint", () => {
		const view = spaceView(0, lens, PASSAGE_SPAN);
		for (const value of [view.right, view.up, view.back, view.yaw]) {
			expect(value).toBeCloseTo(0);
		}
	});

	test("sees a face turned to the right from its left", () => {
		const view = spaceView(1, { ...lens, yaw: squareYaw(1, 0) + 0.8 });
		expect(view.right).toBeLessThan(0);
		expect(view.yaw).toBeLessThan(0);
	});
});

describe("faceHit", () => {
	/**
	 * A level ray at the cube's centre from a quarter of the way round it, so
	 * that quarter 0 looks square at the front face.
	 */
	const toward = (quarter: number, aside = 0): Ray => {
		const angle = (quarter * Math.PI) / 2 + FACE_TILT;
		const [s, c] = [Math.sin(angle), Math.cos(angle)];
		return { from: [s * 2 + c * aside, 0, c * 2 - s * aside], to: [-s, 0, -c] };
	};

	test("names the face the ray strikes", () => {
		const hits = [0, 1, 2, 3].map((quarter) => faceHit(toward(quarter), 0));
		expect(hits).toEqual([0, 1, 2, 3]);
	});

	test("takes a face seen aslant, not the one most in view", () => {
		// From where the visitor starts, the left face shows beside the front.
		expect(faceHit({ from: [0, 0, 2], to: [0, 0, -1] }, 0)).toBe(0);
		expect(faceHit({ from: [0, 0, 2], to: [-0.19, 0, -0.98] }, 0)).toBe(3);
	});

	test("tells the lids from the doors and a miss from both", () => {
		expect(faceHit({ from: [0, 2, 0.01], to: [0, -1, 0] }, 0)).toBe(-1);
		expect(faceHit({ from: [0, 0, 2], to: [0, 0, 1] }, 0)).toBeNull();
		expect(faceHit({ from: [2, 0, 2], to: [0, 0, -1] }, 0)).toBeNull();
	});
});

describe("doorPane", () => {
	const lens = { yaw: 0, pitch: 0, dist: 2.2, rise: 0, lift: 0.5, fit: 1 };

	test("boxes a small part of the screen for the face ahead", () => {
		const pane = doorPane(0, lens, 1);
		expect(pane?.w).toBeLessThan(0.4);
		expect(pane?.h).toBeLessThan(0.5);
		expect(pane?.w).toBeGreaterThan(0.05);
	});

	test("narrows on a wider screen", () => {
		const square = doorPane(0, lens, 1);
		const wide = doorPane(0, lens, 2);
		expect(wide?.w).toBeCloseTo((square?.w ?? 0) / 2, 6);
	});

	test("gives up when the eye is at the door", () => {
		expect(
			doorPane(0, { ...lens, yaw: -FACE_TILT, dist: BASE.half }, 1),
		).toBeUndefined();
	});
});
