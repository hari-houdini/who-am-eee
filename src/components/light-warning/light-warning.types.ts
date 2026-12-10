import type { MarkFrame } from "../../shared/types/mark.types";

/** Where the warning stands in its life on screen. */
type WarningState = "waiting" | "entering" | "shown" | "lifting" | "away";

/** What one frame of the warning's picture depends on. */
type SceneFrame = {
	/** Seconds of slow motion; frozen for those who ask for less motion. */
	time: number;
	/** 0 while only the dot is there, 1 with the object whole. */
	bloom: number;
	/** 0 until the warning gives way, 1 once its object has gone. */
	leave: number;
	/** The pointer, eased, from -1 to 1 on each axis, y up. */
	pointer: readonly [x: number, y: number];
	/** How far the object stands above centre, in fractions of the short side. */
	lift: number;
};

/** What the note's mark depends on. */
type NoteFrame = MarkFrame & {
	/** 0 at rest, 1 reached for. */
	pull: number;
};

export type { NoteFrame, SceneFrame, WarningState };
