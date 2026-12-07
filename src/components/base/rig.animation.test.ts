import { describe, expect, test } from "bun:test";
import { BASE } from "./base.const";
import { lightRig } from "./rig.animation";

describe("lightRig", () => {
	test("fits the shader and aims every lamp upward from above the water", () => {
		for (const time of [0, 7, 61]) {
			const lights = lightRig(time);
			expect(lights.length).toBeGreaterThan(0);
			expect(lights.length).toBeLessThanOrEqual(8);
			for (const { from, to } of lights) {
				expect(from[1]).toBeGreaterThan(BASE.floor);
				expect(to[1]).toBeGreaterThan(from[1]);
			}
		}
	});
	test("the lamps search", () => {
		expect(lightRig(0)).not.toEqual(lightRig(4));
	});
});
