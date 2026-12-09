import { describe, expect, test } from "bun:test";
import { covers, paddedPane } from "./space-stage.pane.animation";

const middle = { x: 0.4, y: 0.4, w: 0.2, h: 0.2 };

describe("paddedPane", () => {
	test("reaches past the part asked for", () => {
		expect(covers(paddedPane(middle), middle)).toBe(true);
		expect(paddedPane(middle).w).toBeGreaterThan(middle.w);
	});

	test("stays on the screen", () => {
		const pane = paddedPane({ x: 0, y: 0.95, w: 1, h: 0.05 });
		expect(pane.x).toBe(0);
		expect(pane.w).toBe(1);
		expect(pane.y + pane.h).toBe(1);
	});
});

describe("covers", () => {
	test("is not satisfied by a part that falls short on any side", () => {
		for (const move of [{ x: -0.01 }, { y: -0.01 }, { x: 0.01 }, { y: 0.01 }]) {
			const need = {
				...middle,
				x: middle.x + (move.x ?? 0),
				y: middle.y + (move.y ?? 0),
			};
			expect(covers(middle, need)).toBe(false);
		}
	});

	test("wants the whole screen when no part is named", () => {
		expect(covers(middle)).toBe(false);
		expect(covers({ x: 0, y: 0, w: 1, h: 1 })).toBe(true);
	});
});
