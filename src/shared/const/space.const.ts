import type { SpaceFamily, SpaceId, SpaceSpec } from "../types/space.types";

/** Window event the picker sends to ask for a space; detail is a {@link SpaceId}. */
const SPACE_PICK_EVENT = "space:pick";

/** Window event the stage sends once a space is showing; detail is a {@link SpaceId}. */
const SPACE_SHOWN_EVENT = "space:shown";

/** Seconds the fade between two spaces takes each way. */
const FADE_SECONDS = 0.28;

/** Sky, camera and grade of the Gate. */
const GATE_SCENE = {
	sky: {
		zenith: "#020418",
		horizon: "#0a1650",
		nebula: ["#1a35c8", "#7a2bd6", "#2a8cff"],
		nebulaAmount: 0.55,
		stars: 1,
		band: 0.5,
	},
	fog: 0.0065,
	camera: {
		eye: [0, 5.4, 12],
		look: [0, 3.8, -36],
		fov: 54,
		drift: [1.3, 0.4, 2],
	},
	grade: { bloom: 0.5, radius: 0.6, threshold: 0.95, exposure: 1.05 },
} as const satisfies Omit<
	SpaceSpec,
	"id" | "family" | "name" | "caption" | "alt"
>;

/** Sky, camera and grade of the Prism. */
const PRISM_SCENE = {
	sky: {
		zenith: "#01030a",
		horizon: "#06283c",
		nebula: ["#0d6a8a", "#20d6b4", "#3a2bd0"],
		nebulaAmount: 0.6,
		stars: 0.95,
		band: 0.6,
	},
	fog: 0.007,
	camera: {
		eye: [0, 1.5, 12],
		look: [0, 4.6, -34],
		fov: 54,
		drift: [1.3, 0.4, 2],
	},
	grade: { bloom: 0.5, radius: 0.6, threshold: 0.95, exposure: 1.05 },
} as const satisfies Omit<
	SpaceSpec,
	"id" | "family" | "name" | "caption" | "alt"
>;

/** Camera and fog of the light-speed space. */
const SPEED_SCENE = {
	fog: 0.004,
	camera: {
		eye: [0, 5.4, 14],
		look: [0, 6, -60],
		fov: 72,
		drift: [0.7, 0.25, 0.4],
	},
} as const satisfies Pick<SpaceSpec, "fog" | "camera">;

/** Sky, viewpoint and grade of the flight toward the black hole. */
const INFALL_SCENE = {
	sky: {
		zenith: "#030203",
		horizon: "#1c0a06",
		nebula: ["#6a1c08", "#b8501a", "#10324a"],
		nebulaAmount: 0.4,
		stars: 0.95,
		band: 0.35,
	},
	fog: 0.0055,
	camera: {
		eye: [0, 5.4, 12],
		look: [0, 3.8, -36],
		fov: 54,
		drift: [1.3, 0.4, 2],
	},
	grade: { bloom: 0.55, radius: 0.8, threshold: 0.9, exposure: 1 },
} as const;

/**
 * The chosen spaces, one each. Colours drive the shared sky, fog and
 * grade; each space's own geometry lives in its builder.
 */
const SPACES = [
	{
		id: "blades",
		family: "gate",
		name: "Blades",
		caption: "Mind the edges. All several hundred of them.",
		alt: "A forest of upright chrome slivers and bars of cold light streams past toward a thin glowing door that stays ahead.",
		...GATE_SCENE,
	},
	{
		id: "infall",
		family: "eclipse",
		name: "Infall",
		caption: "Black rock, split and glowing, going where you are going.",
		alt: "Tumbling black boulders veined with molten light, and embers, fly past toward a black hole that stays ahead.",
		...INFALL_SCENE,
	},
	{
		id: "shards",
		family: "prism",
		name: "Shards",
		caption: "A storm of cut crystal, all of it leaving.",
		alt: "Hundreds of tumbling iridescent crystals and slivers of light fly past toward a glass blade that stays ahead.",
		...PRISM_SCENE,
	},
	{
		id: "nebula",
		family: "speed",
		name: "Nebula",
		caption: "Through a stellar nursery. Nobody woke up.",
		alt: "Clouds of rose, teal, violet and amber gas lit from within roll past, with bright stars flaring among them.",
		sky: {
			zenith: "#02020c",
			horizon: "#02020c",
			nebula: ["#3a0f5a", "#7a1a3a", "#064a5a"],
			nebulaAmount: 0.4,
			stars: 1,
			band: 0.5,
		},
		...SPEED_SCENE,
		grade: { bloom: 0.55, radius: 0.55, threshold: 0.9, exposure: 1 },
	},
] as const satisfies readonly SpaceSpec[];

/** The four spaces, with the key that jumps to each. */
const SPACE_FAMILIES = [
	{ id: "gate", name: "Gate", key: "g" },
	{ id: "eclipse", name: "Eclipse", key: "e" },
	{ id: "prism", name: "Prism", key: "p" },
	{ id: "speed", name: "Lightspeed", key: "l" },
] as const satisfies readonly {
	id: SpaceFamily;
	name: string;
	key: string;
}[];

/** Space shown when the URL names none. */
const DEFAULT_SPACE: SpaceId = "infall";

/** Ids in picker order. */
const SPACE_IDS: readonly SpaceId[] = SPACES.map((space) => space.id);

export {
	DEFAULT_SPACE,
	FADE_SECONDS,
	SPACE_FAMILIES,
	SPACE_IDS,
	SPACE_PICK_EVENT,
	SPACE_SHOWN_EVENT,
	SPACES,
};
