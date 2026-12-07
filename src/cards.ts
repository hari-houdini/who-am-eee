import "./components/holo-card/holo-card.element";
import type { CardCarousel } from "./components/card-carousel/card-carousel.element";
import "./components/card-carousel/card-carousel.element";
import "./components/cards-picker/cards-picker.element";
import "./components/freeze/freeze.element";
import {
	CARDS_PICK_EVENT,
	DEFAULT_MOTION,
	DEFAULT_THEME,
} from "./shared/const/cards.const";
import type { CardsPick } from "./shared/types/cards.types";
import {
	parseMotionHash,
	parseThemeHash,
	writeHash,
} from "./shared/utils/cards.utils";

/** The carousel the picker steers. */
const carousel = document.querySelector<CardCarousel>("card-carousel");

/**
 * Shows a design and a motion, and records them in the URL.
 *
 * @param pick - What to change; anything left out stays as it is.
 */
function show(pick: CardsPick): void {
	if (!carousel) return;
	const theme = pick.theme ?? carousel.theme;
	const motion = pick.motion ?? carousel.motion;
	carousel.setAttribute("theme", theme);
	carousel.setAttribute("motion", motion);
	if (pick.replay) carousel.replay();
	const hash = writeHash(theme, motion);
	if (location.hash.slice(1) !== hash)
		history.replaceState(null, "", `#${hash}`);
}

/**
 * Reads the design and motion the URL names.
 *
 * @returns Both, falling back to the defaults.
 */
function fromHash(): CardsPick {
	return {
		theme: parseThemeHash(location.hash) ?? DEFAULT_THEME,
		motion: parseMotionHash(location.hash) ?? DEFAULT_MOTION,
	};
}

addEventListener(CARDS_PICK_EVENT, (e) =>
	show((e as CustomEvent<CardsPick>).detail),
);
addEventListener("hashchange", () => show(fromHash()));
show(fromHash());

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
