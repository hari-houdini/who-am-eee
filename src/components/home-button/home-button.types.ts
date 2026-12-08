import type { MarkFrame } from "../../shared/types/mark.types";

/** Everything one drawing of the Home mark depends on. */
type HomeFrame = MarkFrame & {
	/** 0 waiting, 1 reached for by the cursor or the keyboard. */
	pull: number;
};

export type { HomeFrame };
