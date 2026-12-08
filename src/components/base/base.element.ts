import { createHeroElement } from "../../shared/utils/hero-element.utils";
import { createBaseScene } from "./base.animation";
import styles from "./base.module.css" with { type: "text" };
import template from "./base.template.html" with { type: "text" };

/**
 * `<portal-base>` the base of the site: a cube whose four side faces open onto
 * spaces far larger than itself.
 *
 * @customElement portal-base
 */
const baseElement = createHeroElement({
	template: String(template),
	styles: String(styles),
	createScene: createBaseScene,
});

customElements.define("portal-base", baseElement);
