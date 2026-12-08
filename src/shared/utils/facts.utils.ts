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
			`- ${group.title}: ${group.skills.map((skill) => skill.name).join(", ")}`,
	);
	const contact = SOCIALS.map((social) =>
		social.id === "email"
			? `- [${social.label}](${social.href}): ${social.handle}`
			: `- [${social.label}](${social.href})`,
	);
	return `# ${OWNER.alias}

> The portfolio of ${OWNER.name}, a ${JOB?.line.replace(/\.$/, "")}. The home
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
		jobTitle: JOB?.line.replace(/\.$/, ""),
		url: OWNER.url,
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
 * @param heading - The list's heading.
 * @param items - Each entry as HTML.
 * @returns A heading and list, indented for the no-script text.
 */
function list(heading: string, items: readonly string[]): string {
	const entries = items.map((item) => `\t\t\t\t\t<li>${item}</li>`).join("\n");
	return `\t\t\t\t<h2>${heading}</h2>\n\t\t\t\t<ul>\n${entries}\n\t\t\t\t</ul>`;
}

/**
 * @returns The `<noscript>` element for the page's body.
 */
function renderPlain(): string {
	const link = (href: string, text: string): string =>
		`<a href="${href}">${escapeHtml(text)}</a>`;
	return `\t\t<noscript>
			<div class="plain">
				<h1>${OWNER.alias}</h1>
				<p>
					${OWNER.name}, ${JOB?.line.replace(/\.$/, "")}. This site is drawn
					with JavaScript; here is what it says.
				</p>
${list(
	"Journey",
	PHASES.map((phase) => escapeHtml(lineOf(phase))),
)}
${list(
	"Projects",
	PROJECTS.map((project) =>
		link(project.url, `${project.lead} ${project.rest}`),
	),
)}
${list(
	"Contact",
	SOCIALS.map((social) =>
		link(social.href, social.id === "email" ? social.handle : social.label),
	),
)}
			</div>
		</noscript>`;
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
		replaceBlock(page, "person", renderPerson()),
		"plain",
		renderPlain(),
	);
}

export { renderLlms, renderPage, renderPerson, renderPlain, replaceBlock };
