import { describe, expect, test } from "bun:test";
import { DOOR_Z } from "./gate.const";
import { RUN_FAR } from "./speed.const";

describe("DOOR_Z", () => {
	test("the door stands beyond everything flown past", () => {
		expect(DOOR_Z).toBeLessThan(RUN_FAR);
	});
});
