/**
 * Writes the site's facts as plain text, for whatever does not run the page:
 * `llms.txt`, the structured data and the no-script text. `bun run facts` puts
 * the results into the committed files.
 */

import { JOURNEY } from "../const/journey.const";
import { OWNER } from "../const/owner.const";
import { PASSAGE_SPACES } from "../const/passage.const";
import { PROJECTS } from "../const/project.const";
import { SKILL_GROUPS } from "../const/skills.const";
import { SOCIALS } from "../const/socials.const";
import type { CardData } from "../types/cards.types";
import type { SkillGroup } from "../types/skill.types";
import type { SpaceId } from "../types/space.types";

/** What each section holds, in a few words. */
const HOLDS: Record<SpaceId, string> = {
	blades: "work and study",
	shards: "side projects",
	nebula: "technical and managerial",
	infall: "where to find Hari",
};

/** The order the sections are told in. */
const TOLD: readonly SpaceId[] = ["blades", "shards", "nebula", "infall"];

/** Work and study, newest first. */
const PHASES: readonly CardData[] = [...JOURNEY].reverse();

/** The present job. */
const JOB = PHASES.find((phase) => phase.kicker === "Work");

/**
 * @param phase - A job or a course.
 * @returns Where it was.
 */
function placeOf(phase: CardData): string {
	return `${phase.lead} ${phase.rest}`;
}

/**
 * @param phase - A job or a course.
 * @returns One line: where, what and when.
 */
function lineOf(phase: CardData): string {
	return `${placeOf(phase)}, ${phase.line.replace(/\.$/, "")}, ${phase.facts}`;
}

/**
 * @param text - Any text.
 * @returns It, safe between HTML tags.
 */
function escapeHtml(text: string): string {
	return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
}

/**
 * @param text - Any text.
 * @returns It, safe inside a double-quoted attribute.
 */
function escapeAttr(text: string): string {
	return escapeHtml(text).replaceAll('"', "&quot;");
}

/**
 * @returns What the page says about itself in a search result and in a link
 * preview: who, what job, where, and what it is made from.
 */
function describe(): string {
	return `Portfolio of ${OWNER.name} (${OWNER.alias}), ${OWNER.role} at ${JOB ? placeOf(JOB) : ""}, ${OWNER.country}. ${OWNER.craft[0]?.toUpperCase()}${OWNER.craft.slice(1)}.`;
}

/**
 * @param group - A list of skills.
 * @returns Its heading with its note, as the face shows them together: the note
 * is what tells a reader that "Managerial" means what a senior holds a team to.
 */
function headingOf(group: SkillGroup): string {
	const note = group.note.replace(/^\*+\s*/, "");
	return `${group.title} (${note[0]?.toLowerCase()}${note.slice(1)})`;
}

/**
 * @returns The whole of `llms.txt`.
 */
function renderLlms(): string {
	const sections = TOLD.map((id) => {
		const name = PASSAGE_SPACES.find((space) => space.id === id)?.name;
		return `- [${name}](${OWNER.url}#${id}): ${HOLDS[id]}`;
	});
	const projects = PROJECTS.map(
		(project) =>
			`- [${project.lead} ${project.rest}](${project.url}): ${project.tagline}`,
	);
	const unfinished = PROJECTS.every((project) => project.progress < 100);
	const skills = SKILL_GROUPS.map(
		(group) =>
			`- ${headingOf(group)}: ${group.skills.map((skill) => skill.name).join(", ")}`,
	);
	const contact = SOCIALS.map((social) =>
		social.id === "email"
			? `- [${social.label}](${social.href}): ${social.handle}`
			: `- [${social.label}](${social.href})`,
	);
	return `# ${OWNER.alias}

> The portfolio of ${OWNER.name} (${OWNER.alias}), a ${OWNER.role}. The home
> page is its only page: a WebGL cube whose four faces lead to Journey,
> Projects, Skills and Contact.

The site is drawn with JavaScript and WebGL. This file says the same things in
plain text.

## Sections

${sections.join("\n")}

## Journey

${PHASES.map((phase) => `- ${lineOf(phase)}`).join("\n")}

## Projects${unfinished ? " (all unfinished)" : ""}

${projects.join("\n")}

## Skills

${skills.join("\n")}

## Contact

${contact.join("\n")}
`;
}

/**
 * @returns The structured data `<script>` for the page's head, indented to sit
 * there.
 */
function renderPerson(): string {
	const email = SOCIALS.find((social) => social.id === "email");
	const person = {
		"@context": "https://schema.org",
		"@type": "Person",
		name: OWNER.name,
		alternateName: OWNER.alias,
		jobTitle: OWNER.role,
		description: describe(),
		knowsAbout: SKILL_GROUPS.flatMap((group) =>
			group.skills.map((skill) => skill.name),
		),
		url: OWNER.url,
		address: { "@type": "PostalAddress", addressCountry: OWNER.countryCode },
		email: email?.href,
		worksFor: JOB && { "@type": "Organization", name: placeOf(JOB) },
		alumniOf: PHASES.filter((phase) => phase.kicker === "Study").map(
			(phase) => ({ "@type": "CollegeOrUniversity", name: placeOf(phase) }),
		),
		sameAs: SOCIALS.filter((social) => social.id !== "email").map(
			(social) => social.href,
		),
	};
	const json = JSON.stringify(person, null, "\t")
		// Nothing in the data may end the script early.
		.replaceAll("<", "\\u003c")
		.replaceAll("\n", "\n\t\t\t");
	return `\t\t<script type="application/ld+json">\n\t\t\t${json}\n\t\t</script>`;
}

/**
 * @returns The page's title, description and the tags that preview it, which
 * must all say the same thing.
 */
function renderHead(): string {
	const title = escapeAttr(OWNER.title);
	const text = escapeAttr(describe());
	const image = `${OWNER.url}images/og-image.webp`;
	return [
		`\t\t<title>${escapeHtml(OWNER.title)}</title>`,
		`\t\t<meta name="description" content="${text}">`,
		`\t\t<link rel="canonical" href="${OWNER.url}">`,
		`\t\t<meta property="og:type" content="website">`,
		`\t\t<meta property="og:url" content="${OWNER.url}">`,
		`\t\t<meta property="og:title" content="${title}">`,
		`\t\t<meta property="og:description" content="${text}">`,
		`\t\t<meta property="og:image" content="${image}">`,
		`\t\t<meta property="og:image:width" content="1200">`,
		`\t\t<meta property="og:image:height" content="630">`,
		`\t\t<meta property="og:image:type" content="image/webp">`,
		`\t\t<meta property="og:image:alt" content="${escapeAttr(`${OWNER.alias}, ${OWNER.role}: threads of light run across black velvet to a far-off cube with one lit door`)}">`,
		`\t\t<meta property="og:site_name" content="${escapeAttr(OWNER.alias)}">`,
		`\t\t<meta name="twitter:card" content="summary_large_image">`,
		`\t\t<meta name="twitter:title" content="${title}">`,
		`\t\t<meta name="twitter:description" content="${text}">`,
		`\t\t<meta name="twitter:image" content="${image}">`,
	].join("\n");
}

/**
 * @param heading - The heading's text.
 * @param body - What follows it, as HTML.
 * @returns A section with its heading, indented for the page.
 */
function part(heading: string, body: string): string {
	return `\t\t\t<section>\n\t\t\t\t<h2>${heading}</h2>\n${body}\n\t\t\t</section>`;
}

/**
 * @returns The page's readable text, which stays in the page whether or not a
 * script runs: hidden from the eye behind the picture, and plain text to a
 * search engine or a screen reader. It says what the four faces say, in the
 * owner's own words.
 */
function renderPlain(): string {
	const link = (href: string, text: string): string =>
		`<a href="${href}">${escapeHtml(text)}</a>`;
	const item = (html: string): string => `\t\t\t\t\t<li>${html}</li>`;
	const journey = PHASES.map((phase) =>
		item(
			`<h3>${escapeHtml(placeOf(phase))}</h3> <p>${escapeHtml(phase.line)} ${escapeHtml(phase.facts)}. ${escapeHtml(phase.story ?? "")} ${escapeHtml(phase.tags.replaceAll(" / ", ", "))}.</p>`,
		),
	);
	const projects = PROJECTS.map((project) =>
		item(
			`<h3>${link(project.url, `${project.lead} ${project.rest}`)}</h3> <p>${escapeHtml(project.tagline)} ${escapeHtml(project.overview)} Built with ${escapeHtml(project.stack.join(", "))}.</p>`,
		),
	);
	const skills = SKILL_GROUPS.map((group) =>
		item(
			`<h3>${escapeHtml(headingOf(group))}</h3> <p>${escapeHtml(group.skills.map((skill) => skill.name).join(", "))}.</p>`,
		),
	);
	const contact = SOCIALS.map((social) =>
		item(
			link(social.href, social.id === "email" ? social.handle : social.label),
		),
	);
	const ul = (items: string[]): string =>
		`\t\t\t\t<ul>\n${items.join("\n")}\n\t\t\t\t</ul>`;
	return `\t\t<section class="outline">
\t\t\t<h1>${escapeHtml(OWNER.name)} (${escapeHtml(OWNER.alias)})</h1>
\t\t\t<p>${escapeHtml(describe())}</p>
${part("Journey", ul(journey))}
${part("Projects", ul(projects))}
${part("Skills", ul(skills))}
${part("Contact", ul(contact))}
\t\t</section>
\t\t<noscript>
\t\t\t<style>
\t\t\t\t.outline { position: fixed; z-index: 11; inset: 0; overflow: auto; width: auto; height: auto; margin: 0; padding: 2rem var(--gutter); clip-path: none; white-space: normal; background: var(--ink); color: var(--bone); font-family: var(--font-system); line-height: 1.5; }
\t\t\t\t.outline a { color: var(--cyan); }
\t\t\t</style>
\t\t</noscript>`;
}

/**
 * Replaces what stands between `<!-- facts:<name> -->` and
 * `<!-- /facts:<name> -->`.
 *
 * @param page - The page's HTML.
 * @param name - Which block.
 * @param block - What belongs there.
 * @returns The page with the block in place.
 * @throws If the page does not mark that block.
 */
function replaceBlock(page: string, name: string, block: string): string {
	const open = `<!-- facts:${name} -->\n`;
	const close = `\t\t<!-- /facts:${name} -->`;
	const start = page.indexOf(open);
	const end = page.indexOf(close);
	if (start < 0 || end < start) {
		throw new Error(`The page does not mark the "${name}" facts`);
	}
	return `${page.slice(0, start + open.length)}${block}\n${page.slice(end)}`;
}

/**
 * @param page - The page's HTML.
 * @returns It with every block of facts brought up to date.
 */
function renderPage(page: string): string {
	return replaceBlock(
		replaceBlock(
			replaceBlock(page, "head", renderHead()),
			"person",
			renderPerson(),
		),
		"plain",
		renderPlain(),
	);
}

export {
	describe,
	renderHead,
	renderLlms,
	renderPage,
	renderPerson,
	renderPlain,
	replaceBlock,
};
