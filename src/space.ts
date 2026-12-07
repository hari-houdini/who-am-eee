import "./components/space-stage/space-stage.element";
import "./components/space-picker/space-picker.element";
import "./components/freeze/freeze.element";

/**
 * Space Mono is loaded here, never from the shared stylesheet, so only the
 * space page pays for it.
 */
for (const [weight, file] of [
	["400", "space-mono-400.woff2"],
	["700", "space-mono-700.woff2"],
] as const) {
	const face = new FontFace(
		"Space Mono",
		`url(/fonts/${file}) format("woff2")`,
		{
			weight,
			display: "swap",
		},
	);
	face
		.load()
		.then((loaded) =>
			(document.fonts as FontFaceSet & { add(f: FontFace): void }).add(loaded),
		)
		.catch(() => {
			// System monospace stands in if the file cannot be had.
		});
}
