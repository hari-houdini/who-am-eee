/** A fresh headless Chrome for one test, listening over WebDriver BiDi. */

import { Browser, Builder, type WebDriver } from "selenium-webdriver";
import getLogInspector from "selenium-webdriver/bidi/logInspector";
import { Network } from "selenium-webdriver/bidi/network";
import chrome from "selenium-webdriver/chrome";

/** One test's browser and what has gone wrong in it. */
type Session = {
	/** The driver. */
	driver: WebDriver;
	/** Console errors, script errors and failed requests, as they arrive. */
	problems: string[];
	/** Ends the session and the browser. */
	quit: () => Promise<void>;
};

/**
 * @param args - Browser arguments beyond headless and the window size.
 * @returns A new session; the caller must {@link Session.quit} it.
 */
async function openSession(...args: string[]): Promise<Session> {
	const options = new chrome.Options();
	options.addArguments("--headless=new", "--window-size=1280,800", ...args);
	options.enableBidi();
	const driver = await new Builder()
		.forBrowser(Browser.CHROME)
		.setChromeOptions(options)
		.build();
	const problems: string[] = [];
	const logs = await getLogInspector(driver);
	await logs.onConsoleEntry((entry) => {
		if (entry.level === "error") problems.push(String(entry.text));
	});
	await logs.onJavascriptException((entry) => {
		problems.push(String(entry.text));
	});
	const network = await Network(driver);
	await network.responseCompleted(({ response }) => {
		if (response.status >= 400) {
			problems.push(`${response.status} ${response.url}`);
		}
	});
	return {
		driver,
		problems,
		quit: async () => {
			await logs.close();
			await network.close();
			await driver.quit();
		},
	};
}

export type { Session };
export { openSession };
