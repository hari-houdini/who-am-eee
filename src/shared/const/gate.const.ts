import type { GateLook } from "../types/space.types";

/** Depth of the doorway: beyond the far end of the run. */
const DOOR_Z = -240;

/** Growth of the door there, so that so far off it still stands tall. */
const DOOR_SCALE = 4.2;

/** Width of the opening before the slit narrows it. */
const DOOR_WIDTH = 4.6;

/** Height of the opening before its frame. */
const DOOR_HEIGHT = 10;

/** Thickness of the polished frame around the opening. */
const FRAME = 0.8;

/** The light of the Gate. Colours are CSS hex. */
const GATE_LOOK: GateLook = {
	frame: "#aadcf0",
	portalLow: "#0a5a8a",
	portalHigh: "#ffffff",
	rimLeft: "#38c8ff",
	rimRight: "#ffffff",
};

export { DOOR_HEIGHT, DOOR_SCALE, DOOR_WIDTH, DOOR_Z, FRAME, GATE_LOOK };
