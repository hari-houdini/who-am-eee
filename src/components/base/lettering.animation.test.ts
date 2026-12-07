import { describe, expect, test } from "bun:test";
import { BASE, FACE_TILT } from "./base.const";
import type { Triple } from "./base.types";
import {
	behindCube,
	constellation,
	eyeAt,
	place,
	stanceOf,
	walk,
} from "./lettering.animation";
import { DEPTH } from "./lettering.const";

/** Half the width of a desktop and of a phone screen, in screen units. */
const WIDE = 1.6;
const NARROW = 0.82;

/** Share of the particles in sight after panning from arrival. */
function seen(degrees: number): number {
	const yaw = FACE_TILT + (degrees * Math.PI) / 180;
	const stance = stanceOf(yaw, BASE.pitch, WIDE);
	if (stance.show === 0) return 0;
	const homes = constellation();
	const eye = eyeAt(yaw);
	let count = 0;
	for (let i = 0; i < homes.length; i += 4) {
		const home: Triple = [homes[i] ?? 0, homes[i + 1] ?? 0, homes[i + 2] ?? 0];
		if (!behindCube(eye, place(stance.anchor, home))) count++;
	}
	return count / (homes.length / 4);
}

describe("walk", () => {
	test("turns a quarter way round", () => {
		const [x, y, z] = walk(Math.PI / 2, [0, 1, 1]);
		expect(x).toBeCloseTo(-1);
		expect(y).toBe(1);
		expect(z).toBeCloseTo(0);
	});
});

describe("constellation", () => {
	test("stands upright on the water", () => {
		const homes = constellation();
		expect(Math.min(...homes.filter((_, i) => i % 4 === 1))).toBeGreaterThan(0);
		expect(homes.filter((_, i) => i % 4 === 2).every((z) => z === 0)).toBe(
			true,
		);
	});
	test("stands beyond the cube, short of the far lamps", () => {
		expect(DEPTH).toBeGreaterThan(BASE.half * Math.SQRT2);
		expect(DEPTH).toBeLessThan(1.7);
	});
});

describe("panning", () => {
	test("the cube covers it from where visitors arrive", () => {
		expect(seen(0)).toBe(0);
	});
	test("walking well to either side uncovers it", () => {
		expect(seen(75)).toBeGreaterThan(0.95);
		expect(seen(-75)).toBeGreaterThan(0.95);
	});
});

describe("stanceOf", () => {
	test("is never shown from behind", () => {
		expect(stanceOf(FACE_TILT + Math.PI, BASE.pitch, WIDE).show).toBe(0);
	});
	test("narrow screens slide to keep it in view, wide ones need not", () => {
		const yaw = FACE_TILT + 1;
		expect(stanceOf(FACE_TILT, BASE.pitch, NARROW).shift).toBe(0);
		expect(Math.abs(stanceOf(yaw, BASE.pitch, NARROW).shift)).toBeGreaterThan(
			0.2,
		);
		expect(stanceOf(yaw, BASE.pitch, WIDE).shift).toBe(0);
	});
});

describe("behindCube", () => {
	test("hides only what the cube is in front of", () => {
		expect(behindCube([0, 0, 3], [0, 0, -1])).toBe(true);
		expect(behindCube([0, 0, 3], [0, 0, 1])).toBe(false);
		expect(behindCube([0, 0, 3], [2, 0, -1])).toBe(false);
	});
});
