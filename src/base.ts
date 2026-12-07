// First, so it is listening before anything reports.
import "./components/boot-veil/boot-veil.element";
import "./components/base/base.element";
import "./components/freeze/freeze.element";
import {
	BOOT_DONE_EVENT,
	BOOT_SKIP_EVENT,
	BOOT_STEP_EVENT,
} from "./shared/const/boot.const";
import {
	PASSAGE_RETURN_EVENT,
	PASSAGE_SPACES,
	PASSAGE_THROUGH_EVENT,
} from "./shared/const/passage.const";
import {
	SPACE_PICK_EVENT,
	SPACE_SHOWN_EVENT,
} from "./shared/const/space.const";
import { REDRAW_EVENT } from "./shared/const/stage.const";
import type { BootStep } from "./shared/types/boot.types";
import type { WorldsFactory } from "./shared/types/passage.types";
import type { SpaceId } from "./shared/types/space.types";
import { parseSpaceHash } from "./shared/utils/space.utils";
import { loadSpaceMono } from "./shared/utils/space-mono.utils";

/** Switches between the dark and light backgrounds. */
const toggle = document.querySelector<HTMLButtonElement>(".theme:not(.back)");

/** Leads from a space back out to the cube. */
const back = document.querySelector<HTMLButtonElement>(".back");

/** The cube, which the spaces are drawn inside. */
const cube = document.querySelector<HTMLElement & { worlds?: WorldsFactory }>(
	"portal-base",
);

/** The title the page has while the visitor is outside. */
const TITLE = document.title;

/** Names and captions of the spaces, while the visitor is inside one. */
let beyond: HTMLElement | null = null;

/** Set when the spaces' code could not be had. */
let lost = false;

/**
 * Applies a theme to the page and the address, so a reload keeps the choice.
 *
 * @param light - Whether the background is light.
 */
function applyTheme(light: boolean): void {
	document.documentElement.dataset.theme = light ? "light" : "dark";
	if (toggle) toggle.textContent = light ? "Dark mode" : "Light mode";
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute("content", light ? "#e6e5ea" : "#050608");
	const url = new URL(location.href);
	if (light) url.searchParams.set("theme", "light");
	else url.searchParams.delete("theme");
	history.replaceState(history.state, "", url);
	// A frozen or reduced-motion stage has to be told to draw again.
	dispatchEvent(new Event(REDRAW_EVENT));
}

/**
 * Dresses the page for a space or for the cube. Nothing of the picture changes
 * here: the cube is already drawing the space the visitor stands in.
 *
 * @param inside - Whether the visitor stands inside a space.
 */
function dress(inside: boolean): void {
	document.documentElement.classList.toggle("space-page", inside);
	// The spaces are dark places; a light header would vanish over them.
	const light = new URLSearchParams(location.search).get("theme") === "light";
	document.documentElement.dataset.theme = inside || !light ? "dark" : "light";
	if (toggle) toggle.hidden = inside;
	if (back) back.hidden = !inside;
	if (!inside) {
		beyond?.remove();
		beyond = null;
		document.title = TITLE;
	}
}

/**
 * Brings up what belongs to the space the visitor has just walked into.
 *
 * @param id - The space.
 */
async function welcome(id: SpaceId): Promise<void> {
	if (lost) {
		// The space page itself is the fallback.
		location.assign(`/space#${id}`);
		return;
	}
	dress(true);
	document.title = `${PASSAGE_SPACES.find((space) => space.id === id)?.name ?? "Space"} | Hari Houdini`;
	loadSpaceMono();
	await import("./components/space-picker/space-picker.element");
	if (!document.documentElement.classList.contains("space-page")) return;
	if (!beyond) {
		beyond = document.createElement("nav");
		beyond.classList.add("beyond");
		beyond.setAttribute("aria-label", "Spaces");
		beyond.appendChild(document.createElement("space-picker"));
		document.body.appendChild(beyond);
		back?.focus({ preventScroll: true });
	}
	dispatchEvent(new CustomEvent(SPACE_SHOWN_EVENT, { detail: id }));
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

applyTheme(new URLSearchParams(location.search).get("theme") === "light");
toggle?.addEventListener("click", () =>
	applyTheme(document.documentElement.dataset.theme !== "light"),
);
addEventListener(PASSAGE_THROUGH_EVENT, (e) => {
	const id = (e as CustomEvent<SpaceId>).detail;
	const url = `#${id}`;
	// Hopping between spaces replaces the entry, so Back always means the cube.
	if (parseSpaceHash(location.hash)) {
		history.replaceState(history.state, "", url);
	} else {
		history.pushState({ beyond: true }, "", url);
	}
	void welcome(id);
});
addEventListener("popstate", () => {
	const id = parseSpaceHash(location.hash);
	if (id) dispatchEvent(new CustomEvent(SPACE_PICK_EVENT, { detail: id }));
	// Any other hash is the skip link, which changes nothing here.
	else if (!location.hash) walkOut();
});
back?.addEventListener("click", leave);
window.addEventListener("keydown", (e) => {
	if (e.key === "Escape" && beyond) leave();
});
if (linked) void welcome(linked);

/**
 * @param step - What the page itself has made ready.
 */
function ready(step: BootStep): void {
	dispatchEvent(new CustomEvent(BOOT_STEP_EVENT, { detail: step }));
}

// A stilled or hidden stage draws only when asked, and still has to load.
const nudge = setInterval(() => dispatchEvent(new Event(REDRAW_EVENT)), 40);
addEventListener(BOOT_DONE_EVENT, () => clearInterval(nudge), { once: true });

// Without WebGL the cube shows plain text, and there is nothing to wait for.
if (cube) {
	new MutationObserver(() => {
		if (cube.hasAttribute("data-fallback")) {
			dispatchEvent(new Event(BOOT_SKIP_EVENT));
		}
	}).observe(cube, { attributeFilter: ["data-fallback"] });
}

const faces: Promise<unknown>[] = [];
document.fonts.forEach((face) => {
	faces.push(face.load());
});
Promise.allSettled(faces).then(() => ready("fonts"));
loadSpaceMono();

// The spaces, Three.js included, follow once the cube is on screen.
Promise.all([
	import("./components/space-stage/space-stage.worlds.animation"),
	import("./components/space-picker/space-picker.element"),
])
	.then(([{ createWorlds }]) => {
		if (cube) cube.worlds = createWorlds;
		ready("code");
	})
	.catch(() => {
		lost = true;
		dispatchEvent(new Event(BOOT_SKIP_EVENT));
	});
