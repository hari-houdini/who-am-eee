import { loadSpaceMono } from "./shared/utils/space-mono.utils";
import "./components/holo-card/holo-card.element";
import type { CardCarousel } from "./components/card-carousel/card-carousel.element";
import "./components/card-carousel/card-carousel.element";
import "./components/cards-picker/cards-picker.element";
import "./components/freeze/freeze.element";
import { CARDS_PICK_EVENT, DEFAULT_THEME } from "./shared/const/cards.const";
import type { CardsPick } from "./shared/types/cards.types";
import { parseThemeHash } from "./shared/utils/cards.utils";

/** The carousel the picker steers. */
const carousel = document.querySelector<CardCarousel>("card-carousel");

/**
 * Shows a design, records it in the URL, and replays the intro when asked.
 *
 * @param pick - What to change; anything left out stays as it is.
 */
function show(pick: CardsPick): void {
	if (!carousel) return;
	const theme = pick.theme ?? carousel.theme;
	carousel.setAttribute("theme", theme);
	if (pick.replay) carousel.replay();
	if (location.hash.slice(1) !== theme)
		history.replaceState(null, "", `#${theme}`);
}

addEventListener(CARDS_PICK_EVENT, (e) =>
	show((e as CustomEvent<CardsPick>).detail),
);
addEventListener("hashchange", () =>
	show({ theme: parseThemeHash(location.hash) ?? DEFAULT_THEME }),
);
show({ theme: parseThemeHash(location.hash) ?? DEFAULT_THEME });

loadSpaceMono();
