import { describe, expect, test } from "bun:test";
import {
	approach,
	createLoop,
	envelope,
	prepareMark,
	readTints,
	trace,
} from "./mark.utils";

describe("envelope", () => {
	test("holds the ends still and frees the middle", () => {
		expect(envelope(0)).toBe(0);
		expect(envelope(0.5)).toBeCloseTo(1);
		expect(envelope(1)).toBeCloseTo(0);
		expect(envelope(2)).toBeCloseTo(0);
	});
});

describe("approach", () => {
	test("closes on the target and then arrives", () => {
		const half = approach(0, 1, 0.1);
		expect(half).toBeGreaterThan(0);
		expect(half).toBeLessThan(1);
		expect(approach(0.999, 1, 0.1)).toBe(1);
		expect(approach(1, 0, 10)).toBe(0);
	});
});

describe("trace", () => {
	test("runs from edge to edge", () => {
		const across: number[] = [];
		const ctx = {
			beginPath: () => {},
			stroke: () => {},
			moveTo: (x: number) => across.push(x),
			lineTo: (x: number) => across.push(x),
		} as unknown as CanvasRenderingContext2D;
		trace(ctx, 56, () => 16);
		expect(across[0]).toBe(4);
		expect(across.at(-1)).toBe(52);
	});
});

describe("prepareMark", () => {
	test("sizes the canvas by the pixel density, at most three", () => {
		const scales: number[] = [];
		const canvas = {
			width: 0,
			height: 0,
			getContext: () => ({ scale: (x: number) => scales.push(x) }),
		} as unknown as HTMLCanvasElement;
		for (const [density, wanted] of [
			[0, 1],
			[2, 2],
			[4, 3],
		] as const) {
			Object.assign(globalThis, { window: { devicePixelRatio: density } });
			prepareMark(canvas);
			expect(canvas.width).toBe(56 * wanted);
			expect(scales.at(-1)).toBe(wanted);
		}
		Reflect.deleteProperty(globalThis, "window");
	});
});

describe("readTints", () => {
	test("reads the tokens as colours", () => {
		Object.assign(globalThis, {
			getComputedStyle: () => ({
				getPropertyValue: (name: string) =>
					name === "--loud" ? " #fff" : " 1 2 3",
			}),
		});
		const tints = readTints({} as Element);
		expect(tints.light).toBe("#fff");
		expect(tints.cool).toBe("rgb(1 2 3)");
		Reflect.deleteProperty(globalThis, "getComputedStyle");
	});
});

describe("createLoop", () => {
	test("gives no time on waking and never more than the longest", () => {
		const queue: ((now: number) => void)[] = [];
		Object.assign(globalThis, {
			requestAnimationFrame: (step: (now: number) => void) => queue.push(step),
		});
		const seen: [number, number][] = [];
		const loop = createLoop((dt, now) => {
			seen.push([dt, now]);
			return seen.length < 3;
		}, 0.1);
		loop.run();
		for (const now of [1000, 1016, 9000]) queue.shift()?.(now);
		loop.run();
		queue.shift()?.(20_000);
		expect(seen).toEqual([
			[0, 1000],
			[0.016, 1016],
			[0.1, 9000],
			[0, 20_000],
		]);
		Reflect.deleteProperty(globalThis, "requestAnimationFrame");
	});

	test("runs one frame at a time until told no more, or halted", () => {
		const queue: ((now: number) => void)[] = [];
		let cancelled = 0;
		Object.assign(globalThis, {
			requestAnimationFrame: (step: (now: number) => void) => queue.push(step),
			cancelAnimationFrame: () => cancelled++,
		});
		let left = 2;
		const loop = createLoop(() => --left > 0);
		loop.run();
		loop.run();
		expect(queue.length).toBe(1);
		queue.shift()?.(performance.now() + 16);
		expect(queue.length).toBe(1);
		queue.shift()?.(performance.now() + 32);
		expect(queue.length).toBe(0);
		loop.run();
		loop.halt();
		loop.halt();
		expect(cancelled).toBe(1);
		Reflect.deleteProperty(globalThis, "requestAnimationFrame");
		Reflect.deleteProperty(globalThis, "cancelAnimationFrame");
	});
});
