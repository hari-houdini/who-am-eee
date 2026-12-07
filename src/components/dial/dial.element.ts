import {
	DIAL_EVENT,
	HOLD_MS,
	SECOND_TAP_MS,
} from "../../shared/const/dial.const";
import { SOCIALS } from "../../shared/const/socials.const";
import { FREEZE_EVENT } from "../../shared/const/stage.const";
import type {
	DialDetail,
	DialInput,
	DialState,
} from "../../shared/types/dial.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { loopPath, sparkPath, stepDial } from "../../shared/utils/dial.utils";
import styles from "./dial.module.css" with { type: "text" };
import template from "./dial.template.html" with { type: "text" };

/** Namespace for building SVG nodes. */
const SVG = "http://www.w3.org/2000/svg";

/** @returns A path of the given class. */
function stroke(className: string, data: string): SVGPathElement {
	const path = document.createElementNS(SVG, "path");
	path.setAttribute("class", className);
	path.setAttribute("d", data);
	path.setAttribute("pathLength", "100");
	return path;
}

/** @returns A decorative SVG holding the given nodes. */
function drawing(
	className: string,
	viewBox: string,
	...nodes: SVGElement[]
): SVGSVGElement {
	const svg = document.createElementNS(SVG, "svg");
	svg.setAttribute("class", className);
	svg.setAttribute("viewBox", viewBox);
	svg.setAttribute("aria-hidden", "true");
	svg.append(...nodes);
	return svg;
}

/**
 * @returns The scribbled border of a link with its electricity: a pulse that
 * runs along the scribble and three crackles shown in turn.
 */
function border(index: number): SVGSVGElement {
	const scribble = loopPath(index + 3);
	const charge = document.createElementNS(SVG, "g");
	charge.setAttribute("class", "dial__charge");
	charge.append(
		stroke("dial__surge", scribble),
		...[0, 1, 2].map((frame) =>
			stroke("dial__crack", sparkPath(index * 3 + frame + 1)),
		),
	);
	return drawing(
		"dial__shape",
		"0 0 100 100",
		stroke("dial__loop", scribble),
		charge,
	);
}

/** @returns The list item for one social link: an icon in a neon loop. */
function createItem(
	social: (typeof SOCIALS)[number],
	index: number,
): HTMLLIElement {
	const item = document.createElement("li");
	item.className = `dial__item dial__item--${social.id}`;
	const link = document.createElement("a");
	link.className = "dial__link";
	link.href = social.href;
	link.setAttribute("aria-label", social.label);
	link.append(
		border(index),
		drawing("dial__icon", social.viewBox, stroke("dial__glyph", social.icon)),
	);
	item.appendChild(link);
	return item;
}

/**
 * `<social-dial>` the floating bomb: hold it to open a dial of social links
 * with electrified scribble borders.
 *
 * @customElement social-dial
 */
class SocialDial extends HTMLElement {
	/** Removes listeners. */
	#controller: AbortController | null = null;
	/** Where the dial is. */
	#state: DialState = { mode: "closed", tapped: false };
	/** Pending hold. */
	#hold = 0;
	/** Pending expiry of a first tap. */
	#tap = 0;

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
		shadow.querySelector(".dial__list")?.append(...SOCIALS.map(createItem));
	}

	/** Wires pointer, keyboard and outside-press handling. */
	connectedCallback(): void {
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		const bomb =
			this.shadowRoot?.querySelector<HTMLButtonElement>(".dial__bomb");
		if (!bomb) return;

		bomb.addEventListener(
			"pointerdown",
			(event) => {
				if (event.button === 0) this.#send("down");
			},
			{ signal },
		);
		// A click without a pointer count comes from keys or assistive tech.
		bomb.addEventListener(
			"click",
			(event) => {
				if (event.detail === 0) this.#send("activate", true);
			},
			{ signal },
		);
		bomb.addEventListener("contextmenu", (e) => e.preventDefault(), {
			signal,
		});
		this.#freeze(document.documentElement.hasAttribute("data-frozen"));
		window.addEventListener(
			FREEZE_EVENT,
			(event) => this.#freeze((event as CustomEvent<boolean>).detail),
			{ signal },
		);
		window.addEventListener("pointerup", (event) => this.#lift(event), {
			signal,
		});
		window.addEventListener("pointercancel", () => this.#send("cancel"), {
			signal,
		});
		window.addEventListener(
			"pointerdown",
			(event) => {
				if (!event.composedPath().includes(this)) this.#send("dismiss");
			},
			{ signal },
		);
		window.addEventListener(
			"keydown",
			(event) => {
				if (event.key !== "Escape" || this.#state.mode === "closed") return;
				this.#send("dismiss");
				bomb.focus();
			},
			{ signal },
		);
		this.shadowRoot
			?.querySelector(".dial__list")
			?.addEventListener("click", () => this.#send("dismiss"), { signal });
	}

	/**
	 * Ends a hold. Sliding from the bomb onto a link and letting go follows it.
	 */
	#lift(event: PointerEvent): void {
		const held = this.#state.mode === "open" && this.#hold !== 0;
		this.#send("up");
		if (!held) return;
		this.#hold = 0;
		this.shadowRoot
			?.elementFromPoint(event.clientX, event.clientY)
			?.closest("a")
			?.click();
	}

	/**
	 * Runs one input through the rules and updates the page to match.
	 *
	 * @param keyboard - Moves focus into the dial when it opens.
	 */
	#send(input: DialInput, keyboard = false): void {
		const { state, phase } = stepDial(this.#state, input);
		this.#state = state;
		if (input === "elapsed") {
			// Kept non-zero until the finger lifts, to allow slide-to-select.
			this.#hold = -1;
		} else if (phase) {
			clearTimeout(this.#hold);
			this.#hold = 0;
		}
		if (!phase) return;

		const root = this.shadowRoot?.querySelector(".dial");
		const tag = this.shadowRoot?.querySelector(".dial__tag");
		if (phase === "charge") {
			this.#hold = window.setTimeout(() => this.#send("elapsed"), HOLD_MS);
		}
		clearTimeout(this.#tap);
		if (phase === "cancel" && state.tapped) {
			this.#tap = window.setTimeout(() => {
				this.#send("forget");
				if (tag) tag.textContent = "hold me";
			}, SECOND_TAP_MS);
		}
		root?.classList.toggle("dial--open", state.mode === "open");
		root?.classList.toggle("dial--charging", state.mode === "charging");
		this.shadowRoot
			?.querySelector(".dial__bomb")
			?.setAttribute("aria-expanded", String(state.mode === "open"));
		if (tag) {
			tag.textContent =
				phase === "cancel" && state.tapped ? "keep holding" : "hold me";
		}

		const points: [number, number][] = [];
		if (phase === "open") {
			for (const item of Array.from(
				this.shadowRoot?.querySelectorAll(".dial__item") ?? [],
			)) {
				const box = item.getBoundingClientRect();
				points.push([box.x + box.width / 2, box.y + box.height / 2]);
			}
			if (keyboard) this.shadowRoot?.querySelector("a")?.focus();
		}
		const detail: DialDetail = { phase, points };
		dispatchEvent(new CustomEvent(DIAL_EVENT, { detail }));
	}

	/** Pauses or resumes the electricity. */
	#freeze(frozen: boolean): void {
		this.shadowRoot
			?.querySelector(".dial__menu")
			?.classList.toggle("dial__menu--frozen", frozen);
	}

	/** Detaches listeners and timers. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
		clearTimeout(this.#hold);
		clearTimeout(this.#tap);
		this.#hold = 0;
		this.#state = { mode: "closed", tapped: false };
	}

	/** No-op: never moved between documents. */
	adoptedCallback(): void {}

	/** No-op: no observed attributes. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {}
}

customElements.define("social-dial", SocialDial);
