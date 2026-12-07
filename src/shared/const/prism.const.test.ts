import { describe, expect, test } from "bun:test";
import { PRISM_LOOKS } from "./prism.const";
import { SPACES } from "./space.const";

describe("PRISM_LOOKS", () => {
	test("every prism variation has a look, and nothing else does", () => {
		const ids = SPACES.filter((s) => s.family === "prism").map((s) => s.id);
		expect(Object.keys(PRISM_LOOKS).sort()).toEqual([...ids].sort());
	});
	test("glass stays within what the renderer can refract", () => {
		for (const look of Object.values(PRISM_LOOKS)) {
			expect(look.ior).toBeGreaterThanOrEqual(1);
			expect(look.ior).toBeLessThanOrEqual(2.333);
			expect(look.dispersion).toBeGreaterThanOrEqual(0);
		}
	});
});
