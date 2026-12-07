import type { GateId, GateLook } from "../types/space.types";

/** Inner half-width of the corridor between the block walls. */
const CORRIDOR = 7;

/** Depth of the doorway. */
const DOOR_Z = -46;

/** Width of the opening before the slit narrows it. */
const DOOR_WIDTH = 4.6;

/** Height of the opening before its frame. */
const DOOR_HEIGHT = 10;

/** Thickness of the polished frame around the opening. */
const FRAME = 0.8;

/** How the Gate looks. Colours are CSS hex. */
const GATE_LOOKS: Record<GateId, GateLook> = {
	mosaic: {
		steelDark: "#03081a",
		steelLight: "#7ab8d8",
		frame: "#aadcf0",
		portalLow: "#0a5a8a",
		portalHigh: "#ffffff",
		rimLeft: "#38c8ff",
		rimRight: "#ffffff",
	},
};

export { CORRIDOR, DOOR_HEIGHT, DOOR_WIDTH, DOOR_Z, FRAME, GATE_LOOKS };
