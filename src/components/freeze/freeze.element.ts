import { FREEZE_EVENT } from "../../shared/const/stage.const";
import { adoptStyles } from "../../shared/utils/adopt-styles.utils";
import styles from "./freeze.module.css" with { type: "text" };
import template from "./freeze.template.html" with { type: "text" };

/**
 * `<motion-freeze>` the page's pause control: stops and resumes every
 * animation that listens for the freeze event.
 *
 * @customElement motion-freeze
 */
class MotionFreeze extends HTMLElement {
	/** Removes the click listener. */
	#controller: AbortController | null = null;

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
		const button = parsed.body.firstElementChild;
		if (button) shadow.appendChild(document.importNode(button, true));
	}

	/** Wires the toggle. */
	connectedCallback(): void {
		this.#controller = new AbortController();
		const button = this.shadowRoot?.querySelector("button");
		button?.addEventListener(
			"click",
			() => {
				const frozen = button.getAttribute("aria-pressed") !== "true";
				button.setAttribute("aria-pressed", String(frozen));
				document.documentElement.toggleAttribute("data-frozen", frozen);
				dispatchEvent(new CustomEvent(FREEZE_EVENT, { detail: frozen }));
			},
			{ signal: this.#controller.signal },
		);
	}

	/** Detaches the listener. */
	disconnectedCallback(): void {
		this.#controller?.abort();
		this.#controller = null;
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

customElements.define("motion-freeze", MotionFreeze);
