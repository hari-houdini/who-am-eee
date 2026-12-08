/**
 * Reads Cloudflare's `_headers` format, so that `public/_headers` is the one
 * place the security headers are written: Cloudflare, the dev server and the
 * browser tests all take them from it.
 */

/** One block of a `_headers` file: a path pattern and what it adds. */
type HeaderRule = {
	/** Path, where a trailing `*` matches anything. */
	pattern: string;
	/** Header names and values for matching paths. */
	headers: [string, string][];
};

/**
 * @param source - Text of a Cloudflare `_headers` file.
 * @returns Its rules, in order.
 */
function parseHeaderRules(source: string): HeaderRule[] {
	const rules: HeaderRule[] = [];
	for (const line of source.split("\n")) {
		if (!line.trim() || line.trim().startsWith("#")) continue;
		if (!/^\s/.test(line)) {
			rules.push({ pattern: line.trim(), headers: [] });
			continue;
		}
		const colon = line.indexOf(":");
		rules
			.at(-1)
			?.headers.push([
				line.slice(0, colon).trim(),
				line.slice(colon + 1).trim(),
			]);
	}
	return rules;
}

/**
 * @param rules - Parsed rules.
 * @param path - Request path.
 * @returns Every header the matching rules add; a later rule wins.
 */
function headersFor(
	rules: readonly HeaderRule[],
	path: string,
): Record<string, string> {
	const found: Record<string, string> = {};
	for (const { pattern, headers } of rules) {
		const matches = pattern.endsWith("*")
			? path.startsWith(pattern.slice(0, -1))
			: path === pattern;
		if (matches) Object.assign(found, Object.fromEntries(headers));
	}
	return found;
}

/**
 * @param headers - Headers as the live site sends them.
 * @returns The same without the order to upgrade to HTTPS, which a plain local
 * server cannot obey.
 */
function forLocalServer(
	headers: Record<string, string>,
): Record<string, string> {
	const policy = headers["Content-Security-Policy"];
	if (!policy) return headers;
	return {
		...headers,
		"Content-Security-Policy": policy.replace(
			/;\s*upgrade-insecure-requests/,
			"",
		),
	};
}

export type { HeaderRule };
export { forLocalServer, headersFor, parseHeaderRules };
