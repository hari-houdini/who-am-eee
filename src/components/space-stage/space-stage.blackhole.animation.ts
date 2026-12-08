import {
	AddEquation,
	BufferGeometry,
	Color,
	CustomBlending,
	Float32BufferAttribute,
	GLSL3,
	HalfFloatType,
	Mesh,
	NearestFilter,
	OneFactor,
	OneMinusSrcAlphaFactor,
	OrthographicCamera,
	PlaneGeometry,
	RawShaderMaterial,
	Scene,
	ShaderMaterial,
	Vector2,
	type WebGLRenderer,
	WebGLRenderTarget,
} from "three";
import {
	BAKE_DISTANCE,
	BAKE_SIZE,
	HOLE_POSITION,
	HOLE_SCALE,
	HOLE_SIZE,
} from "../../shared/const/eclipse.const";
import type { BlackHoleLook } from "../../shared/types/space.types";
import {
	BAKE_FRAG,
	BAKE_VERT,
	HOLE_FRAG,
} from "./space-stage.blackhole.shader.const";

/** Strips the bake is split into, so no single draw runs long. */
const BAKE_STRIPS = 4;

/** A black hole picture and what it needs each frame. */
type BlackHole = {
	/** The camera-facing picture. */
	mesh: Mesh<PlaneGeometry, ShaderMaterial>;
	/**
	 * Advances the disk's swirl.
	 *
	 * @param time - Scene time in seconds.
	 * @param reveal - Fade-in, 0 to 1.
	 */
	tick: (time: number, reveal: number) => void;
	/** Frees the baked texture. */
	dispose: () => void;
};

/**
 * Traces light around the hole once into a texture, then wraps it in a
 * picture that shades the disk every frame. The expensive part, bending
 * light through the hole's gravity, never repeats.
 *
 * @param renderer - Renderer to bake with.
 * @param look - How this hole is seen.
 * @returns The picture and its controls.
 */
function createBlackHole(
	renderer: WebGLRenderer,
	look: BlackHoleLook,
): BlackHole {
	const [width, height] = BAKE_SIZE;
	const target = new WebGLRenderTarget(width, height, {
		count: 2,
		type: HalfFloatType,
		minFilter: NearestFilter,
		magFilter: NearestFilter,
		depthBuffer: false,
	});

	const triangle = new BufferGeometry();
	triangle.setAttribute(
		"position",
		new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
	);
	triangle.setAttribute(
		"uv",
		new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2),
	);
	const bakeMaterial = new RawShaderMaterial({
		glslVersion: GLSL3,
		vertexShader: BAKE_VERT,
		fragmentShader: BAKE_FRAG,
		uniforms: {
			uRes: { value: new Vector2(width, height) },
			uElev: { value: look.elevation },
			uRoll: { value: look.roll },
			uSpan: { value: look.span },
			uOuter: { value: look.outer },
			uDist: { value: BAKE_DISTANCE },
		},
		depthTest: false,
		depthWrite: false,
	});
	const bakeMesh = new Mesh(triangle, bakeMaterial);
	bakeMesh.frustumCulled = false;
	const bakeScene = new Scene();
	bakeScene.add(bakeMesh);
	const bakeCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

	const previousTarget = renderer.getRenderTarget();
	const previousClear = renderer.autoClear;
	renderer.autoClear = false;
	target.scissorTest = true;
	const strip = height / BAKE_STRIPS;
	for (let i = 0; i < BAKE_STRIPS; i++) {
		target.scissor.set(0, i * strip, width, strip);
		// Re-bound each strip: three reads the scissor when the target is set.
		renderer.setRenderTarget(null);
		renderer.setRenderTarget(target);
		renderer.render(bakeScene, bakeCamera);
	}
	target.scissorTest = false;
	renderer.setRenderTarget(previousTarget);
	renderer.autoClear = previousClear;
	triangle.dispose();
	bakeMaterial.dispose();

	const material = new ShaderMaterial({
		uniforms: {
			uA: { value: target.textures[0] },
			uB: { value: target.textures[1] },
			uTime: { value: 0 },
			uReveal: { value: 0 },
			uBright: { value: look.brightness },
			uDoppler: { value: look.doppler },
			uAng: { value: look.angular },
			uRad: { value: look.radial },
			uSwirl: { value: look.swirl },
			uSpeed: { value: look.speed },
			uPhoton: { value: look.photon },
			uOuter: { value: look.outer },
			uHot: { value: new Color(look.hot) },
			uMid: { value: new Color(look.mid) },
			uCool: { value: new Color(look.cool) },
		},
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: HOLE_FRAG,
		transparent: true,
		depthWrite: false,
		blending: CustomBlending,
		blendEquation: AddEquation,
		blendSrc: OneFactor,
		blendDst: OneMinusSrcAlphaFactor,
	});
	const mesh = new Mesh(new PlaneGeometry(HOLE_SIZE, HOLE_SIZE / 2), material);
	mesh.position.set(...HOLE_POSITION);
	mesh.scale.setScalar(HOLE_SCALE);
	// The picture turns to whoever looks, so it is never seen as a flat card.
	mesh.onBeforeRender = (_renderer, _scene, camera) => {
		mesh.rotation.y = Math.atan2(
			camera.position.x - mesh.position.x,
			camera.position.z - mesh.position.z,
		);
		mesh.updateMatrixWorld();
	};
	const u = material.uniforms as Record<string, { value: number }>;

	return {
		mesh,
		tick(time, reveal) {
			if (u.uTime) u.uTime.value = time;
			if (u.uReveal) u.uReveal.value = reveal;
		},
		dispose() {
			target.dispose();
		},
	};
}

export type { BlackHole };
export { createBlackHole };
