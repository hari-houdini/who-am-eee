import { describe, expect, test } from "bun:test";
import { BOOT_STEPS } from "../const/boot.const";
import type { BootStep } from "../types/boot.types";
import { bootReady } from "./boot.utils";

describe("bootReady", () => {
	test("wants every step", () => {
		expect(bootReady(new Set<BootStep>(BOOT_STEPS))).toBe(true);
		expect(bootReady(new Set<BootStep>(BOOT_STEPS.slice(1)))).toBe(false);
	});
});
