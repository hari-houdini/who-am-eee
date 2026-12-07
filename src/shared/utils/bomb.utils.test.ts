import { describe, expect, test } from "bun:test";
import { PAINT } from "../const/stage.const";
import { bombShape, facePaint, flameAt, fusePoint } from "./bomb.utils";

describe("facePaint", () => {
	test("leaves the back of the casing bare", () => {
		expect(facePaint(0, 0, -1)).toBeNull();
	});
	test("paints both eyes", () => {
		expect(facePaint(-0.36, 0.24, 0.9)).toBe(PAINT.pink);
		expect(facePaint(0.36, 0.26, 0.9)).toBe(PAINT.cyan);
	});
	test("paints the lips of the grin", () => {
		expect(facePaint(0, -0.37, 0.9)).toBe(PAINT.bone);
	});
	test("paints a tooth between the lips", () => {
		expect(facePaint(0, -0.43, 0.9)).toBe(PAINT.bone);
	});
	test("leaves the forehead bare", () => {
		expect(facePaint(0, 0.7, 0.7)).toBeNull();
		expect(facePaint(0.9, 0, 0.4)).toBeNull();
	});
});

describe("fusePoint", () => {
	test("starts at the cap", () => {
		expect(fusePoint(0)).toEqual([0, 1.22, 0]);
	});
});

describe("bombShape", () => {
	test("gives every particle a home and a colour", () => {
		const { home, color } = bombShape(200);
		expect(home).toHaveLength(600);
		expect(color).toHaveLength(600);
	});
});

describe("flameAt", () => {
	test("sits on the cap once the fuse is spent", () => {
		expect(flameAt(1, [0, 0], [1, 0, 0], 0.5)).toEqual([1, 0.61, 0]);
	});
});
