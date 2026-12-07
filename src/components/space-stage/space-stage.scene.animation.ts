import {
	ACESFilmicToneMapping,
	Color,
	FogExp2,
	HalfFloatType,
	PerspectiveCamera,
	PMREMGenerator,
	Raycaster,
	Scene,
	SRGBColorSpace,
	Vector2,
	Vector3,
	type WebGLCubeRenderTarget,
	WebGLRenderer,
	WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { DEFAULT_SPACE, DROP_SLOTS } from "../../shared/const/space.const";
import {
	BANK,
	JUMP_FALL,
	JUMP_FOV,
	JUMP_RISE,
} from "../../shared/const/speed.const";
import { MAX_DPR } from "../../shared/const/stage.const";
import type { DropPool, SpaceId } from "../../shared/types/space.types";
import { createRandom } from "../../shared/utils/math.utils";
import {
	adaptScale,
	addDrop,
	createDropPool,
	damp,
	getSpace,
	rayHitsPlane,
} from "../../shared/utils/space.utils";
import {
	trackHeading,
	trackOffset,
	travelStep,
} from "../../shared/utils/speed.utils";
import { buildEclipse } from "./space-stage.eclipse.animation";
import { buildGate } from "./space-stage.gate.animation";
import {
	createDust,
	disposeTree,
	stepDust,
} from "./space-stage.parts.animation";
import { buildPrism } from "./space-stage.prism.animation";
import {
	BILLBOARD_VERT,
	FX_FRAG,
	GUARD_FRAG,
} from "./space-stage.shader.const";
import { createSky } from "./space-stage.sky.animation";
import { buildSpeed } from "./space-stage.speed.animation";
import type { BuildContext, Drive, World } from "./space-stage.types";
import { createWater } from "./space-stage.water.animation";

/** Lowest pixel ratio the adaptive scaler will drop to. */
const MIN_DPR = 0.75;

/** Frames averaged before the scaler reconsiders the pixel ratio. */
const ADAPT_FRAMES = 90;

/** How the page hears about the stage. */
type StageCallbacks = {
	/** The first frame of the first space is on screen. */
	onReady: () => void;
	/** The scene could not start. */
	onError: (message: string) => void;
	/** A space finished loading. */
	onShown: (id: SpaceId) => void;
};

/** The running stage. */
type Stage = {
	/**
	 * Swaps to another space.
	 *
	 * @param id - Space to show.
	 */
	show: (id: SpaceId) => void;
	/**
	 * Stops or resumes motion; a stopped stage redraws only when asked.
	 *
	 * @param frozen - Whether motion is stopped.
	 */
	freeze: (frozen: boolean) => void;
	/** Draws one more frame, for a stopped stage. */
	redraw: () => void;
	/**
	 * Tells the stage where the cursor is.
	 *
	 * @param x - NDC x, -1 to 1.
	 * @param y - NDC y, -1 to 1.
	 * @param active - Whether the cursor is over the stage.
	 */
	pointer: (x: number, y: number, active: boolean) => void;
	/**
	 * Starts or ends the jump; only light-speed spaces answer.
	 *
	 * @param held - Whether the visitor is holding.
	 */
	jump: (held: boolean) => void;
	/**
	 * Resizes the drawing surface.
	 *
	 * @param width - CSS pixel width.
	 * @param height - CSS pixel height.
	 */
	resize: (width: number, height: number) => void;
	/** Stops the loop and frees the GPU. */
	dispose: () => void;
};

/**
 * Starts the stage: renderer, sky, water, post-processing and the loop.
 *
 * @param canvas - Canvas to draw into.
 * @param callbacks - How the page hears about progress.
 * @returns Controls for the running stage.
 */
function createStage(
	canvas: HTMLCanvasElement,
	callbacks: StageCallbacks,
): Stage {
	const renderer = new WebGLRenderer({
		canvas,
		antialias: false,
		powerPreference: "high-performance",
	});
	renderer.outputColorSpace = SRGBColorSpace;
	renderer.toneMapping = ACESFilmicToneMapping;

	const scene = new Scene();
	const camera = new PerspectiveCamera(52, 1, 0.1, 2400);
	const sky = createSky();
	const water = createWater();
	scene.add(sky.mesh, water.mesh);

	const target = new WebGLRenderTarget(2, 2, {
		type: HalfFloatType,
		samples: 4,
	});
	const composer = new EffectComposer(renderer, target);
	composer.addPass(new RenderPass(scene, camera));
	composer.addPass(
		new ShaderPass({
			uniforms: { tDiffuse: { value: null } },
			vertexShader: BILLBOARD_VERT,
			fragmentShader: GUARD_FRAG,
		}),
	);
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
	composer.addPass(fx);

	const pmrem = new PMREMGenerator(renderer);
	let envTarget: WebGLCubeRenderTarget | null = null;
	let world: World | null = null;
	let dust: ReturnType<typeof createDust> | null = null;
	let currentId: SpaceId | null = null;
	const pool: DropPool = createDropPool(DROP_SLOTS);
	const raycaster = new Raycaster();
	const eye = new Vector3();
	const look = new Vector3();

	let width = 2;
	let height = 2;
	let scale = Math.min(devicePixelRatio, MAX_DPR);
	let time = 0;
	let last = 0;
	let nextAmbient = 0.4;
	let frozen = false;
	let dirty = true;
	let ready = false;
	let raf = 0;
	let frameMs = 0;
	let frames = 0;
	const pointerTarget = new Vector2();
	const pointerSmooth = new Vector2();
	let pointerActive = false;
	let lastDrop = new Vector2(Infinity, Infinity);
	let lastDropTime = -1;
	let ray: [number, number, number, number, number, number] | null = null;
	let held = false;
	const drive: Drive = {
		travel: 0,
		boost: 0,
		steer: new Vector2(),
		pixel: 0.001,
	};

	const ahead = new Vector3();

	/** Whether the space showing is one the visitor flies through. */
	const flying = (): boolean =>
		getSpace(currentId ?? DEFAULT_SPACE).family === "speed";

	/** Keeps the field of view and the streaks' pixel size in step with the jump. */
	const applyLens = (): void => {
		const spec = getSpace(currentId ?? DEFAULT_SPACE);
		camera.fov = spec.camera.fov + drive.boost * JUMP_FOV;
		camera.updateProjectionMatrix();
		drive.pixel =
			(2 * Math.tan((camera.fov * Math.PI) / 360)) / (height * scale);
	};

	/** Applies the drawing-buffer size and pixel ratio everywhere it matters. */
	const applySize = (): void => {
		renderer.setPixelRatio(scale);
		renderer.setSize(width, height, false);
		composer.setPixelRatio(scale);
		composer.setSize(width, height);
		bloom.resolution.set(width * scale * 0.5, height * scale * 0.5);
		water.resize(width * scale * 0.5, height * scale * 0.5);
		camera.aspect = width / height;
		applyLens();
		dirty = true;
	};

	/**
	 * Builds and shows a space, replacing the one on screen.
	 *
	 * @param id - Space to build.
	 */
	const load = (id: SpaceId): void => {
		const spec = getSpace(id);
		if (world) {
			scene.remove(world.group);
			disposeTree(world.group);
			world.dispose?.();
		}
		if (dust) {
			scene.remove(dust.points);
			disposeTree(dust.points);
		}
		const context: BuildContext = {
			rand: createRandom(id.length * 9973 + 17),
			renderer,
			camera,
			drive,
		};
		drive.boost = 0;
		const builders: Record<SpaceId, (c: BuildContext) => World> = {
			mosaic: (c) => buildGate(c, "mosaic"),
			ribbon: (c) => buildPrism(c, "ribbon"),
			gargantua: (c) => buildEclipse(c, "gargantua"),
			nebula: buildSpeed,
		};
		world = builders[id](context);
		scene.add(world.group);
		dust = createDust(spec.dust, createRandom(4242));

		scene.fog = new FogExp2(new Color(spec.sky.horizon), spec.fog);
		sky.apply(spec.sky, spec.family === "speed");
		water.apply(spec.water, spec.sky.horizon, spec.fog);
		renderer.toneMappingExposure = spec.grade.exposure;
		bloom.strength = spec.grade.bloom;
		bloom.radius = spec.grade.radius;
		bloom.threshold = spec.grade.threshold;
		currentId = id;
		applyLens();

		water.mesh.visible = false;
		world.onBake?.(true);
		envTarget?.dispose();
		envTarget = pmrem.fromScene(scene, 0, 0.1, 1400, {
			size: 256,
			position: new Vector3(...spec.camera.look)
				.setY(2.5)
				.setZ(spec.camera.look[2] * 0.4),
		});
		scene.environment = envTarget.texture;
		world.onBake?.(false);
		// Open space has no floor.
		water.mesh.visible = spec.family !== "speed";
		// Hanging motes would give the lie to the speed.
		dust.points.visible = spec.family !== "speed";
		scene.add(dust.points);
		(fx.uniforms as { uRush: { value: number } }).uRush.value = 0;

		pool.data.fill(0);
		for (let i = 0; i < DROP_SLOTS; i++) pool.data[i * 4 + 2] = -1000;
		dirty = true;
		callbacks.onShown(id);
	};

	/**
	 * Places the camera: resting eye, slow drift, cursor parallax.
	 *
	 * @param t - Scene time.
	 */
	const placeCamera = (t: number): void => {
		const spec = getSpace(currentId ?? DEFAULT_SPACE);
		const [ex, ey, ez] = spec.camera.eye;
		const [lx, ly, lz] = spec.camera.look;
		const [dx, dy, dz] = spec.camera.drift;
		eye.set(
			ex + Math.sin(t * 0.07) * dx + pointerSmooth.x * dx * 1.2,
			ey + Math.sin(t * 0.05 + 1) * dy + pointerSmooth.y * dy * 0.8,
			ez + Math.sin(t * 0.035) * dz,
		);
		look.set(lx + pointerSmooth.x * 2.2, ly + pointerSmooth.y * 1.1, lz);
		const rider = flying();
		const heading = trackHeading(drive.travel);
		if (rider) {
			// The head turns into the bend before the body gets there.
			const [bx, by] = trackOffset(lz, drive.travel);
			look.x += bx * 0.32;
			look.y += by * 0.35;
			const shake = 0.012 + drive.boost * 0.05;
			eye.x += Math.sin(t * 23) * shake;
			eye.y += Math.sin(t * 31) * shake + Math.sin(t * 2.3) * 0.12;
		}
		camera.position.copy(eye);
		camera.lookAt(look);
		if (rider) camera.rotateZ(-heading.curve * BANK);
		camera.updateMatrixWorld();
		sky.mesh.position.copy(eye);
		// The stars swing the other way as the road turns under the visitor.
		sky.mesh.rotation.set(
			rider ? -trackOffset(lz, drive.travel)[1] * 0.012 : 0,
			rider ? heading.yaw : 0,
			0,
		);
	};

	/**
	 * Drops a ripple where the cursor meets the water.
	 *
	 * @param strength - Ripple amplitude.
	 */
	const dropAtPointer = (strength: number): void => {
		raycaster.setFromCamera(pointerTarget, camera);
		const o = raycaster.ray.origin;
		const d = raycaster.ray.direction;
		const hit = rayHitsPlane([o.x, o.y, o.z], [d.x, d.y, d.z], 0);
		if (hit) addDrop(pool, hit[0], hit[1], time, strength);
	};

	/** Draws one frame. */
	const frame = (now: number): void => {
		raf = requestAnimationFrame(frame);
		if (!ready && !world) return;
		const dt = Math.min((now - last) / 1000, 0.05);
		last = now;
		if (frozen && !dirty) return;
		if (!frozen) {
			time += dt;
			dirty = false;
		} else {
			dirty = false;
		}

		pointerSmooth.set(
			damp(pointerSmooth.x, pointerActive ? pointerTarget.x : 0, 2.2, dt),
			damp(pointerSmooth.y, pointerActive ? pointerTarget.y : 0, 2.2, dt),
		);

		if (!frozen && !flying()) {
			const spec = getSpace(currentId ?? DEFAULT_SPACE);
			if (time > nextAmbient) {
				const [sx, sz, spread] = spec.water.source;
				addDrop(
					pool,
					sx + (Math.random() - 0.5) * spread * 4,
					sz + (Math.random() - 0.5) * spread * 2,
					time,
					0.5 + Math.random() * 0.6,
				);
				nextAmbient = time + 1.2 + Math.random() * 1.6;
			}
			if (pointerActive) {
				const moved = lastDrop.distanceTo(pointerTarget);
				if (moved > 0.07 && time - lastDropTime > 0.1) {
					dropAtPointer(0.55 + Math.min(moved * 2, 0.7));
					lastDrop = pointerTarget.clone();
					lastDropTime = time;
				}
			}
		}

		if (!frozen) {
			const rushing = held && flying();
			const before = drive.boost;
			drive.boost = damp(
				drive.boost,
				rushing ? 1 : 0,
				rushing ? JUMP_RISE : JUMP_FALL,
				dt,
			);
			drive.travel += travelStep(drive.boost, dt);
			if (Math.abs(drive.boost - before) > 1e-4) applyLens();
		}
		drive.steer.copy(pointerSmooth);

		placeCamera(time);
		if (pointerActive) {
			raycaster.setFromCamera(pointerTarget, camera);
			const o = raycaster.ray.origin;
			const d = raycaster.ray.direction;
			ray = [o.x, o.y, o.z, d.x, d.y, d.z];
		} else {
			ray = null;
		}
		world?.update(time, frozen ? 0 : dt);
		if (dust && !frozen) stepDust(dust, dt, time, ray);
		sky.tick(time);
		const rider = flying();
		const rush = rider ? 0.42 + drive.boost * 0.58 : 0;
		water.tick(time, pool);
		const uniforms = fx.uniforms as {
			uTime: { value: number };
			uRush: { value: number };
			uCentre: { value: Vector2 };
		};
		uniforms.uTime.value = frozen ? 0 : time;
		uniforms.uRush.value = frozen ? 0 : rush;
		if (rider) {
			const [x, y] = trackOffset(-150, drive.travel);
			ahead
				.set(x, getSpace(currentId ?? DEFAULT_SPACE).camera.look[1] + y, -150)
				.project(camera);
			uniforms.uCentre.value.set(ahead.x * 0.5 + 0.5, ahead.y * 0.5 + 0.5);
		}

		composer.render(dt);
		if (!ready) {
			ready = true;
			callbacks.onReady();
		}

		if (!frozen) {
			frameMs += dt * 1000;
			frames += 1;
			if (frames >= ADAPT_FRAMES) {
				const next = adaptScale(
					scale,
					frameMs / frames,
					Math.min(devicePixelRatio, MAX_DPR),
					MIN_DPR,
				);
				frameMs = 0;
				frames = 0;
				if (next !== scale) {
					scale = next;
					applySize();
				}
			}
		}
	};

	raf = requestAnimationFrame((now) => {
		last = now;
		raf = requestAnimationFrame(frame);
	});

	return {
		show(id) {
			try {
				load(id);
			} catch (error) {
				callbacks.onError(
					error instanceof Error ? error.message : String(error),
				);
			}
		},
		freeze(next) {
			frozen = next;
			dirty = true;
		},
		redraw() {
			dirty = true;
		},
		pointer(x, y, active) {
			pointerTarget.set(x, y);
			pointerActive = active;
			dirty = true;
			if (!active) lastDrop = new Vector2(Infinity, Infinity);
		},
		jump(next) {
			held = next;
		},
		resize(w, h) {
			width = Math.max(2, Math.round(w));
			height = Math.max(2, Math.round(h));
			applySize();
		},
		dispose() {
			cancelAnimationFrame(raf);
			if (world) {
				disposeTree(world.group);
				world.dispose?.();
			}
			if (dust) disposeTree(dust.points);
			envTarget?.dispose();
			pmrem.dispose();
			water.mesh.dispose();
			composer.dispose();
			target.dispose();
			renderer.dispose();
		},
	};
}

export type { Stage, StageCallbacks };
export { createStage };
