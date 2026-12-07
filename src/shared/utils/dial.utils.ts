import type { DialInput, DialState, DialStep } from "../types/dial.types";
import { createRandom } from "./math.utils";

/**
 * The hold-to-open rules: hold, tap twice, or activate from the keyboard.
 *
 * @param state - Current state.
 * @param input - What happened.
 * @returns The next state and the change to announce.
 */
function stepDial(state: DialState, input: DialInput): DialStep {
	const { mode, tapped } = state;
	const open: DialStep = {
		state: { mode: "open", tapped: false },
		phase: "open",
	};
	const stay: DialStep = { state, phase: null };
	if (input === "forget") {
		return { state: { mode, tapped: false }, phase: null };
	}
	if (mode === "closed") {
		if (input === "activate") return open;
		if (input === "down") {
			return { state: { mode: "charging", tapped }, phase: "charge" };
		}
		return stay;
	}
	if (mode === "charging") {
		if (input === "elapsed" || input === "activate") return open;
		if (input === "up") {
			return tapped
				? open
				: { state: { mode: "closed", tapped: true }, phase: "cancel" };
		}
		if (input === "cancel" || input === "dismiss") {
			return { state: { mode: "closed", tapped: false }, phase: "cancel" };
		}
		return stay;
	}
	if (input === "down" || input === "dismiss" || input === "activate") {
		return { state: { mode: "closed", tapped: false }, phase: "close" };
	}
	return stay;
}

/**
 * A loose, repeated hand-drawn circle in a 100 by 100 box.
 *
 * @param seed - Picks the wobble.
 * @returns Path data for stroking.
 */
function loopPath(seed: number): string {
	const random = createRandom(seed);
	let path = "";
	const turns = 40;
	for (let i = 0; i <= turns; i++) {
		const a = (i / 17) * Math.PI * 2 + seed;
		const r = 42 + random() * 9;
		const x = (50 + Math.cos(a) * r).toFixed(1);
		const y = (50 + Math.sin(a) * r * 0.92).toFixed(1);
		path += i === 0 ? `M${x} ${y}` : `L${x} ${y}`;
	}
	return path;
}

/**
 * A jagged ring of electricity hugging the scribbled border, in the same 100 by
 * 100 box, broken in places and throwing short forks outward.
 *
 * @param seed - Picks the jags.
 * @returns Path data for stroking.
 */
function sparkPath(seed: number): string {
	const random = createRandom(seed);
	const steps = 30;
	const point = (i: number, r: number): string => {
		const a = (i / steps) * Math.PI * 2;
		const x = (50 + Math.cos(a) * r).toFixed(1);
		return `${x} ${(50 + Math.sin(a) * r * 0.92).toFixed(1)}`;
	};
	let path = "";
	let drawing = false;
	for (let i = 0; i <= steps; i++) {
		if (random() < 0.2) {
			drawing = false;
			continue;
		}
		const r = 46 + random() * 7;
		path += `${drawing ? "L" : "M"}${point(i, r)}`;
		drawing = true;
		if (random() < 0.05) {
			path += `L${point(i + 0.5, r + 5)}L${point(i + 1.1, r + 6)}M${point(i, r)}`;
		}
	}
	return path;
}

export { loopPath, sparkPath, stepDial };
