import type { SpaceFamily, SpaceId, SpaceSpec } from "../types/space.types";

/** Window event the picker sends to ask for a space; detail is a {@link SpaceId}. */
const SPACE_PICK_EVENT = "space:pick";

/** Window event the stage sends once a space is showing; detail is a {@link SpaceId}. */
const SPACE_SHOWN_EVENT = "space:shown";

/** Ripples the water can hold at once; the shader declares the same number. */
const DROP_SLOTS = 10;

/** Dust motes per scene; the project budget caps background particles at 200. */
const DUST_COUNT = 160;

/** Seconds the fade between two spaces takes each way. */
const FADE_SECONDS = 0.28;

/** Sky, water, camera and grade shared by every Gate variation. */
const GATE_SCENE = {
	sky: {
		zenith: "#020418",
		horizon: "#0a1650",
		nebula: ["#1a35c8", "#7a2bd6", "#2a8cff"],
		nebulaAmount: 0.55,
		stars: 1,
		band: 0.5,
	},
	fog: 0.008,
	camera: {
		eye: [0, 1.7, 14],
		look: [0, 5, -40],
		fov: 56,
		drift: [1.1, 0.4, 2.4],
	},
	water: {
		deep: "#02061c",
		reflect: 0.82,
		ripple: 0.8,
		source: [0, -34, 5],
	},
	grade: { bloom: 0.45, radius: 0.5, threshold: 0.95, exposure: 1.05 },
	dust: "#7fc8ff",
} as const satisfies Omit<
	SpaceSpec,
	"id" | "family" | "name" | "caption" | "alt"
>;

/** Sky, water, camera and grade shared by every Prism variation. */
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
	water: {
		deep: "#02080e",
		reflect: 0.8,
		ripple: 0.85,
		source: [0, -28, 6],
	},
	grade: { bloom: 0.5, radius: 0.6, threshold: 0.95, exposure: 1.05 },
	dust: "#8bffe0",
} as const satisfies Omit<
	SpaceSpec,
	"id" | "family" | "name" | "caption" | "alt"
>;

/** Camera and water shared by the light-speed space. */
const SPEED_SCENE = {
	fog: 0.004,
	camera: {
		eye: [0, 5.4, 14],
		look: [0, 6, -60],
		fov: 72,
		drift: [0.7, 0.25, 0.4],
	},
	water: {
		deep: "#020208",
		reflect: 0.86,
		ripple: 0.6,
		source: [0, -24, 7],
	},
} as const satisfies Pick<SpaceSpec, "fog" | "camera" | "water">;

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
	water: {
		deep: "#070304",
		reflect: 0.82,
		ripple: 0.9,
		source: [0, -24, 7],
	},
	grade: { bloom: 0.55, radius: 0.8, threshold: 0.9, exposure: 1 },
	dust: "#ffb04a",
} as const;

/**
 * The chosen spaces, one each. Colours drive the shared sky, fog,
 * water and grade; each space's own geometry lives in its builder.
 */
const SPACES = [
	{
		id: "mosaic",
		family: "gate",
		name: "Mosaic",
		caption: "Diamond mosaic blocks and a door thin as a blade of light.",
		alt: "A canyon of blocks with a diamond mosaic pattern leads to a tall, narrow polished slit of white and cyan light over black water.",
		...GATE_SCENE,
	},
	{
		id: "infall",
		family: "eclipse",
		name: "Infall",
		caption: "Black rock, split and glowing, going where you are going.",
		alt: "Tumbling black boulders veined with molten light, and embers, fly past toward a black hole that stays ahead.",
		...INFALL_SCENE,
		travel: true,
	},
	{
		id: "shards",
		family: "prism",
		name: "Shards",
		caption: "A storm of cut crystal, all of it leaving.",
		alt: "Hundreds of tumbling iridescent crystals and slivers of light fly past toward a glass blade that stays ahead.",
		...PRISM_SCENE,
		travel: true,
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
		dust: "#ffffff",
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
	DROP_SLOTS,
	DUST_COUNT,
	FADE_SECONDS,
	SPACE_FAMILIES,
	SPACE_IDS,
	SPACE_PICK_EVENT,
	SPACE_SHOWN_EVENT,
	SPACES,
};
