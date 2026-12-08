import { BOOT_DONE_EVENT } from "../../shared/const/boot.const";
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
import { LOOKAHEAD, MUTE_KEY, SCAPE } from "./soundscape.const";
import { createSoundscape, type Playing } from "./soundscape.engine.utils";
import { drawSilk } from "./soundscape.mark.animation";
import styles from "./soundscape.module.css" with { type: "text" };
import template from "./soundscape.template.html" with { type: "text" };

/** Input a browser accepts as leave to make sound. */
const GESTURES = ["pointerdown", "pointerup", "keydown", "touchend"] as const;

/** Seconds the sound takes to arrive of its own accord. */
const ARRIVE = 5;

/** Seconds it takes to answer the button. */
const ANSWER = 1.2;

/**
 * `<sound-scape>` the portal's ambient sound and its mute button. It plays by
 * default: as soon as the loading screen lifts where the browser allows it, and
 * otherwise from the visitor's first press or key, which is the earliest any
 * browser lets a page be heard. The button says what pressing it will do, and a
 * choice of silence is remembered. It rests while the tab is out of sight.
 *
 * @customElement sound-scape
 */
class SoundScape extends HTMLElement {
	/** Stops listening when the element leaves. */
	#controller: AbortController | null = null;
	/** Made on first wake; `null` before, and where there is no Web Audio. */
	#context: AudioContext | null = null;
	/** The soundscape being heard. */
	#playing: Playing | null = null;
	/** Books notes ahead. */
	#timer: ReturnType<typeof setInterval> | undefined;
	/** Whether the visitor has asked for silence. */
	#muted = false;
	/** Colours of the mark. */
	#tints: Tints = { light: "", cool: "", rose: "", gold: "" };
	/** 0 at rest, 1 alive. */
	#life = 0;
	/** Seconds of the mark's own motion; starts where every design looks full. */
	#time = 1.4;
	/** Moves the mark; sleeps once a silent mark has come to rest. */
	#loop = createLoop((dt) => {
		const target = this.#target();
		this.#life = approach(this.#life, target, dt);
		this.#time += dt * this.#life;
		this.#draw();
		return this.#life !== 0 || target !== 0;
	});

	constructor() {
		super();
		const shadow = this.attachShadow({ mode: "open" });
		const css = `${String(control)}${String(styles)}`;
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(css);
		adoptStyles(shadow, sheet, css);
	}

	/** Renders the button and waits for the moment to start. */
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
		this.#muted = this.#remembered();

		this.#controller = new AbortController();
		const { signal } = this.#controller;
		button.addEventListener("click", () => this.#press(), { signal });
		for (const type of ["pointerenter", "pointerleave"] as const) {
			button.addEventListener(type, () => this.#animate(), { signal });
		}
		for (const type of GESTURES) {
			window.addEventListener(
				type,
				(event) => {
					// The button decides for itself what a press on it means.
					if (!event.composedPath().includes(button)) this.#wake(ARRIVE);
				},
				{ signal, capture: true },
			);
		}
		window.addEventListener(BOOT_DONE_EVENT, () => this.#wake(ARRIVE), {
			signal,
		});
		document.addEventListener("visibilitychange", () => this.#rest(), {
			signal,
		});
		window
			.matchMedia("(prefers-reduced-motion: reduce)")
			.addEventListener("change", () => this.#animate(), { signal });
		this.#mark();
	}

	/** Silences and releases everything. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		clearInterval(this.#timer);
		this.#loop.halt();
		void this.#context?.close();
		this.#context = null;
		this.#playing = null;
	}

	/** No-op: never moved between documents. */
	adoptedCallback(): void {}

	/** No-op: no observed attributes. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {}

	/** Whether anything can be heard. */
	#audible(): boolean {
		return !this.#muted && this.#context?.state === "running";
	}

	/** @returns Whether silence was chosen on an earlier visit. */
	#remembered(): boolean {
		try {
			return localStorage.getItem(MUTE_KEY) === "1";
		} catch {
			// Storage is shut in some private windows; play, as on a first visit.
			return false;
		}
	}

	/** Silences what can be heard; otherwise asks for sound. */
	#press(): void {
		this.#muted = this.#audible();
		try {
			localStorage.setItem(MUTE_KEY, this.#muted ? "1" : "0");
		} catch {
			// Shut storage only means the choice lasts for this visit.
		}
		if (this.#muted) {
			this.#playing?.fade(0, ANSWER);
			// Asleep once faded, so silence costs no processor time.
			setTimeout(
				() => {
					if (this.#muted) void this.#context?.suspend();
				},
				ANSWER * 1000 + 50,
			);
		} else {
			this.#wake(ANSWER);
			this.#playing?.fade(1, ANSWER);
		}
		this.#mark();
	}

	/**
	 * Builds the sound the first time, and asks the browser to let it play.
	 *
	 * @param seconds - How long a newly built sound takes to arrive.
	 */
	#wake(seconds: number): void {
		if (this.#muted) return;
		if (!this.#context) {
			if (typeof AudioContext === "undefined") return;
			const context = new AudioContext({ latencyHint: "playback" });
			// A last gentle limit before the speakers.
			const limit = new DynamicsCompressorNode(context, {
				threshold: -12,
				ratio: 4,
				attack: 0.05,
				release: 0.6,
			});
			limit.connect(context.destination);
			context.addEventListener("statechange", () => this.#mark());
			this.#context = context;
			const playing = createSoundscape(context, SCAPE, limit);
			playing.schedule(context.currentTime + LOOKAHEAD);
			playing.fade(1, seconds);
			this.#playing = playing;
			this.#timer = setInterval(
				() => playing.schedule(context.currentTime + LOOKAHEAD),
				1000,
			);
		}
		if (this.#context.state === "suspended" && !document.hidden) {
			// Refused until the visitor has pressed something; the next press asks.
			this.#context.resume().catch(() => {});
		}
	}

	/** Fades down and sleeps with the tab out of sight, and comes back with it. */
	#rest(): void {
		const context = this.#context;
		if (!context || this.#muted) return;
		if (!document.hidden) {
			context.resume().catch(() => {});
			this.#playing?.fade(1, 2);
			return;
		}
		this.#playing?.fade(0, 0.4);
		setTimeout(() => {
			if (document.hidden) void context.suspend();
		}, 450);
	}

	/** Names the button for what it will do, and moves the mark to match. */
	#mark(): void {
		const audible = this.#audible();
		this.dataset.state = audible ? "playing" : "silent";
		const word = audible ? "Mute" : "Unmute";
		const shadow = this.shadowRoot;
		const label = shadow?.querySelector(".control__label");
		if (label) label.textContent = word;
		shadow
			?.querySelector(".control")
			?.setAttribute("aria-label", `${word} sound`);
		this.#animate();
	}

	/** @returns How alive the mark should be; a hover stirs it a little more. */
	#target(): number {
		if (!this.#audible()) return 0;
		return this.shadowRoot?.querySelector(".control:hover") ? 1 : 0.85;
	}

	/** Starts the mark moving, or redraws it once where motion is unwanted. */
	#animate(): void {
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
			this.#loop.halt();
			this.#life = this.#target();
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
		drawSilk(ctx, {
			...MARK,
			time: this.#time,
			life: this.#life,
			tints: this.#tints,
		});
	}
}

customElements.define("sound-scape", SoundScape);
