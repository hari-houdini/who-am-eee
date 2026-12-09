import type { Project } from "../types/project.types";

/**
 * The owner's side projects, deepest last.
 *
 * @remarks Copy is the owner's own, carried over from the previous site. Do not
 * add claims; progress is the owner's estimate.
 */
const PROJECTS = [
	{
		slug: "gone-bad",
		lead: "Gone",
		rest: "Bad",
		ghost: "Bad",
		tagline: "A food expiry tracker that judges you for letting things rot.",
		overview:
			"An app that tracks what's in your fridge and warns you before it goes bad, to stop wasting food. It would have AI-powered photo recognition, a RAG pipeline, multi-user kitchens, and notifications written to roast users for forgetting about that lettuce. The scope crept. I let it.",
		started: "03/2026",
		progress: 30,
		stack: [
			"Expo SDK 52",
			"React Native",
			"Supabase",
			"Gemini 2.0 Flash",
			"RAG pipeline",
		],
		url: "https://github.com/hari-houdini/gone-bad",
	},
	{
		slug: "me-portfolio",
		lead: "Me",
		rest: "Portfolio",
		ghost: "Me",
		tagline:
			"A not-so-serious portfolio site because market demands me to have one.",
		overview:
			"This site. One page: a WebGL cube whose four faces open into spaces drawn in code, built with native web components and Bun, no framework. It's not a real portfolio, but it's a portfolio. I'm not sure what I'm doing with it, but I'm learning things the hard way, on purpose.",
		started: "06/2026",
		progress: 70,
		stack: ["WebGL", "Web Components", "BunJS", "Cloudflare", "SEO"],
		url: "https://github.com/hari-houdini/who-am-eee",
	},
	{
		slug: "yo-mama",
		lead: "Yo",
		rest: "Mama",
		ghost: "Roast",
		tagline:
			"An AI roast battle app. The one project that actually shipped something.",
		overview:
			"Built to let users battle Gemini AI in 'yo mama' roast exchanges, using Angular 19's SSR/SSG. Beta-tested with my friends. The planned Rust backend never happened (it's still on the to-do list) but the frontend made it further than I expected.",
		started: "01/2025",
		progress: 50,
		stack: ["Angular 19", "RxJS", "SSR/SSG", "Rust", "Gemini"],
		url: "https://github.com/hari-houdini/yo-mama",
	},
] as const satisfies readonly Project[];

export { PROJECTS };
