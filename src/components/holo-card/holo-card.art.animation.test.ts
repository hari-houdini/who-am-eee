import { describe, expect, test } from "bun:test";
import { artUrlFor, sceneUrlFor } from "./holo-card.art.animation";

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
		toBlob: (done: (blob: Blob) => void) =>
			done(new Blob(["x"], { type: "image/webp" })),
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

describe("sceneUrlFor", () => {
	test("knows only the scenes there are", async () => {
		const create = () => fakeCanvas(fakeGl(true));
		for (const scene of [
			"",
			"land:4",
			"nope:0:30",
			"crystal:3:30",
			"crystal:0:101",
			"crystal:0",
		]) {
			expect(await sceneUrlFor(scene, create)).toBeNull();
		}
	});
	test("without WebGL there is no painting", async () => {
		expect(await sceneUrlFor("land:0", () => fakeCanvas(null))).toBeNull();
	});
	test("a painting that cannot be encoded is none", async () => {
		const create = () =>
			Object.assign(fakeCanvas(fakeGl(true)), {
				toBlob: (done: (blob: null) => void) => done(null),
			});
		expect(await sceneUrlFor("land:1", create)).toBeNull();
	});
	test("paints each scene once", async () => {
		let made = 0;
		const create = () => {
			made++;
			return fakeCanvas(fakeGl(true));
		};
		for (const scene of ["land:3", "crystal:2:50"]) {
			const [first, again] = await Promise.all([
				sceneUrlFor(scene, create),
				sceneUrlFor(scene, create),
			]);
			expect(first).toStartWith("blob:");
			expect(again).toBe(first as string);
		}
		expect(made).toBe(2);
	});
});
