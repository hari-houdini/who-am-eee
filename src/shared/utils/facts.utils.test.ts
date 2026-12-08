import { describe, expect, test } from "bun:test";
import {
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
			jobTitle: "Senior Web Engineer",
			worksFor: { name: "Pixel Toys" },
			email: "mailto:bonjour@harihoudini.com",
		});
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
