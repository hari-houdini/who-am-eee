import { describe, expect, test } from "bun:test";
import { OWNER } from "../const/owner.const";
import { SKILL_GROUPS } from "../const/skills.const";
import {
	describe as describeSite,
	renderHead,
	renderLlms,
	renderPage,
	renderPerson,
	renderPlain,
	replaceBlock,
} from "./facts.utils";

/** The repository's own folder. */
const ROOT = `${import.meta.dir}/../../..`;

describe("the committed files", () => {
	test("llms.txt matches the data; if not, run `bun run facts`", async () => {
		expect(await Bun.file(`${ROOT}/public/llms.txt`).text()).toBe(renderLlms());
	});

	test("index.html matches the data; if not, run `bun run facts`", async () => {
		const page = await Bun.file(`${ROOT}/index.html`).text();
		expect(renderPage(page)).toBe(page);
	});
});

describe("renderPerson", () => {
	test("is structured data naming the present job", () => {
		const json = renderPerson().replace(/<\/?script[^>]*>/g, "");
		expect(JSON.parse(json)).toMatchObject({
			"@type": "Person",
			jobTitle: OWNER.role,
			worksFor: { name: "Pixel Toys" },
			email: "mailto:bonjour@harihoudini.com",
			address: { addressCountry: OWNER.countryCode },
		});
	});

	test("claims only the skills the Skills face shows", () => {
		const json = renderPerson().replace(/<\/?script[^>]*>/g, "");
		const shown = SKILL_GROUPS.flatMap((group) =>
			group.skills.map((skill) => skill.name),
		);
		expect(JSON.parse(json).knowsAbout).toEqual(shown);
	});
});

describe("the skills in plain text", () => {
	test("carry each list's note, which says what Managerial means", () => {
		expect(renderLlms()).toContain(
			"- Managerial (mid-level and senior, since 2020): Agile",
		);
		expect(renderPlain()).toContain("<h3>Technical (non-exhaustive list)</h3>");
	});
});

describe("renderPlain", () => {
	test("tells the newest first", () => {
		const text = renderPlain();
		expect(text.indexOf("Pixel Toys")).toBeLessThan(
			text.indexOf("Anna University"),
		);
	});
});

describe("replaceBlock", () => {
	const page = "<p>\n<!-- facts:a -->\nold\n\t\t<!-- /facts:a -->\n</p>";

	test("swaps only what is between the marks", () => {
		expect(replaceBlock(page, "a", "new")).toBe(page.replace("old", "new"));
	});

	test("throws for a block the page does not mark", () => {
		expect(() => replaceBlock(page, "b", "new")).toThrow('"b"');
	});
});

describe("the page's head", () => {
	/** @returns The committed page and what its tags say. */
	const read = async () => {
		const page = await Bun.file(`${ROOT}/index.html`).text();
		const tag = (pattern: RegExp): string | undefined =>
			page.match(pattern)?.[1];
		return {
			page,
			title: tag(/<title>([^<]*)<\/title>/),
			description: tag(/<meta name="description" content="([^"]*)"/),
			ogTitle: tag(/property="og:title" content="([^"]*)"/),
			twitterTitle: tag(/name="twitter:title" content="([^"]*)"/),
			ogDescription: tag(/property="og:description" content="([^"]*)"/),
			canonical: tag(/rel="canonical" href="([^"]*)"/),
		};
	};

	test("says one thing under every name", async () => {
		const head = await read();
		expect(head.title).toBe(OWNER.title);
		expect(head.ogTitle).toBe(head.title);
		expect(head.twitterTitle).toBe(head.title);
		expect(head.ogDescription).toBe(head.description);
	});

	test("leads with the full name and fits a search result", async () => {
		const head = await read();
		expect(head.title?.startsWith(OWNER.name)).toBeTrue();
		expect(head.title?.length).toBeLessThanOrEqual(65);
		expect(head.description).toContain(OWNER.name);
		expect(head.description?.length).toBeLessThanOrEqual(160);
	});

	test("names the page's own address, which the sitemap lists", async () => {
		const head = await read();
		expect(head.canonical).toBe(OWNER.url);
		expect(await Bun.file(`${ROOT}/public/sitemap.xml`).text()).toContain(
			`<loc>${OWNER.url}</loc>`,
		);
		expect(await Bun.file(`${ROOT}/public/robots.txt`).text()).toContain(
			`${OWNER.url}sitemap.xml`,
		);
	});

	test("has exactly one h1, in the page's own words", async () => {
		const { page } = await read();
		expect(page.match(/<h1>/g)).toHaveLength(1);
		expect(page).toContain(`<h1>${OWNER.name} (${OWNER.alias})</h1>`);
	});

	test("keeps its words out of noscript, where a search engine skips them", async () => {
		const { page } = await read();
		const quiet = page.match(/<noscript>[\s\S]*?<\/noscript>/g) ?? [];
		for (const block of quiet) expect(block).not.toContain("<h1>");
	});

	test("escapes what would break a tag", () => {
		expect(renderHead()).not.toMatch(/content="[^"]*"[^>]*"[^>]*>/);
		expect(describeSite()).toContain(OWNER.alias);
	});
});
