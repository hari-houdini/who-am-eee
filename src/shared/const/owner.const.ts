/**
 * Who the site is about. Everything else about them is in the journey, project,
 * skill and social constants.
 */
const OWNER = {
	name: "Hari Hara Sudhan Shaktivel",
	alias: "Hari Houdini",
	url: "https://harihoudini.dev/",
	/** What the owner does, as a search engine should read it. */
	role: "Senior TypeScript Web Engineer",
	/**
	 * The page's title. The full name leads: "Hari Houdini" alone is taken for a
	 * misspelling of a magician, and the role is what a search for the work uses.
	 */
	title: "Hari Hara Sudhan Shaktivel (Hari Houdini), TypeScript Engineer",
	/** What the site is made from, in a clause. */
	craft: "WebGL, native web components and Bun, no framework",
} as const;

export { OWNER };
