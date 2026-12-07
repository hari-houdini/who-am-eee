import { describe, expect, test } from "bun:test";
import { ECLIPSE_LOOKS } from "./eclipse.const";
import { SPACES } from "./space.const";

describe("ECLIPSE_LOOKS", () => {
	test("every eclipse variation has a look, and nothing else does", () => {
		const ids = SPACES.filter((s) => s.family === "eclipse").map((s) => s.id);
		expect(Object.keys(ECLIPSE_LOOKS).sort()).toEqual([...ids].sort());
	});
	test("disks start outside the innermost stable orbit", () => {
		for (const look of Object.values(ECLIPSE_LOOKS)) {
			expect(look.outer).toBeGreaterThan(3);
			expect(look.elevation).toBeGreaterThanOrEqual(0);
			expect(look.elevation).toBeLessThan(Math.PI / 2);
		}
	});
});
