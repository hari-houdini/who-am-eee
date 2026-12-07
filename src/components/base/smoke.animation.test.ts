import { describe, expect, test } from "bun:test";
import { smokeNoise } from "./smoke.animation";

describe("smokeNoise", () => {
	const size = 32;
	const block = smokeNoise(size);
	test("fills the block with varied values", () => {
		expect(block).toHaveLength(size ** 3);
		expect(Math.max(...block) - Math.min(...block)).toBeGreaterThan(120);
	});
	test("wraps without a seam", () => {
		let step = 0;
		let seam = 0;
		for (let y = 0; y < size; y++) {
			const row = y * size;
			const first = block[row] ?? 0;
			step = Math.max(step, Math.abs((block[row + 1] ?? 0) - first));
			seam = Math.max(seam, Math.abs((block[row + size - 1] ?? 0) - first));
		}
		expect(seam).toBeLessThan(step + 40);
	});
});
