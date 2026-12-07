import { describe, expect, test } from "bun:test";
import { GATE_LOOKS } from "./gate.const";
import { SPACES } from "./space.const";

describe("GATE_LOOKS", () => {
	test("every gate has a look, and nothing else does", () => {
		const ids = SPACES.filter((s) => s.family === "gate").map((s) => s.id);
		expect(Object.keys(GATE_LOOKS).sort()).toEqual([...ids].sort());
	});
});
