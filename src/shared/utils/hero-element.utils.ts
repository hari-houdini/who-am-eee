import type { Scene, SceneContext } from "../types/stage.types";
import { adoptStyles } from "./adopt-styles.utils";
import { runStage } from "./stage.utils";

/** What distinguishes one hero element from another. */
type HeroDefinition = {
	/** Shadow DOM markup; must contain `.hero__canvas`. */
	template: string;
	/** Shadow DOM CSS text. */
	styles: string;
	/** Builds the scene once the context is ready. */
	createScene(context: SceneContext): Scene;
};

/**
 * Builds a custom element class that mounts a WebGL hero.
 *
 * @param definition - Markup, styles and scene factory.
 * @returns Class ready for `customElements.define`.
 * @remarks A fresh canvas is cloned on every connection, because teardown loses
 * the old context for good. Without WebGL2 the host gets `data-fallback`, which
 * each stylesheet uses to show its headline as plain text.
 */
function createHeroElement(
	definition: HeroDefinition,
): CustomElementConstructor {
	return class extends HTMLElement {
		/** Stops the running stage and releases the context. */
		#cleanup: (() => void) | null = null;
		/** Invalidates a pending mount after disconnection. */
		#generation = 0;

		constructor() {
			super();
			const shadow = this.attachShadow({ mode: "open" });
			const sheet = new CSSStyleSheet();
			sheet.replaceSync(definition.styles);
			adoptStyles(shadow, sheet, definition.styles);
		}

		/** Renders the markup, lets it paint, then starts the scene. */
		async connectedCallback(): Promise<void> {
			const shadow = this.shadowRoot;
			if (!shadow) return;
			const generation = ++this.#generation;
			const parsed = new DOMParser().parseFromString(
				definition.template,
				"text/html",
			);
			shadow.querySelector(".hero")?.remove();
			const hero = parsed.body.firstElementChild;
			if (!hero) return;
			shadow.appendChild(document.importNode(hero, true));

			// Building the scene can hold script up for a while: let whatever is on
			// screen be painted first. A hidden page paints nothing, hence the timer.
			await new Promise<void>((done) => {
				const timer = setTimeout(done, 200);
				requestAnimationFrame(() =>
					requestAnimationFrame(() => {
						clearTimeout(timer);
						done();
					}),
				);
			});
			if (generation !== this.#generation) return;

			const canvas = shadow.querySelector<HTMLCanvasElement>(".hero__canvas");
			const gl = canvas?.getContext("webgl2", {
				antialias: false,
				powerPreference: "high-performance",
			});
			if (!canvas || !gl?.getExtension("EXT_color_buffer_float")) {
				this.setAttribute("data-fallback", "");
				return;
			}
			try {
				const scene = definition.createScene({ gl, canvas, root: shadow });
				const stop = runStage(this, canvas, scene);
				this.#cleanup = () => {
					stop();
					gl.getExtension("WEBGL_lose_context")?.loseContext();
				};
			} catch (error) {
				console.error(error);
				this.setAttribute("data-fallback", "");
			}
		}

		/** Stops the loop and releases GPU memory. */
		disconnectedCallback(): void {
			this.#generation++;
			this.#cleanup?.();
			this.#cleanup = null;
		}

		/** No-op: heroes are never moved between documents. */
		adoptedCallback(): void {}

		/** No-op: no observed attributes. */
		attributeChangedCallback(
			_name: string,
			_oldValue: string | null,
			_newValue: string | null,
		): void {}
	};
}

export { createHeroElement };
