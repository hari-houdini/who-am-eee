import { Color, PlaneGeometry, UniformsUtils, Vector4 } from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { DROP_SLOTS } from "../../shared/const/space.const";
import type { DropPool, WaterSpec } from "../../shared/types/space.types";
import { WATER_FRAG, WATER_VERT } from "./space-stage.shader.const";

/** The water floor and the handles that retune and drive it. */
type Water = {
	/** The mirror mesh. */
	mesh: Reflector;
	/**
	 * Retunes the water for a space.
	 *
	 * @param spec - Water settings.
	 * @param fogColor - Horizon colour the far water melts into.
	 * @param fogDensity - Scene fog density.
	 */
	apply: (spec: WaterSpec, fogColor: string, fogDensity: number) => void;
	/**
	 * Pushes the clock and the live ripples to the shader.
	 *
	 * @param time - Scene time in seconds.
	 * @param pool - Live ripples.
	 */
	tick: (time: number, pool: DropPool) => void;
	/**
	 * Resizes the reflection target.
	 *
	 * @param width - Drawing-buffer width in pixels.
	 * @param height - Drawing-buffer height in pixels.
	 */
	resize: (width: number, height: number) => void;
};

/**
 * Builds the water: a planar mirror whose image is bent by travelling waves
 * and by ripples from the cursor.
 *
 * @returns The water and its controls.
 */
function createWater(): Water {
	const uniforms = UniformsUtils.clone({
		color: { value: null },
		tDiffuse: { value: null },
		textureMatrix: { value: null },
		uTime: { value: 0 },
		uRipple: { value: 1 },
		uReflect: { value: 0.8 },
		uFogDensity: { value: 0.01 },
		uDeep: { value: new Color() },
		uFog: { value: new Color() },
		uDrops: { value: Array.from({ length: DROP_SLOTS }, () => new Vector4()) },
	});
	const mesh = new Reflector(new PlaneGeometry(1400, 1400), {
		textureWidth: 960,
		textureHeight: 540,
		clipBias: 0.003,
		shader: {
			name: "SpaceWater",
			uniforms,
			vertexShader: WATER_VERT,
			fragmentShader: WATER_FRAG,
		},
	});
	mesh.rotation.x = -Math.PI / 2;
	const u = (mesh.material as unknown as { uniforms: typeof uniforms })
		.uniforms;
	return {
		mesh,
		apply(spec, fogColor, fogDensity) {
			(u.uDeep?.value as Color).set(spec.deep);
			(u.uFog?.value as Color).set(fogColor);
			if (u.uRipple) u.uRipple.value = spec.ripple;
			if (u.uReflect) u.uReflect.value = spec.reflect;
			if (u.uFogDensity) u.uFogDensity.value = fogDensity;
		},
		tick(time, pool) {
			if (u.uTime) u.uTime.value = time;
			const slots = u.uDrops?.value as Vector4[];
			for (let i = 0; i < DROP_SLOTS; i++) {
				slots[i]?.set(
					pool.data[i * 4] ?? 0,
					pool.data[i * 4 + 1] ?? 0,
					pool.data[i * 4 + 2] ?? -1000,
					pool.data[i * 4 + 3] ?? 0,
				);
			}
		},
		resize(width, height) {
			mesh
				.getRenderTarget()
				.setSize(
					Math.max(2, Math.round(width)),
					Math.max(2, Math.round(height)),
				);
		},
	};
}

export type { Water };
export { createWater };
