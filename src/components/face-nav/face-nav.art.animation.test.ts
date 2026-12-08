import { describe, expect, test } from "bun:test";
import { PASSAGE_SPACES } from "../../shared/const/passage.const";
import { drawFace } from "./face-nav.art.animation";
import { ART } from "./face-nav.const";

/** A context that checks every number it is given and counts the drawing. */
function checker(): { ctx: CanvasRenderingContext2D; calls: () => number } {
	let calls = 0;
	const gradient = { addColorStop: () => {} };
	const ctx = new Proxy(
		{},
		{
			get:
				() =>
				(...values: unknown[]) => {
					calls++;
					for (const value of values) {
						if (typeof value === "number") {
							expect(Number.isFinite(value)).toBe(true);
						}
					}
					return gradient;
				},
			set: () => true,
		},
	) as CanvasRenderingContext2D;
	return { ctx, calls: () => calls };
}

describe("drawFace", () => {
	test("pictures every face, resting and reached for", () => {
		const tints = { deep: "#000", main: "#0ff", spark: "#f0f", light: "#fff" };
		for (const { id } of PASSAGE_SPACES) {
			for (const pull of [0, 1]) {
				const { ctx, calls } = checker();
				drawFace(ctx, id, {
					width: ART,
					height: ART,
					time: 4.2,
					pull,
					tints,
				});
				expect(calls()).toBeGreaterThan(20);
			}
		}
	});
});
