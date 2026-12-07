import {
	DEFAULT_SPACE,
	FADE_SECONDS,
	SPACE_PICK_EVENT,
	SPACE_SHOWN_EVENT,
} from "../../shared/const/space.const";
import { FREEZE_EVENT, REDRAW_EVENT } from "../../shared/const/stage.const";
import type { SpaceId } from "../../shared/types/space.types";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import { getSpace, parseSpaceHash } from "../../shared/utils/space.utils";
import styles from "./space-stage.module.css" with { type: "text" };
import { createStage, type Stage } from "./space-stage.scene.animation";
import template from "./space-stage.template.html" with { type: "text" };

/**
 * `<space-stage>` the abstract-space scene: worlds of light, glass and stars
 * standing in rippling water, swapped by window events. Holding the pointer, or
 * the space bar, jumps the light-speed worlds to full speed.
 *
 * @customElement space-stage
 */
class SpaceStage extends HTMLElement {
	/** The running scene, once connected. */
	#stage: Stage | null = null;

	/** Removes every listener at once. */
	#controller: AbortController | null = null;

	/** Watches the host's size. */
	#observer: ResizeObserver | null = null;

	/** The space on screen, or the one being loaded. */
	#current: SpaceId | null = null;

	/** A space asked for while another was still loading. */
	#queued: SpaceId | null = null;

	/** Whether a swap is in flight. */
	#busy = false;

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

	/** Starts the scene and listens for the picker, the hash and the freeze control. */
	connectedCallback(): void {
		const shadow = this.shadowRoot;
		const canvas = shadow?.querySelector<HTMLCanvasElement>(".stage__canvas");
		const status = shadow?.querySelector<HTMLElement>(".stage__status");
		if (!canvas) return;
		this.#controller = new AbortController();
		const { signal } = this.#controller;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

		try {
			this.#stage = createStage(canvas, {
				onReady: () => status?.classList.add("stage__status--hidden"),
				onError: (message) => {
					if (status) {
						status.textContent = `The space would not open: ${message}`;
						status.classList.remove("stage__status--hidden");
						status.classList.add("stage__status--error");
					}
				},
				onShown: (id) => {
					canvas.setAttribute("aria-label", getSpace(id).alt);
					history.replaceState(history.state, "", `#${id}`);
					dispatchEvent(new CustomEvent(SPACE_SHOWN_EVENT, { detail: id }));
				},
			});
		} catch {
			if (status) {
				status.textContent =
					"This browser cannot draw the scene: WebGL is unavailable.";
				status.classList.add("stage__status--error");
			}
			return;
		}
		// A stage made after the visitor stilled the motion starts out stilled.
		if (reduced || document.documentElement.hasAttribute("data-frozen")) {
			this.#stage.freeze(true);
		}

		const box = this.getBoundingClientRect();
		this.#stage.resize(box.width || innerWidth, box.height || innerHeight);
		this.#observer = new ResizeObserver(([entry]) => {
			const size = entry?.contentRect;
			if (size) this.#stage?.resize(size.width, size.height);
		});
		this.#observer.observe(this);

		addEventListener(
			SPACE_PICK_EVENT,
			(e) => void this.#swap((e as CustomEvent<SpaceId>).detail),
			{ signal },
		);
		addEventListener(
			"hashchange",
			() => {
				const id = parseSpaceHash(location.hash);
				if (id) void this.#swap(id);
			},
			{ signal },
		);
		addEventListener(
			FREEZE_EVENT,
			(e) => this.#stage?.freeze((e as CustomEvent<boolean>).detail),
			{ signal },
		);
		addEventListener(REDRAW_EVENT, () => this.#stage?.redraw(), { signal });

		const toNdc = (e: PointerEvent): void => {
			const rect = this.getBoundingClientRect();
			this.#stage?.pointer(
				((e.clientX - rect.left) / rect.width) * 2 - 1,
				1 - ((e.clientY - rect.top) / rect.height) * 2,
				true,
			);
		};
		this.addEventListener("pointermove", toNdc, { signal });
		this.addEventListener("pointerdown", toNdc, { signal });
		this.addEventListener(
			"pointerleave",
			() => this.#stage?.pointer(0, 0, false),
			{ signal },
		);

		this.addEventListener("pointerdown", () => this.#stage?.jump(true), {
			signal,
		});
		for (const type of ["pointerup", "pointercancel", "blur"] as const) {
			addEventListener(type, () => this.#stage?.jump(false), { signal });
		}
		for (const [type, held] of [
			["keydown", true],
			["keyup", false],
		] as const) {
			addEventListener(
				type,
				(event) => {
					const e = event as KeyboardEvent;
					// A focused button or link keeps the space bar for itself.
					if (e.code !== "Space" || e.composedPath()[0] !== document.body)
						return;
					e.preventDefault();
					this.#stage?.jump(held);
				},
				{ signal },
			);
		}

		void this.#swap(parseSpaceHash(location.hash) ?? DEFAULT_SPACE, true);
	}

	/** Stops the scene and frees the GPU. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
		this.#observer?.disconnect();
		this.#observer = null;
		this.#stage?.dispose();
		this.#stage = null;
	}

	/** Nothing to do: the stage lives in one document. */
	adoptedCallback(): void {}

	/** Nothing to do: the stage reads its values from events, not attributes. */
	attributeChangedCallback(
		_name: string,
		_oldValue: string | null,
		_newValue: string | null,
	): void {}

	/**
	 * Fades to black, builds the next space, fades back in. A request made
	 * mid-swap waits its turn and only the latest one is kept.
	 *
	 * @param id - Space to show.
	 * @param first - Whether this is the first load, which needs no fade out.
	 */
	async #swap(id: SpaceId, first = false): Promise<void> {
		if (id === this.#current && !first) return;
		if (this.#busy) {
			this.#queued = id;
			return;
		}
		this.#busy = true;
		const fade = this.shadowRoot?.querySelector<HTMLElement>(".stage__fade");
		const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
		fade?.classList.add("stage__fade--shut");
		if (!first && !reduced) {
			await new Promise((done) => setTimeout(done, FADE_SECONDS * 1000));
		}
		this.#current = id;
		try {
			this.#stage?.show(id);
		} catch (error) {
			const status =
				this.shadowRoot?.querySelector<HTMLElement>(".stage__status");
			if (status) {
				status.textContent = `The space would not open: ${error instanceof Error ? error.message : String(error)}`;
				status.classList.remove("stage__status--hidden");
				status.classList.add("stage__status--error");
			}
		}
		await new Promise((done) => requestAnimationFrame(() => done(null)));
		fade?.classList.remove("stage__fade--shut");
		this.#busy = false;
		const next = this.#queued;
		this.#queued = null;
		if (next && next !== this.#current) void this.#swap(next);
	}
}

customElements.define("space-stage", SpaceStage);

export { SpaceStage };
