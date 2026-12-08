import { SPACE_PICK_EVENT } from "../../shared/const/space.const";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { loadSpaceMono } from "../../shared/utils/space-mono.utils";
import styles from "./face-deck.module.css" with { type: "text" };
import template from "./face-deck.template.html" with { type: "text" };

/** What is asked of the carousel or dial, which the page defines. */
type Deck = HTMLElement & {
	/** Folds the cards away. */
	leave?: () => void;
	/** Turns every card face up; `true` if one was over. */
	unturn?: () => boolean;
};

/** Milliseconds the cards are given to fold away before they are dropped. */
const FOLD = 900;

/**
 * `<face-deck>` a face's cards, inside its space: `space` names the face, `deck`
 * and `theme` the cards, and `label` the section. The page sets `open` while the
 * visitor stands there. The cards are made on arrival and dropped on leaving, so
 * nothing of them listens elsewhere. The contact deck is a dial instead, and
 * the skills deck two helices.
 *
 * @customElement face-deck
 */
class FaceDeck extends HTMLElement {
	/** Whether the visitor is inside the space. */
	static observedAttributes = ["open"];

	/** Stops listening when the element leaves. */
	#controller: AbortController | null = null;
	/** The cards, while there are any. */
	#deck: Deck | null = null;
	/** Drops the cards once they have folded. */
	#folding: ReturnType<typeof setTimeout> | undefined;
	constructor() {
		super();
		const shadow = this.attachShadow({ mode: "open" });
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(String(styles));
		adoptStyles(shadow, sheet, String(styles));
	}

	/** Renders the section and deals the cards if already open. */
	connectedCallback(): void {
		const shadow = this.shadowRoot;
		if (!shadow) return;
		const parsed = new DOMParser().parseFromString(
			String(template),
			"text/html",
		);
		shadow.querySelector(".deck")?.remove();
		for (const node of Array.from(parsed.body.children)) {
			shadow.appendChild(document.importNode(node, true));
		}
		const title = shadow.querySelector(".deck__title");
		if (title) title.textContent = this.getAttribute("label");
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		// Leaving for another face takes the cards away as the walk begins.
		window.addEventListener(
			SPACE_PICK_EVENT,
			(event) => {
				const picked = (event as CustomEvent<string>).detail;
				if (picked !== this.getAttribute("space")) {
					this.removeAttribute("open");
				}
			},
			{ signal },
		);
		// Caught early, so that Escape turns a card back before it leaves.
		window.addEventListener(
			"keydown",
			(event) => {
				if (event.key !== "Escape" || !this.hasAttribute("open")) return;
				if (this.#deck?.unturn?.()) event.stopImmediatePropagation();
			},
			{ signal, capture: true },
		);
		this.#sync();
	}

	/** Drops the cards and stops listening. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		clearTimeout(this.#folding);
		this.#deck?.remove();
		this.#deck = null;
	}

	/** No-op: never moved between documents. */
	adoptedCallback(): void {}

	/** Deals or folds the cards. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {
		this.#sync();
	}

	/** Matches the cards to whether the visitor is here. */
	#sync(): void {
		const stage = this.shadowRoot?.querySelector(".deck__stage");
		if (!stage) return;
		clearTimeout(this.#folding);
		if (this.hasAttribute("open")) {
			loadSpaceMono();
			this.#deck?.remove();
			const kind = this.getAttribute("deck");
			const deck: Deck = document.createElement(
				kind === "contact"
					? "contact-dial"
					: kind === "skills"
						? "skill-cloud"
						: "card-carousel",
			);
			deck.classList.add("deck__cards");
			deck.setAttribute("deck", this.getAttribute("deck") ?? "");
			deck.setAttribute("theme", this.getAttribute("theme") ?? "");
			stage.appendChild(deck);
			this.#deck = deck;
			return;
		}
		this.#deck?.leave?.();
		this.#folding = setTimeout(() => {
			this.#deck?.remove();
			this.#deck = null;
		}, FOLD);
	}
}

customElements.define("face-deck", FaceDeck);
