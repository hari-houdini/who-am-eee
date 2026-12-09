/** Locators and expectations for the browser tests. */

/** CSS selectors, those ending in a shadow root's contents named `…Inside`. */
const LOCATORS = {
	veil: "boot-veil",
	nav: "face-nav",
	navButtonInside: ".faces__item",
	navShownInside: ".faces__item--on",
	deckCardsInside: ".deck__cards",
	plain: ".outline",
	cube: "portal-base",
	cubeCanvasInside: "canvas",
	openDeck: (space: string) => `face-deck[space="${space}"][open]`,
} as const;

/** The four sections: the hash that opens each and what the tab is then called. */
const SECTIONS = [
	{ space: "blades", name: "Journey", deck: "card-carousel" },
	{ space: "shards", name: "Projects", deck: "card-carousel" },
	{ space: "nebula", name: "Skills", deck: "skill-cloud" },
	{ space: "infall", name: "Contact", deck: "contact-dial" },
] as const;

/**
 * The most one frame may ask for, measured at full resolution with about a
 * tenth to spare. `megapixels` counts full-screen WebGL passes only.
 */
const BUDGETS = [
	{
		screen: "a large screen",
		viewport: { width: 1920, height: 1080 },
		deviceScaleFactor: 2,
		cube: { megapixels: 49, callbacks: 3 },
		section: { megapixels: 32, callbacks: 5 },
	},
	{
		screen: "a phone",
		viewport: { width: 390, height: 844 },
		deviceScaleFactor: 3,
		cube: { megapixels: 8, callbacks: 3 },
		section: { megapixels: 5.1, callbacks: 5 },
	},
] as const;

/**
 * The slowest the cards and cube may run in any browser, in milliseconds a
 * frame: never under 30 a second typically, and rarely under 14.
 */
const FRAME_LIMITS = { median: 34, p95: 70 } as const;

export { BUDGETS, FRAME_LIMITS, LOCATORS, SECTIONS };
