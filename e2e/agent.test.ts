/** What something other than a person reads: statuses, headers and plain text. */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { By } from "selenium-webdriver";
import { openSession } from "./browser.utils";
import { LOCATORS } from "./site.const";
import { type Site, serveSite, TEST_MS } from "./site.utils";

describe.skipIf(!Bun.env.E2E)("what an agent is served", () => {
	let site: Site;

	beforeAll(async () => {
		site = await serveSite();
	});
	afterAll(() => site?.stop());

	test("answers a missing path with a 404, not a crash", async () => {
		for (const path of ["nothing-here", ".well-known/ard.json"]) {
			const response = await fetch(`${site.url}${path}`);
			expect(response.status).toBe(404);
			expect(await response.text()).toContain("Back to the home page");
		}
	});

	test("has a text summary, a sitemap and a pointer to it", async () => {
		expect(await (await fetch(`${site.url}llms.txt`)).text()).toStartWith(
			"# Hari Houdini",
		);
		expect((await fetch(`${site.url}sitemap.xml`)).status).toBe(200);
		expect(await (await fetch(`${site.url}robots.txt`)).text()).toContain(
			"Sitemap: https://harihoudini.dev/sitemap.xml",
		);
	});

	test("sends the security headers and keeps hashed files for good", async () => {
		const page = await fetch(site.url);
		expect(page.headers.get("content-security-policy")).toContain(
			"script-src 'self' https://static.cloudflareinsights.com ",
		);
		expect(page.headers.get("x-content-type-options")).toBe("nosniff");
		const chunk = (await page.text()).match(/\.\/(chunks\/[^"]+\.js)/)?.[1];
		expect(chunk).toBeDefined();
		expect(
			(await fetch(`${site.url}${chunk}`)).headers.get("cache-control"),
		).toContain("immutable");
	});

	test(
		"says who this is when no script runs",
		async () => {
			const session = await openSession("--blink-settings=scriptEnabled=false");
			try {
				const { driver } = session;
				await driver.get(site.url);
				const plain = await driver.findElement(By.css(LOCATORS.plain));
				const text = await plain.getText();
				expect(text).toContain("Senior Web Engineer");
				expect(text).toContain("Pixel Toys");
				// Read is not seen: nothing may lie over it.
				expect(
					await driver.executeScript<boolean>(
						"const text = arguments[0], box = text.querySelector('h1').getBoundingClientRect(); return text.contains(document.elementFromPoint(box.x + 4, box.y + 4));",
						plain,
					),
				).toBeTrue();
			} finally {
				await session.quit();
			}
		},
		TEST_MS,
	);
});
