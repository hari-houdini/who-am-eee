import "./components/holo-card/holo-card.element";
import type { CardCarousel } from "./components/card-carousel/card-carousel.element";
import "./components/card-carousel/card-carousel.element";
import "./components/cards-picker/cards-picker.element";
import "./components/freeze/freeze.element";
import { CARDS_PICK_EVENT, DEFAULT_THEME } from "./shared/const/cards.const";
import type { CardThemeId } from "./shared/types/cards.types";
import { parseThemeHash } from "./shared/utils/cards.utils";

/** The carousel the picker steers. */
const carousel = document.querySelector<CardCarousel>("card-carousel");

/**
 * Shows a design and records it in the URL.
 *
 * @param theme - The design to show.
 */
function show(theme: CardThemeId): void {
	if (!carousel) return;
	carousel.setAttribute("theme", theme);
	if (location.hash.slice(1) !== theme)
		history.replaceState(null, "", `#${theme}`);
}

addEventListener(CARDS_PICK_EVENT, (e) =>
	show((e as CustomEvent<CardThemeId>).detail),
);
addEventListener("hashchange", () =>
	show(parseThemeHash(location.hash) ?? DEFAULT_THEME),
);
show(parseThemeHash(location.hash) ?? DEFAULT_THEME);

/**
 * Space Mono is loaded here, never from the shared stylesheet, so only the
 * pages that use it pay for it.
 */
for (const [weight, file] of [
	["400", "space-mono-400.woff2"],
	["700", "space-mono-700.woff2"],
] as const) {
	const face = new FontFace(
		"Space Mono",
		`url(/fonts/${file}) format("woff2")`,
		{ weight, display: "swap" },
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
