import { MARK } from "../../shared/const/mark.const";
import control from "../../shared/styles/control.module.css" with {
	type: "text",
};
import type { Tints } from "../../shared/types/mark.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import {
	approach,
	createLoop,
	prepareMark,
	readTints,
} from "../../shared/utils/mark.utils";
import { FADE_OUT } from "./home-button.const";
import { drawWake } from "./home-button.mark.animation";
import styles from "./home-button.module.css" with { type: "text" };
import template from "./home-button.template.html" with { type: "text" };

/**
 * `<home-button>` the way out of a space, back to the cube: a word and a living
 * mark, like the mute button. A press on it is heard on the element as a plain
 * `click`; the page hides it while the visitor is outside, and it fades both
 * ways.
 *
 * @customElement home-button
 */
class HomeButton extends HTMLElement {
	/** The mark only moves while the button is on screen. */
	static observedAttributes = ["hidden"];

	/** Stops listening when the element leaves. */
	#controller: AbortController | null = null;
	/** Colours of the mark. */
	#tints: Tints = { light: "", cool: "", rose: "", gold: "" };
	/** 0 waiting, 1 reached for. */
	#pull = 0;
	/** Seconds of the mark's own motion; starts where the mark looks full. */
	#time = 1.4;
	/** Seconds of fading out still to be drawn. */
	#fading = 0;
	/** Moves the mark for as long as the button can be seen. */
	#loop = createLoop((dt) => {
		this.#pull = approach(this.#pull, this.#reached(), dt);
		this.#time += dt * (1 + 0.8 * this.#pull);
		this.#draw();
		if (!this.hidden) return true;
		this.#fading -= dt;
		return this.#fading > 0;
	});

	constructor() {
		super();
		const shadow = this.attachShadow({ mode: "open" });
		const css = `${String(control)}${String(styles)}`;
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(css);
		adoptStyles(shadow, sheet, css);
	}

	/** Renders the button. */
	connectedCallback(): void {
		const shadow = this.shadowRoot;
		if (!shadow) return;
		const parsed = new DOMParser().parseFromString(
			String(template),
			"text/html",
		);
		shadow.querySelector(".control")?.remove();
		for (const node of Array.from(parsed.body.children)) {
			shadow.appendChild(document.importNode(node, true));
		}
		const button = shadow.querySelector<HTMLButtonElement>(".control");
		const canvas = shadow.querySelector<HTMLCanvasElement>(".control__mark");
		if (!button || !canvas) return;
		prepareMark(canvas);
		this.#tints = readTints(this);

		this.#controller = new AbortController();
		const { signal } = this.#controller;
		for (const type of [
			"pointerenter",
			"pointerleave",
			"focus",
			"blur",
		] as const) {
			button.addEventListener(type, () => this.#animate(), { signal });
		}
		window
			.matchMedia("(prefers-reduced-motion: reduce)")
			.addEventListener("change", () => this.#animate(), { signal });
		this.#animate();
	}

	/** Stops moving and listening. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#loop.halt();
	}

	/** No-op: never moved between documents. */
	adoptedCallback(): void {}

	/** Keeps the mark alive through the fade as the button is shown and hidden. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {
		if (this.hidden) {
			this.#fading = FADE_OUT;
			// Still visible while it fades, so it must not keep the keyboard.
			this.shadowRoot?.querySelector<HTMLButtonElement>(".control")?.blur();
			return;
		}
		this.#pull = 0;
		this.#animate();
	}

	/**
	 * Gives the focus to the button within.
	 *
	 * @param options - As for any element.
	 */
	override focus(options?: FocusOptions): void {
		this.shadowRoot
			?.querySelector<HTMLButtonElement>(".control")
			?.focus(options);
	}

	/** @returns 1 while the cursor or the keyboard is on the button. */
	#reached(): number {
		return this.shadowRoot?.querySelector(
			".control:hover, .control:focus-visible",
		)
			? 1
			: 0;
	}

	/** Starts the mark moving, or redraws it once where motion is unwanted. */
	#animate(): void {
		// Hidden, the loop is left to run itself out with the fade.
		if (this.hidden) return;
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
			this.#loop.halt();
			this.#pull = this.#reached();
			this.#draw();
			return;
		}
		this.#draw();
		this.#loop.run();
	}

	/** Draws the mark as it now is. */
	#draw(): void {
		const ctx = this.shadowRoot
			?.querySelector<HTMLCanvasElement>(".control__mark")
			?.getContext("2d");
		if (!ctx) return;
		drawWake(ctx, {
			...MARK,
			time: this.#time,
			pull: this.#pull,
			tints: this.#tints,
		});
	}
}

customElements.define("home-button", HomeButton);
