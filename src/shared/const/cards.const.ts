import type {
	CardThemeId,
	CardThemeSpec,
	FanTune,
	RevealSpec,
} from "../types/cards.types";

/** Window event the carousel sends once drawn; detail is the {@link CardThemeId} showing. */
const CARDS_SHOWN_EVENT = "cards:shown";

/** Card design shown when the URL names none. */
const DEFAULT_THEME: CardThemeId = "gargantua";

/**
 * How the cards come in and go out: held shut as one card, then opened like a
 * hand, the chosen card first. The outro is the intro run backwards, so a card
 * that came in last leaves first.
 */
const REVEAL: RevealSpec = {
	intro: 1.4,
	outro: 0.9,
	stagger: 0.05,
	order: "centre",
};

/** The four card designs, in picker order. */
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
	{
		id: "doppler",
		name: "Doppler",
		space: "Lightspeed",
		caption: "Blue where you are going, red where you have been.",
	},
];

/** How the Fan is bent for each design, so the cards hang the way their space moves. */
const FAN_TUNE: Record<CardThemeId, FanTune> = {
	gargantua: { step: 6, twist: 0, stair: 0.012 },
	mosaic: { step: 11, twist: 0, stair: 0.045 },
	ribbon: { step: 12, twist: 9, stair: 0.03 },
	doppler: { step: 13, twist: -8, stair: 0.02 },
};

export { CARD_THEMES, CARDS_SHOWN_EVENT, DEFAULT_THEME, FAN_TUNE, REVEAL };
