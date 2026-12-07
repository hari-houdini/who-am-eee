import type {
	CardData,
	CardThemeId,
	CardThemeSpec,
	FanTune,
	MotionId,
	MotionSpec,
} from "../types/cards.types";

/** Window event the picker sends to ask for a design; detail is a {@link CardsPick}. */
const CARDS_PICK_EVENT = "cards:pick";

/** Window event the carousel sends once drawn; detail is a {@link CardsShown}. */
const CARDS_SHOWN_EVENT = "cards:shown";

/** Card design shown when the URL names none. */
const DEFAULT_THEME: CardThemeId = "gargantua";

/** Intro and outro played when the URL names none. */
const DEFAULT_MOTION: MotionId = "rise";

/**
 * The five intros and outros, in picker order.
 *
 * @remarks The outro is the intro run backwards, so a card that came in last
 * leaves first.
 */
const MOTIONS: readonly MotionSpec[] = [
	{
		id: "rise",
		name: "Rise",
		caption: "The cards climb into place from below, centre first.",
		intro: 1.5,
		outro: 0.9,
		stagger: 0.09,
		order: "centre",
	},
	{
		id: "deal",
		name: "Deal",
		caption: "Dealt from the left one by one, each swinging up into the fan.",
		intro: 1.7,
		outro: 1,
		stagger: 0.11,
		order: "left",
	},
	{
		id: "unfold",
		name: "Unfold",
		caption: "Held shut as a single card, then opened like a hand.",
		intro: 1.4,
		outro: 0.9,
		stagger: 0.05,
		order: "centre",
	},
	{
		id: "drift",
		name: "Drift",
		caption: "Turned edge on and drifting in from both sides, settling flat.",
		intro: 1.6,
		outro: 1,
		stagger: 0.08,
		order: "centre",
	},
	{
		id: "bloom",
		name: "Bloom",
		caption: "Out of the depth of the room, the far cards first.",
		intro: 1.8,
		outro: 1,
		stagger: 0.07,
		order: "right",
	},
];

/** The three card designs, in picker order. */
const CARD_THEMES: readonly CardThemeSpec[] = [
	{
		id: "gargantua",
		name: "Gargantua",
		space: "Eclipse",
		caption:
			"A black hole in amber foil, the card ringed by the pull of its own gravity.",
	},
	{
		id: "mosaic",
		name: "Mosaic",
		space: "Gate",
		caption:
			"A slit of light in a lattice of diamonds, cut like pattern-welded steel.",
	},
	{
		id: "ribbon",
		name: "Ribbon",
		space: "Prism",
		caption: "A glass blade wrung through the turn, over waves of violet foil.",
	},
];

/** How the Fan is bent for each design, so the cards hang the way their space moves. */
const FAN_TUNE: Record<CardThemeId, FanTune> = {
	gargantua: { step: 6, twist: 0, stair: 0.012 },
	mosaic: { step: 11, twist: 0, stair: 0.045 },
	ribbon: { step: 12, twist: 9, stair: 0.03 },
};

/**
 * The owner's work and study, in the owner's order.
 *
 * @remarks Only what the evidence on hand states: no roles, duties or claims
 * beyond it.
 */
const CAREER: readonly CardData[] = [
	{
		id: "pixel-toys",
		kicker: "Work",
		lead: "Pixel",
		rest: "Toys",
		line: "Senior Web Engineer.",
		facts: "2022 to present",
		tags: "",
		accent: "cyan",
	},
	{
		id: "zoho",
		kicker: "Work",
		lead: "Zoho",
		rest: "Corporation",
		line: "Before Pixel Toys.",
		facts: "2018 to 2021",
		tags: "",
		accent: "acid",
	},
	{
		id: "warwick",
		kicker: "Study",
		lead: "Warwick",
		rest: "Business School",
		line: "MSc Management of Information Systems and Digital Innovation.",
		facts: "2021 to 2022",
		tags: "",
		accent: "violet",
	},
	{
		id: "anna-university",
		kicker: "Study",
		lead: "Anna",
		rest: "University",
		line: "B.E. Electronics and Communication Engineering.",
		facts: "2014 to 2018",
		tags: "",
		accent: "pink",
	},
];

export {
	CARD_THEMES,
	CARDS_PICK_EVENT,
	CARDS_SHOWN_EVENT,
	CAREER,
	DEFAULT_MOTION,
	DEFAULT_THEME,
	FAN_TUNE,
	MOTIONS,
};
