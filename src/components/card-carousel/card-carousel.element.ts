import {
	CARDS_SHOWN_EVENT,
	DEFAULT_THEME,
	REVEAL,
} from "../../shared/const/cards.const";
import { JOURNEY } from "../../shared/const/journey.const";
import {
	DRAG_PER_CARD,
	DRAG_START_PX,
	SETTLE_MS,
	SMOOTH_TIME,
} from "../../shared/const/scroll.const";
import type { CardData, CardThemeId } from "../../shared/types/cards.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import {
	buildProjectDeck,
	parseThemeHash,
	poseFor,
} from "../../shared/utils/cards.utils";
import { createLoop } from "../../shared/utils/mark.utils";
import {
	cardProgress,
	revealPose,
	revealRank,
	shapeProgress,
} from "../../shared/utils/reveal.utils";
import type { Spring } from "../../shared/utils/scroll.utils";
import {
	atEdge,
	clampPosition,
	flingTo,
	looksStill,
	rubberBand,
	settleOn,
	smoothDamp,
	wheelCards,
} from "../../shared/utils/scroll.utils";
import styles from "./card-carousel.module.css" with { type: "text" };
import template from "./card-carousel.template.html" with { type: "text" };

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

/** The mark of GitHub, from its own Octicons set (MIT). */
const GITHUB_MARK =
	"M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z";

/**
 * Makes the way to a card's repository, which stands where its number would.
 *
 * @param title - The project's name.
 * @param url - Its repository.
 * @returns A link opening in a new tab.
 */
function createRepoLink(title: string, url: string): HTMLAnchorElement {
	const link = document.createElement("a");
	link.classList.add("carousel__repo");
	link.setAttribute("slot", "card-badge");
	link.href = url;
	link.target = "_blank";
	link.rel = "noopener noreferrer";
	link.draggable = false;
	link.title = "Open on GitHub";
	link.setAttribute("aria-label", `${title} on GitHub, opens in a new tab`);
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("viewBox", "0 0 16 16");
	svg.setAttribute("aria-hidden", "true");
	svg.classList.add("carousel__mark");
	const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
	path.setAttribute("d", GITHUB_MARK);
	svg.appendChild(path);
	link.appendChild(svg);
	return link;
}

/**
 * Makes the reading of how far along a project is: a number over a glass tube.
 *
 * @param progress - Out of 100.
 * @returns A meter for the card's top corner.
 */
function createProgress(progress: number): HTMLSpanElement {
	const meter = document.createElement("span");
	meter.classList.add("carousel__progress");
	meter.setAttribute("slot", "card-kicker");
	meter.setAttribute("role", "meter");
	meter.setAttribute("aria-label", "Progress");
	meter.setAttribute("aria-valuemin", "0");
	meter.setAttribute("aria-valuemax", "100");
	meter.setAttribute("aria-valuenow", String(progress));
	meter.setAttribute("aria-valuetext", `About ${progress}% built`);
	const figure = document.createElement("span");
	figure.classList.add("carousel__figure");
	figure.textContent = `${progress}%`;
	const tube = document.createElement("span");
	tube.classList.add("carousel__tube");
	tube.style.setProperty("--done", String(progress / 100));
	meter.append(figure, tube);
	return meter;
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
	// A card holding a link cannot itself be a button.
	card.setAttribute("role", data.repo ? "group" : "button");
	card.setAttribute("aria-roledescription", "slide");
	card.setAttribute(
		"aria-label",
		`${data.lead} ${data.rest}, ${index + 1} of ${count}`,
	);
	card.toggleAttribute("linked", !!data.repo);
	card.append(
		data.repo
			? createRepoLink(`${data.lead} ${data.rest}`, data.repo)
			: createSlotText("card-badge", String(index + 1).padStart(2, "0")),
		data.progress === undefined
			? createSlotText("card-kicker", data.kicker)
			: createProgress(data.progress),
		createSlotText("card-lead", data.lead),
		createSlotText("card-rest", data.rest),
		createSlotText("card-line", data.line),
		createSlotText("card-facts", data.facts),
		createSlotText("card-tags", data.tags),
	);
	if (data.story) {
		if (!data.repo) {
			card.setAttribute("aria-pressed", "false");
			card.setAttribute(
				"aria-label",
				`${data.lead} ${data.rest}. ${data.line} ${data.facts}. ${index + 1} of ${count}`,
			);
		}
		card.append(
			createSlotText("card-heading", `${data.lead} ${data.rest}`),
			createSlotText("card-story", data.story),
		);
	}
	item.appendChild(card);
	return item;
}

/** The decks that can be dealt, by name. */
const DECKS = {
	journey: { label: "Work and study", cards: () => [...JOURNEY] },
	projects: { label: "Projects", cards: buildProjectDeck },
} as const;

/**
 * @param name - The `deck` attribute.
 * @returns That deck, or `null` for the whole set.
 */
function deckFor(
	name: string | null,
): (typeof DECKS)[keyof typeof DECKS] | null {
	return name === "journey" || name === "projects" ? DECKS[name] : null;
}

/** Share of the view that must show before the cards come in, and below which they leave. */
const VIEW_SHARE = 0.3;

/**
 * `<card-carousel>` a fan of holographic cards in one design, named by the
 * `theme` attribute.
 *
 * The cards sit at a place that need not be whole. The wheel, a drag, the keys
 * and the buttons all move a target, and the place chases it through a damped
 * spring, so every way of moving glides. When the cards scroll into view they
 * play an intro, and an outro when they scroll out; they open like a hand.
 *
 * `deck="journey"` deals the four phases instead, and `deck="projects"` the side
 * projects, both as glass cards each holding a painting; pressing the chosen one
 * turns it over to its story.
 *
 * @customElement card-carousel
 */
class CardCarousel extends HTMLElement {
	/** Attributes that change the look. */
	static observedAttributes = ["theme"];

	/** Removes every listener at once. */
	#controller: AbortController | null = null;

	/** Watches the carousel enter and leave the view. */
	#watcher: IntersectionObserver | null = null;

	/** The cards, in order. */
	#cards: CardData[] = [];

	/** Where the cards are, in cards, and how fast they are going. */
	#spring: Spring = { value: 0, velocity: 0 };

	/** Where the cards are heading, in cards. */
	#target = 0;

	/** Card the chosen look is on, so work is done only when it changes. */
	#active = -1;

	/** Design last reported, so the picker hears only changes. */
	#look = "";

	/** Design the cards were last dressed in. */
	#dressed = "";

	/** How far in the intro is: `0` away, `1` at rest. */
	#reveal = 0;

	/** `1` while coming in, `-1` while leaving. */
	#direction: 1 | -1 = 1;

	/** `true` once the cards are wanted on screen. */
	#wanted = false;

	/** `true` while the carousel is in view. */
	#inView = false;

	/** `true` for a replay that waits for the outro to end. */
	#replaying = false;

	/** Timer that settles the cards when the wheel goes quiet. */
	#settle = 0;

	/** The card a wheel gesture began on, or `-1` between gestures. */
	#origin = -1;

	/** Where a press began, or `null`. */
	#press: { x: number; from: number } | null = null;

	/** `true` once a press has gone far enough to be a drag. */
	#dragging = false;

	/** Speed of the drag in cards per second. */
	#flick = 0;

	/** Last drag sample, for the speed. */
	#sample: { x: number; t: number } | null = null;

	/** `true` once a drag has ended, so the click that follows is ignored. */
	#swiped = false;

	/** `true` while the cards are told they are moving. */
	#carried = false;

	/** Takes frames until the cards have come to rest. */
	#loop = createLoop((dt) => this.#tick(dt));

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
		const deck = deckFor(this.getAttribute("deck"));
		this.#cards = (deck ?? DECKS.journey).cards();
		if (deck) {
			shadow.querySelector(".carousel")?.setAttribute("aria-label", deck.label);
		}
		const total = shadow.querySelector(".carousel__total");
		if (total) {
			total.textContent = `/ ${String(this.#cards.length).padStart(2, "0")}`;
		}
		track.replaceChildren(
			...this.#cards.map((card, i) => createItem(card, i, this.#cards.length)),
		);
		// An attribute set before this ran has "dressed" an empty track.
		this.#dressed = "";
		this.#carried = false;
		shadow
			.querySelector(".carousel__step--prev")
			?.addEventListener("click", () => this.step(-1), { signal });
		shadow
			.querySelector(".carousel__step--next")
			?.addEventListener("click", () => this.step(1), { signal });
		track.addEventListener(
			"pointerdown",
			(e) => this.#down(e as PointerEvent),
			{
				signal,
			},
		);
		track.addEventListener(
			"pointermove",
			(e) => this.#move(e as PointerEvent),
			{
				signal,
			},
		);
		track.addEventListener("pointerup", (e) => this.#up(e as PointerEvent), {
			signal,
		});
		track.addEventListener(
			"pointercancel",
			(e) => this.#up(e as PointerEvent),
			{
				signal,
			},
		);
		track.addEventListener(
			"click",
			(e) => {
				if (this.#swiped) {
					this.#swiped = false;
					return;
				}
				if ((e.target as Element).closest("a")) return;
				const item = (e.target as Element).closest<HTMLElement>("[data-index]");
				const index = Number(item?.getAttribute("data-index"));
				if (item && Number.isInteger(index)) this.#choose(index, true);
			},
			{ signal },
		);
		track.addEventListener(
			"keydown",
			(event) => {
				const e = event as KeyboardEvent;
				const at = Math.round(this.#target);
				const next =
					e.key === "ArrowRight" || e.key === "ArrowDown"
						? at + 1
						: e.key === "ArrowLeft" || e.key === "ArrowUp"
							? at - 1
							: e.key === "Home"
								? 0
								: e.key === "End"
									? this.#cards.length - 1
									: null;
				if (next !== null) {
					e.preventDefault();
					this.select(next, true);
				} else if (
					(e.key === "Enter" || e.key === " ") &&
					!(e.target as Element).closest("a")
				) {
					e.preventDefault();
					const item = (e.target as Element).closest<HTMLElement>(
						"[data-index]",
					);
					const index = Number(item?.getAttribute("data-index"));
					if (item && Number.isInteger(index)) this.#choose(index, false);
				}
			},
			{ signal },
		);
		addEventListener("wheel", (e) => this.#wheel(e as WheelEvent), {
			signal,
			passive: false,
		});
		this.#watcher = new IntersectionObserver(
			(entries) => {
				const seen = entries.some((entry) => entry.isIntersecting);
				if (seen === this.#inView) return;
				this.#inView = seen;
				if (seen) this.enter();
				else this.leave();
			},
			{ threshold: VIEW_SHARE },
		);
		this.#watcher.observe(this);
		this.#render();
	}

	/** Detaches every listener and stops the loop. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
		this.#watcher?.disconnect();
		this.#watcher = null;
		clearTimeout(this.#settle);
		this.#loop.halt();
		this.#carry(false);
	}

	/** Nothing to do: styles and listeners stay with the element. */
	adoptedCallback(): void {}

	/** Redraws when the design changes. */
	attributeChangedCallback(): void {
		this.#render();
	}

	/** Brings the cards in. */
	enter(): void {
		this.#wanted = true;
		this.#direction = 1;
		this.#wake();
	}

	/** Takes the cards out. */
	leave(): void {
		this.#wanted = false;
		this.#direction = -1;
		this.#wake();
	}

	/** Takes the cards out, then brings them in again. */
	replay(): void {
		this.#replaying = true;
		this.leave();
	}

	/**
	 * Moves the chosen card on or back.
	 *
	 * @param by - `1` for the next, `-1` for the previous.
	 */
	step(by: 1 | -1): void {
		this.select(Math.round(this.#target) + by, false);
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
		this.#target = clampPosition(index, count);
		this.#wake();
		if (focus) {
			this.shadowRoot
				?.querySelector<HTMLElement>(
					`[data-index="${Math.round(this.#target)}"] .carousel__card`,
				)
				?.focus();
		}
	}

	/**
	 * Turns every card face up.
	 *
	 * @returns `true` if one had been turned over.
	 */
	unturn(): boolean {
		const turned =
			this.shadowRoot?.querySelectorAll(".carousel__card[turned]") ?? [];
		for (const card of Array.from(turned)) {
			card.removeAttribute("turned");
			if (card.hasAttribute("aria-pressed")) {
				card.setAttribute("aria-pressed", "false");
			}
		}
		this.#tell("");
		return turned.length > 0;
	}

	/**
	 * Chooses a card, or turns the chosen one over if it has a story.
	 *
	 * @param index - The card pressed.
	 * @param focus - `true` to move keyboard focus to it.
	 */
	#choose(index: number, focus: boolean): void {
		const story = this.#cards[index]?.story;
		if (!story || index !== Math.round(this.#target)) {
			this.select(index, focus);
			return;
		}
		if (this.unturn()) return;
		const card = this.shadowRoot?.querySelector(
			`[data-index="${index}"] .carousel__card`,
		);
		card?.setAttribute("turned", "");
		if (card?.hasAttribute("aria-pressed")) {
			card.setAttribute("aria-pressed", "true");
		}
		this.#tell(story);
	}

	/**
	 * @param text - What a screen reader is to hear; empty for nothing.
	 */
	#tell(text: string): void {
		const story = this.shadowRoot?.querySelector(".carousel__story");
		if (story) story.textContent = text;
	}

	/** `true` when motion should be skipped: asked for, or the page is frozen. */
	#calm(): boolean {
		return (
			matchMedia("(prefers-reduced-motion: reduce)").matches ||
			document.documentElement.hasAttribute("data-frozen")
		);
	}

	/** Starts the loop if it is asleep. */
	#wake(): void {
		this.#loop.run();
	}

	/**
	 * Takes one frame: reads the time, then moves the place and the intro, then
	 * writes every card. Sleeps once nothing is moving.
	 *
	 * @param dt - Seconds elapsed.
	 * @returns Whether another frame is wanted.
	 */
	#tick(dt: number): boolean {
		const calm = this.#calm();
		const count = this.#cards.length;
		const spec = REVEAL;
		if (calm) {
			this.#spring = { value: this.#target, velocity: 0 };
			this.#reveal = this.#direction === 1 ? 1 : 0;
		} else {
			this.#spring = smoothDamp(this.#spring, this.#target, SMOOTH_TIME, dt);
			const seconds = this.#direction === 1 ? spec.intro : spec.outro;
			this.#reveal = Math.max(
				0,
				Math.min(1, this.#reveal + (this.#direction * dt) / seconds),
			);
		}
		if (this.#reveal === 0 && this.#replaying) {
			this.#replaying = false;
			this.#wanted = true;
			this.#direction = 1;
		}
		this.#render();
		const settled =
			Math.abs(this.#spring.value - this.#target) < 0.0005 &&
			Math.abs(this.#spring.velocity) < 0.002;
		const revealing =
			this.#direction === 1 ? this.#reveal < 1 : this.#reveal > 0;
		this.#carry(
			revealing || this.#dragging || !looksStill(this.#spring, this.#target),
		);
		if (count > 0 && (!settled || revealing || this.#dragging)) return true;
		this.#spring = { value: this.#target, velocity: 0 };
		this.#render();
		this.#willChange(false);
		return false;
	}

	/**
	 * Tells the cards whether they are on the move, so they can set aside what
	 * is too dear to move and nobody can make out in motion, and the page behind
	 * them (`data-shifting` on the root) can ease off.
	 *
	 * @param moving - `true` while the fan looks to be moving.
	 */
	#carry(moving: boolean): void {
		if (moving === this.#carried) return;
		this.#carried = moving;
		// The stage behind draws at half rate while cards move: seen through them,
		// and on a phone its full-rate frames are what the cards then wait on.
		document.documentElement.toggleAttribute("data-shifting", moving);
		for (const card of Array.from(
			this.shadowRoot?.querySelectorAll(".carousel__card") ?? [],
		)) {
			card.toggleAttribute("moving", moving);
		}
	}

	/**
	 * Sets or clears the hint that the cards are about to move.
	 *
	 * @param on - `true` while the loop runs.
	 */
	#willChange(on: boolean): void {
		const items =
			this.shadowRoot?.querySelectorAll<HTMLElement>(".carousel__item");
		for (const item of Array.from(items ?? [])) {
			// Hinting opacity would cut glass cards off from what is behind.
			item.style.willChange = !on
				? ""
				: deckFor(this.getAttribute("deck"))
					? "transform"
					: "transform, opacity";
		}
	}

	/**
	 * Moves the cards with the wheel or a trackpad.
	 *
	 * @param e - The wheel event.
	 */
	#wheel(e: WheelEvent): void {
		const count = this.#cards.length;
		if (e.ctrlKey || !this.#inView || count === 0) return;
		const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
		const move = wheelCards(delta, e.deltaMode);
		if (move === 0 || atEdge(this.#target, move, count)) return;
		e.preventDefault();
		if (this.#origin < 0) this.#origin = Math.round(this.#target);
		this.#target = clampPosition(this.#target + move, count);
		this.#willChange(true);
		this.#wake();
		clearTimeout(this.#settle);
		this.#settle = window.setTimeout(() => {
			this.#target = settleOn(this.#target, this.#origin, count);
			this.#origin = -1;
			this.#wake();
		}, SETTLE_MS);
	}

	/**
	 * Begins a press that may become a drag.
	 *
	 * @param e - The pointer event.
	 */
	#down(e: PointerEvent): void {
		if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
		if ((e.target as Element).closest("a")) return;
		clearTimeout(this.#settle);
		this.#origin = -1;
		this.#press = { x: e.clientX, from: this.#target };
		this.#dragging = false;
		this.#flick = 0;
		this.#sample = { x: e.clientX, t: performance.now() };
	}

	/**
	 * Follows a drag, one to one, with the damping smoothing it.
	 *
	 * @param e - The pointer event.
	 */
	#move(e: PointerEvent): void {
		if (!this.#press || !e.isPrimary) return;
		const dx = e.clientX - this.#press.x;
		if (!this.#dragging) {
			if (Math.abs(dx) < DRAG_START_PX) return;
			this.#dragging = true;
			this.shadowRoot
				?.querySelector(".carousel__track")
				?.setPointerCapture(e.pointerId);
			this.#willChange(true);
		}
		const count = this.#cards.length;
		this.#target = rubberBand(this.#press.from - dx / DRAG_PER_CARD, count);
		const now = performance.now();
		const last = this.#sample;
		if (last && now > last.t) {
			const speed =
				-(e.clientX - last.x) / DRAG_PER_CARD / ((now - last.t) / 1000);
			this.#flick = this.#flick * 0.6 + speed * 0.4;
		}
		this.#sample = { x: e.clientX, t: now };
		this.#wake();
	}

	/**
	 * Ends a press: a drag lands on a card, carried on by its speed.
	 *
	 * @param e - The pointer event.
	 */
	#up(e: PointerEvent): void {
		if (!this.#press || !e.isPrimary) return;
		const dragged = this.#dragging;
		this.#press = null;
		this.#dragging = false;
		this.#sample = null;
		if (!dragged) return;
		this.#swiped = true;
		const count = this.#cards.length;
		this.#target = flingTo(this.#target, this.#flick, count);
		this.#wake();
	}

	/** Writes every card's place, its state and the counter. */
	#render(): void {
		const shadow = this.shadowRoot;
		if (!shadow) return;
		const theme = this.theme;
		const spec = REVEAL;
		const count = this.#cards.length;
		const place = clampPosition(this.#spring.value, count || 1);
		const active = Math.round(place);
		const entering = this.#direction === 1;
		const span = Math.max(1, count - 1);
		const root = shadow.querySelector(".carousel");
		if (root) {
			root.className = `carousel carousel--${theme}`;
			root.classList.toggle(
				"carousel--story",
				!!deckFor(this.getAttribute("deck")),
			);
			root.classList.toggle("carousel--reveal", this.#reveal < 1);
			root.classList.toggle("carousel--drag", this.#dragging);
		}
		const items = Array.from(
			shadow.querySelectorAll<HTMLElement>(".carousel__item"),
		);
		items.forEach((item, i) => {
			const base = poseFor(i, this.#spring.value, theme);
			const t =
				this.#reveal >= 1
					? 1
					: shapeProgress(
							cardProgress(
								this.#reveal,
								revealRank(i, active, count, spec.order),
								span,
								spec.stagger,
							),
							entering,
						);
			const pose = t >= 1 ? base : revealPose(base, t);
			item.classList.toggle("carousel__item--gone", pose.opacity < 0.04);
			item.style.setProperty("--x", pose.x.toFixed(4));
			item.style.setProperty("--y", pose.y.toFixed(4));
			item.style.setProperty("--z", pose.z.toFixed(4));
			item.style.setProperty("--ry", pose.ry.toFixed(3));
			item.style.setProperty("--rz", pose.rz.toFixed(3));
			item.style.setProperty("--sc", pose.scale.toFixed(4));
			item.style.setProperty("--o", pose.opacity.toFixed(3));
			item.style.setProperty("--layer", String(pose.layer));
		});
		if (theme !== this.#look) {
			this.#look = theme;
			dispatchEvent(
				new CustomEvent<CardThemeId>(CARDS_SHOWN_EVENT, { detail: theme }),
			);
		}
		if (active === this.#active && theme === this.#dressed) return;
		this.#dressed = theme;
		if (active !== this.#active) this.unturn();
		this.#active = active;
		const deck = this.getAttribute("deck");
		items.forEach((item, i) => {
			const on = i === active;
			item.classList.toggle("carousel__item--on", on);
			const card = item.querySelector<HTMLElement>(".carousel__card");
			if (!card) return;
			card.setAttribute("theme", theme);
			if (deckFor(deck)) {
				const progress = this.#cards[i]?.progress;
				card.setAttribute(
					"scene",
					deck === "projects" ? `crystal:${i}:${progress}` : `land:${i}`,
				);
				// Blurring is dear: only the front card and its neighbours do it.
				card.toggleAttribute("near", Math.abs(i - active) <= 1);
			}
			card.querySelector("a")?.setAttribute("tabindex", on ? "0" : "-1");
			card.toggleAttribute("active", on);
			card.setAttribute("tabindex", on ? "0" : "-1");
			card.setAttribute("aria-current", String(on));
		});
		const now = shadow.querySelector(".carousel__now");
		if (now) now.textContent = String(active + 1).padStart(2, "0");
	}
}

customElements.define("card-carousel", CardCarousel);

export { CardCarousel };
