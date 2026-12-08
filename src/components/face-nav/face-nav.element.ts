import {
	PASSAGE_FACING_EVENT,
	PASSAGE_SPACES,
} from "../../shared/const/passage.const";
import { SPACE_PICK_EVENT } from "../../shared/const/space.const";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { approach, createLoop, readTints } from "../../shared/utils/mark.utils";
import { familyForKey } from "../../shared/utils/space.utils";
import { drawFace } from "./face-nav.art.animation";
import { ART, LINGER } from "./face-nav.const";
import styles from "./face-nav.module.css" with { type: "text" };
import { ringSpin } from "./face-nav.orbit.animation";
import template from "./face-nav.template.html" with { type: "text" };
import type { FaceId, FaceTints } from "./face-nav.types";

/** One face's place in the navigation. */
type Entry = {
	/** The face. */
	id: FaceId;
	/** Its holder, which the ring moves. */
	item: HTMLLIElement;
	/** What is pressed. */
	button: HTMLButtonElement;
	/** Its picture. */
	canvas: HTMLCanvasElement;
	/** The face's light. */
	tints: FaceTints;
	/** 0 waiting, 1 shown or reached for. */
	pull: number;
};

/**
 * Builds one face's button: a picture and a name, and nothing else.
 *
 * @param id - The face.
 * @param name - What it is called.
 * @param host - Element the face's colours are read from.
 * @returns Its place in the navigation.
 */
function createEntry(id: FaceId, name: string, host: Element): Entry {
	const item = document.createElement("li");
	item.classList.add("faces__entry");
	const button = document.createElement("button");
	button.type = "button";
	button.classList.add("faces__item");
	const canvas = document.createElement("canvas");
	canvas.classList.add("faces__art");
	canvas.setAttribute("aria-hidden", "true");
	const label = document.createElement("span");
	label.classList.add("faces__name");
	label.textContent = name;
	button.append(canvas, label);
	item.appendChild(button);
	const token = getComputedStyle(host);
	const tint = (part: string) =>
		`rgb(${token.getPropertyValue(`--face-${id}-${part}`).trim()})`;
	return {
		id,
		item,
		button,
		canvas,
		tints: {
			deep: tint("deep"),
			main: tint("main"),
			spark: tint("spark"),
			light: readTints(host).light,
		},
		pull: 0,
	};
}

/**
 * `<face-nav>` the way to any face of the cube, on the cube and inside the
 * spaces alike. At rest only the face shown is there; pressing it opens a ring
 * of all four, which turns with the cube. A press on the open ring asks for that
 * space, which the cube walks round to and into.
 *
 * @customElement face-nav
 */
class FaceNav extends HTMLElement {
	/** Stops listening when the element leaves. */
	#controller: AbortController | null = null;
	/** The four faces, in cube order. */
	#entries: Entry[] = [];
	/** The face shown. */
	#face = 0;
	/** Degrees the ring has turned. */
	#spin = 0;
	/** Whether the whole ring is out. */
	#open = false;
	/** Shuts the ring a moment after the mouse has left it. */
	#lingering: ReturnType<typeof setTimeout> | undefined;
	/** Pictures drawn at least once, so none is ever blank as it fades. */
	#drawn = new WeakSet<Entry>();
	/** Seconds of the pictures' own motion. */
	#time = 2;
	/** Moves the pictures. */
	#loop = createLoop((dt) => {
		this.#time += dt;
		for (const entry of this.#entries) {
			entry.pull = approach(entry.pull, this.#reached(entry), dt);
		}
		this.#draw();
		return true;
	});

	constructor() {
		super();
		const shadow = this.attachShadow({ mode: "open" });
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(String(styles));
		adoptStyles(shadow, sheet, String(styles));
	}

	/** Renders the navigation and follows the cube. */
	connectedCallback(): void {
		const shadow = this.shadowRoot;
		if (!shadow) return;
		const parsed = new DOMParser().parseFromString(
			String(template),
			"text/html",
		);
		shadow.querySelector(".faces")?.remove();
		for (const node of Array.from(parsed.body.children)) {
			shadow.appendChild(document.importNode(node, true));
		}
		const list = shadow.querySelector(".faces__list");
		this.#entries = PASSAGE_SPACES.map(({ id, name }) =>
			createEntry(id, name, this),
		);

		this.#controller = new AbortController();
		const { signal } = this.#controller;
		for (const entry of this.#entries) {
			list?.appendChild(entry.item);
			entry.button.addEventListener(
				"click",
				() => {
					// Shut, a press only opens. Open, it goes: to the face shown
					// too, which from inside its space changes nothing.
					if (!this.#open) {
						this.#set(true);
						return;
					}
					this.#set(false);
					dispatchEvent(
						new CustomEvent(SPACE_PICK_EVENT, { detail: entry.id }),
					);
				},
				{ signal },
			);
		}
		this.#dismissal(shadow, signal);
		window.addEventListener(
			PASSAGE_FACING_EVENT,
			(event) => this.#show((event as CustomEvent<number>).detail),
			{ signal },
		);
		window.addEventListener(
			"keydown",
			(event) => {
				if (event.metaKey || event.ctrlKey || event.altKey) return;
				// A space's initial jumps to it, from inside a space.
				if (!document.documentElement.classList.contains("space-page")) return;
				const id = familyForKey(event.key);
				if (!id) return;
				// Focus left in the list goes along, so no outline stays behind.
				if (shadow.activeElement?.classList.contains("faces__item")) {
					this.#entries.find((entry) => entry.id === id)?.button.focus();
				}
				dispatchEvent(new CustomEvent(SPACE_PICK_EVENT, { detail: id }));
			},
			{ signal },
		);
		// The name's size changes with the screen's.
		window.addEventListener("resize", () => this.#measure(), { signal });
		window
			.matchMedia("(prefers-reduced-motion: reduce)")
			.addEventListener("change", () => this.#animate(), { signal });
		for (const type of ["pointerover", "pointerout"] as const) {
			list?.addEventListener(type, () => this.#animate(), { signal });
		}
		const scale = Math.min(3, window.devicePixelRatio || 1);
		for (const entry of this.#entries) {
			entry.canvas.width = ART * scale;
			entry.canvas.height = ART * scale;
			entry.canvas.getContext("2d")?.scale(scale, scale);
		}
		this.#show(this.#face);
		this.#set(false);
	}

	/** Stops moving and listening. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		clearTimeout(this.#lingering);
		this.#loop.halt();
	}

	/** No-op: never moved between documents. */
	adoptedCallback(): void {}

	/** No-op: no observed attributes. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {}

	/**
	 * @param entry - A face's place.
	 * @returns 1 if it is shown, hovered or focused.
	 */
	#reached(entry: Entry): number {
		return this.#entries.indexOf(entry) === this.#face ||
			entry.button.matches(":hover, :focus-visible")
			? 1
			: 0;
	}

	/**
	 * Marks the face shown, and turns the ring to it.
	 *
	 * @param face - 0 front, 1 right, 2 back, 3 left.
	 */
	#show(face: number): void {
		this.#face = face;
		this.#spin = ringSpin(this.#spin, face);
		for (const [index, entry] of this.#entries.entries()) {
			const on = index === face;
			entry.button.classList.toggle("faces__item--on", on);
			entry.item.classList.toggle("faces__entry--on", on);
			entry.item.classList.toggle("faces__entry--off", !on);
			if (on) entry.button.setAttribute("aria-current", "true");
			else entry.button.removeAttribute("aria-current");
			// The ring is the cube seen from above: the face shown at the foot,
			// nearest, the next one round to its right.
			const turn = 180 - index * 90 + this.#spin;
			const home = 180 + Math.round((turn - 180) / 360) * 360;
			entry.item.style.setProperty("--turn", `${turn}deg`);
			// The foot by the shorter way, where a shut ring gathers.
			entry.item.style.setProperty("--home", `${home}deg`);
		}
		this.#reveal();
		this.#measure();
		this.#animate();
	}

	/**
	 * Tells the stylesheet how wide the shown face's name is, so that a shut ring
	 * can be centred by picture and name together.
	 */
	#measure(): void {
		const name =
			this.#entries[this.#face]?.button.querySelector<HTMLElement>(
				".faces__name",
			);
		this.shadowRoot
			?.querySelector<HTMLElement>(".faces")
			?.style.setProperty("--name", `${name?.offsetWidth ?? 0}px`);
	}

	/**
	 * Opens or shuts the ring.
	 *
	 * @param open - Whether all four are to be out.
	 */
	#set(open: boolean): void {
		clearTimeout(this.#lingering);
		this.#open = open;
		const root = this.shadowRoot?.querySelector(".faces");
		root?.classList.toggle("faces--open", open);
		root?.classList.toggle("faces--shut", !open);
		this.#reveal();
	}

	/** Keeps the hidden faces away from keyboard and screen reader alike. */
	#reveal(): void {
		const current = this.#entries[this.#face];
		const within = this.shadowRoot?.activeElement;
		for (const entry of this.#entries) {
			const hidden = !this.#open && entry !== current;
			entry.item.setAttribute("aria-hidden", String(hidden));
			entry.button.tabIndex = hidden ? -1 : 0;
			if (entry === current) {
				entry.button.setAttribute("aria-expanded", String(this.#open));
			} else {
				entry.button.removeAttribute("aria-expanded");
				if (hidden && within === entry.button) current?.button.focus();
			}
		}
	}

	/**
	 * Shuts an open ring on Escape, on a press elsewhere, when focus moves on and
	 * a moment after the mouse leaves.
	 *
	 * @param shadow - Where the ring stands.
	 * @param signal - Ends the listening.
	 */
	#dismissal(shadow: ShadowRoot, signal: AbortSignal): void {
		const list = shadow.querySelector<HTMLElement>(".faces__list");
		// Caught early, so that Escape shuts the ring before it leaves a space.
		window.addEventListener(
			"keydown",
			(event) => {
				if (event.key !== "Escape" || !this.#open) return;
				event.stopImmediatePropagation();
				this.#set(false);
			},
			{ signal, capture: true },
		);
		window.addEventListener(
			"pointerdown",
			(event) => {
				if (this.#open && !event.composedPath().includes(this)) {
					this.#set(false);
				}
			},
			{ signal, capture: true },
		);
		shadow.addEventListener(
			"focusout",
			(event) => {
				const next = (event as FocusEvent).relatedTarget;
				if (this.#open && next && !shadow.contains(next as Node)) {
					this.#set(false);
				}
			},
			{ signal },
		);
		list?.addEventListener(
			"pointerenter",
			() => clearTimeout(this.#lingering),
			{ signal },
		);
		list?.addEventListener(
			"pointerleave",
			(event) => {
				if (!this.#open || event.pointerType !== "mouse") return;
				this.#lingering = setTimeout(() => this.#set(false), LINGER);
			},
			{ signal },
		);
	}

	/** Starts the pictures moving, or draws them once where motion is unwanted. */
	#animate(): void {
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
			this.#loop.halt();
			for (const entry of this.#entries) entry.pull = this.#reached(entry);
			this.#draw();
			return;
		}
		this.#draw();
		this.#loop.run();
	}

	/** Draws the pictures in sight, and any not yet drawn at all. */
	#draw(): void {
		for (const [index, entry] of this.#entries.entries()) {
			// Shut, the other three are unseen.
			if (!this.#open && index !== this.#face && this.#drawn.has(entry)) {
				continue;
			}
			this.#drawn.add(entry);
			const ctx = entry.canvas.getContext("2d");
			if (!ctx) continue;
			drawFace(ctx, entry.id, {
				width: ART,
				height: ART,
				time: this.#time,
				pull: entry.pull,
				tints: entry.tints,
			});
		}
	}
}

customElements.define("face-nav", FaceNav);
