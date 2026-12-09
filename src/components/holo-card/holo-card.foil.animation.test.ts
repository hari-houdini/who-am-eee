import { describe, expect, test } from "bun:test";
import { foilUrlFor, pearlStops } from "./holo-card.foil.animation";

/** A canvas that only notes what was asked of it. */
function fakeCanvas(options: { conic?: boolean; blob?: boolean } = {}) {
	const calls: string[] = [];
	const gradient = { addColorStop: () => {} };
	const ctx = {
		fillRect: () => calls.push("fill"),
		createLinearGradient: () => gradient,
		...(options.conic === false ? {} : { createConicGradient: () => gradient }),
	};
	const canvas = {
		getContext: () => ctx,
		toBlob: (done: (blob: Blob | null) => void) =>
			done(options.blob === false ? null : new Blob(["x"])),
	};
	return { calls, make: () => canvas as unknown as HTMLCanvasElement };
}

describe("pearlStops", () => {
	test("runs from one end to the other, starting each run on the first", () => {
		const stops = pearlStops();
		expect(stops[0]).toEqual({ offset: 0, colour: 0 });
		expect(stops.at(-1)?.offset).toBeCloseTo(1);
		expect(stops.at(-1)?.colour).toBe(0);
		expect(stops.every((stop) => stop.offset <= 1.000001)).toBe(true);
	});
});

describe("foilUrlFor", () => {
	test("paints the swirl and the bands once for a set of colours", async () => {
		const canvas = fakeCanvas();
		const colours = ["a1", "b1", "c1", "d1", "e1"];
		const url = await foilUrlFor(colours, canvas.make);
		expect(url).toStartWith("blob:");
		expect(await foilUrlFor(colours, canvas.make)).toBe(url);
		expect(canvas.calls).toHaveLength(2);
	});

	test("keeps the bands alone without conic gradients", async () => {
		const canvas = fakeCanvas({ conic: false });
		await foilUrlFor(["a2", "b2", "c2", "d2", "e2"], canvas.make);
		expect(canvas.calls).toHaveLength(1);
	});

	test("gives up without all five colours", async () => {
		expect(await foilUrlFor(["a", "b"])).toBeNull();
		expect(await foilUrlFor(["a", "b", "", "d", "e"])).toBeNull();
	});

	test("gives up without a 2D canvas or a picture", async () => {
		const none = { getContext: () => null } as unknown as HTMLCanvasElement;
		expect(
			await foilUrlFor(["a3", "b3", "c3", "d3", "e3"], () => none),
		).toBeNull();
		const canvas = fakeCanvas({ blob: false });
		expect(
			await foilUrlFor(["a4", "b4", "c4", "d4", "e4"], canvas.make),
		).toBeNull();
	});
});
