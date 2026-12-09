import { CARD_THEMES } from "../../shared/const/cards.const";
import {
	EASE_RATE,
	IDLE_HOVER,
	MAX_STEP,
	SETTLE,
} from "../../shared/const/holo.const";
import { FREEZE_EVENT } from "../../shared/const/stage.const";
import type { CardThemeId } from "../../shared/types/cards.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { engravingFor, maskUrlsFor } from "../../shared/utils/engraving.utils";
import {
	approach,
	idleLight,
	pointerOnCard,
	tiltFor,
	wakefulness,
} from "../../shared/utils/holo.utils";
import { createLoop } from "../../shared/utils/mark.utils";
import { artUrlFor, sceneUrlFor } from "./holo-card.art.animation";
import { foilUrlFor } from "./holo-card.foil.animation";
import styles from "./holo-card.module.css" with { type: "text" };
import template from "./holo-card.template.html" with { type: "text" };

/** The designs a card can wear. */
const THEMES: readonly CardThemeId[] = CARD_THEMES.map((spec) => spec.id);

/** The six pieces of state the animation chases. */
type Motion = {
	/** Pointer x on the card, `-1` to `1`. */
	x: number;
	/** Pointer y on the card, `-1` to `1`. */
	y: number;
	/** Foil wakefulness, `0` to `1`. */
	hover: number;
};

/**
 * `<holo-card>` a dark card engraved with a pattern across it and a picture of
 * a space at its centre. The engraving turns to pearlescent foil under the
 * pointer, and the card tilts towards it.
 *
 * Fill the `card-badge`, `card-kicker`, `card-lead`, `card-rest`, `card-line`,
 * `card-facts` and `card-tags` slots. Attributes: `active` keeps a slow light
 * drifting for a card nobody is pointing at; `accent` is `pink`, `cyan`,
 * `acid` or `violet`; `theme` names one of the card designs. The light-speed
 * design also carries a painting that slides under the engraving.
 *
 * A card inside a face carries more: `scene` paints what it holds and makes the
 * card clear glass over it; `near` also blurs what is behind, which is kept to
 * the cards at the front; `turned` shows the back, filled by the `card-heading`
 * and `card-story` slots; and `linked` means the `card-badge` slot is a link,
 * which wears its own shape. `moving`, set by whatever is carrying the card,
 * sets its dearer layers aside.
 *
 * @customElement holo-card
 */
class HoloCard extends HTMLElement {
	/** Attributes that change how the card looks. */
	static observedAttributes = ["active", "accent", "theme", "scene"];

	/** Removes every listener at once. */
	#controller: AbortController | null = null;

	/** Where the animation is now. */
	#now: Motion = { x: 0, y: 0, hover: 0 };

	/** Where the animation is heading. */
	#goal: Motion = { x: 0, y: 0, hover: 0 };

	/** Size of the card the last time the pointer moved. */
	#size = { width: 1, height: 1 };

	/** `true` while the pointer is over the card or its surroundings. */
	#pointed = false;

	/** The design currently drawn, or `null` before the first. */
	#drawn: CardThemeId | null = null;

	/** The painting asked for last. */
	#scene = "";

	/** The design whose pearl was asked for last. */
	#pearl: CardThemeId | null = null;

	/** `true` while the page's freeze control is on. */
	#frozen = false;

	/** The element that tilts. */
	#tilt: HTMLElement | null = null;

	/** The painting behind the light-speed card. */
	#art: HTMLElement | null = null;

	/** The masked foil layer. */
	#foil: HTMLElement | null = null;

	/** The gradient that slides under the mask. */
	#sheen: HTMLElement | null = null;

	/** The soft light that follows the pointer. */
	#glare: HTMLElement | null = null;

	/** Takes frames until the card has come to rest. */
	#loop = createLoop((dt, now) => this.#step(dt, now), MAX_STEP);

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
		this.#tilt = shadow.querySelector(".holo__tilt");
		this.#art = shadow.querySelector(".holo__art");
		this.#foil = shadow.querySelector(".holo__foil");
		this.#sheen = shadow.querySelector(".holo__sheen");
		this.#glare = shadow.querySelector(".holo__glare");
	}

	/** Wires the pointer and the page's freeze control. */
	connectedCallback(): void {
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		this.#frozen = document.documentElement.hasAttribute("data-frozen");
		this.#applyAttributes();
		addEventListener(
			FREEZE_EVENT,
			(e) => {
				this.#frozen = (e as CustomEvent<boolean>).detail;
				this.#wake();
			},
			{ signal },
		);
		this.addEventListener("pointermove", (e) => this.#point(e), { signal });
		this.addEventListener("pointerdown", (e) => this.#point(e), { signal });
		this.addEventListener("pointerleave", () => this.#leave(), { signal });
		this.addEventListener("pointercancel", () => this.#leave(), { signal });
		this.addEventListener(
			"pointerup",
			(e) => {
				if (e.pointerType !== "mouse") this.#leave();
			},
			{ signal },
		);
		this.#wake();
	}

	/** Stops the animation and detaches every listener. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
		this.#loop.halt();
	}

	/** Nothing to do: styles and listeners stay with the element. */
	adoptedCallback(): void {}

	/**
	 * Reacts to a changed attribute.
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
		this.#applyAttributes();
		this.#wake();
	}

	/** Copies the attributes onto the card's classes. */
	#applyAttributes(): void {
		const holo = this.shadowRoot?.querySelector(".holo");
		if (!holo) return;
		for (const accent of ["pink", "cyan", "acid", "violet"]) {
			holo.classList.toggle(
				`holo--${accent}`,
				this.getAttribute("accent") === accent,
			);
		}
		const theme = this.#theme();
		for (const id of THEMES) holo.classList.toggle(`holo--${id}`, id === theme);
		this.#draw(theme);
		this.#paintPearl(theme);
		this.#paintScene();
	}

	/**
	 * Gives the sheen its picture. The colours come from the style sheet, which
	 * only answers once the card is on the page.
	 *
	 * @param theme - The design.
	 */
	#paintPearl(theme: CardThemeId): void {
		const holo = this.shadowRoot?.querySelector(".holo");
		if (!holo || !this.isConnected || this.#pearl === theme) return;
		const style = getComputedStyle(holo);
		const colours = ["a", "b", "c", "d", "e"].map((name) =>
			style.getPropertyValue(`--holo-pearl-${name}`).trim(),
		);
		this.#pearl = theme;
		foilUrlFor(colours).then((url) => {
			if (!url || !this.#sheen || theme !== this.#pearl) return;
			this.#sheen.style.backgroundImage = `url("${url}")`;
		});
	}

	/** Paints the scene named by `scene`, keeping the old until it is ready. */
	#paintScene(): void {
		const scene = this.getAttribute("scene") ?? "";
		if (!scene || scene === this.#scene) return;
		this.#scene = scene;
		sceneUrlFor(scene).then((url) => {
			if (!url || !this.#art || scene !== this.#scene) return;
			this.#art.style.backgroundImage = `url("${url}")`;
			this.shadowRoot?.querySelector(".holo")?.classList.add("holo--art");
		});
	}

	/**
	 * Reads the `theme` attribute.
	 *
	 * @returns The design, `gargantua` when the attribute is missing or unknown.
	 */
	#theme(): CardThemeId {
		const named = this.getAttribute("theme");
		return THEMES.find((id) => id === named) ?? "gargantua";
	}

	/**
	 * Draws a design: its strokes and the masks the foil shows through. Does
	 * nothing when that design is already on the card.
	 *
	 * @param theme - The design.
	 */
	#draw(theme: CardThemeId): void {
		const shadow = this.shadowRoot;
		if (!shadow || this.#drawn === theme) return;
		this.#drawn = theme;
		const art = artUrlFor(theme);
		if (this.#art) {
			this.#art.style.backgroundImage = art ? `url("${art}")` : "";
		}
		shadow.querySelector(".holo")?.classList.toggle("holo--art", art !== null);
		const { field, centre, etch } = engravingFor(theme);
		shadow.querySelector(".holo__weave")?.setAttribute("d", field);
		shadow.querySelector(".holo__outline")?.setAttribute("d", centre);
		shadow.querySelector(".holo__etch")?.setAttribute("d", etch);
		if (this.#foil) {
			const masks = maskUrlsFor(theme).join(", ");
			this.#foil.style.setProperty("-webkit-mask-image", masks);
			this.#foil.style.setProperty("mask-image", masks);
		}
	}

	/**
	 * Follows the pointer: reads the card once, then sets where to head.
	 *
	 * @param e - Pointer event on the card.
	 */
	#point(e: PointerEvent): void {
		if (!e.isPrimary) return;
		const rect = this.getBoundingClientRect();
		this.#size = { width: rect.width, height: rect.height };
		const [x, y] = pointerOnCard(e.clientX, e.clientY, rect);
		this.#pointed = true;
		this.#goal = { x, y, hover: wakefulness(x, y) };
		this.#wake();
	}

	/** Lets the foil fall asleep when the pointer goes. */
	#leave(): void {
		this.#pointed = false;
		this.#goal = { ...this.#goal, hover: 0 };
		this.#wake();
	}

	/** Starts the frame loop if it is not running. */
	#wake(): void {
		if (this.isConnected) this.#loop.run();
	}

	/**
	 * One frame: chase the goal, write the layers, and stop once everything has
	 * arrived and nothing is drifting.
	 *
	 * @param dt - Seconds elapsed.
	 * @param time - Frame time in ms.
	 * @returns Whether another frame is wanted.
	 */
	#step(dt: number, time: number): boolean {
		const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
		const drifting =
			this.hasAttribute("active") && !this.#pointed && !this.#frozen;
		if (drifting) {
			const [ix, iy] = idleLight(time / 1000);
			this.#goal = {
				x: reduced ? 0.3 : ix,
				y: reduced ? -0.2 : iy,
				hover: IDLE_HOVER,
			};
		} else if (!this.#pointed) {
			this.#goal = { ...this.#goal, hover: 0 };
		}
		const rate = reduced ? 1000 : EASE_RATE;
		const now = this.#now;
		now.x = approach(now.x, this.#goal.x, rate, dt);
		now.y = approach(now.y, this.#goal.y, rate, dt);
		now.hover = approach(now.hover, this.#goal.hover, rate, dt);
		this.#paint(reduced);
		const moving =
			Math.abs(now.hover - this.#goal.hover) > SETTLE ||
			(now.hover > SETTLE &&
				(Math.abs(now.x - this.#goal.x) > SETTLE ||
					Math.abs(now.y - this.#goal.y) > SETTLE));
		if (moving || (drifting && !reduced)) return true;
		if (this.#tilt) this.#tilt.style.willChange = "";
		return false;
	}

	/**
	 * Writes the tilt and the three light layers. Writes only: nothing is read.
	 *
	 * @param reduced - `true` to keep the card flat.
	 */
	#paint(reduced: boolean): void {
		const { x, y, hover } = this.#now;
		const [rx, ry] = reduced ? [0, 0] : tiltFor(x, y, hover);
		if (this.#tilt) {
			this.#tilt.style.willChange = "transform";
			this.#tilt.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
		}
		if (this.#art) {
			// Against the tilt, so the painting reads as lying deep in the card.
			const dx = reduced ? 0 : -x * hover * 3.2;
			const dy = reduced ? 0 : -y * hover * 2.4;
			this.#art.style.transform = `translate3d(${dx.toFixed(2)}%, ${dy.toFixed(2)}%, 0) scale(1.08)`;
		}
		// A layer nobody can see still costs a frame to put together.
		const lit = hover > SETTLE ? "visible" : "hidden";
		if (this.#foil) {
			this.#foil.style.visibility = lit;
			this.#foil.style.opacity = (hover * 0.92).toFixed(3);
		}
		if (this.#sheen) {
			this.#sheen.style.transform = `translate3d(${(-50 - x * 9).toFixed(2)}%, ${(-50 - y * 9).toFixed(2)}%, 0)`;
		}
		if (this.#glare) {
			const px = (x * this.#size.width * 0.5).toFixed(1);
			const py = (y * this.#size.height * 0.5).toFixed(1);
			this.#glare.style.visibility = lit;
			this.#glare.style.opacity = (hover * 0.85).toFixed(3);
			this.#glare.style.transform = `translate3d(calc(-50% + ${px}px), calc(-50% + ${py}px), 0)`;
		}
	}
}

customElements.define("holo-card", HoloCard);

export { HoloCard };
