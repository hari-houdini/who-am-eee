import { describe, expect, test } from "bun:test";
import { SCAPE } from "./soundscape.const";
import {
	bell,
	fadeCurve,
	hallImpulse,
	midiHz,
	noiseLoop,
	saturationCurve,
} from "./soundscape.signal.utils";

/** Numbers that repeat, so the tests do. */
function seeded(): () => number {
	let n = 1;
	return () => {
		n = (n * 48271) % 2147483647;
		return n / 2147483647;
	};
}

describe("midiHz", () => {
	test("puts concert A at 440 and an octave at double", () => {
		expect(midiHz(69)).toBe(440);
		expect(midiHz(81)).toBeCloseTo(880);
	});
});

describe("saturationCurve", () => {
	test("is odd, rising and never over full scale", () => {
		const curve = saturationCurve(2, 11);
		expect(curve[0]).toBeCloseTo(-1);
		expect(curve[5]).toBeCloseTo(0);
		expect(curve[10]).toBeCloseTo(1);
		for (let i = 1; i < curve.length; i++) {
			expect(curve[i] as number).toBeGreaterThan(curve[i - 1] as number);
		}
	});
});

describe("fadeCurve", () => {
	test("crosses at equal power", () => {
		const up = fadeCurve(1, true, 5);
		const down = fadeCurve(1, false, 5);
		for (let i = 0; i < 5; i++) {
			expect((up[i] as number) ** 2 + (down[i] as number) ** 2).toBeCloseTo(1);
		}
		expect(up[0]).toBe(0);
	});
});

describe("bell", () => {
	test("starts and ends in silence", () => {
		const curve = bell(9);
		expect(curve[0]).toBeCloseTo(0);
		expect(curve[4]).toBeCloseTo(1);
		expect(curve[8]).toBeCloseTo(0);
	});
});

describe("noiseLoop", () => {
	test("stays in range and joins its end to its start", () => {
		const loop = noiseLoop(48000, seeded());
		let step = 0;
		for (let i = 1; i < loop.length; i++) {
			expect(Math.abs(loop[i] as number)).toBeLessThanOrEqual(1);
			step = Math.max(
				step,
				Math.abs((loop[i] as number) - (loop[i - 1] as number)),
			);
		}
		const join = Math.abs((loop[0] as number) - (loop.at(-1) as number));
		expect(join).toBeLessThanOrEqual(step);
	});
});

describe("hallImpulse", () => {
	test("dies away", () => {
		const impulse = hallImpulse(24000, seeded());
		const loud = (from: number) =>
			impulse.slice(from, from + 2000).reduce((sum, v) => sum + v * v, 0);
		expect(loud(2000)).toBeGreaterThan(loud(21000) * 50);
	});
});

describe("SCAPE", () => {
	test("blends within a chord's stay and keeps its voices even", () => {
		expect(SCAPE.blend).toBeLessThan(SCAPE.hold);
		for (const chord of SCAPE.chords) {
			expect(chord.notes.length).toBe(SCAPE.chords[0].notes.length);
			expect(midiHz(chord.root)).toBeGreaterThan(40);
		}
	});
});
