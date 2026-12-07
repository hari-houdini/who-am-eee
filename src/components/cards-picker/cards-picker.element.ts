import {
	CARD_THEMES,
	CARDS_PICK_EVENT,
	CARDS_SHOWN_EVENT,
	DEFAULT_THEME,
} from "../../shared/const/cards.const";
import type {
	CardsPick,
	CardThemeId,
	CardThemeSpec,
} from "../../shared/types/cards.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { parseThemeHash } from "../../shared/utils/cards.utils";
import styles from "./cards-picker.module.css" with { type: "text" };
import template from "./cards-picker.template.html" with { type: "text" };

/**
 * Builds one design button.
 *
 * @param spec - The design it selects.
 * @returns A list item holding the button.
 */
function createDesign(spec: CardThemeSpec): HTMLLIElement {
	const item = document.createElement("li");
	item.classList.add("picker__item");
	const button = document.createElement("button");
	button.type = "button";
	button.classList.add("picker__design");
	button.setAttribute("data-theme", spec.id);
	button.setAttribute("aria-pressed", "false");
	button.textContent = spec.name;
	item.appendChild(button);
	return item;
}

/**
 * `<cards-picker>` the switch under the cards: a button per design, a replay of
 * the intro, the caption of the design showing, and the keys.
 *
 * @customElement cards-picker
 */
class CardsPicker extends HTMLElement {
	/** Removes every listener at once. */
	#controller: AbortController | null = null;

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
		shadow
			.querySelector(".picker__designs")
			?.replaceChildren(...CARD_THEMES.map((spec) => createDesign(spec)));
	}

	/** Wires the buttons, the keys and the page's report. */
	connectedCallback(): void {
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		this.#mark(parseThemeHash(location.hash) ?? DEFAULT_THEME);
		this.shadowRoot?.addEventListener(
			"click",
			(e) => {
				const target = e.target as Element;
				const theme = target
					.closest<HTMLElement>("[data-theme]")
					?.getAttribute("data-theme") as CardThemeId | null | undefined;
				if (theme) this.#ask({ theme });
				else if (target.closest(".picker__replay")) this.#ask({ replay: true });
			},
			{ signal },
		);
		addEventListener(
			CARDS_SHOWN_EVENT,
			(e) => this.#mark((e as CustomEvent<CardThemeId>).detail),
			{ signal },
		);
		addEventListener(
			"keydown",
			(event) => {
				const e = event as KeyboardEvent;
				if (e.metaKey || e.ctrlKey || e.altKey) return;
				const theme = CARD_THEMES[Number(e.key) - 1];
				if (theme) this.#ask({ theme: theme.id });
				else if (e.key.toLowerCase() === "r") this.#ask({ replay: true });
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
	 * Asks the page to change something.
	 *
	 * @param pick - What to change.
	 */
	#ask(pick: CardsPick): void {
		dispatchEvent(new CustomEvent(CARDS_PICK_EVENT, { detail: pick }));
	}

	/**
	 * Marks the design showing and writes its caption.
	 *
	 * @param theme - The design now on screen.
	 */
	#mark(theme: CardThemeId): void {
		const shadow = this.shadowRoot;
		const designs = shadow?.querySelectorAll<HTMLButtonElement>("[data-theme]");
		for (const button of Array.from(designs ?? [])) {
			const on = button.getAttribute("data-theme") === theme;
			button.classList.toggle("picker__design--on", on);
			button.setAttribute("aria-pressed", String(on));
		}
		const caption = shadow?.querySelector(".picker__caption");
		const spec = CARD_THEMES.find((s) => s.id === theme);
		if (caption && spec) caption.textContent = spec.caption;
	}
}

customElements.define("cards-picker", CardsPicker);

export { CardsPicker };
