/**
 * What each frame costs, and whether a slow machine is given less to do.
 * Playwright drives these, as it can run code before the page's own.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { type Browser, chromium, type Page } from "playwright-core";
import { type FrameCost, installFrameProbe } from "./frames.utils";
import { BUDGETS, LOCATORS, SECTIONS } from "./site.const";
import { type Site, serveSite, TEST_MS, WAIT_MS } from "./site.utils";

/**
 * Runs in the page first: notes what the content policy refuses, which neither
 * the console listeners nor a screenshot would show.
 */
function noteRefusals(): void {
	const refused: string[] = [];
	Object.assign(window, { refused });
	document.addEventListener("securitypolicyviolation", (event) => {
		refused.push(`${event.violatedDirective} ${event.blockedURI}`);
	});
}

/**
 * Runs in the page first: holds each full-screen pass up in proportion to its
 * pixels, as a weak graphics chip would.
 */
function slowGraphics(): void {
	const gl = WebGL2RenderingContext.prototype;
	const draw = gl.drawArrays;
	gl.drawArrays = function (mode, first, count) {
		if (count === 3) {
			const view = this.getParameter(this.VIEWPORT) as Int32Array;
			const until =
				performance.now() + ((view[2] ?? 0) * (view[3] ?? 0)) / 600_000;
			while (performance.now() < until);
		}
		draw.call(this, mode, first, count);
	};
}

/**
 * @param page - A page that has been told where to go.
 */
async function booted(page: Page): Promise<void> {
	await page.waitForFunction(
		(veil) => !document.querySelector(veil),
		LOCATORS.veil,
		{ timeout: WAIT_MS },
	);
}

describe.skipIf(!Bun.env.E2E)("frame costs", () => {
	let site: Site;
	let browser: Browser;

	beforeAll(async () => {
		site = await serveSite();
		browser = await chromium.launch({ channel: "chrome" });
	}, TEST_MS);
	afterAll(async () => {
		await browser?.close();
		site?.stop();
	});

	for (const budget of BUDGETS) {
		for (const hash of ["", ...SECTIONS.map(({ space }) => `#${space}`)]) {
			test(
				`stays within budget on ${budget.screen} at ${hash || "the cube"}`,
				async () => {
					const page = await browser.newPage({
						viewport: budget.viewport,
						deviceScaleFactor: budget.deviceScaleFactor,
					});
					try {
						await page.addInitScript(noteRefusals);
						await page.addInitScript(installFrameProbe);
						await page.goto(`${site.url}${hash}`);
						await booted(page);
						const cost = await page.evaluate(() =>
							(
								window as unknown as {
									measureFrames: (count: number) => Promise<FrameCost>;
								}
							).measureFrames(60),
						);
						const most = hash ? budget.section : budget.cube;
						expect(cost.megapixels).toBeGreaterThan(0);
						expect(cost.megapixels).toBeLessThanOrEqual(most.megapixels);
						expect(cost.callbacks).toBeLessThanOrEqual(most.callbacks);
						expect(
							await page.evaluate(
								() => (window as unknown as { refused: string[] }).refused,
							),
						).toEqual([]);
					} finally {
						await page.close();
					}
				},
				TEST_MS,
			);
		}
	}

	test(
		"gives up resolution when the graphics cannot keep up",
		async () => {
			const page = await browser.newPage({
				viewport: { width: 1280, height: 800 },
				deviceScaleFactor: 2,
			});
			try {
				await page.addInitScript(slowGraphics);
				await page.goto(site.url);
				await booted(page);
				const width = (): Promise<number> =>
					page
						.locator(LOCATORS.cube)
						.locator(LOCATORS.cubeCanvasInside)
						.evaluate((canvas) => (canvas as HTMLCanvasElement).width);
				const full = await width();
				await page.waitForFunction(
					([cube, canvas, was]) =>
						(document
							.querySelector(cube)
							?.shadowRoot?.querySelector<HTMLCanvasElement>(canvas)?.width ??
							was) < was,
					[LOCATORS.cube, LOCATORS.cubeCanvasInside, full] as const,
					{ timeout: WAIT_MS },
				);
				expect(await width()).toBeLessThan(full);
			} finally {
				await page.close();
			}
		},
		TEST_MS,
	);
});
