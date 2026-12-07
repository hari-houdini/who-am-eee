import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry } from "three";
import type { SkySpec } from "../../shared/types/space.types";
import { SKY_FRAG, SKY_VERT } from "./space-stage.shader.const";

/** The sky dome and the handles that retune it. */
type Sky = {
	/** The dome mesh; follows the camera so it never parallaxes. */
	mesh: Mesh<SphereGeometry, ShaderMaterial>;
	/**
	 * Retunes the dome for a space.
	 *
	 * @param spec - Sky settings.
	 * @param open - `true` for open space: no horizon, stars all round.
	 */
	apply: (spec: SkySpec, open: boolean) => void;
	/**
	 * Advances the star twinkle.
	 *
	 * @param time - Scene time in seconds.
	 */
	tick: (time: number) => void;
};

/**
 * Builds the sky dome: gradient, nebula, milky band and stars in one shader,
 * so no texture is fetched and the sky is free to reflect in the water.
 *
 * @returns The dome and its controls.
 */
function createSky(): Sky {
	const material = new ShaderMaterial({
		uniforms: {
			uZenith: { value: new Color() },
			uHorizon: { value: new Color() },
			uNebA: { value: new Color() },
			uNebB: { value: new Color() },
			uNebC: { value: new Color() },
			uTime: { value: 0 },
			uStars: { value: 1 },
			uNeb: { value: 1 },
			uBand: { value: 1 },
			uVoid: { value: 0 },
		},
		vertexShader: SKY_VERT,
		fragmentShader: SKY_FRAG,
		side: BackSide,
		depthWrite: false,
		fog: false,
	});
	const mesh = new Mesh(new SphereGeometry(900, 48, 32), material);
	mesh.frustumCulled = false;
	mesh.renderOrder = -10;
	const u = material.uniforms as Record<string, { value: unknown }>;
	return {
		mesh,
		apply(spec, open) {
			if (u.uVoid) u.uVoid.value = open ? 1 : 0;
			(u.uZenith?.value as Color).set(spec.zenith);
			(u.uHorizon?.value as Color).set(spec.horizon);
			(u.uNebA?.value as Color).set(spec.nebula[0]);
			(u.uNebB?.value as Color).set(spec.nebula[1]);
			(u.uNebC?.value as Color).set(spec.nebula[2]);
			if (u.uStars) u.uStars.value = spec.stars;
			if (u.uNeb) u.uNeb.value = spec.nebulaAmount;
			if (u.uBand) u.uBand.value = spec.band;
		},
		tick(time) {
			if (u.uTime) u.uTime.value = time;
		},
	};
}

export type { Sky };
export { createSky };
