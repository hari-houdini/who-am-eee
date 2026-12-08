import type { BunPlugin } from "bun";

/**
 * Shrinks a stylesheet without changing what it means.
 *
 * @remarks
 * `+` is left alone: inside `calc()` and its kin it must have a space on both
 * sides, or the browser throws the whole declaration away.
 *
 * @param source - Stylesheet text.
 * @returns It without comments or spare space.
 */
export function minifyCss(source: string): string {
	return (
		source
			// Block comments, multi-line included
			.replace(/\/\*[\s\S]*?\*\//g, "")
			// Newlines, tabs and runs of spaces become one space
			.replace(/\s+/g, " ")
			// Spaces around structural punctuation
			.replace(/\s*([{}:;,>~])\s*/g, "$1")
			// The last semicolon in a block
			.replace(/;}/g, "}")
			.trim()
	);
}

/**
 * Bun build plugin that minifies Shadow DOM CSS text strings before they are
 * embedded in the JS bundle.
 *
 * Intercepts `*.module.css` files loaded as text (via
 * `import x from '*.module.css' with { type: 'text' }`). Strips block
 * comments, collapses whitespace, and removes spaces around structural
 * punctuation. Bun's JS minifier does not process CSS strings — this plugin
 * fills that gap for the Shadow DOM stylesheets bundled as raw text.
 *
 * @remarks
 * Does NOT intercept `global.css` or vendor CSS (`lenis.css`) — those are
 * served as static files, not imported as text modules.
 */
export const cssMinifyPlugin: BunPlugin = {
	name: "css-minify",
	setup(build) {
		build.onLoad({ filter: /\.module\.css$/ }, async (args) => ({
			contents: minifyCss(await Bun.file(args.path).text()),
			loader: "text",
		}));
	},
};
