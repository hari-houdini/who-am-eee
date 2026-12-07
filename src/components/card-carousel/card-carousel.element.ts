import {
	CARDS_SHOWN_EVENT,
	DEFAULT_THEME,
} from "../../shared/const/cards.const";
import type { CardData, CardThemeId } from "../../shared/types/cards.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import {
	buildCards,
	parseThemeHash,
	poseFor,
} from "../../shared/utils/cards.utils";
import styles from "./card-carousel.module.css" with { type: "text" };
import template from "./card-carousel.template.html" with { type: "text" };

/** Fewest pixels a drag must travel to count as a swipe. */
const SWIPE_PX = 44;

/**
 * Makes a slotted line of text for a card.
 *
 * @param slot - Which slot of the card it fills.
 * @param text - What it says.
 * @returns A span for the card's light DOM.
 */
function createSlotText(slot: string, text: string): HTMLSpanElement {
	const span = document.createElement("span");
	span.setAttribute("slot", slot);
	span.textContent = text;
	return span;
}

/**
 * Builds one card in the track.
 *
 * @param data - The card's words.
 * @param index - Position in the track, shown as `01`, `02`…
 * @param count - Number of cards.
 * @returns A list item holding a `<holo-card>`.
 */
function createItem(
	data: CardData,
	index: number,
	count: number,
): HTMLLIElement {
	const item = document.createElement("li");
	item.classList.add("carousel__item");
	item.setAttribute("data-index", String(index));
	const card = document.createElement("holo-card");
	card.classList.add("carousel__card");
	card.setAttribute("accent", data.accent);
	card.setAttribute("role", "button");
	card.setAttribute("aria-roledescription", "slide");
	card.setAttribute(
		"aria-label",
		`${data.lead} ${data.rest}, ${index + 1} of ${count}`,
	);
	card.append(
		createSlotText("card-badge", String(index + 1).padStart(2, "0")),
		createSlotText("card-kicker", data.kicker),
		createSlotText("card-lead", data.lead),
		createSlotText("card-rest", data.rest),
		createSlotText("card-line", data.line),
		createSlotText("card-facts", data.facts),
		createSlotText("card-tags", data.tags),
	);
	item.appendChild(card);
	return item;
}

/**
 * `<card-carousel>` a fan of holographic cards in one of three designs, set by
 * the `theme` attribute: `gargantua`, `mosaic` or `ribbon`.
 * Arrow keys, the buttons, a swipe or a click on a card all move it.
 *
 * @customElement card-carousel
 */
class CardCarousel extends HTMLElement {
	/** Attributes that change the look. */
	static observedAttributes = ["theme"];

	/** Removes every listener at once. */
	#controller: AbortController | null = null;

	/** The cards, in order. */
	#cards: CardData[] = [];

	/** Index of the chosen card. */
	#active = 0;

	/** Where the pointer went down, or `null`. */
	#dragFrom: number | null = null;

	/** `true` once a drag has gone far enough to be a swipe. */
	#swiped = false;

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
	}

	/** The card design showing now. */
	get theme(): CardThemeId {
		return parseThemeHash(this.getAttribute("theme") ?? "") ?? DEFAULT_THEME;
	}

	/** Builds the cards and wires every way of moving. */
	connectedCallback(): void {
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		const shadow = this.shadowRoot;
		const track = shadow?.querySelector(".carousel__track");
		if (!shadow || !track) return;
		this.#cards = buildCards();
		const total = shadow.querySelector(".carousel__total");
		if (total) {
			total.textContent = `/ ${String(this.#cards.length).padStart(2, "0")}`;
		}
		track.replaceChildren(
			...this.#cards.map((card, i) => createItem(card, i, this.#cards.length)),
		);
		shadow
			.querySelector(".carousel__step--prev")
			?.addEventListener("click", () => this.step(-1), { signal });
		shadow
			.querySelector(".carousel__step--next")
			?.addEventListener("click", () => this.step(1), { signal });
		track.addEventListener(
			"pointerdown",
			(e) => {
				if (!(e as PointerEvent).isPrimary) return;
				this.#dragFrom = (e as PointerEvent).clientX;
				this.#swiped = false;
			},
			{ signal },
		);
		track.addEventListener(
			"pointerup",
			(e) => {
				if (this.#dragFrom === null) return;
				const dx = (e as PointerEvent).clientX - this.#dragFrom;
				this.#dragFrom = null;
				if (Math.abs(dx) >= SWIPE_PX) {
					this.#swiped = true;
					this.step(dx < 0 ? 1 : -1);
				}
			},
			{ signal },
		);
		track.addEventListener(
			"click",
			(e) => {
				if (this.#swiped) {
					this.#swiped = false;
					return;
				}
				const item = (e.target as Element).closest<HTMLElement>("[data-index]");
				const index = Number(item?.getAttribute("data-index"));
				if (item && Number.isInteger(index)) this.select(index, true);
			},
			{ signal },
		);
		track.addEventListener(
			"keydown",
			(event) => {
				const e = event as KeyboardEvent;
				const next =
					e.key === "ArrowRight" || e.key === "ArrowDown"
						? this.#active + 1
						: e.key === "ArrowLeft" || e.key === "ArrowUp"
							? this.#active - 1
							: e.key === "Home"
								? 0
								: e.key === "End"
									? this.#cards.length - 1
									: null;
				if (next !== null) {
					e.preventDefault();
					this.select(next, true);
				} else if ((e.key === "Enter" || e.key === " ") && e.target) {
					e.preventDefault();
					const item = (e.target as Element).closest<HTMLElement>(
						"[data-index]",
					);
					const index = Number(item?.getAttribute("data-index"));
					if (item && Number.isInteger(index)) this.select(index, false);
				}
			},
			{ signal },
		);
		this.#render();
	}

	/** Detaches every listener. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
	}

	/** Nothing to do: styles and listeners stay with the element. */
	adoptedCallback(): void {}

	/**
	 * Redraws the cards when the design changes.
	 *
	 * @param _name - Attribute that changed.
	 * @param _oldValue - Value before.
	 * @param _newValue - Value now.
	 */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {
		this.#render();
	}

	/**
	 * Moves the chosen card on or back.
	 *
	 * @param by - `1` for the next, `-1` for the previous.
	 */
	step(by: 1 | -1): void {
		this.select(this.#active + by, false);
	}

	/**
	 * Chooses a card.
	 *
	 * @param index - Any integer; it stops at the ends.
	 * @param focus - `true` to move keyboard focus to it.
	 */
	select(index: number, focus: boolean): void {
		const count = this.#cards.length;
		if (count === 0) return;
		this.#active = Math.max(0, Math.min(count - 1, index));
		this.#render();
		if (focus) {
			this.shadowRoot
				?.querySelector<HTMLElement>(
					`[data-index="${this.#active}"] .carousel__card`,
				)
				?.focus();
		}
	}

	/** Writes every card's place, its state and the counter. */
	#render(): void {
		const shadow = this.shadowRoot;
		if (!shadow) return;
		const theme = this.theme;
		const root = shadow.querySelector(".carousel");
		if (root) root.className = `carousel carousel--${theme}`;
		const items = Array.from(
			shadow.querySelectorAll<HTMLElement>(".carousel__item"),
		);
		items.forEach((item, i) => {
			const on = i === this.#active;
			const pose = poseFor(i, this.#active, theme);
			item.classList.toggle("carousel__item--on", on);
			item.classList.toggle("carousel__item--gone", pose.opacity === 0);
			item.style.setProperty("--x", String(pose.x));
			item.style.setProperty("--y", String(pose.y));
			item.style.setProperty("--z", String(pose.z));
			item.style.setProperty("--ry", String(pose.ry));
			item.style.setProperty("--rz", String(pose.rz));
			item.style.setProperty("--sc", String(pose.scale));
			item.style.setProperty("--o", String(pose.opacity));
			item.style.setProperty("--layer", String(pose.layer));
			const card = item.querySelector<HTMLElement>(".carousel__card");
			if (!card) return;
			card.setAttribute("theme", theme);
			card.toggleAttribute("active", on);
			card.setAttribute("tabindex", on ? "0" : "-1");
			card.setAttribute("aria-current", String(on));
			card.setAttribute("aria-hidden", String(pose.opacity === 0));
		});
		const now = shadow.querySelector(".carousel__now");
		if (now) now.textContent = String(this.#active + 1).padStart(2, "0");
		dispatchEvent(new CustomEvent(CARDS_SHOWN_EVENT, { detail: theme }));
	}
}

customElements.define("card-carousel", CardCarousel);

export { CardCarousel };
