import { describe, expect, test } from "bun:test";
import {
	arcD,
	diamondD,
	ellipseD,
	engravingFor,
	maskUrlsFor,
	polyline,
} from "./engraving.utils";

const THEMES = ["gargantua", "mosaic", "ribbon", "doppler"] as const;

describe("path helpers", () => {
	test("polyline writes M then L, and Z when closed", () => {
		expect(
			polyline([
				[0, 0],
				[1, 2],
			]),
		).toBe("M0.0 0.0L1.0 2.0");
		expect(
			polyline(
				[
					[0, 0],
					[1, 2],
				],
				true,
			).endsWith("Z"),
		).toBe(true);
	});
	test("an ellipse samples the asked number of points", () => {
		expect((ellipseD(0, 0, 5, 3, 0, 12).match(/[ML]/g) ?? []).length).toBe(12);
	});
	test("an arc runs from its start to its end", () => {
		const d = arcD(0, 0, 10, 0, 90, 4);
		expect(d.startsWith("M10.0 0.0")).toBe(true);
		expect(d.endsWith("0.0 10.0")).toBe(true);
	});
	test("a diamond has four corners", () => {
		expect((diamondD(5, 5, 2).match(/[ML]/g) ?? []).length).toBe(4);
	});
});

describe("engravingFor", () => {
	test("every design draws a field, a centre and fine lines", () => {
		for (const theme of THEMES) {
			const e = engravingFor(theme);
			expect(e.field.length).toBeGreaterThan(200);
			expect(e.centre.length).toBeGreaterThan(200);
			expect(e.etch.length).toBeGreaterThan(20);
		}
	});
	test("no design draws the same picture as another", () => {
		const centres = THEMES.map((t) => engravingFor(t).centre);
		expect(new Set(centres).size).toBe(THEMES.length);
	});
	test("drawings contain no NaN", () => {
		for (const theme of THEMES) {
			const e = engravingFor(theme);
			expect(`${e.field}${e.centre}${e.etch}`).not.toContain("NaN");
		}
	});
});

describe("maskUrlsFor", () => {
	test("gives a field mask and a centre mask as data urls", () => {
		for (const theme of THEMES) {
			const [field, centre] = maskUrlsFor(theme);
			expect(field.startsWith('url("data:image/svg+xml,')).toBe(true);
			expect(centre.startsWith('url("data:image/svg+xml,')).toBe(true);
			expect(field).not.toBe(centre);
		}
	});
});
