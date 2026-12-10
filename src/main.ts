// First, so it is listening before anything reports.
import "./components/boot-veil/boot-veil.element";
// Straight after, to be waiting under the loading screen when it lifts.
import "./components/light-warning/light-warning.element";
// Before the cube, to hear which face it first shows.
import "./components/face-nav/face-nav.element";
import "./components/base/base.element";
import "./components/soundscape/soundscape.element";
import "./components/home-button/home-button.element";
import {
	BOOT_DONE_EVENT,
	BOOT_SKIP_EVENT,
	BOOT_STEP_EVENT,
} from "./shared/const/boot.const";
import { CLARITY } from "./shared/const/clarity.const";
import { COUNTERSCALE } from "./shared/const/counterscale.const";
import {
	PASSAGE_RETURN_EVENT,
	PASSAGE_SPACES,
	PASSAGE_THROUGH_EVENT,
} from "./shared/const/passage.const";
import { SPACE_PICK_EVENT } from "./shared/const/space.const";
import { REDRAW_EVENT } from "./shared/const/stage.const";
import type { BootStep } from "./shared/types/boot.types";
import type { WorldsFactory } from "./shared/types/passage.types";
import type { SpaceId } from "./shared/types/space.types";
import type { ClarityQueue } from "./shared/utils/clarity.utils";
import { loadScript, startClarity } from "./shared/utils/clarity.utils";
import { fetchNet, startCounterscale } from "./shared/utils/counterscale.utils";
import { eventForLink, measure } from "./shared/utils/measure.utils";
import { parseSpaceHash } from "./shared/utils/space.utils";

/** Leads from a space back out to the cube. */
const back = document.querySelector<HTMLElement>("home-button");

/** The faces' cards, each shown inside its own space. */
const decks = Array.from(document.querySelectorAll<HTMLElement>("face-deck"));

/** Set once any cards have been asked for. */
let dealt = false;

/**
 * Brings out the cards of the space the visitor stands in and puts the others
 * away. Their code is fetched on the first visit.
 *
 * @param id - The space the visitor stands in, or `null` on the cube.
 */
function showSection(id: SpaceId | null): void {
	const here = decks.find((deck) => deck.getAttribute("space") === id);
	if (here && !dealt) {
		dealt = true;
		Promise.all([
			import("./components/holo-card/holo-card.element"),
			import("./components/card-carousel/card-carousel.element"),
			import("./components/contact-dial/contact-dial.element"),
			import("./components/skill-cloud/skill-cloud.element"),
			import("./components/face-deck/face-deck.element"),
		]);
	}
	for (const deck of decks) deck.toggleAttribute("open", deck === here);
}

/** The cube, which the spaces are drawn inside. */
const cube = document.querySelector<HTMLElement & { worlds?: WorldsFactory }>(
	"portal-base",
);

/** The title the page has while the visitor is outside. */
const TITLE = document.title;

/** Set while the visitor is inside a space. */
let within = false;

/**
 * Dresses the page for a space or for the cube. Nothing of the picture changes
 * here: the cube is already drawing the space the visitor stands in.
 *
 * @param inside - Whether the visitor stands inside a space.
 */
function dress(inside: boolean): void {
	document.documentElement.classList.toggle("space-page", inside);
	if (back) back.hidden = !inside;
	if (!inside) {
		within = false;
		document.title = TITLE;
		showSection(null);
	}
}

/**
 * Brings up what belongs to the space the visitor has just walked into.
 *
 * @param id - The space.
 */
function welcome(id: SpaceId): void {
	dress(true);
	showSection(id);
	measure.record({ kind: "opened", section: id });
	document.title = `${PASSAGE_SPACES.find((space) => space.id === id)?.name ?? "Space"} | Hari Houdini`;
	// The way out takes the focus on arrival, not on a hop between spaces.
	if (!within) back?.focus({ preventScroll: true });
	within = true;
}

/** Returns to the cube, by history when that is how the visitor came in. */
function leave(): void {
	if ((history.state as { beyond?: boolean } | null)?.beyond) {
		history.back();
		return;
	}
	const url = new URL(location.href);
	url.hash = "";
	history.replaceState(null, "", url);
	walkOut();
}

/** Takes the page's dressing off and walks the cube back out. */
function walkOut(): void {
	dress(false);
	dispatchEvent(new Event(PASSAGE_RETURN_EVENT));
}

/** A link straight to a space starts the cube inside it. */
const linked = parseSpaceHash(location.hash);
if (linked && cube) cube.dataset.inside = linked;

addEventListener(PASSAGE_THROUGH_EVENT, (e) => {
	const id = (e as CustomEvent<SpaceId>).detail;
	const url = `#${id}`;
	// Hopping between spaces replaces the entry, so Back always means the cube.
	if (parseSpaceHash(location.hash)) {
		history.replaceState(history.state, "", url);
	} else {
		history.pushState({ beyond: true }, "", url);
	}
	welcome(id);
});
addEventListener("popstate", () => {
	const id = parseSpaceHash(location.hash);
	if (id) dispatchEvent(new CustomEvent(SPACE_PICK_EVENT, { detail: id }));
	// Any other hash is the skip link, which changes nothing here.
	else if (!location.hash) walkOut();
});
back?.addEventListener("click", leave);
// Links inside the cards and the station are in shadow trees; the event still
// carries them.
addEventListener("click", (e) => {
	const link = e
		.composedPath()
		.find(
			(node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement,
		);
	const event = link && eventForLink(link, location.origin);
	if (event) measure.record(event);
});
window.addEventListener("keydown", (e) => {
	if (e.key === "Escape" && within) leave();
});
// Before the first welcome, so a link straight to a section counts it too.
const counted = startCounterscale(
	COUNTERSCALE,
	{
		hostname: location.hostname,
		search: location.search,
		referrer: document.referrer,
	},
	fetchNet,
);
if (counted) measure.add(counted);
// Clarity's tag waits until the cube is up, so it never slows the first frames;
// what happens before then waits in its queue.
const recorded = startClarity(CLARITY, {
	hostname: location.hostname,
	scope: window as { clarity?: ClarityQueue },
	load: (src) => {
		let loaded = false;
		const go = (): void => {
			if (loaded) return;
			loaded = true;
			loadScript(src);
		};
		addEventListener(BOOT_DONE_EVENT, go, { once: true });
		// A boot that never finishes must not keep Clarity out.
		setTimeout(go, 10_000);
	},
});
if (recorded) measure.add(recorded);
if (linked) welcome(linked);

/**
 * @param step - What the page itself has made ready.
 */
function ready(step: BootStep): void {
	dispatchEvent(new CustomEvent(BOOT_STEP_EVENT, { detail: step }));
}

// A reduced-motion or hidden stage draws only when asked, and still has to load.
const nudge = setInterval(() => dispatchEvent(new Event(REDRAW_EVENT)), 40);
addEventListener(BOOT_DONE_EVENT, () => clearInterval(nudge), { once: true });

// Without WebGL the cube shows plain text, and there is nothing to wait for.
if (cube) {
	new MutationObserver(() => {
		if (cube.hasAttribute("data-fallback")) {
			dispatchEvent(new Event(BOOT_SKIP_EVENT));
			// With no cube there are no faces to go to.
			document.querySelector("face-nav")?.remove();
		}
	}).observe(cube, { attributeFilter: ["data-fallback"] });
}

const faces: Promise<unknown>[] = [];
document.fonts.forEach((face) => {
	faces.push(face.load());
});
Promise.allSettled(faces).then(() => ready("fonts"));

// The spaces, Three.js included, follow once the cube is on screen.
import("./components/space-stage/space-stage.worlds.animation")
	.then(({ createWorlds }) => {
		if (cube) cube.worlds = createWorlds;
		ready("code");
	})
	// Without them the faces stay dark, but their sections still open.
	.catch(() => {
		dispatchEvent(new Event(BOOT_SKIP_EVENT));
	});
