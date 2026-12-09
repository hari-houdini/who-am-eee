import {
	ACESFilmicToneMapping,
	type Camera,
	HalfFloatType,
	type Scene,
	ShaderMaterial,
	SRGBColorSpace,
	Vector2,
	type Vector4,
	type WebGLRenderer,
	WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
	FullScreenQuad,
	Pass,
} from "three/examples/jsm/postprocessing/Pass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { Realm } from "./space-stage.realm.animation";
import {
	BILLBOARD_VERT,
	FX_FRAG,
	GUARD_FRAG,
} from "./space-stage.shader.const";

/**
 * Keeps drawing into a target to a box of it, from the next time it is bound.
 *
 * @param target - Where drawing goes.
 * @param box - Pixels as x, y, width and height, or `null` for all of them.
 */
function limit(target: WebGLRenderTarget, box: Vector4 | null): void {
	target.scissorTest = box !== null;
	if (box) target.scissor.copy(box);
}

/**
 * Draws the scene with smoothed edges, then copies it on, cleared of broken
 * pixels. Smoothing lives here alone: in the composer's own buffers every later
 * pass over the screen would pay for it again.
 */
class ScenePass extends Pass {
	/** Where the scene is drawn, four samples to the pixel. */
	readonly target = new WebGLRenderTarget(2, 2, {
		type: HalfFloatType,
		samples: 4,
	});
	/** What to draw, set before each frame. */
	scene: Scene | null = null;
	/** What to draw it through. */
	camera: Camera | null = null;
	/** The pixels to draw, or `null` for all of them. */
	box: Vector4 | null = null;
	/** Copies the scene on. */
	readonly guard = new ShaderMaterial({
		uniforms: { tDiffuse: { value: this.target.texture } },
		vertexShader: BILLBOARD_VERT,
		fragmentShader: GUARD_FRAG,
	});
	/** The triangle it is copied with. */
	#quad = new FullScreenQuad(this.guard);

	override setSize(width: number, height: number): void {
		this.target.setSize(width, height);
	}

	override render(renderer: WebGLRenderer, next: WebGLRenderTarget): void {
		if (!this.scene || !this.camera) return;
		limit(this.target, this.box);
		renderer.setRenderTarget(this.target);
		renderer.render(this.scene, this.camera);
		// Outside the box the scene is stale, and the bloom must not pick it up.
		limit(next, null);
		renderer.setRenderTarget(next);
		if (this.box) renderer.clear();
		limit(next, this.box);
		renderer.setRenderTarget(next);
		this.#quad.render(renderer);
		limit(next, null);
	}

	override dispose(): void {
		this.target.dispose();
		this.guard.dispose();
		this.#quad.dispose();
	}
}

/**
 * The post-processing every space is shown through: bloom, tone mapping and the
 * lens. One pipeline serves any number of spaces, one after another.
 *
 * @param renderer - Renderer to draw with; its tone mapping is set here.
 * @param toScreen - Whether frames go to the canvas or are kept for sampling.
 * @returns `resize`, `render`, the `target` the scene is drawn into, the
 * `materials` of the passes, the finished `texture` and `dispose`.
 */
function createPipeline(renderer: WebGLRenderer, toScreen: boolean) {
	renderer.outputColorSpace = SRGBColorSpace;
	renderer.toneMapping = ACESFilmicToneMapping;
	const target = new WebGLRenderTarget(2, 2, { type: HalfFloatType });
	const composer = new EffectComposer(renderer, target);
	composer.renderToScreen = toScreen;
	const first = new ScenePass();
	composer.addPass(first);
	const bloom = new UnrealBloomPass(new Vector2(2, 2), 1, 0.7, 0.7);
	composer.addPass(bloom);
	composer.addPass(new OutputPass());
	const fx = new ShaderPass({
		uniforms: {
			tDiffuse: { value: null },
			uTime: { value: 0 },
			uFringe: { value: 0.012 },
			uVignette: { value: 0.55 },
			uGrain: { value: 0.035 },
			uRush: { value: 0 },
			uCentre: { value: new Vector2(0.5, 0.5) },
		},
		vertexShader: BILLBOARD_VERT,
		fragmentShader: FX_FRAG,
	});
	// The last pass is the dearest after the scene, so it keeps to the box too.
	const lensed = fx.render.bind(fx);
	fx.render = (drawer, write, read, ...rest) => {
		limit(write, first.box);
		lensed(drawer, write, read, ...rest);
		limit(write, null);
	};
	composer.addPass(fx);
	const uniforms = fx.uniforms as {
		uTime: { value: number };
		uRush: { value: number };
		uCentre: { value: Vector2 };
	};

	return {
		target: first.target,
		/**
		 * The passes' shaders that can be compiled ahead of the first frame. The
		 * tone-mapping one is left out: it is only written as it first draws.
		 */
		materials: [
			first.guard,
			bloom.materialHighPassFilter,
			...bloom.separableBlurMaterials,
			bloom.compositeMaterial,
			bloom.blendMaterial,
			fx.material,
		],
		resize(width: number, height: number, ratio: number): void {
			composer.setPixelRatio(ratio);
			composer.setSize(width, height);
			bloom.resolution.set(width * ratio * 0.5, height * ratio * 0.5);
		},
		render(
			realm: Realm,
			time: number,
			dt: number,
			frozen: boolean,
			box: Vector4 | null = null,
		): void {
			const { grade } = realm.spec;
			first.scene = realm.scene;
			first.camera = realm.camera;
			first.box = box;
			renderer.toneMappingExposure = grade.exposure;
			bloom.strength = grade.bloom;
			bloom.radius = grade.radius;
			bloom.threshold = grade.threshold;
			uniforms.uTime.value = frozen ? 0 : time;
			uniforms.uRush.value = frozen ? 0 : realm.rush();
			uniforms.uCentre.value.copy(realm.vanish);
			composer.render(dt);
		},
		/** Where the last frame was left, when not sent to the screen. */
		texture: () => composer.readBuffer.texture,
		dispose(): void {
			composer.dispose();
			first.dispose();
			target.dispose();
		},
	};
}

export { createPipeline, limit };
