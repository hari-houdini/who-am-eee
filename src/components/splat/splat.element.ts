import { createHeroElement } from "../../shared/utils/hero-element.utils";
import { createSplatScene } from "./splat.animation";
import styles from "./splat.module.css" with { type: "text" };
import template from "./splat.template.html" with { type: "text" };

/**
 * `<hero-splat>` hero: the name on a blacklit wall, behind the bomb dial.
 *
 * @customElement hero-splat
 */
const heroElement = createHeroElement({
	template: String(template),
	styles: String(styles),
	createScene: createSplatScene,
});

customElements.define("hero-splat", heroElement);
