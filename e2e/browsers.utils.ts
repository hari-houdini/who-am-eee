/**
 * The browsers a measurement can be run in. Each only has to open an address
 * and close again: the probe in the page does the rest.
 */

import { chromium } from "playwright-core";
import { Builder } from "selenium-webdriver";
import firefox from "selenium-webdriver/firefox";
import safari from "selenium-webdriver/safari";

/** Closes what {@link Target.open} started. */
type Close = () => Promise<void>;

/** One browser to measure in. */
type Target = {
	/** What `ONLY` calls it. */
	id: "chrome" | "firefox" | "safari" | "ios";
	/** What to call it. */
	name: string;
	/**
	 * Shows an address.
	 *
	 * @returns How to close it, or `null` when this machine cannot run it.
	 */
	open: (url: string) => Promise<Close | null>;
};

/** Where Firefox may be on a Mac; `FIREFOX_BIN` names another. */
const FIREFOXES = [
	"/Applications/Firefox.app/Contents/MacOS/firefox",
	"/Applications/Firefox Developer Edition.app/Contents/MacOS/firefox",
] as const;

/** The installed Chrome, sized and dense like a large phone. */
const chrome: Target = {
	id: "chrome",
	name: "Chrome at phone size",
	async open(url) {
		const browser = await chromium.launch({ channel: "chrome" });
		const page = await browser.newPage({
			viewport: { width: 430, height: 739 },
			deviceScaleFactor: 3,
			isMobile: true,
			hasTouch: true,
		});
		await page.goto(url);
		return () => browser.close();
	},
};

/**
 * An installed Firefox; Selenium Manager fetches its driver. One that is
 * already open is skipped: starting it again would wake its updater and hang.
 */
const gecko: Target = {
	id: "firefox",
	name: "Firefox",
	async open(url) {
		let binary: string | undefined;
		for (const path of [Bun.env.FIREFOX_BIN, ...FIREFOXES]) {
			if (path && (await Bun.file(path).exists())) {
				binary = path;
				break;
			}
		}
		if (!binary) return null;
		const running = await Bun.$`pgrep -f ${binary}`.nothrow().quiet();
		if (running.exitCode === 0) {
			console.warn("Firefox skipped: quit it to include it");
			return null;
		}
		const options = new firefox.Options();
		options.setBinary(binary);
		options.addArguments("--width=430", "--height=830");
		const driver = await new Builder()
			.forBrowser("firefox")
			.setFirefoxOptions(options)
			.build();
		await driver.get(url);
		return () => driver.quit();
	},
};

/**
 * Safari on this Mac. It refuses automation until its owner turns on "Allow
 * Remote Automation", and is skipped until then.
 */
const webkit: Target = {
	id: "safari",
	name: "Safari",
	async open(url) {
		try {
			const driver = await new Builder()
				.forBrowser("safari")
				.setSafariOptions(new safari.Options())
				.build();
			await driver.manage().window().setRect({ width: 430, height: 830 });
			await driver.get(url);
			return () => driver.quit();
		} catch (error) {
			console.warn(`Safari skipped: ${(error as Error).message}`);
			return null;
		}
	},
};

/** Safari in whichever iOS simulator is already running. */
const ios: Target = {
	id: "ios",
	name: "Mobile Safari (simulator)",
	async open(url) {
		const opened = await Bun.$`xcrun simctl openurl booted ${url}`
			.nothrow()
			.quiet();
		if (opened.exitCode !== 0) return null;
		// A blank page leaves nothing running between measurements.
		return async () => {
			await Bun.$`xcrun simctl openurl booted about:blank`.nothrow().quiet();
		};
	},
};

/** Every browser worth trying. */
const TARGETS: readonly Target[] = [chrome, gecko, webkit, ios];

export type { Close, Target };
export { TARGETS };
