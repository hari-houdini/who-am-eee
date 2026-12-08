/** Does the built page load, open every section and stay free of errors? */

import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	test,
} from "bun:test";
import { By, until, type WebDriver, type WebElement } from "selenium-webdriver";
import { openSession, type Session } from "./browser.utils";
import { LOCATORS, SECTIONS } from "./site.const";
import { type Site, serveSite, TEST_MS, WAIT_MS } from "./site.utils";

/**
 * Waits for the loading screen to lift.
 *
 * @param driver - A driver that has just opened the page.
 */
async function booted(driver: WebDriver): Promise<void> {
	await driver.wait(
		async () => (await driver.findElements(By.css(LOCATORS.veil))).length === 0,
		WAIT_MS,
		"the loading screen never lifted",
	);
}

describe.skipIf(!Bun.env.E2E)("the built page", () => {
	let site: Site;
	let session: Session | undefined;

	beforeAll(async () => {
		site = await serveSite();
	});
	afterAll(() => site?.stop());
	afterEach(async () => {
		await session?.quit();
		session = undefined;
	}, TEST_MS);

	test(
		"loads to the cube with one way in that opens to four named ones",
		async () => {
			session = await openSession();
			const { driver, problems } = session;
			await driver.get(site.url);
			await booted(driver);
			const nav = await driver.findElement(By.css(LOCATORS.nav));
			const root = await nav.getShadowRoot();
			const buttons = await root.findElements(By.css(LOCATORS.navButtonInside));
			/** @returns The names a screen reader or an agent is given. */
			const names = async (): Promise<string[]> => {
				const all = await Promise.all(
					buttons.map((button) => button.getAccessibleName()),
				);
				return all.filter(Boolean).map((name) => name.toLowerCase());
			};
			expect(await names()).toEqual(["journey"]);
			const shown = await root.findElement(By.css(LOCATORS.navShownInside));
			expect(await shown.getAttribute("aria-expanded")).toBe("false");
			await shown.click();
			const wanted = SECTIONS.map(({ name }) => name.toLowerCase()).sort();
			await driver.wait(
				async () => (await names()).sort().join() === wanted.join(),
				WAIT_MS,
				"the ring never offered all four faces by name",
			);
			expect(problems).toEqual([]);
		},
		TEST_MS,
	);

	for (const { space, name, deck } of SECTIONS) {
		test(
			`opens ${name} from its address with no errors`,
			async () => {
				session = await openSession();
				const { driver, problems } = session;
				await driver.get(`${site.url}#${space}`);
				await booted(driver);
				const host = await driver.wait(
					until.elementLocated(By.css(LOCATORS.openDeck(space))),
					WAIT_MS,
				);
				const cards = await driver.wait<WebElement | false>(async () => {
					const root = await host.getShadowRoot();
					const [found] = await root.findElements(
						By.css(LOCATORS.deckCardsInside),
					);
					return found ?? false;
				}, WAIT_MS);
				expect(cards && (await cards.getTagName())).toBe(deck);
				expect(await driver.getTitle()).toBe(`${name} | Hari Houdini`);
				expect(problems).toEqual([]);
			},
			TEST_MS,
		);
	}

	test(
		"still loads when motion is to be reduced",
		async () => {
			session = await openSession("--force-prefers-reduced-motion");
			const { driver, problems } = session;
			await driver.get(site.url);
			await booted(driver);
			expect(problems).toEqual([]);
		},
		TEST_MS,
	);
});
