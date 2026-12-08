import { describe, expect, test } from "bun:test";
import { createQuality } from "./quality.utils";

/**
 * @param quality - What is being driven.
 * @param frames - How many frames.
 * @param seconds - How long each takes.
 */
function run(
	quality: ReturnType<typeof createQuality>,
	frames: number,
	seconds: number,
): void {
	for (let i = 0; i < frames; i++) quality.step(seconds);
}

describe("createQuality", () => {
	test("leaves a machine that keeps up at full resolution", () => {
		const quality = createQuality();
		run(quality, 5000, 1 / 60);
		expect(quality.scale).toBe(1);
	});

	test("ignores a hiccup", () => {
		const quality = createQuality();
		run(quality, 20, 0.05);
		run(quality, 100, 1 / 60);
		run(quality, 40, 0.05);
		expect(quality.scale).toBe(1);
	});

	test("steps down while frames stay slow, and stops at half", () => {
		const quality = createQuality();
		run(quality, 45, 0.06);
		expect(quality.scale).toBe(0.85);
		// Coarser is quicker, though never quick.
		for (let i = 0; i < 1000; i++) quality.step(0.027 + quality.scale * 0.03);
		expect(quality.scale).toBe(0.5);
	});

	test("restores full resolution where fewer pixels are no quicker", () => {
		const quality = createQuality();
		run(quality, 2000, 1 / 30);
		expect(quality.scale).toBe(1);
		expect(quality.step(1 / 30)).toBe(false);
	});

	test("says when the scale changes", () => {
		const quality = createQuality();
		const changes = Array.from({ length: 45 }, () => quality.step(0.033));
		expect(changes.filter(Boolean)).toHaveLength(1);
	});

	test("comes back up once frames are quick again", () => {
		const quality = createQuality();
		run(quality, 45, 0.033);
		run(quality, 600, 1 / 60);
		expect(quality.scale).toBe(1);
	});

	test("gives up on a level that has failed twice", () => {
		const quality = createQuality();
		for (let i = 0; i < 2; i++) {
			run(quality, 45, 0.033);
			run(quality, 600, 1 / 60);
		}
		expect(quality.scale).toBe(0.85);
	});
});
