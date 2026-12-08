import { describe, expect, test } from "bun:test";
import type { DialInput, DialState } from "../types/dial.types";
import { loopPath, sparkPath, stepDial } from "./dial.utils";

/** Feeds inputs to a fresh dial. */
function run(...inputs: DialInput[]) {
	let state: DialState = { mode: "closed", tapped: false };
	const phases: string[] = [];
	for (const input of inputs) {
		const step = stepDial(state, input);
		state = step.state;
		if (step.phase) phases.push(step.phase);
	}
	return { ...state, phases };
}

describe("stepDial", () => {
	test("opens after a full hold and stays open on release", () => {
		expect(run("down", "elapsed", "up")).toEqual({
			mode: "open",
			tapped: false,
			phases: ["charge", "open"],
		});
	});
	test("a single tap does not open", () => {
		expect(run("down", "up").mode).toBe("closed");
	});
	test("a second quick tap opens", () => {
		expect(run("down", "up", "down", "up").mode).toBe("open");
	});
	test("a forgotten tap does not count", () => {
		expect(run("down", "up", "forget", "down", "up").mode).toBe("closed");
	});
	test("opens at once from the keyboard, even mid-hold", () => {
		expect(run("activate").mode).toBe("open");
		expect(run("down", "activate").mode).toBe("open");
	});
	test("closes on press, dismiss or activate", () => {
		for (const input of ["down", "dismiss", "activate"] as const) {
			expect(run("activate", input).mode).toBe("closed");
		}
	});
	test("a cancelled hold goes back to closed", () => {
		expect(run("down", "cancel").phases).toEqual(["charge", "cancel"]);
		expect(run("down", "dismiss").mode).toBe("closed");
	});
	test("ignores inputs that mean nothing in a mode", () => {
		expect(run("up", "elapsed", "dismiss").phases).toEqual([]);
		expect(run("down", "down").mode).toBe("charging");
		expect(run("activate", "elapsed").mode).toBe("open");
	});
});

describe("loopPath", () => {
	test("is deterministic", () => {
		expect(loopPath(3)).toBe(loopPath(3));
	});
});

describe("sparkPath", () => {
	test("is deterministic and changes with the seed", () => {
		expect(sparkPath(4)).toBe(sparkPath(4));
		expect(sparkPath(4)).not.toBe(sparkPath(5));
	});
	test("is drawable path data that stays near the border", () => {
		for (let seed = 1; seed <= 15; seed++) {
			const path = sparkPath(seed);
			expect(path.startsWith("M")).toBe(true);
			for (const value of path.split(/[ML ]/).filter(Boolean).map(Number)) {
				expect(value).toBeGreaterThan(-25);
				expect(value).toBeLessThan(125);
			}
		}
	});
});
