import { describe, expect, test } from "bun:test";
import { stepReveal } from "./title.animation";

describe("stepReveal", () => {
	test("comes up and draws in while wanted", () => {
		const next = stepReveal({ level: 0, draw: 0 }, true, 0.1);
		expect(next.level).toBeGreaterThan(0);
		expect(next.draw).toBeGreaterThan(0);
		expect(stepReveal({ level: 1, draw: 1 }, true, 1).draw).toBe(1);
	});

	test("fades when not wanted and forgets the drawing at the end", () => {
		expect(stepReveal({ level: 1, draw: 1 }, false, 0.1).level).toBeLessThan(1);
		expect(stepReveal({ level: 0.003, draw: 1 }, false, 0.1)).toEqual({
			level: 0,
			draw: 0,
		});
	});
});
