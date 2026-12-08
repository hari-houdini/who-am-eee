import { SKILL_GROUPS } from "../../shared/const/skills.const";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { createLoop } from "../../shared/utils/mark.utils";
import { type Ball, createBall } from "./skill-cloud.ball.animation";
import styles from "./skill-cloud.module.css" with { type: "text" };
import template from "./skill-cloud.template.html" with { type: "text" };

/** Seconds the clouds take to gather. */
const ARRIVE = 1.8;

/** Seconds they take to scatter. */
const LEAVE = 0.85;

/** Radians a second that one pixel of wheel adds to the spin. */
const WHEEL_PUSH = 0.004;

/**
 * `<skill-cloud>` the owner's skills as two turning helices of icons, braided
 * of light, technical and managerial. They gather on being connected and scatter on
 * {@link SkillCloud.leave}. Only the clouds take the pointer, so a press beside
 * them reaches the flight behind.
 *
 * @customElement skill-cloud
 */
class SkillCloud extends HTMLElement {
	/** Stops listening. */
	#controller: AbortController | null = null;
	/** The two clouds. */
	#balls: Ball[] = [];
	/** `0` away, `1` at rest. */
	#reveal = 0;
	/** `1` arriving or here, `-1` going. */
	#direction: 1 | -1 = 1;

	/** Takes frames until there is nothing left to move. */
	#loop = createLoop((dt) => this.#tick(dt));

	constructor() {
		super();
		const shadow = this.attachShadow({ mode: "open" });
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(String(styles));
		adoptStyles(shadow, sheet, String(styles));
	}

	/** Builds the two clouds and starts them gathering. */
	connectedCallback(): void {
		const shadow = this.shadowRoot;
		if (!shadow) return;
		shadow.querySelector(".clouds")?.remove();
		const parsed = new DOMParser().parseFromString(
			String(template),
			"text/html",
		);
		const root = parsed.body.firstElementChild;
		const mould = parsed.querySelector("template");
		if (!root || !mould) return;
		const clouds = document.importNode(root, true) as HTMLElement;
		shadow.appendChild(clouds);
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		this.#balls = SKILL_GROUPS.map((group) => {
			const piece = document.importNode(mould.content, true);
			const section = piece.firstElementChild as HTMLElement;
			clouds.appendChild(piece);
			return createBall(section, group, () => this.#wake(), signal);
		});
		this.#reveal = 0;
		this.#direction = 1;
		window.addEventListener(
			"wheel",
			(e) => {
				if (e.ctrlKey) return;
				for (const ball of this.#balls) {
					ball.push((e.deltaY || e.deltaX) * WHEEL_PUSH);
				}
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
		this.#loop.halt();
		for (const ball of this.#balls) ball.drop();
		this.#balls = [];
	}

	/** No-op: never moved between documents. */
	adoptedCallback(): void {}

	/** No-op: no observed attributes. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {}

	/** Scatters the clouds. */
	leave(): void {
		this.#direction = -1;
		this.#wake();
	}

	/** Starts the loop if it is asleep. */
	#wake(): void {
		if (this.#balls.length > 0) this.#loop.run();
	}

	/**
	 * Takes one frame. With motion unwanted the clouds are simply there, still,
	 * and the loop sleeps.
	 *
	 * @param dt - Seconds elapsed.
	 * @returns Whether another frame is wanted.
	 */
	#tick(dt: number): boolean {
		const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
		const seconds = this.#direction === 1 ? ARRIVE : LEAVE;
		this.#reveal = calm
			? this.#direction === 1
				? 1
				: 0
			: Math.max(
					0,
					Math.min(1, this.#reveal + (this.#direction * dt) / seconds),
				);
		// Every cloud is measured before any is moved.
		const sizes = this.#balls.map((ball) => ball.measure());
		for (const [index, ball] of this.#balls.entries()) {
			ball.frame(dt, this.#reveal, calm, sizes[index] ?? 0);
		}
		return !calm && (this.#direction === 1 || this.#reveal > 0);
	}
}

customElements.define("skill-cloud", SkillCloud);
