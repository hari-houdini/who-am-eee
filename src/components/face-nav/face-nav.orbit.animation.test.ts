import { describe, expect, test } from "bun:test";
import { ringSpin } from "./face-nav.orbit.animation";

describe("ringSpin", () => {
	test("goes the shorter way and keeps counting", () => {
		expect(ringSpin(0, 1)).toBe(90);
		expect(ringSpin(0, 3)).toBe(-90);
		expect(ringSpin(270, 0)).toBe(360);
		expect(ringSpin(360, 0)).toBe(360);
		expect(Math.abs(ringSpin(90, 3) - 90)).toBe(180);
	});
});
