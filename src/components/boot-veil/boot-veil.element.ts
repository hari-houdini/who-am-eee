import {
	BOOT_DONE_EVENT,
	BOOT_LEAVE_EVENT,
	BOOT_SKIP_EVENT,
	BOOT_STEP_EVENT,
	BOOT_STEPS,
} from "../../shared/const/boot.const";
import type { BootStep } from "../../shared/types/boot.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { bootReady } from "../../shared/utils/boot.utils";
import { creep, landing, sample } from "./boot-veil.animation";
import {
	CREEP_SECONDS,
	DIGIT_EM,
	LEAVE_MS,
	PATIENCE_MS,
	STILL_LEAVE_MS,
} from "./boot-veil.const";
import styles from "./boot-veil.module.css" with { type: "text" };
import template from "./boot-veil.template.html" with { type: "text" };

/** What follows the sweep, and how each shows a given progress. */
const FOLLOWERS: readonly (readonly [
	selector: string,
	frame: (progress: number) => Keyframe,
])[] = [
	[
		".boot__line",
		(p) => ({ transform: `scaleX(${Math.max(0.002, p).toFixed(4)})` }),
	],
	[
		".boot__aurora",
		(p) => ({
			transform: `scaleY(${(0.2 + p * 0.8).toFixed(4)})`,
			opacity: (0.2 + p * 0.8).toFixed(3),
		}),
	],
	[".boot__shimmer", (p) => ({ opacity: p.toFixed(3) })],
	[
		".boot__strip",
		(p) => ({
			transform: `translateY(${(-Math.round(p * 100) * DIGIT_EM).toFixed(2)}em)`,
			// A number is shown whole, never halfway between two.
			easing: "steps(1, end)",
		}),
	],
];

/**
 * `<boot-veil>` the loading screen in front of the cube: a line of light that
 * lengthens in one motion, stands up, gathers into a dot and lets the cube
 * through.
 *
 * @remarks The sweep and the count are Web Animations of `transform` and
 * `opacity`, laid down in advance, so the compositor carries them on while
 * shaders compile and hold script up.
 *
 * @customElement boot-veil
 */
class BootVeil extends HTMLElement {
	/** What is ready so far. */
	#done = new Set<BootStep>();

	/** Removes every listener at once. */
	#controller: AbortController | null = null;

	/** Timers to cancel on removal. */
	#timers: number[] = [];

	/** The sweep now playing, one animation a follower. */
	#sweeping: Animation[] = [];

	/** Set once everything is ready and the last stretch has begun. */
	#landed = false;

	/** Set once the lift is under way. */
	#leaving = false;

	constructor() {
		super();
		const shadow = this.attachShadow({ mode: "open" });
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(String(styles));
		adoptStyles(shadow, sheet, String(styles));
	}

	/** Builds the screen, shuts the page behind it and starts the sweep. */
	connectedCallback(): void {
		const parsed = new DOMParser().parseFromString(
			String(template),
			"text/html",
		);
		const source = parsed.body.firstElementChild;
		if (!source || !this.shadowRoot) return;
		const root = document.importNode(source, true);
		const strip = root.querySelector(".boot__strip");
		for (let percent = 0; percent <= 100; percent++) {
			const digit = document.createElement("span");
			digit.classList.add("boot__digit");
			digit.textContent = `${percent}%`;
			strip?.appendChild(digit);
		}
		this.shadowRoot.appendChild(root);
		document.documentElement.dataset.boot = "loading";
		this.#shut(true);

		this.#controller = new AbortController();
		const { signal } = this.#controller;
		addEventListener(
			BOOT_STEP_EVENT,
			(e) => this.#take((e as CustomEvent<BootStep>).detail),
			{ signal },
		);
		addEventListener(BOOT_SKIP_EVENT, () => this.#leave(true), { signal });
		this.#wait(() => this.#leave(), PATIENCE_MS);
		this.#sweep(
			sample(CREEP_SECONDS, (t) => creep(t).at),
			CREEP_SECONDS,
		);
	}

	/** Cancels timers and listeners and gives the page back. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
		for (const timer of this.#timers) clearTimeout(timer);
		this.#timers = [];
		for (const animation of this.#sweeping) animation.cancel();
		this.#sweeping = [];
		this.#shut(false);
		delete document.documentElement.dataset.boot;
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
	 * Takes the page behind the screen out of reach, or gives it back.
	 *
	 * @param shut - Whether to take it out of reach.
	 */
	#shut(shut: boolean): void {
		for (const other of Array.from(document.body.children)) {
			if (other !== this && other instanceof HTMLElement) other.inert = shut;
		}
	}

	/**
	 * @param task - What to do.
	 * @param ms - How long from now.
	 */
	#wait(task: () => void, ms: number): void {
		this.#timers.push(window.setTimeout(task, ms));
	}

	/**
	 * Plays a stretch of the sweep in place of whatever was playing.
	 *
	 * @param progress - Evenly spaced progress values.
	 * @param seconds - How long they take.
	 * @param from - Timeline time to start at, to take over without a seam;
	 * omitted, it starts with the next frame painted.
	 */
	#sweep(progress: readonly number[], seconds: number, from?: number): void {
		const old = this.#sweeping;
		this.#sweeping = FOLLOWERS.flatMap(([selector, frame]) => {
			const element = this.shadowRoot?.querySelector(selector);
			if (!element) return [];
			const animation = element.animate(progress.map(frame), {
				duration: seconds * 1000,
				fill: "forwards",
			});
			if (from !== undefined) animation.startTime = from;
			return animation;
		});
		for (const animation of old) animation.cancel();
	}

	/**
	 * Counts one thing in; with the last, brings the sweep home and lifts.
	 *
	 * @param step - What is ready.
	 */
	#take(step: BootStep): void {
		this.#done.add(step);
		const meter = this.shadowRoot?.querySelector(".boot__meter");
		meter?.setAttribute(
			"aria-valuenow",
			String(Math.round((this.#done.size / BOOT_STEPS.length) * 100)),
		);
		if (this.#landed || this.#leaving || !bootReady(this.#done)) return;
		this.#landed = true;
		const elapsed = Number(this.#sweeping[0]?.currentTime ?? 0) / 1000;
		const last = landing(creep(elapsed), elapsed);
		this.#sweep(
			sample(last.seconds, last.at),
			last.seconds,
			Number(document.timeline.currentTime),
		);
		this.#wait(() => this.#leave(), last.seconds * 1000);
	}

	/**
	 * Lifts the screen, then removes it.
	 *
	 * @param skipped - Whether it lifts because there is nothing to wait for.
	 */
	#leave(skipped = false): void {
		if (this.#leaving) return;
		this.#leaving = true;
		dispatchEvent(new CustomEvent(BOOT_LEAVE_EVENT, { detail: { skipped } }));
		document.documentElement.dataset.boot = "leaving";
		this.shadowRoot?.querySelector(".boot")?.classList.add("boot--leaving");
		const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
		this.#wait(
			() => {
				this.remove();
				dispatchEvent(new Event(BOOT_DONE_EVENT));
			},
			still ? STILL_LEAVE_MS : LEAVE_MS,
		);
	}
}

customElements.define("boot-veil", BootVeil);

export { BootVeil };
