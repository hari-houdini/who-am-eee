import { MAX_FRAME } from "../../shared/const/scroll.const";
import { SOCIALS } from "../../shared/const/socials.const";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { RIDE, SPIN } from "./contact-dial.const";
import { createGlass, type Glass } from "./contact-dial.gl.animation";
import styles from "./contact-dial.module.css" with { type: "text" };
import {
	bearing,
	partAt,
	STEP,
	seatFor,
	shortest,
	spinToward,
} from "./contact-dial.motion.animation";
import template from "./contact-dial.template.html" with { type: "text" };

/** Seconds the dial takes to arrive. */
const ARRIVE = 1.8;

/** Seconds it takes to go. */
const LEAVE = 0.85;

/** Degrees a second that one notch of the wheel adds to the spin. */
const WHEEL_PUSH = 0.25;

/** Fastest the station may be thrown, in degrees a second. */
const TOP_SPIN = 220;

/** The link the station opens on: the plainest way to reach anyone. */
const FIRST = SOCIALS.findIndex((social) => social.id === "email");

/**
 * @param social - One of the owner's links.
 * @returns Whether it leads to another site, to be opened in a new tab.
 */
function away(social: (typeof SOCIALS)[number]): boolean {
	return !social.href.startsWith("mailto:");
}

/**
 * Points a link at one of the owner's.
 *
 * @param link - The anchor.
 * @param social - Where it leads.
 */
function aim(link: HTMLAnchorElement, social: (typeof SOCIALS)[number]): void {
	link.href = social.href;
	if (away(social)) {
		link.target = "_blank";
		link.rel = "noopener noreferrer";
	} else {
		link.removeAttribute("target");
		link.removeAttribute("rel");
	}
	link.setAttribute(
		"aria-label",
		away(social)
			? `${social.label}, ${social.handle}, opens in a new tab`
			: `${social.label}, ${social.handle}`,
	);
}

/**
 * @param social - One of the owner's links.
 * @param index - Its place on the station.
 * @returns A bead for the station.
 */
function createBead(
	social: (typeof SOCIALS)[number],
	index: number,
): HTMLLIElement {
	const item = document.createElement("li");
	item.classList.add("contact__item");
	const link = document.createElement("a");
	link.classList.add("contact__link");
	link.setAttribute("data-index", String(index));
	link.draggable = false;
	aim(link, social);
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("viewBox", social.viewBox);
	svg.setAttribute("aria-hidden", "true");
	svg.classList.add("contact__icon");
	const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
	path.setAttribute("d", social.icon);
	svg.appendChild(path);
	link.appendChild(svg);
	item.appendChild(link);
	return item;
}

/**
 * `<contact-dial>` the owner's links as the modules of a small turning space
 * station. It is built on being connected and taken in on
 * {@link ContactDial.leave}. It spins by itself, rests under the pointer or
 * keyboard focus, and can be flung by dragging or the wheel. Pointing at a
 * link, or the arrow keys, spells it out; pressing it, or "Open", follows it (a
 * first tap only spells it out). Only the station and its words take the
 * pointer: a press anywhere beside them reaches the flight behind.
 *
 * @customElement contact-dial
 */
class ContactDial extends HTMLElement {
	/** Stops listening. */
	#controller: AbortController | null = null;
	/** Draws the station, where there is WebGL. */
	#glass: Glass | null = null;
	/** The station's turn in degrees. It starts with the email lowest. */
	#turn = -FIRST * STEP;
	/** Its spin in degrees a second. */
	#spin = 0;
	/** `0` away, `1` at rest. */
	#reveal = 0;
	/** `1` arriving or here, `-1` going. */
	#direction: 1 | -1 = 1;
	/** Seconds of its own motion. */
	#time = 0;
	/** Frame request, or `0`. */
	#frame = 0;
	/** Time of the last frame in ms. */
	#last = 0;
	/** The link spelled out below. */
	#chosen = FIRST;
	/** The link last written to the page, or `-1` before the first. */
	#spelled = -1;
	/** Whether the mouse is over the station. */
	#hover = false;
	/** A press that may become a drag: where it is, and when it was last read. */
	#press: { x: number; y: number; at: number; angle: number } | null = null;
	/** Set once a press has moved, so that it follows no link. */
	#dragged = false;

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
		shadow.querySelector(".contact__list")?.append(...SOCIALS.map(createBead));
	}

	/** Brings the station in and wires every way of handling it. */
	connectedCallback(): void {
		const shadow = this.shadowRoot;
		const dial = shadow?.querySelector<HTMLElement>(".contact__dial");
		const canvas = shadow?.querySelector<HTMLCanvasElement>(".contact__glass");
		if (!shadow || !dial || !canvas) return;
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		this.#glass = createGlass(canvas);
		this.#reveal = 0;
		this.#direction = 1;
		this.#spin = SPIN;

		for (const link of Array.from(shadow.querySelectorAll(".contact__link"))) {
			link.addEventListener(
				"pointerenter",
				(e) => {
					if ((e as PointerEvent).pointerType !== "mouse" || this.#dragged) {
						return;
					}
					this.choose(Number(link.getAttribute("data-index")));
				},
				{ signal },
			);
		}
		dial.addEventListener(
			"pointerenter",
			(e) => {
				this.#hover = e.pointerType === "mouse";
			},
			{ signal },
		);
		dial.addEventListener(
			"pointerleave",
			() => {
				this.#hover = false;
			},
			{ signal },
		);
		dial.addEventListener("click", (e) => this.#follow(e), { signal });
		shadow.addEventListener(
			"focusin",
			(e) => {
				const link = (e.target as Element).closest("[data-index]");
				if (link?.matches(":focus-visible")) {
					this.choose(Number(link.getAttribute("data-index")));
				}
			},
			{ signal },
		);
		dial.addEventListener(
			"keydown",
			(e) => {
				const by =
					e.key === "ArrowRight" || e.key === "ArrowDown"
						? 1
						: e.key === "ArrowLeft" || e.key === "ArrowUp"
							? -1
							: 0;
				if (!by) return;
				e.preventDefault();
				this.step(by);
				shadow
					.querySelector<HTMLElement>(`[data-index="${this.#chosen}"]`)
					?.focus();
			},
			{ signal },
		);
		dial.addEventListener(
			"pointerdown",
			(e) => {
				this.#dragged = false;
				if (!e.isPrimary || e.button !== 0) return;
				this.#press = {
					x: e.clientX,
					y: e.clientY,
					at: e.timeStamp,
					angle: this.#bearingOf(e, dial),
				};
			},
			{ signal },
		);
		dial.addEventListener("pointermove", (e) => this.#drag(e, dial), {
			signal,
		});
		for (const type of ["pointerup", "pointercancel"] as const) {
			window.addEventListener(type, () => this.#release(), { signal });
		}
		window.addEventListener(
			"wheel",
			(e) => {
				if (e.ctrlKey) return;
				this.#fling(this.#spin - (e.deltaY || e.deltaX) * WHEEL_PUSH);
				this.#wake();
			},
			{ signal, passive: true },
		);
		window.addEventListener("resize", () => this.#wake(), { signal });
		this.#wake();
	}

	/** Stops drawing and listening. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
		cancelAnimationFrame(this.#frame);
		this.#frame = 0;
		this.#last = 0;
		this.#glass?.drop();
		this.#glass = null;
	}

	/** No-op: never moved between documents. */
	adoptedCallback(): void {}

	/** No-op: no observed attributes. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {}

	/** Takes the station in. */
	leave(): void {
		this.#direction = -1;
		this.#wake();
	}

	/**
	 * Spells out a link.
	 *
	 * @param index - The link.
	 */
	choose(index: number): void {
		this.#chosen = index;
		this.#wake();
	}

	/**
	 * Moves the choice one link on or back.
	 *
	 * @param by - `1` or `-1`.
	 */
	step(by: number): void {
		const count = SOCIALS.length;
		this.choose((this.#chosen - by + count) % count);
	}

	/**
	 * A press on a link not yet spelled out only spells it out, as a first tap
	 * does; on the one spelled out it is followed, as the browser would.
	 *
	 * @param e - The click.
	 */
	#follow(e: MouseEvent): void {
		if (this.#dragged) {
			e.preventDefault();
			this.#dragged = false;
			return;
		}
		const link = (e.target as Element).closest("[data-index]");
		if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
		const index = Number(link.getAttribute("data-index"));
		if (index === this.#chosen) return;
		e.preventDefault();
		this.choose(index);
	}

	/**
	 * @param e - A pointer event.
	 * @param dial - The dial.
	 * @returns The pointer's bearing about the hub.
	 */
	#bearingOf(e: PointerEvent, dial: HTMLElement): number {
		const rect = dial.getBoundingClientRect();
		return bearing(
			e.clientX - rect.left - rect.width / 2,
			e.clientY - rect.top - rect.height / 2,
		);
	}

	/**
	 * @param spin - The spin wanted, which is held within bounds.
	 */
	#fling(spin: number): void {
		this.#spin = Math.max(-TOP_SPIN, Math.min(TOP_SPIN, spin));
	}

	/**
	 * Turns the station with the pointer, remembering how fast it was going.
	 *
	 * @param e - A pointer move over the dial.
	 * @param dial - The dial, which keeps the pointer once it is a drag.
	 */
	#drag(e: PointerEvent, dial: HTMLElement): void {
		const press = this.#press;
		if (!press || !e.isPrimary) return;
		if (
			!this.#dragged &&
			Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6
		) {
			return;
		}
		if (!this.#dragged) dial.setPointerCapture(e.pointerId);
		this.#dragged = true;
		const angle = this.#bearingOf(e, dial);
		const by = shortest(angle - press.angle);
		this.#turn += by;
		this.#fling(by / Math.max(0.016, (e.timeStamp - press.at) / 1000));
		press.angle = angle;
		press.at = e.timeStamp;
		this.#wake();
	}

	/** Lets go: the station carries on and settles to its own pace. */
	#release(): void {
		this.#press = null;
		this.#wake();
	}

	/** Starts the loop if it is asleep. */
	#wake(): void {
		if (this.#frame !== 0) return;
		this.#last = 0;
		this.#frame = requestAnimationFrame((now) => this.#tick(now));
	}

	/**
	 * Takes one frame. With motion unwanted the station is simply there, still,
	 * and the loop sleeps.
	 *
	 * @param now - Frame time in ms.
	 */
	#tick(now: number): void {
		const dt =
			this.#last === 0 ? 0 : Math.min(MAX_FRAME, (now - this.#last) / 1000);
		this.#last = now;
		const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (calm) {
			this.#reveal = this.#direction === 1 ? 1 : 0;
		} else {
			this.#time += dt;
			const rest =
				this.#hover ||
				this.shadowRoot?.activeElement?.matches(":focus-visible") === true;
			if (!this.#press) {
				this.#spin = spinToward(this.#spin, rest ? 0 : SPIN, dt);
				this.#turn += this.#spin * dt;
			}
			const seconds = this.#direction === 1 ? ARRIVE : LEAVE;
			this.#reveal = Math.max(
				0,
				Math.min(1, this.#reveal + (this.#direction * dt) / seconds),
			);
		}
		this.#render();
		this.#frame =
			calm || (this.#direction === -1 && this.#reveal === 0)
				? 0
				: requestAnimationFrame((t) => this.#tick(t));
	}

	/** Writes the plate, the beads, the words and the station. */
	#render(): void {
		const shadow = this.shadowRoot;
		const root = shadow?.querySelector<HTMLElement>(".contact");
		const plate = shadow?.querySelector<HTMLElement>(".contact__plate");
		const canvas = shadow?.querySelector<HTMLCanvasElement>(".contact__glass");
		if (!shadow || !root || !plate || !canvas) return;
		// Reads first, then writes.
		const size = plate.offsetWidth;
		const reveal = this.#reveal;
		const body = partAt(reveal, 0, 0.7);
		// It swings up from edge on to a true circle, spinning up, and goes back.
		const tilt = 84 * (1 - body);
		const turn = this.#turn - (1 - body) * 140;

		plate.style.transform = `rotateX(${tilt.toFixed(2)}deg) scale(${(0.45 + 0.55 * body).toFixed(3)})`;
		const shown = Math.min(1, reveal * 3).toFixed(3);
		const frost = shadow.querySelector<HTMLElement>(".contact__frost");
		if (frost) frost.style.opacity = shown;
		canvas.style.opacity = shown;

		const items = shadow.querySelectorAll<HTMLElement>(".contact__item");
		for (const [index, item] of Array.from(items).entries()) {
			const part = partAt(reveal, 0.24 + index * 0.07, 0.45);
			const seat = seatFor(index, turn, tilt, RIDE * part);
			const grow = (index === this.#chosen ? 1.16 : 0.94) * (0.4 + 0.6 * part);
			item.style.transform = `translate(${((seat.x * size) / 2).toFixed(1)}px, ${((seat.y * size) / 2).toFixed(1)}px) scale(${grow.toFixed(3)})`;
			item.style.opacity = part.toFixed(3);
		}

		const words = partAt(reveal, 0.45, 0.5);
		for (const [selector, from] of [
			[".contact__words", -14],
			[".contact__chosen", 18],
		] as const) {
			const part = shadow.querySelector<HTMLElement>(selector);
			if (!part) continue;
			part.style.opacity = words.toFixed(3);
			part.style.transform = `translateY(${((1 - words) * from).toFixed(1)}px)`;
		}
		this.#spell(this.#chosen);

		const side = Math.round(size * Math.min(2, window.devicePixelRatio || 1));
		if (side && canvas.width !== side) {
			canvas.width = side;
			canvas.height = side;
		}
		this.#glass?.draw({
			time: this.#time,
			turn,
			build: partAt(reveal, 0.12, 0.88),
		});
	}

	/**
	 * Spells out a link, if it is not the one already written.
	 *
	 * @param index - The link.
	 */
	#spell(index: number): void {
		const shadow = this.shadowRoot;
		const social = SOCIALS[index];
		if (!shadow || !social || index === this.#spelled) return;
		this.#spelled = index;
		const name = shadow.querySelector(".contact__name");
		const handle = shadow.querySelector(".contact__handle");
		const open = shadow.querySelector<HTMLAnchorElement>(".contact__open");
		if (name) name.textContent = social.label;
		if (handle) handle.textContent = social.handle;
		if (open) aim(open, social);
		for (const link of Array.from(shadow.querySelectorAll(".contact__link"))) {
			const on = link.getAttribute("data-index") === String(index);
			link.classList.toggle("contact__link--on", on);
			if (on) link.setAttribute("aria-current", "true");
			else link.removeAttribute("aria-current");
		}
	}
}

customElements.define("contact-dial", ContactDial);
