import type { SpaceId } from "../types/space.types";

/** Window event the cube sends once it stands inside a space; detail is a {@link SpaceId}. */
const PASSAGE_THROUGH_EVENT = "passage:through";

/** Window event the page sends to bring the visitor back out of the cube's face. */
const PASSAGE_RETURN_EVENT = "passage:return";

/** What lies behind each face, in face order: front, right, back, left. */
const PASSAGE_SPACES = [
	{ id: "mosaic", name: "Gate" },
	{ id: "gargantua", name: "Eclipse" },
	{ id: "shards", name: "Prism" },
	{ id: "nebula", name: "Lightspeed" },
] as const satisfies readonly { id: SpaceId; name: string }[];

/** How far the flight goes on past a face, in half-widths of the cube. */
const PASSAGE_SPAN = 3;

/** How many units of a space one half-width of the cube stands for. */
const PASSAGE_SCALE = 3.5;

export {
	PASSAGE_RETURN_EVENT,
	PASSAGE_SCALE,
	PASSAGE_SPACES,
	PASSAGE_SPAN,
	PASSAGE_THROUGH_EVENT,
};
