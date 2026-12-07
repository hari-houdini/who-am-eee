import {
	Color,
	FogExp2,
	PerspectiveCamera,
	Plane,
	PMREMGenerator,
	Raycaster,
	Scene,
	Vector2,
	Vector3,
	Vector4,
	type WebGLRenderer,
} from "three";
import { HOLE_POSITION } from "../../shared/const/eclipse.const";
import { DOOR_Z } from "../../shared/const/gate.const";
import { PASSAGE_SCALE, PASSAGE_SPAN } from "../../shared/const/passage.const";
import { PRISM_Z } from "../../shared/const/prism.const";
import { DROP_SLOTS } from "../../shared/const/space.const";
import {
	BANK,
	JUMP_FALL,
	JUMP_FOV,
	JUMP_RISE,
} from "../../shared/const/speed.const";
import type { WorldView } from "../../shared/types/passage.types";
import type {
	DropPool,
	SpaceId,
	SpaceSpec,
} from "../../shared/types/space.types";
import { createRandom } from "../../shared/utils/math.utils";
import {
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
import { createSky } from "./space-stage.sky.animation";
import { buildSpeed } from "./space-stage.speed.animation";
import { AXIS_Y } from "./space-stage.streamer.animation";
import type { BuildContext, Drive, World } from "./space-stage.types";
import { createWater } from "./space-stage.water.animation";

/** What the visitor is doing to a space during one frame. */
type RealmInput = {
	/** Cursor in NDC, -1 to 1 each way. */
	pointer: Vector2;
	/** Whether the cursor is over the space. */
	active: boolean;
	/** Whether the visitor is holding, which the light-speed space answers. */
	held: boolean;
	/** Whether motion is stopped. */
	frozen: boolean;
	/** Set when the space is looked into from outside, through a portal. */
	view?: WorldView;
};

/** One space, built and ready to be drawn through a pipeline. */
type Realm = {
	/** The space's own description. */
	spec: SpaceSpec;
	/** Everything in the space. */
	scene: Scene;
	/** The space's own viewpoint. */
	camera: PerspectiveCamera;
	/** Speed and jump, for the space the visitor flies through. */
	drive: Drive;
	/** Where the road leads on screen, in texture coordinates. */
	vanish: Vector2;
	/** How hard the picture smears toward the edges, 0 to 1. */
	rush: () => number;
	/**
	 * Moves the space on by one frame.
	 *
	 * @param dt - Seconds elapsed.
	 * @param input - What the visitor is doing.
	 * @returns The space's own clock.
	 */
	update: (dt: number, input: RealmInput) => number;
	/**
	 * Sizes the space's reflection and lens.
	 *
	 * @param width - Drawing width in pixels.
	 * @param height - Drawing height in pixels.
	 */
	resize: (width: number, height: number) => void;
	/** Frees everything the space holds on the GPU. */
	dispose: () => void;
};

/** Share of the visitor's own turn taken by the view into an open-air space. */
const OPEN_TURN = 0.15;

/**
 * Builds one space: its objects, sky, water, light probe and the motion of its
 * viewpoint. It draws nothing itself, so the full-page stage and the portals of
 * the cube show exactly the same place.
 *
 * @param renderer - Renderer, for textures and the light probe.
 * @param id - Space to build.
 * @returns The built space.
 */
function createRealm(renderer: WebGLRenderer, id: SpaceId): Realm {
	const spec = getSpace(id);
	// The run bends and banks; other flights go straight at their mark.
	const flying = spec.family === "speed";
	const travels = flying || spec.travel === true;
	const scene = new Scene();
	const camera = new PerspectiveCamera(spec.camera.fov, 1, 0.1, 2400);
	const sky = createSky();
	const water = createWater();
	scene.add(sky.mesh, water.mesh);

	const pool: DropPool = createDropPool(DROP_SLOTS);
	for (let i = 0; i < DROP_SLOTS; i++) pool.data[i * 4 + 2] = -1000;
	const raycaster = new Raycaster();
	const eye = new Vector3();
	const look = new Vector3();
	const ahead = new Vector3();
	const heading3 = new Vector3();
	const side = new Vector3();
	const door = new Vector3();
	const clip = new Plane();
	const corner = new Vector4();
	const up = new Vector3(0, 1, 0);
	const smooth = new Vector2();
	const vanish = new Vector2(0.5, 0.5);
	const drive: Drive = {
		travel: 0,
		boost: 0,
		steer: new Vector2(),
		pixel: 0.001,
	};
	let time = 0;
	let nextAmbient = 0.4;
	let height = 2;
	let lastDrop = new Vector2(Infinity, Infinity);
	let lastDropTime = -1;

	const context: BuildContext = {
		rand: createRandom(id.length * 9973 + 17),
		renderer,
		camera,
		drive,
	};
	const builders: Record<SpaceId, (c: BuildContext) => World> = {
		blades: buildGate,
		shards: buildPrism,
		infall: buildEclipse,
		nebula: buildSpeed,
	};
	const world = builders[id](context);
	scene.add(world.group);
	const dust = createDust(spec.dust, createRandom(4242));
	scene.fog = new FogExp2(new Color(spec.sky.horizon), spec.fog);
	sky.apply(spec.sky, travels);
	water.apply(spec.water, spec.sky.horizon, spec.fog);

	water.mesh.visible = false;
	world.onBake?.(true);
	const pmrem = new PMREMGenerator(renderer);
	const envTarget = pmrem.fromScene(scene, 0, 0.1, 1400, {
		size: 256,
		position: new Vector3(...spec.camera.look)
			.setY(2.5)
			.setZ(spec.camera.look[2] * 0.4),
	});
	pmrem.dispose();
	scene.environment = envTarget.texture;
	world.onBake?.(false);
	// Open space has no floor.
	water.mesh.visible = !travels;
	// Hanging motes would give the lie to the speed.
	dust.points.visible = !travels;
	scene.add(dust.points);

	/** Keeps the field of view and the streaks' pixel size in step with the jump. */
	const applyLens = (): void => {
		camera.fov = spec.camera.fov + drive.boost * JUMP_FOV;
		camera.updateProjectionMatrix();
		drive.pixel = (2 * Math.tan((camera.fov * Math.PI) / 360)) / height;
	};

	/**
	 * Puts the camera where the visitor's eye is relative to the portal, so the
	 * space is seen through it as through a real opening: same lens, same angle,
	 * and the way in is a straight flight to the resting viewpoint.
	 */
	const lookThrough = (view: WorldView): void => {
		heading3.copy(look).sub(eye);
		const rise = Math.atan2(
			heading3.y,
			Math.hypot(heading3.x, heading3.z) || 1,
		);
		heading3.setY(0).normalize();
		side.crossVectors(heading3, up);
		door.copy(eye).addScaledVector(heading3, -PASSAGE_SPAN * PASSAGE_SCALE);
		camera.position
			.copy(eye)
			.addScaledVector(side, view.right * PASSAGE_SCALE)
			.addScaledVector(up, view.up * PASSAGE_SCALE)
			.addScaledVector(heading3, -view.back * PASSAGE_SCALE);
		if (!flying) camera.position.y = Math.max(camera.position.y, 0.6);
		// In open air the head turns less than the visitor's, so that what is
		// flown toward stays in the opening however the cube is held.
		const turned = spec.travel ? OPEN_TURN : 1;
		camera.rotation.set(
			rise + view.pitch * turned,
			Math.atan2(-heading3.x, -heading3.z) + view.yaw * turned,
			0,
			"YXZ",
		);
	};

	/** The lens the visitor already has, and nothing nearer than the opening. */
	const matchLens = (view: WorldView): void => {
		camera.fov =
			(2 * Math.atan(1 / view.lens) * 180) / Math.PI + drive.boost * JUMP_FOV;
		camera.updateProjectionMatrix();
		drive.pixel = (2 * Math.tan((camera.fov * Math.PI) / 360)) / height;
		const { elements } = camera.projectionMatrix;
		elements[0] = (elements[0] ?? 1) * view.fit;
		elements[5] = (elements[5] ?? 1) * view.fit;
		elements[8] = (view.shift * view.fit) / camera.aspect;
		// Short of the face, what lies between the eye and the opening is cut.
		if (view.short > 0.02) {
			clip.setFromNormalAndCoplanarPoint(heading3, door);
			clip.applyMatrix4(camera.matrixWorldInverse);
			const { x, y, z } = clip.normal;
			corner.set(
				(Math.sign(x) + (elements[8] ?? 0)) / (elements[0] ?? 1),
				(Math.sign(y) + (elements[9] ?? 0)) / (elements[5] ?? 1),
				-1,
				(1 + (elements[10] ?? 0)) / (elements[14] ?? 1),
			);
			const reach =
				2 / (x * corner.x + y * corner.y - z + clip.constant * corner.w);
			elements[2] = x * reach;
			elements[6] = y * reach;
			elements[10] = z * reach + 1;
			elements[14] = clip.constant * reach;
		}
		camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
	};

	/** Places the viewpoint: resting eye, slow drift, cursor parallax. */
	const placeCamera = (view: WorldView | undefined): void => {
		const [ex, ey, ez] = spec.camera.eye;
		const [lx, ly, lz] = spec.camera.look;
		const [dx, dy, dz] = spec.camera.drift;
		eye.set(
			ex + Math.sin(time * 0.07) * dx + smooth.x * dx * 1.2,
			ey + Math.sin(time * 0.05 + 1) * dy + smooth.y * dy * 0.8,
			ez + Math.sin(time * 0.035) * dz,
		);
		look.set(lx + smooth.x * 2.2, ly + smooth.y * 1.1, lz);
		const heading = trackHeading(drive.travel);
		if (flying) {
			// The head turns into the bend before the body gets there.
			const [bx, by] = trackOffset(lz, drive.travel);
			look.x += bx * 0.32;
			look.y += by * 0.35;
			const shake = 0.012 + drive.boost * 0.05;
			eye.x += Math.sin(time * 23) * shake;
			eye.y += Math.sin(time * 31) * shake + Math.sin(time * 2.3) * 0.12;
		}
		if (view) {
			lookThrough(view);
		} else {
			camera.position.copy(eye);
			camera.lookAt(look);
		}
		if (flying) camera.rotateZ(-heading.curve * BANK);
		camera.updateMatrixWorld();
		sky.mesh.position.copy(camera.position);
		// The stars swing the other way as the road turns under the visitor.
		sky.mesh.rotation.set(
			flying ? -trackOffset(lz, drive.travel)[1] * 0.012 : 0,
			flying ? heading.yaw : 0,
			0,
		);
	};

	/** Rain from nowhere, and the cursor's own wake. */
	const ripple = (input: RealmInput): void => {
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
		if (!input.active) {
			lastDrop = new Vector2(Infinity, Infinity);
			return;
		}
		const moved = lastDrop.distanceTo(input.pointer);
		if (moved <= 0.07 || time - lastDropTime <= 0.1) return;
		raycaster.setFromCamera(input.pointer, camera);
		const o = raycaster.ray.origin;
		const d = raycaster.ray.direction;
		const hit = rayHitsPlane([o.x, o.y, o.z], [d.x, d.y, d.z], 0);
		if (hit) {
			addDrop(pool, hit[0], hit[1], time, 0.55 + Math.min(moved * 2, 0.7));
		}
		lastDrop = input.pointer.clone();
		lastDropTime = time;
	};

	return {
		spec,
		scene,
		camera,
		drive,
		vanish,
		rush: () => {
			if (flying) return 0.42 + drive.boost * 0.58;
			return travels ? 0.14 + drive.boost * 0.6 : 0;
		},
		update(dt, input) {
			const moving = input.frozen ? 0 : dt;
			time += moving;
			smooth.set(
				damp(smooth.x, input.active ? input.pointer.x : 0, 2.2, dt),
				damp(smooth.y, input.active ? input.pointer.y : 0, 2.2, dt),
			);
			if (!input.frozen && !travels) ripple(input);
			if (!input.frozen) {
				const rushing = input.held && travels;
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
			drive.steer.copy(smooth);
			placeCamera(input.view);
			if (input.view) matchLens(input.view);
			let ray: [number, number, number, number, number, number] | null = null;
			if (input.active) {
				raycaster.setFromCamera(input.pointer, camera);
				const o = raycaster.ray.origin;
				const d = raycaster.ray.direction;
				ray = [o.x, o.y, o.z, d.x, d.y, d.z];
			}
			world.update(time, moving);
			if (!input.frozen) stepDust(dust, dt, time, ray);
			sky.tick(time);
			water.tick(time, pool);
			if (flying) {
				const [x, y] = trackOffset(-150, drive.travel);
				ahead.set(x, spec.camera.look[1] + y, -150).project(camera);
				vanish.set(ahead.x * 0.5 + 0.5, ahead.y * 0.5 + 0.5);
			} else if (travels) {
				if (spec.family === "eclipse") ahead.set(...HOLE_POSITION);
				else if (spec.family === "gate") ahead.set(0, AXIS_Y, DOOR_Z);
				else ahead.set(0, AXIS_Y, PRISM_Z);
				ahead.project(camera);
				vanish.set(ahead.x * 0.5 + 0.5, ahead.y * 0.5 + 0.5);
			}
			return time;
		},
		resize(width, next) {
			height = next;
			water.resize(width * 0.5, next * 0.5);
			camera.aspect = width / next;
			applyLens();
		},
		dispose() {
			disposeTree(world.group);
			world.dispose?.();
			disposeTree(dust.points);
			envTarget.dispose();
			water.mesh.dispose();
		},
	};
}

export type { Realm, RealmInput };
export { createRealm };
