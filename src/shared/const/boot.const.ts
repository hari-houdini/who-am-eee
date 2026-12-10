import type { BootStep } from "../types/boot.types";

/** Window event sent as each thing is made ready; detail is a `BootStep`. */
const BOOT_STEP_EVENT = "boot:step";

/** Window event that lifts the loading screen at once: there is nothing to wait for. */
const BOOT_SKIP_EVENT = "boot:skip";

/**
 * Window event the loading screen sends as it starts to lift; detail is
 * `{ skipped }`, true when it lifts because there is nothing to wait for.
 */
const BOOT_LEAVE_EVENT = "boot:leave";

/** Window event the loading screen sends as it takes itself away. */
const BOOT_DONE_EVENT = "boot:done";

/** Everything waited for. */
const BOOT_STEPS = [
	"fonts",
	"cube",
	"code",
	"face0",
	"face1",
	"face2",
	"face3",
] as const satisfies readonly BootStep[];

export {
	BOOT_DONE_EVENT,
	BOOT_LEAVE_EVENT,
	BOOT_SKIP_EVENT,
	BOOT_STEP_EVENT,
	BOOT_STEPS,
};
