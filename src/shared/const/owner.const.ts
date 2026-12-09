/**
 * Who the site is about. Everything else about them is in the journey, project,
 * skill and social constants.
 */
const OWNER = {
	name: "Hari Hara Sudhan Shaktivel",
	alias: "Hari Houdini",
	url: "https://harihoudini.dev/",
	/**
	 * The owner's job title, as held and as the cards show it. The languages go
	 * in the skills, not in the title.
	 */
	role: "Senior Web Engineer",
	/**
	 * The page's title. The full name leads: "Hari Houdini" alone is taken for a
	 * misspelling of a magician.
	 */
	title: "Hari Hara Sudhan Shaktivel (Hari Houdini), Senior Web Engineer",
	/** Where the owner is, as a reader says it. */
	country: "UK",
	/** The same, as an ISO 3166 code for the structured data. */
	countryCode: "GB",
	/**
	 * What the site is made from, in a clause.
	 *
	 * @remarks Keeps the description within 160 characters, which the tests hold.
	 */
	craft: "TypeScript, WebGL and web components on Bun, no framework",
} as const;

export { OWNER };
