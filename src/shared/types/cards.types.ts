/** Accent a card wears on its kicker and badge. */
type CardAccent = "pink" | "cyan" | "acid" | "violet";

/**
 * One card's words.
 *
 * @remarks Copy is the owner's own, or plain fact from the evidence on hand.
 * Do not add claims.
 */
type CardData = {
	/** Stable id for labels and anchors. */
	id: string;
	/** What kind of card this is: "Work", "Side project", "Study". */
	kicker: string;
	/** First word of the title, set small. */
	lead: string;
	/** Rest of the title, set large. */
	rest: string;
	/** One line under the title. */
	line: string;
	/** Dates or progress, one short string. */
	facts: string;
	/** Technologies, one short string; empty when there are none. */
	tags: string;
	/** Colour of the kicker and badge. */
	accent: CardAccent;
};

/** The three card designs, each drawn from one of the settled spaces. */
type CardThemeId = "gargantua" | "mosaic" | "ribbon";

/** One card design, as the picker lists it. */
type CardThemeSpec = {
	/** Identifier and URL hash. */
	id: CardThemeId;
	/** Display name. */
	name: string;
	/** The space it is drawn from. */
	space: string;
	/** One-line description shown under the picker. */
	caption: string;
};

/** The five ways the cards arrive and leave. */
type MotionId = "rise" | "deal" | "unfold" | "drift" | "bloom";

/** One intro and outro, as the picker lists it and the carousel plays it. */
type MotionSpec = {
	/** Identifier and URL hash. */
	id: MotionId;
	/** Display name. */
	name: string;
	/** One line on how the cards move. */
	caption: string;
	/** Seconds the whole intro takes, last card included. */
	intro: number;
	/** Seconds the outro takes; shorter, because leaving should not hold anyone. */
	outro: number;
	/** Share of the run the start of one card trails the one before, `0` to `0.2`. */
	stagger: number;
	/** Which card goes first: the chosen one and outwards, or from one end. */
	order: "centre" | "left" | "right";
};

/** What the picker asks the page for; anything left out stays as it is. */
type CardsPick = {
	/** A card design. */
	theme?: CardThemeId;
	/** An intro and outro. */
	motion?: MotionId;
	/** `true` to play the outro and then the intro again. */
	replay?: boolean;
};

/** What the carousel reports once drawn. */
type CardsShown = {
	/** The design showing. */
	theme: CardThemeId;
	/** The intro and outro in use. */
	motion: MotionId;
};

/** How the Fan is bent for one card design. */
type FanTune = {
	/** Turn between neighbouring cards, in degrees. */
	step: number;
	/** Turn about the vertical axis between neighbours, in degrees. */
	twist: number;
	/** Drop per card away from the chosen one, in card widths. */
	stair: number;
};

/**
 * Where one card sits in a carousel.
 *
 * @remarks Lengths are in card widths, so a layout scales with the card.
 * Angles are degrees.
 */
type CardPose = {
	/** Shift right of the centre. */
	x: number;
	/** Shift down from the centre. */
	y: number;
	/** Shift towards the viewer. */
	z: number;
	/** Turn about the vertical axis. */
	ry: number;
	/** Turn in the plane of the screen. */
	rz: number;
	/** Size multiplier. */
	scale: number;
	/** `0` hidden, `1` solid. */
	opacity: number;
	/** Paint order; higher is in front. */
	layer: number;
};

export type {
	CardAccent,
	CardData,
	CardPose,
	CardsPick,
	CardsShown,
	CardThemeId,
	CardThemeSpec,
	FanTune,
	MotionId,
	MotionSpec,
};
