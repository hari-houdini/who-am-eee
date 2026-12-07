import {
	AdditiveBlending,
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	Color,
	Mesh,
	type Object3D,
	PlaneGeometry,
	Points,
	PointsMaterial,
	ShaderMaterial,
	SRGBColorSpace,
} from "three";
import { DUST_COUNT } from "../../shared/const/space.const";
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

/** Drifting motes: positions, speeds, and the points that draw them. */
type Dust = {
	/** The drawn points. */
	points: Points<BufferGeometry, PointsMaterial>;
	/** Per-mote drift speed. */
	speeds: Float32Array;
};

/**
 * Makes the floating motes that follow the cursor.
 *
 * @param color - Mote colour.
 * @param rand - Seeded random source.
 * @returns Points capped at {@link DUST_COUNT}, well under the 200 budget.
 */
function createDust(color: string, rand: () => number): Dust {
	const positions = new Float32Array(DUST_COUNT * 3);
	const speeds = new Float32Array(DUST_COUNT);
	for (let i = 0; i < DUST_COUNT; i++) {
		positions[i * 3] = (rand() - 0.5) * 50;
		positions[i * 3 + 1] = 0.4 + rand() * 13;
		positions[i * 3 + 2] = -rand() * 60;
		speeds[i] = 0.1 + rand() * 0.3;
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new BufferAttribute(positions, 3));
	const canvas = document.createElement("canvas");
	canvas.width = 32;
	canvas.height = 32;
	const context = canvas.getContext("2d");
	if (context) {
		const fade = context.createRadialGradient(16, 16, 0, 16, 16, 16);
		fade.addColorStop(0, "rgba(255,255,255,1)");
		fade.addColorStop(0.35, "rgba(255,255,255,0.35)");
		fade.addColorStop(1, "rgba(255,255,255,0)");
		context.fillStyle = fade;
		context.fillRect(0, 0, 32, 32);
	}
	const map = new CanvasTexture(canvas);
	map.colorSpace = SRGBColorSpace;
	const material = new PointsMaterial({
		map,
		color: hdr(color, 1.2),
		size: 0.09,
		transparent: true,
		opacity: 0.65,
		depthWrite: false,
		blending: AdditiveBlending,
	});
	return { points: new Points(geometry, material), speeds };
}

/**
 * Moves the motes: a slow rise, and a pull toward the cursor's ray.
 *
 * @param dust - The motes.
 * @param dt - Frame time in seconds.
 * @param time - Scene time in seconds.
 * @param ray - Cursor ray as `[ox, oy, oz, dx, dy, dz]`, or `null` when idle.
 */
function stepDust(
	dust: Dust,
	dt: number,
	time: number,
	ray: readonly [number, number, number, number, number, number] | null,
): void {
	const attribute = dust.points.geometry.getAttribute("position");
	const array = attribute.array as Float32Array;
	for (let i = 0; i < DUST_COUNT; i++) {
		const at = i * 3;
		const speed = dust.speeds[i] ?? 0.2;
		let x = array[at] ?? 0;
		let y = array[at + 1] ?? 0;
		const z = array[at + 2] ?? 0;
		y += speed * dt * 0.5;
		x += Math.sin(time * 0.3 + i) * dt * 0.12;
		if (ray) {
			const [ox, oy, oz, dx, dy, dz] = ray;
			const t = (z - oz) / dz;
			const px = ox + dx * t;
			const py = oy + dy * t;
			const near = Math.exp(-((x - px) ** 2 + (y - py) ** 2) / 24);
			x += (px - x) * near * dt * 1.6;
			y += (py - y) * near * dt * 1.6;
		}
		if (y > 14) y = 0.4;
		array[at] = x;
		array[at + 1] = y;
		array[at + 2] = z;
	}
	attribute.needsUpdate = true;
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
			| (PointsMaterial & { map?: CanvasTexture | null })
			| PointsMaterial[]
			| undefined;
		for (const one of Array.isArray(material) ? material : [material]) {
			one?.map?.dispose();
			one?.dispose();
		}
	});
}

export type { Dust };
export { createDust, disposeTree, glowPlane, hdr, stepDust };
