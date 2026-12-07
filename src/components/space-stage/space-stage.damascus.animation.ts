import { Color, MeshStandardMaterial } from "three";
import type { GateLook } from "../../shared/types/space.types";
import {
	DAMASCUS_FRAG,
	DAMASCUS_GLSL,
	DAMASCUS_VERT,
} from "./space-stage.damascus.shader.const";

/**
 * Builds the steel the canyon walls are cut from: etched dark bands against
 * bright polished ones, with the polish also lowering roughness and raising
 * metalness so the bright bands mirror the neon while the dark ones stay dull.
 *
 * @param look - The two steel colours.
 * @returns A standard material patched to read the pattern in its shaders.
 */
function createDamascusMaterial(look: GateLook): MeshStandardMaterial {
	const dark = new Color(look.steelDark);
	const light = new Color(look.steelLight);
	const material = new MeshStandardMaterial({
		color: new Color("#ffffff"),
		metalness: 0.9,
		roughness: 0.3,
		envMapIntensity: 1,
	});
	material.onBeforeCompile = (shader) => {
		shader.uniforms.uDark = { value: dark };
		shader.uniforms.uLight = { value: light };
		shader.vertexShader = shader.vertexShader
			.replace("void main() {", `varying vec3 vDamascus;\nvoid main() {`)
			.replace(
				"#include <project_vertex>",
				`#include <project_vertex>\n${DAMASCUS_VERT}`,
			);
		shader.fragmentShader =
			`uniform vec3 uDark;\nuniform vec3 uLight;\n${DAMASCUS_GLSL}\n${shader.fragmentShader}`
				.replace("void main() {", "void main() {")
				.replace(
					"#include <color_fragment>",
					`#include <color_fragment>\n${DAMASCUS_FRAG}\ndiffuseColor.rgb = mix(uDark, uLight * 0.55, dPat) * diffuseColor.rgb;`,
				)
				.replace(
					"#include <roughnessmap_fragment>",
					"#include <roughnessmap_fragment>\nroughnessFactor = mix(0.6, 0.2, dEtch);",
				)
				.replace(
					"#include <metalnessmap_fragment>",
					"#include <metalnessmap_fragment>\nmetalnessFactor = mix(0.5, 0.95, dEtch);",
				);
	};
	material.customProgramCacheKey = () => "damascus";
	return material;
}

export { createDamascusMaterial };
