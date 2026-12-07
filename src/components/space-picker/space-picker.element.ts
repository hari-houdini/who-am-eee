import {
	DEFAULT_SPACE,
	SPACE_FAMILIES,
	SPACE_PICK_EVENT,
	SPACE_SHOWN_EVENT,
	SPACES,
} from "../../shared/const/space.const";
import type {
	SpaceFamily,
	SpaceId,
	SpaceSpec,
} from "../../shared/types/space.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import {
	familyForKey,
	familyOf,
	getSpace,
	parseSpaceHash,
	variantsOf,
} from "../../shared/utils/space.utils";
import styles from "./space-picker.module.css" with { type: "text" };
import template from "./space-picker.template.html" with { type: "text" };

/**
 * Builds one space button.
 *
 * @param family - The space's id and name.
 * @param family.id - Space id.
 * @param family.name - Display name.
 * @returns A list item holding the button.
 */
function createSpaceTab(family: { id: string; name: string }): HTMLLIElement {
	const item = document.createElement("li");
	item.classList.add("picker__item");
	const button = document.createElement("button");
	button.type = "button";
	button.classList.add("picker__space");
	button.setAttribute("data-family", family.id);
	button.setAttribute("aria-pressed", "false");
	button.textContent = family.name;
	item.appendChild(button);
	return item;
}

/**
 * Builds one variation button.
 *
 * @param space - The variation.
 * @param key - Number key that picks it.
 * @returns A list item holding the button.
 */
function createVariantTab(space: SpaceSpec, key: number): HTMLLIElement {
	const item = document.createElement("li");
	item.classList.add("picker__item");
	const button = document.createElement("button");
	button.type = "button";
	button.classList.add("picker__variant");
	button.setAttribute("data-variant", space.id);
	button.setAttribute("aria-pressed", "false");
	button.setAttribute("aria-keyshortcuts", String(key));
	button.textContent = space.name;
	item.appendChild(button);
	return item;
}

/**
 * `<space-picker>` the switch under the scene: a tab per space, the caption of
 * what is showing and the keyboard shortcuts.
 *
 * @customElement space-picker
 */
class SpacePicker extends HTMLElement {
	/** Removes every listener at once. */
	#controller: AbortController | null = null;

	/** The space showing. */
	#shown: SpaceId = DEFAULT_SPACE;

	constructor() {
		super();
		const shadow = this.attachShadow({ mode: "open" });
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(String(styles));
		adoptStyles(shadow, sheet, String(styles));
		const parsed = new DOMParser().parseFromString(
			String(template),
			"text/html",
		);
		const root = parsed.body.firstElementChild;
		if (root) shadow.appendChild(document.importNode(root, true));
		const spaces = shadow.querySelector(".picker__spaces");
		for (const family of SPACE_FAMILIES) {
			spaces?.appendChild(createSpaceTab(family));
		}
	}

	/** Wires the tabs, the keys, and the stage's report. */
	connectedCallback(): void {
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		this.#mark(parseSpaceHash(location.hash) ?? DEFAULT_SPACE);

		this.shadowRoot?.addEventListener(
			"click",
			(e) => {
				const tab = (e.target as Element).closest<HTMLElement>(
					"[data-family], [data-variant]",
				);
				const family = tab?.getAttribute("data-family");
				const id = family
					? variantsOf(family as SpaceFamily)[0]?.id
					: (tab?.getAttribute("data-variant") as SpaceId | null);
				if (id)
					dispatchEvent(new CustomEvent(SPACE_PICK_EVENT, { detail: id }));
			},
			{ signal },
		);
		addEventListener(
			SPACE_SHOWN_EVENT,
			(e) => this.#mark((e as CustomEvent<SpaceId>).detail),
			{ signal },
		);
		addEventListener(
			"keydown",
			(event) => {
				const e = event as KeyboardEvent;
				if (e.metaKey || e.ctrlKey || e.altKey) return;
				const variants = variantsOf(familyOf(this.#shown));
				const id =
					familyForKey(e.key) ??
					(variants.length > 1 ? variants[Number(e.key) - 1]?.id : null);
				if (id)
					dispatchEvent(new CustomEvent(SPACE_PICK_EVENT, { detail: id }));
			},
			{ signal },
		);
	}

	/** Detaches every listener. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
	}

	/** Nothing to do: never moved between documents. */
	adoptedCallback(): void {}

	/** Nothing to do: no observed attributes. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {}

	/**
	 * Marks one tab as showing and writes its caption.
	 *
	 * @param id - The space now on screen.
	 */
	#mark(id: SpaceId): void {
		const shadow = this.shadowRoot;
		const family = familyOf(id);
		const variants = variantsOf(family);
		const list = shadow?.querySelector<HTMLElement>(".picker__variants");
		if (list) {
			list.hidden = variants.length < 2;
			// Rebuilt only on a change of space, so keyboard focus stays put.
			if (familyOf(this.#shown) !== family || !list.childElementCount) {
				list.replaceChildren(
					...(variants.length > 1
						? variants.map((one, i) => createVariantTab(one, i + 1))
						: []),
				);
			}
			for (const button of Array.from(list.querySelectorAll("button"))) {
				const on = button.getAttribute("data-variant") === id;
				button.setAttribute("aria-pressed", String(on));
			}
		}
		this.#shown = id;
		const travels = family === "speed" || getSpace(id).travel === true;
		const spaces = shadow?.querySelectorAll<HTMLButtonElement>("[data-family]");
		for (const button of Array.from(spaces ?? [])) {
			const on = button.getAttribute("data-family") === family;
			button.classList.toggle("picker__space--on", on);
			button.setAttribute("aria-pressed", String(on));
		}
		const action = shadow?.querySelector<HTMLElement>(".picker__action");
		if (action) action.hidden = !travels;
		const hint = shadow?.querySelector(".picker__hint");
		if (hint) {
			const air = getSpace(id).travel === true;
			const answer = family === "speed" ? "bend the run" : "stir the water";
			hint.textContent = `G, E, P, L pick a space. Move the cursor to ${
				air ? "look about" : answer
			}.${variants.length > 1 ? " Numbers pick a variation." : ""}`;
		}
		const caption = shadow?.querySelector(".picker__caption");
		const space = SPACES.find((s) => s.id === id);
		if (caption && space) caption.textContent = space.caption;
	}
}

customElements.define("space-picker", SpacePicker);

export { SpacePicker };
