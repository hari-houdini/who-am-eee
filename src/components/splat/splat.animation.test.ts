import { describe, expect, test } from "bun:test";
import { createRandom } from "../../shared/utils/math.utils";
import { blastPlan, tapThrow } from "./splat.animation";

describe("blastPlan", () => {
	const plan = blastPlan(
		[
			[0.9, 0.6],
			[0.8, 0.3],
		],
		createRandom(1),
	);
	test("leaves a ring at every link", () => {
		expect(plan.filter((t) => t.hollow)).toHaveLength(2);
		expect(plan[0]).toMatchObject({ u: 0.9, v: 0.6 });
	});
	test("throws three strays away from the corner", () => {
		const strays = plan.filter((t) => !t.hollow);
		expect(strays).toHaveLength(3);
		for (const { u } of strays) expect(u).toBeLessThan(0.8);
	});
});

describe("tapThrow", () => {
	test("splashes solid paint where pressed", () => {
		expect(tapThrow(0.3, 0.7, () => 0)).toEqual({
			u: 0.3,
			v: 0.7,
			radius: 0.045,
			hollow: false,
		});
		expect(tapThrow(0, 0, () => 1).radius).toBeCloseTo(0.08);
	});
});
