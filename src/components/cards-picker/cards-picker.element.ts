import {
	CARD_THEMES,
	CARDS_PICK_EVENT,
	CARDS_SHOWN_EVENT,
	DEFAULT_MOTION,
	DEFAULT_THEME,
	MOTIONS,
} from "../../shared/const/cards.const";
import type {
	CardsPick,
	CardsShown,
	CardThemeSpec,
	MotionSpec,
} from "../../shared/types/cards.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import {
	parseMotionHash,
	parseThemeHash,
} from "../../shared/utils/cards.utils";
import styles from "./cards-picker.module.css" with { type: "text" };
import template from "./cards-picker.template.html" with { type: "text" };

/** Keys that pick a motion: four to eight, after the three designs. */
const FIRST_MOTION_KEY = 4;

/**
 * Builds one button of a row.
 *
 * @param kind - `theme` or `motion`: the attribute and class it takes.
 * @param spec - The design or motion it selects.
 * @returns A list item holding the button.
 */
function createChoice(
	kind: "theme" | "motion",
	spec: CardThemeSpec | MotionSpec,
): HTMLLIElement {
	const item = document.createElement("li");
	item.classList.add("picker__item");
	const button = document.createElement("button");
	button.type = "button";
	button.classList.add(kind === "theme" ? "picker__design" : "picker__motion");
	button.setAttribute(`data-${kind}`, spec.id);
	button.setAttribute("aria-pressed", "false");
	button.textContent = spec.name;
	item.appendChild(button);
	return item;
}

/**
 * `<cards-picker>` the switch under the cards: a button per design, a button
 * per intro and outro, a replay, the captions of what is showing, and the keys.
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
			?.replaceChildren(
				...CARD_THEMES.map((spec) => createChoice("theme", spec)),
			);
		shadow
			.querySelector(".picker__motions")
			?.replaceChildren(...MOTIONS.map((spec) => createChoice("motion", spec)));
	}

	/** Wires the buttons, the keys and the page's report. */
	connectedCallback(): void {
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		this.#mark(
			parseThemeHash(location.hash) ?? DEFAULT_THEME,
			parseMotionHash(location.hash) ?? DEFAULT_MOTION,
		);
		this.shadowRoot?.addEventListener(
			"click",
			(e) => {
				const target = e.target as Element;
				const theme = target
					.closest<HTMLElement>("[data-theme]")
					?.getAttribute("data-theme");
				const motion = target
					.closest<HTMLElement>("[data-motion]")
					?.getAttribute("data-motion");
				if (theme) this.#ask({ theme: theme as CardThemeSpec["id"] });
				else if (motion) this.#ask({ motion: motion as MotionSpec["id"] });
				else if (target.closest(".picker__replay")) this.#ask({ replay: true });
			},
			{ signal },
		);
		addEventListener(
			CARDS_SHOWN_EVENT,
			(e) => {
				const { theme, motion } = (e as CustomEvent<CardsShown>).detail;
				this.#mark(theme, motion);
			},
			{ signal },
		);
		addEventListener(
			"keydown",
			(event) => {
				const e = event as KeyboardEvent;
				if (e.metaKey || e.ctrlKey || e.altKey) return;
				const theme = CARD_THEMES[Number(e.key) - 1];
				const motion = MOTIONS[Number(e.key) - FIRST_MOTION_KEY];
				if (theme) this.#ask({ theme: theme.id });
				else if (motion) this.#ask({ motion: motion.id });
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
	 * Marks the design and the motion showing and writes their captions.
	 *
	 * @param theme - The design now on screen.
	 * @param motion - The intro and outro in use.
	 */
	#mark(theme: CardThemeSpec["id"], motion: MotionSpec["id"]): void {
		const shadow = this.shadowRoot;
		for (const kind of ["theme", "motion"] as const) {
			const now = kind === "theme" ? theme : motion;
			const buttons = shadow?.querySelectorAll<HTMLButtonElement>(
				`[data-${kind}]`,
			);
			for (const button of Array.from(buttons ?? [])) {
				const on = button.getAttribute(`data-${kind}`) === now;
				button.classList.toggle(
					kind === "theme" ? "picker__design--on" : "picker__motion--on",
					on,
				);
				button.setAttribute("aria-pressed", String(on));
			}
		}
		const caption = shadow?.querySelector(".picker__caption");
		const spec = CARD_THEMES.find((s) => s.id === theme);
		if (caption && spec) caption.textContent = spec.caption;
		const note = shadow?.querySelector(".picker__note");
		const move = MOTIONS.find((s) => s.id === motion);
		if (note && move) note.textContent = move.caption;
	}
}

customElements.define("cards-picker", CardsPicker);

export { CardsPicker };
