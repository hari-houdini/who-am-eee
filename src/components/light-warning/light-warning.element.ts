import {
	BOOT_DONE_EVENT,
	BOOT_LEAVE_EVENT,
} from "../../shared/const/boot.const";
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
import { depart, settle } from "./light-warning.animation";
import { NARROW_LIFT, NARROW_QUERY, TIMING } from "./light-warning.const";
import { drawUmbra } from "./light-warning.mark.animation";
import styles from "./light-warning.module.css" with { type: "text" };
import { createScene, type Scene } from "./light-warning.scene.animation";
import template from "./light-warning.template.html" with { type: "text" };
import type { WarningState } from "./light-warning.types";

/** Whether the visitor asks for less motion. */
const still = (): boolean =>
	matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * `<light-warning>` the photosensitivity warning. As the loading screen's line
 * gathers into its dot, Umbra grows out of that dot: a sphere of black velvet
 * holding a light back, so only its corona escapes. The words come up in its
 * dark, and after a while (or at Continue, Escape or a press) it
 * gives way to the cube. A note then stays on the controls' line, which brings
 * the warning back until it is dismissed.
 *
 * @remarks The picture is one fragment shader on a small context of its own,
 * drawn at reduced resolution and only while seen.
 *
 * @customElement light-warning
 */
class LightWarning extends HTMLElement {
	/** Removes every listener at once. */
	#controller: AbortController | null = null;

	/** Timers to cancel on removal or on a change of plan. */
	#timers: number[] = [];

	/** Where the warning stands. */
	#state: WarningState = "waiting";

	/** The picture, once made. */
	#scene: Scene | null = null;

	/** The time left, shown as a shortening hairline; its end lifts the warning. */
	#countdown: Animation | null = null;

	/** Set when the warning first came up behind the loading screen. */
	#first = false;

	/** Set while the loading screen still covers the page. */
	#veiled = true;

	/** When the object began to grow, from `performance.now()`. */
	#bloomStart = 0;

	/** When the warning began to give way. */
	#leaveStart = 0;

	/** Seconds of the picture's slow motion; starts where the corona is whole. */
	#time = 4;

	/** The pointer as last seen, -1 to 1, y up. */
	#aim: [number, number] = [0, 0];

	/** The pointer as the picture follows it. */
	#pointer: [number, number] = [0, 0];

	/** Draws the picture while it is on screen. */
	#loop = createLoop((dt, now) => {
		const calm = still();
		if (!calm) this.#time += dt;
		const ease = 1 - Math.exp(-dt * 1.6);
		this.#pointer = [
			this.#pointer[0] + (this.#aim[0] - this.#pointer[0]) * ease,
			this.#pointer[1] + (this.#aim[1] - this.#pointer[1]) * ease,
		];
		const bloom = calm ? 1 : settle(now - this.#bloomStart, TIMING.grow);
		const leave =
			this.#state === "lifting" && !calm
				? depart(now - this.#leaveStart, TIMING.lift)
				: 0;
		const lift = matchMedia(NARROW_QUERY).matches ? NARROW_LIFT * bloom : 0;
		this.#scene?.draw({
			time: this.#time,
			bloom,
			leave,
			pointer: this.#pointer,
			lift,
		});
		return this.#state !== "away" && this.#state !== "waiting";
	}, 0.1);

	/** Colours of the note's mark. */
	#tints: Tints = { light: "", cool: "", rose: "", gold: "" };

	/** 0 with the note at rest, 1 reached for. */
	#pull = 0;

	/** Whether the note is reached for. */
	#reached = false;

	/** Seconds of the note's own motion. */
	#markTime = 1.4;

	/** Moves the note's mark only while it is reached for or settling. */
	#markLoop = createLoop((dt) => {
		const target = this.#reached ? 1 : 0;
		this.#pull = approach(this.#pull, target, dt * 3);
		if (!still()) this.#markTime += dt * (0.4 + this.#pull);
		this.#drawMark();
		return this.#pull !== target || this.#reached;
	});

	constructor() {
		super();
		const shadow = this.attachShadow({ mode: "open" });
		const css = `${String(control)}${String(styles)}`;
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(css);
		adoptStyles(shadow, sheet, css);
	}

	/** Builds the warning, starts compiling its picture and waits for its cue. */
	connectedCallback(): void {
		const shadow = this.shadowRoot;
		if (!shadow) return;
		const parsed = new DOMParser().parseFromString(
			String(template),
			"text/html",
		);
		for (const old of Array.from(shadow.children)) old.remove();
		for (const node of Array.from(parsed.body.children)) {
			shadow.appendChild(document.importNode(node, true));
		}

		this.#veiled = document.querySelector("boot-veil") !== null;
		const canvas = this.#part<HTMLCanvasElement>(".warning__scene");
		if (canvas) this.#scene = createScene(canvas);
		this.#tints = readTints(this);
		const mark = this.#part<HTMLCanvasElement>(".control__mark");
		if (mark) prepareMark(mark);
		this.#drawMark();
		if (this.#veiled) {
			document.documentElement.dataset.warning = "on";
		} else {
			// Nothing to rise out of: the warning stays down, the note stays up.
			this.#settleAway();
		}

		this.#controller = new AbortController();
		const { signal } = this.#controller;
		addEventListener(
			BOOT_LEAVE_EVENT,
			(e) => {
				const skipped = (e as CustomEvent<{ skipped: boolean }>).detail
					?.skipped;
				if (skipped) {
					// Without the spaces there is no flashing to warn of.
					delete document.documentElement.dataset.warning;
					this.#state = "away";
					this.#part(".warning")?.classList.add("warning--away");
					return;
				}
				this.#first = true;
				this.#enter(TIMING.bloom, TIMING.copy);
			},
			{ signal, once: true },
		);
		addEventListener(
			BOOT_DONE_EVENT,
			() => {
				this.#veiled = false;
				if (this.#state === "entering" || this.#state === "shown") {
					this.#shut(true);
					if (this.#state === "shown") this.#focusGo();
				}
			},
			{ signal, once: true },
		);
		window.addEventListener(
			"pointermove",
			(e) => {
				this.#aim = [
					(e.clientX / innerWidth) * 2 - 1,
					1 - (e.clientY / innerHeight) * 2,
				];
			},
			{ signal, passive: true },
		);
		window.addEventListener(
			"keydown",
			(e) => {
				if (
					e.key === "Escape" &&
					(this.#state === "shown" || this.#state === "entering")
				) {
					e.stopImmediatePropagation();
					this.#lift();
				}
			},
			{ signal, capture: true },
		);
		addEventListener("resize", () => this.#scene?.resize(), { signal });

		this.#part(".warning__go")?.addEventListener("click", () => this.#lift(), {
			signal,
		});
		// A press anywhere off the words carries on, as Continue does.
		this.#part(".warning")?.addEventListener(
			"click",
			(e) => {
				const copy = this.#part(".warning__copy");
				if (copy && e.composedPath().includes(copy)) return;
				if (this.#state === "shown") this.#lift();
			},
			{ signal },
		);
		const copy = this.#part(".warning__copy");
		copy?.addEventListener("pointerenter", () => this.#countdown?.pause(), {
			signal,
		});
		copy?.addEventListener("pointerleave", () => this.#countdown?.play(), {
			signal,
		});
		const note = this.#part(".note");
		note?.addEventListener("click", () => this.#again(), { signal });
		for (const [type, reached] of [
			["pointerenter", true],
			["pointerleave", false],
			["focus", true],
			["blur", false],
		] as const) {
			note?.addEventListener(
				type,
				() => {
					this.#reached = reached;
					this.#markLoop.run();
				},
				{ signal },
			);
		}
	}

	/** Cancels everything and gives the page and the context back. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
		this.#clearTimers();
		this.#countdown?.cancel();
		this.#countdown = null;
		this.#loop.halt();
		this.#markLoop.halt();
		this.#scene?.dispose();
		this.#scene = null;
		if (this.#state === "entering" || this.#state === "shown") {
			this.#shut(false);
		}
		delete document.documentElement.dataset.warning;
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
	 * @param selector - A class within the shadow tree.
	 * @returns The element, if there.
	 */
	#part<E extends HTMLElement = HTMLElement>(selector: string): E | null {
		return this.shadowRoot?.querySelector<E>(selector) ?? null;
	}

	/** Draws the note's mark as it stands. */
	#drawMark(): void {
		const canvas = this.#part<HTMLCanvasElement>(".control__mark");
		const ctx = canvas?.getContext("2d");
		if (!canvas || !ctx) return;
		drawUmbra(ctx, {
			width: canvas.clientWidth || 56,
			height: canvas.clientHeight || 32,
			time: this.#markTime,
			pull: this.#pull,
			tints: this.#tints,
		});
	}

	/**
	 * @param task - What to do.
	 * @param ms - How long from now.
	 */
	#wait(task: () => void, ms: number): void {
		this.#timers.push(window.setTimeout(task, ms));
	}

	/** Cancels every pending timer. */
	#clearTimers(): void {
		for (const timer of this.#timers) clearTimeout(timer);
		this.#timers = [];
	}

	/**
	 * Takes the page behind the warning out of reach, or gives it back.
	 *
	 * @param shut - Whether to take it out of reach.
	 */
	#shut(shut: boolean): void {
		for (const other of Array.from(document.body.children)) {
			if (other !== this && other instanceof HTMLElement) other.inert = shut;
		}
	}

	/**
	 * Brings the warning up: the object grows, then the words follow.
	 *
	 * @param bloom - Milliseconds until the object starts to grow.
	 * @param copy - Milliseconds until the words come up.
	 */
	#enter(bloom: number, copy: number): void {
		this.#clearTimers();
		const root = this.#part(".warning");
		if (!root) return;
		this.#state = "entering";
		root.classList.remove("warning--away", "warning--lifting");
		root.classList.toggle("warning--kept", !this.#first);
		this.#part(".note")?.classList.remove("note--shown");
		if (!this.#veiled) this.#shut(true);
		this.#wait(() => {
			this.#scene?.resize();
			this.#bloomStart = performance.now();
			root.classList.add("warning--entering");
			this.#loop.run();
		}, bloom);
		this.#wait(() => this.#show(), copy);
	}

	/** The words are up; on arrival, their time starts to run. */
	#show(): void {
		const root = this.#part(".warning");
		if (!root || this.#state !== "entering") return;
		this.#state = "shown";
		root.classList.remove("warning--entering");
		root.classList.add("warning--shown");
		if (!this.#veiled) this.#focusGo();
		if (!this.#first) return;
		const left = this.#part(".warning__left");
		this.#countdown?.cancel();
		this.#countdown =
			left?.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
				duration: TIMING.hold,
				// The words take a moment to come up before their time is counted.
				delay: 900,
				fill: "both",
			}) ?? null;
		this.#countdown?.finished.then(
			() => this.#lift(),
			// Cancelled: someone carried on first.
			() => {},
		);
	}

	/** Puts the focus on Continue, where a key press is answered. */
	#focusGo(): void {
		this.#part(".warning__go")?.focus({ preventScroll: true });
	}

	/** Gives way to the cube, leaving the note behind. */
	#lift(): void {
		if (this.#state !== "shown" && this.#state !== "entering") return;
		this.#clearTimers();
		this.#countdown?.cancel();
		this.#countdown = null;
		const root = this.#part(".warning");
		if (!root) return;
		const focused = this.shadowRoot?.activeElement !== null;
		this.#state = "lifting";
		this.#leaveStart = performance.now();
		root.classList.remove("warning--entering", "warning--shown");
		root.classList.add("warning--lifting");
		this.#loop.run();
		this.#shut(false);
		if (this.#first) document.documentElement.dataset.warning = "lifting";
		if (focused) this.#returnFocus();
		this.#wait(
			() => this.#settleAway(),
			still() ? TIMING.stillLift : TIMING.lift,
		);
	}

	/** Gone: only the note is left. */
	#settleAway(): void {
		this.#state = "away";
		this.#first = false;
		this.#part(".warning")?.classList.add("warning--away");
		this.#part(".warning")?.classList.remove("warning--lifting");
		this.#loop.halt();
		this.#part(".note")?.classList.add("note--shown");
		delete document.documentElement.dataset.warning;
	}

	/** Leaves the focus where the visitor would look for it next. */
	#returnFocus(): void {
		if (!this.#first) {
			// Back on screen at once, or it could not take the focus.
			const note = this.#part(".note");
			note?.classList.add("note--shown");
			note?.focus({ preventScroll: true });
			return;
		}
		const home = document.querySelector<HTMLElement>(
			"home-button:not([hidden])",
		);
		const stage = document.getElementById("stage");
		(home ?? stage)?.focus({ preventScroll: true });
	}

	/** Brings the warning back from its note, to stay until dismissed. */
	#again(): void {
		if (this.#state !== "away") return;
		this.#first = false;
		this.#part(".warning")?.classList.add("warning--again");
		this.#enter(0, TIMING.again);
	}
}

customElements.define("light-warning", LightWarning);

export { LightWarning };
