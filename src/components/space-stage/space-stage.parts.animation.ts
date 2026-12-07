import {
	AdditiveBlending,
	Color,
	type Material,
	Mesh,
	type Object3D,
	PlaneGeometry,
	ShaderMaterial,
	type Texture,
} from "three";
import { BILLBOARD_VERT, GLOW_FRAG } from "./space-stage.shader.const";

/**
 * Makes a colour brighter than white, which bloom then spreads. Linear
 * components above 1 are kept all the way to the output pass.
 *
 * @param hex - CSS hex colour.
 * @param gain - Multiplier on every component.
 * @returns A new colour.
 */
function hdr(hex: string, gain: number): Color {
	return new Color(hex).multiplyScalar(gain);
}

/**
 * Makes a camera-facing glow: a soft radial bloom with an optional streak.
 *
 * @param color - Glow colour.
 * @param size - Width and height of the plane in world units.
 * @param intensity - Brightness multiplier, well above 1 for a hot core.
 * @param streak - `1` to add a horizontal anamorphic streak, `0` for none.
 * @returns A mesh that adds light and writes no depth.
 */
function glowPlane(
	color: Color,
	size: number,
	intensity: number,
	streak: number,
): Mesh<PlaneGeometry, ShaderMaterial> {
	const material = new ShaderMaterial({
		uniforms: {
			uColor: { value: color },
			uIntensity: { value: intensity },
			uStreak: { value: streak },
		},
		vertexShader: BILLBOARD_VERT,
		fragmentShader: GLOW_FRAG,
		transparent: true,
		blending: AdditiveBlending,
		depthWrite: false,
	});
	return new Mesh(new PlaneGeometry(size, size), material);
}

/**
 * Frees the GPU resources of everything under an object.
 *
 * @param root - Object whose subtree is no longer needed.
 */
function disposeTree(root: Object3D): void {
	root.traverse((node) => {
		const mesh = node as Mesh;
		mesh.geometry?.dispose();
		const material = mesh.material as
			| (Material & { map?: Texture | null })
			| (Material & { map?: Texture | null })[]
			| undefined;
		for (const one of Array.isArray(material) ? material : [material]) {
			one?.map?.dispose();
			one?.dispose();
		}
	});
}

export { disposeTree, glowPlane, hdr };
