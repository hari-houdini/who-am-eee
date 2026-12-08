import { describe, expect, test } from "bun:test";
import { HOLE_LOOK, HOLE_POSITION } from "./eclipse.const";
import { RUN_FAR } from "./speed.const";

describe("HOLE_LOOK", () => {
	test("the disk starts outside the innermost stable orbit", () => {
		expect(HOLE_LOOK.outer).toBeGreaterThan(3);
		expect(HOLE_LOOK.elevation).toBeGreaterThanOrEqual(0);
		expect(HOLE_LOOK.elevation).toBeLessThan(Math.PI / 2);
	});
	test("the hole stands beyond everything flown past", () => {
		expect(HOLE_POSITION[2]).toBeLessThan(RUN_FAR);
	});
});
