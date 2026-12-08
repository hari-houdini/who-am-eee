import { describe, expect, test } from "bun:test";
import { createProgram, programsReady } from "./webgl.utils";

/**
 * @returns A context that only keeps count, with `done` and `ok` deciding what
 * the driver answers.
 */
function fakeContext() {
	const state = {
		done: false,
		ok: true,
		linkChecks: 0,
		bound: [] as string[],
	};
	const gl = {
		COMPLETION_STATUS_KHR: 1,
		LINK_STATUS: 2,
		createProgram: () => ({}),
		createShader: () => ({}),
		shaderSource: () => {},
		compileShader: () => {},
		attachShader: () => {},
		linkProgram: () => {},
		bindAttribLocation: (_: unknown, location: number, name: string) =>
			state.bound.push(`${location}:${name}`),
		useProgram: () => {},
		getUniformLocation: () => null,
		getAttachedShaders: () => [],
		getShaderInfoLog: () => "",
		getProgramInfoLog: () => "bad shader",
		getExtension: () => ({ COMPLETION_STATUS_KHR: 1 }),
		getProgramParameter: (_: unknown, what: number) => {
			if (what === 1) return state.done;
			state.linkChecks++;
			return state.ok;
		},
	};
	return { gl: gl as unknown as WebGL2RenderingContext, state };
}

describe("programsReady", () => {
	test("never asks for a result that would make the page wait", () => {
		const { gl, state } = fakeContext();
		createProgram(gl, "v", "f");
		expect(programsReady(gl)).toBe(false);
		expect(state.linkChecks).toBe(0);
	});

	test("says yes once the driver has finished, checking each once", () => {
		const { gl, state } = fakeContext();
		createProgram(gl, "v", "f");
		createProgram(gl, "v", "f");
		state.done = true;
		expect(programsReady(gl)).toBe(true);
		expect(programsReady(gl)).toBe(true);
		expect(state.linkChecks).toBe(2);
	});

	test("throws the driver's log for a program that failed", () => {
		const { gl, state } = fakeContext();
		createProgram(gl, "v", "f");
		state.done = true;
		state.ok = false;
		expect(() => programsReady(gl)).toThrow("bad shader");
	});

	test("a program used early is checked there and then", () => {
		const { gl, state } = fakeContext();
		createProgram(gl, "v", "f").use();
		expect(state.linkChecks).toBe(1);
		expect(programsReady(gl)).toBe(true);
	});
});

describe("createProgram", () => {
	test("puts the named inputs at 0, 1 and so on", () => {
		const { gl, state } = fakeContext();
		createProgram(gl, "v", "f", ["aPosition", "aTrait"]);
		expect(state.bound).toEqual(["0:aPosition", "1:aTrait"]);
	});

	test("throws where no program can be made", () => {
		const { gl } = fakeContext();
		Object.assign(gl, { createProgram: () => null });
		expect(() => createProgram(gl, "v", "f")).toThrow("program");
	});
});
