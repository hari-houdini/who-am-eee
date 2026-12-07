import { REDRAW_EVENT } from "../../shared/const/stage.const";
import type { Pointer } from "../../shared/types/stage.types";
import { toWorld } from "../../shared/utils/math.utils";
import type { Program } from "../../shared/utils/webgl.utils";
import { LENS } from "./base.const";
import type { Triple } from "./base.types";
import { RIPPLE_SLOTS } from "./ground.shader.const";
import type { Ray, Ripple, Sight } from "./ground.types";

/** Seconds after which nothing is left of a press. */
const LONG_AGO = 60;

/** How far a moving cursor travels over the floor between two small rings. */
const STRIDE = 0.15;

/** Furthest a point of the floor can be and still be touched. */
const FAR = 9;

/**
 * Turns a vector about the upright, as the room shader's `walk` does.
 *
 * @param v - The vector.
 * @param yaw - The turn.
 * @returns The turned vector.
 */
function walk(v: Triple, yaw: number): Triple {
	const c = Math.cos(yaw);
	const s = Math.sin(yaw);
	return [c * v[0] - s * v[2], v[1], s * v[0] + c * v[2]];
}

/**
 * The line of sight through a point of the picture, built as the room shader
 * builds it.
 *
 * @param sight - The camera.
 * @param x - Across the picture, in screen half-heights, after fit and shift.
 * @param y - Up the picture, in the same measure.
 * @returns The ray into the world.
 */
function eyeRay(sight: Sight, x: number, y: number): Ray {
	const length = Math.hypot(x, y, LENS);
	const [vx, vy, vz] = [x / length, y / length, -LENS / length];
	const cp = Math.cos(sight.pitch);
	const sp = Math.sin(sight.pitch);
	return {
		from: walk([0, sp * sight.dist + sight.rise, cp * sight.dist], sight.yaw),
		to: walk([vx, cp * vy + sp * vz, -sp * vy + cp * vz], sight.yaw),
	};
}

/**
 * @param ray - Line of sight.
 * @param height - Height of the floor.
 * @returns Where the ray meets the floor, or `null` if it does not soon.
 */
function floorPoint(
	ray: Ray,
	height: number,
): readonly [number, number] | null {
	if (ray.to[1] > -0.02) return null;
	const t = (height - ray.from[1]) / ray.to[1];
	if (t <= 0 || t > FAR) return null;
	return [ray.from[0] + ray.to[0] * t, ray.from[2] + ray.to[2] * t];
}

/**
 * @param ripples - The rings alive now.
 * @param ripple - A new one.
 * @returns The rings with the new one in, the oldest dropped when full.
 */
function addRipple(ripples: readonly Ripple[], ripple: Ripple): Ripple[] {
	return [...ripples, ripple].slice(-RIPPLE_SLOTS);
}

/**
 * @param ripples - The rings alive now.
 * @param time - Stage time.
 * @returns Four numbers a slot for the shader: x, z, age and height.
 */
function packRipples(ripples: readonly Ripple[], time: number): Float32Array {
	const packed = new Float32Array(RIPPLE_SLOTS * 4);
	for (const [index, ripple] of ripples.slice(0, RIPPLE_SLOTS).entries()) {
		packed.set(
			[ripple.x, ripple.z, time - ripple.born, ripple.strength],
			index * 4,
		);
	}
	return packed;
}

/** Speed a pressed pulse travels, as the filaments' shader draws it. */
const PULSE_SPEED = 2.6;

/**
 * The velvet floor's life: listens to the cursor, keeps the rings and the pulse,
 * and hands them to the shader.
 *
 * @param canvas - Receives presses.
 * @param onCube - Whether a point of the window is on the cube, whose press is
 * the way in and not the floor's.
 * @returns `flare` for the cube's doors, `step` once a frame, `upload` to the
 * room's program and `destroy`.
 */
function createGround(
	canvas: HTMLCanvasElement,
	onCube: (x: number, y: number) => boolean,
) {
	let ripples: Ripple[] = [];
	let press = { x: 0, z: 0, born: -LONG_AGO };
	let click: { x: number; y: number } | null = null;
	let down: { x: number; y: number; at: number } | null = null;
	let over = false;
	let lastRing: readonly [number, number] | null = null;
	let point = { x: 0, z: 0, strength: 0 };
	let now = 0;

	const controller = new AbortController();
	const { signal } = controller;
	for (const type of ["pointerenter", "pointermove"] as const) {
		canvas.addEventListener(
			type,
			() => {
				over = true;
			},
			{ signal },
		);
	}
	canvas.addEventListener(
		"pointerleave",
		() => {
			over = false;
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointerdown",
		(event) => {
			if (event.button !== 0) return;
			down = { x: event.clientX, y: event.clientY, at: event.timeStamp };
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointerup",
		(event) => {
			const from = down;
			down = null;
			// A drag walks round the cube; only a short, still press counts.
			if (!from || event.timeStamp - from.at > 450) return;
			if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 8)
				return;
			if (onCube(event.clientX, event.clientY)) return;
			click = { x: event.clientX, y: event.clientY };
			dispatchEvent(new Event(REDRAW_EVENT));
		},
		{ signal },
	);

	const ring = (x: number, z: number, born: number, strength: number) => {
		ripples = addRipple(ripples, { x, z, born, strength });
	};

	return {
		/** How strongly a pulse is arriving at the cube's doors just now. */
		get flare(): number {
			const late =
				now - press.born - Math.hypot(press.x, press.z) / PULSE_SPEED;
			return Math.exp(-late * late * 9);
		},
		step(
			time: number,
			dt: number,
			pointer: Pointer,
			sight: Sight & { fit: number; shift: number },
			floor: number,
		): void {
			now = time;
			const rayAt = (x: number, y: number): Ray =>
				eyeRay(sight, x / sight.fit + sight.shift, y / sight.fit);
			const ease = 1 - Math.exp(-dt * 9);

			const spot =
				over && !pointer.auto
					? floorPoint(rayAt(pointer.x, pointer.y), floor + 0.1)
					: null;
			// A cursor arriving starts where it is, not where the last one left.
			const follow = point.strength < 0.02 ? 1 : ease;
			point = {
				x: spot ? point.x + (spot[0] - point.x) * follow : point.x,
				z: spot ? point.z + (spot[1] - point.z) * follow : point.z,
				strength: point.strength + ((spot ? 1 : 0) - point.strength) * ease,
			};
			if (spot) {
				const moved = lastRing
					? Math.hypot(spot[0] - lastRing[0], spot[1] - lastRing[1])
					: STRIDE;
				if (moved >= STRIDE) {
					lastRing = spot;
					ring(spot[0], spot[1], time, 0.3);
				}
			}

			if (click) {
				const [x, y] = toWorld(
					click.x,
					click.y,
					canvas.getBoundingClientRect(),
				);
				click = null;
				const at = floorPoint(rayAt(x, y), floor + 0.1);
				if (at) {
					press = { x: at[0], z: at[1], born: time };
					ring(at[0], at[1], time, 1);
				}
			}
		},
		upload(gl: WebGL2RenderingContext, program: Program): void {
			gl.uniform4fv(program.at("uRipple[0]"), packRipples(ripples, now));
			gl.uniform4f(program.at("uPoint"), point.x, point.z, point.strength, 0);
			gl.uniform4f(
				program.at("uPress"),
				press.x,
				press.z,
				now - press.born,
				now - press.born < 4 ? 1 : 0,
			);
		},
		destroy(): void {
			controller.abort();
		},
	};
}

export { addRipple, createGround, eyeRay, floorPoint, packRipples, walk };
