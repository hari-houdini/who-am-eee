import { describe, expect, test } from "bun:test";
import { SKILL_GROUPS } from "../../shared/const/skills.const";
import { body } from "./skill-cloud.body.animation";
import {
	facing,
	project,
	STRIDE,
	seats,
	turn,
} from "./skill-cloud.shape.animation";

describe("seats", () => {
	test("hangs every skill apart from the rest, within reach", () => {
		for (const { skills } of SKILL_GROUPS) {
			const points = seats(skills.length);
			expect(points).toHaveLength(skills.length);
			for (const [i, a] of points.entries()) {
				expect(Math.hypot(...a)).toBeLessThan(1.1);
				for (const b of points.slice(i + 1)) {
					const gap = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
					expect(gap).toBeGreaterThan(0.2);
				}
			}
		}
	});
});

describe("facing", () => {
	test("turns any point straight to the front", () => {
		for (const point of seats(14)) {
			const { yaw, pitch } = facing(point);
			const [x, y, z] = turn(point, yaw, pitch);
			expect(x).toBeCloseTo(0);
			expect(y).toBeCloseTo(0);
			expect(z).toBeCloseTo(Math.hypot(...point));
		}
	});
});

describe("project", () => {
	test("makes the near side larger than the far", () => {
		expect(project([0, 0, 1]).near).toBeGreaterThan(1);
		expect(project([0, 0, -1]).near).toBeLessThan(1);
		expect(project([1, 0, 0]).x).toBeCloseTo(0.66);
	});
});

describe("body", () => {
	test("is whole, finite lines and motes", () => {
		const { lines, motes } = body();
		expect(lines.length).toBeGreaterThan(0);
		expect(lines.length % (STRIDE * 2)).toBe(0);
		expect(motes.length % STRIDE).toBe(0);
		expect(lines.every((value) => Number.isFinite(value))).toBe(true);
		expect(motes.every((value) => Number.isFinite(value))).toBe(true);
	});
});

describe("SKILL_GROUPS", () => {
	test("keeps both of the previous site's lists whole, with WebGL and Web Components added", () => {
		expect(SKILL_GROUPS.map((group) => group.skills.length)).toEqual([16, 12]);
		for (const { skills } of SKILL_GROUPS) {
			for (const skill of skills) {
				expect(skill.paths.length).toBeGreaterThan(0);
				expect(skill.href).toStartWith("http");
			}
		}
	});
});
