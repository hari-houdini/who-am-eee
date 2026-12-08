import { BOOT_STEPS } from "../const/boot.const";
import type { BootStep } from "../types/boot.types";

/**
 * @param done - What is ready.
 * @returns Whether nothing is left to wait for.
 */
function bootReady(done: ReadonlySet<BootStep>): boolean {
	return BOOT_STEPS.every((step) => done.has(step));
}

export { bootReady };
