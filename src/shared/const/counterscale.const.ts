/**
 * Where the site's own Counterscale counts its visits: a Worker on the owner's
 * Cloudflare account, which keeps the numbers there and nowhere else.
 *
 * @remarks The page speaks the Worker's two requests itself instead of loading
 * its `tracker.js`: that script reads the canonical link, so every section
 * would count as `/`. `origin` must also be in `connect-src` in
 * `public/_headers`.
 */
const COUNTERSCALE = {
	/** The Worker's address. */
	origin: "https://counterscale.hari-houdini.workers.dev",
	/** The name the dashboard files this site's visits under. */
	site: "harihoudini.dev",
	/** The only host whose visits count: never a dev server or a test run. */
	host: "harihoudini.dev",
} as const;

export { COUNTERSCALE };
