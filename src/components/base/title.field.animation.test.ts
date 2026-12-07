import { describe, expect, test } from "bun:test";
import { distanceField, REACH, segmentsOf } from "./title.field.animation";
import { GLYPHS } from "./title.glyphs.const";
import { capHeight, layoutOf } from "./title.layout.animation";

describe("layoutOf", () => {
	test("spells the name and designation in letters that exist", () => {
		for (const aspect of [0.46, 1.6, 2.4]) {
			const { name, role } = layoutOf(aspect);
			const words = (list: typeof name) =>
				list.map((block) => block.text).join(" ");
			expect(words(name)).toBe("HARI HOUDINI");
			expect(words(role)).toBe("SENIOR WEB ENGINEER");
			for (const letter of words(name) + words(role)) {
				expect(GLYPHS[letter]).toBeDefined();
			}
		}
	});

	test("keeps every line inside the picture", () => {
		for (const aspect of [0.46, 1, 1.6, 2.4]) {
			const { name, role } = layoutOf(aspect);
			for (const s of segmentsOf([...name, ...role])) {
				expect(Math.abs(s.ax)).toBeLessThan(aspect);
				expect(Math.abs(s.ay)).toBeLessThan(1);
			}
		}
	});
});

describe("capHeight", () => {
	test("shrinks to fit the width, never past the height wanted", () => {
		const box = { height: 0.5, tracking: 0.34 };
		expect(capHeight("HARI", 99, box)).toBe(0.5);
		expect(capHeight("HARI", 0.5, box)).toBeLessThan(0.2);
	});
});

describe("distanceField", () => {
	const line = { ax: -0.5, ay: 0, bx: 0.5, by: 0, from: 0, to: 1 };
	const at = (field: Float32Array, x: number, y: number) => ({
		far: field[(y * 100 + x) * 2] as number,
		along: field[(y * 100 + x) * 2 + 1] as number,
	});

	test("is near on a stroke and tops out away from it", () => {
		const field = distanceField([line], 100, 100);
		expect(at(field, 50, 50).far).toBeLessThan(0.02);
		expect(at(field, 50, 50).along).toBeCloseTo(0.5, 1);
		expect(at(field, 50, 90).far).toBeCloseTo(REACH);
	});

	test("ignores a segment of no length", () => {
		const field = distanceField([{ ...line, bx: -0.5 }], 100, 100);
		expect(at(field, 25, 50).far).toBeCloseTo(REACH);
	});
});
