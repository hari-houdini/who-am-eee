/**
 * The site's Microsoft Clarity project: heatmaps and session recordings, tied
 * to Bing Webmaster Tools.
 *
 * @remarks The page loads Clarity's tag from a module, never an inline script,
 * so `script-src` stays free of `'unsafe-inline'`. Its hosts must be in
 * `script-src`, `connect-src` and `img-src` in `public/_headers`. Visitors in
 * the UK, EEA and Switzerland give no consent here, so Clarity sets no cookies
 * for them and counts each page view on its own.
 */
const CLARITY = {
	/** The project's id, from Clarity's tracking code. Not a secret. */
	project: "zql1jjl123",
	/** The tag's address; `ref=bwt` marks it as set up from Bing Webmaster Tools. */
	tag: "https://www.clarity.ms/tag/",
	/** The only host whose visits are recorded: never a dev server or a test run. */
	host: "harihoudini.dev",
} as const;

export { CLARITY };
