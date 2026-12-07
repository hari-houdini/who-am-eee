/** Weights of Space Mono that are served, with their files. */
const FILES = [
	["400", "space-mono-400.woff2"],
	["700", "space-mono-700.woff2"],
] as const;

/** Set once the faces have been asked for, so they are asked for once. */
let asked = false;

/**
 * Loads Space Mono from script, never from the shared stylesheet, so only the
 * views that use it pay for it. The system monospace stands in if a file cannot
 * be had.
 */
function loadSpaceMono(): void {
	if (asked) return;
	asked = true;
	for (const [weight, file] of FILES) {
		new FontFace("Space Mono", `url(/fonts/${file}) format("woff2")`, {
			weight,
			display: "swap",
		})
			.load()
			.then((loaded) =>
				(document.fonts as FontFaceSet & { add(f: FontFace): void }).add(
					loaded,
				),
			)
			.catch(() => {});
	}
}

export { loadSpaceMono };
