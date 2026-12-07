import "./components/base/base.element";
import "./components/freeze/freeze.element";
import { REDRAW_EVENT } from "./shared/const/stage.const";

/** Switches between the dark and light backgrounds. */
const toggle = document.querySelector<HTMLButtonElement>(".theme");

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

applyTheme(new URLSearchParams(location.search).get("theme") === "light");
toggle?.addEventListener("click", () =>
	applyTheme(document.documentElement.dataset.theme !== "light"),
);
