import type { CardData } from "../types/cards.types";

/**
 * The owner's four phases, oldest first, behind the Gate.
 *
 * @remarks Tightened from the owner's own timeline on the previous site. Do not
 * add claims.
 */
const JOURNEY: readonly CardData[] = [
	{
		id: "anna-university",
		kicker: "Study",
		lead: "Anna",
		rest: "University",
		line: "B.E. Electronics and Communication Engineering.",
		facts: "2014 to 2018",
		tags: "Networks / Architecture / Assembly",
		accent: "pink",
		story:
			"Eight semesters of signals, circuits and systems. Computer networks showed me why the internet is built the way it is. Writing 8085 and 8086 assembly, I felt like a hacker.",
	},
	{
		id: "zoho",
		kicker: "Work",
		lead: "Zoho",
		rest: "Corporation",
		line: "Technical Membership Staff.",
		facts: "2018 to 2021",
		tags: "Ember.js / SASS / Hugo / Jest",
		accent: "acid",
		story:
			"Honestly, the best phase of my life. Web developer intern, frontend developer, then Product Owner on Zoho Books and Inventory, steering the roadmap for Inventory integrations.",
	},
	{
		id: "warwick",
		kicker: "Study",
		lead: "Warwick",
		rest: "Business School",
		line: "MSc Management of Information Systems and Digital Innovation.",
		facts: "2021 to 2022",
		tags: "Analytics / AI / R / Python",
		accent: "violet",
		story:
			"Instinct only takes you so far in managing people. So I left the job for the UK: not computer science, not an MBA, but the space between, where information systems get decided, built and occasionally ignored.",
	},
	{
		id: "pixel-toys",
		kicker: "Work",
		lead: "Pixel",
		rest: "Toys",
		line: "Senior Web Engineer.",
		facts: "2022 to present",
		tags: "Performance / AWS as code / Mentoring",
		accent: "cyan",
		story:
			"A games studio by identity, serious engineering by necessity, serving millions. We pick the stack and build from scratch. It taught me that web development is not web engineering.",
	},
];

export { JOURNEY };
