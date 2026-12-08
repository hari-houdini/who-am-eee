import { describe, expect, test } from "bun:test";
import { PRISM_LOOK } from "./prism.const";

describe("PRISM_LOOK", () => {
	test("glass stays within what the renderer can refract", () => {
		expect(PRISM_LOOK.ior).toBeGreaterThanOrEqual(1);
		expect(PRISM_LOOK.ior).toBeLessThanOrEqual(2.333);
		expect(PRISM_LOOK.dispersion).toBeGreaterThanOrEqual(0);
	});
});
