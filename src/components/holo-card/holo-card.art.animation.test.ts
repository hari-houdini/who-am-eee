import { describe, expect, test } from "bun:test";
import { artUrlFor, phaseUrlFor } from "./holo-card.art.animation";

/**
 * A canvas stand-in that records whether it was asked to paint.
 *
 * @param gl - What `getContext` answers.
 * @returns The stand-in.
 */
function fakeCanvas(gl: unknown): HTMLCanvasElement {
	return {
		width: 0,
		height: 0,
		getContext: () => gl,
		toDataURL: () => "data:image/webp;base64,x",
	} as unknown as HTMLCanvasElement;
}

/**
 * A WebGL stand-in whose program links or not.
 *
 * @param links - Whether linking succeeds.
 * @param shaders - Whether shaders can be made.
 * @returns The stand-in.
 */
function fakeGl(links: boolean, shaders = true): unknown {
	const noop = () => ({});
	return new Proxy(
		{},
		{
			get: (_target, key) =>
				key === "getProgramParameter"
					? () => links
					: key === "createShader"
						? () => (shaders ? {} : null)
						: key === "getExtension"
							? () => null
							: noop,
		},
	);
}

describe("artUrlFor", () => {
	test("designs outside light speed have no painting", () => {
		expect(artUrlFor("mosaic", () => fakeCanvas(null))).toBeNull();
	});
	test("without WebGL, shaders or a linked program there is none", () => {
		expect(artUrlFor("doppler", () => fakeCanvas(null))).toBeNull();
		expect(
			artUrlFor("doppler", () => fakeCanvas(fakeGl(true, false))),
		).toBeNull();
		expect(artUrlFor("doppler", () => fakeCanvas(fakeGl(false)))).toBeNull();
	});
	test("paints once and reuses the painting", () => {
		let made = 0;
		const create = () => {
			made++;
			return fakeCanvas(fakeGl(true));
		};
		const first = artUrlFor("doppler", create);
		expect(first).toStartWith("data:image/webp");
		expect(artUrlFor("doppler", create)).toBe(first as string);
		expect(made).toBe(1);
	});
});

describe("phaseUrlFor", () => {
	test("knows only the four phases", async () => {
		const create = () => fakeCanvas(fakeGl(true));
		for (const phase of [-1, 4, 1.5, Number.NaN]) {
			expect(await phaseUrlFor(phase, create)).toBeNull();
		}
	});
	test("without WebGL there is no painting", async () => {
		expect(await phaseUrlFor(0, () => fakeCanvas(null))).toBeNull();
	});
	test("paints each phase once", async () => {
		let made = 0;
		const create = () => {
			made++;
			return fakeCanvas(fakeGl(true));
		};
		const [first, again] = await Promise.all([
			phaseUrlFor(3, create),
			phaseUrlFor(3, create),
		]);
		expect(first).toStartWith("data:image/webp");
		expect(again).toBe(first as string);
		expect(made).toBe(1);
	});
});
