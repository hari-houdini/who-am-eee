import { DIAL_EVENT, HOLD_MS } from "../../shared/const/dial.const";
import { PAINT } from "../../shared/const/stage.const";
import { CANS } from "../../shared/const/wall.const";
import type { DialDetail } from "../../shared/types/dial.types";
import type {
	Pointer,
	Scene,
	SceneContext,
} from "../../shared/types/stage.types";
import { createBombRig } from "../../shared/utils/bomb.utils";
import { createRandom, toWorld } from "../../shared/utils/math.utils";
import { createParticles } from "../../shared/utils/particles.utils";
import { createPost } from "../../shared/utils/post.utils";
import { createWall, wallUv } from "../../shared/utils/wall.utils";
import { TALL_LINES, TALL_SPOTS, WIDE_LINES, WIDE_SPOTS } from "./splat.const";
import type { Throw } from "./splat.types";

/**
 * The paint thrown when the dial opens: a ring behind every link and a few
 * strays well away from the corner.
 *
 * @param links - uv positions of the links.
 * @param random - Source of numbers from 0 to 1.
 * @returns Splats, in the order to paint them.
 */
function blastPlan(
	links: readonly (readonly [number, number])[],
	random: () => number,
): Throw[] {
	const rings = links.map(([u, v]) => ({ u, v, radius: 0.065, hollow: true }));
	const strays = Array.from({ length: 3 }, () => ({
		u: 0.08 + random() * 0.7,
		v: 0.3 + random() * 0.6,
		radius: 0.02 + random() * 0.035,
		hollow: false,
	}));
	return [...rings, ...strays];
}

/**
 * The paint thrown by a press on the wall.
 *
 * @param u - Horizontal uv of the press.
 * @param v - Vertical uv of the press.
 * @param random - Source of numbers from 0 to 1.
 * @returns One solid splash of varying size.
 */
function tapThrow(u: number, v: number, random: () => number): Throw {
	return { u, v, radius: 0.045 + random() * 0.035, hollow: false };
}

/** A cursor too far away to push the bomb off its button. */
const NO_POINTER: Pointer = {
	x: 99,
	y: 99,
	vx: 0,
	vy: 0,
	down: false,
	auto: false,
};

/**
 * A blacklit wall with the name painted on it, mist that follows the cursor,
 * and a paint bomb sitting where the page's social dial is.
 *
 * @param context - WebGL context.
 * @returns The scene.
 */
function createSplatScene({ gl, canvas }: SceneContext): Scene {
	const dial = document.querySelector("social-dial");
	const wall = createWall(gl);
	const post = createPost(gl, 0.75);
	const rig = createBombRig(gl, 11000);

	const random = createRandom(17);
	const count = 2600;
	const home = new Float32Array(count * 3);
	const color = new Float32Array(count * 3);
	const tints = [PAINT.violet, PAINT.cyan, PAINT.pink] as const;
	for (let i = 0; i < count; i++) {
		home.set(
			[(random() - 0.5) * 0.8, (random() - 0.5) * 0.8, random() * 0.5],
			i * 3,
		);
		const tint = tints[i % 3] ?? PAINT.violet;
		color.set([tint[0] * 0.55, tint[1] * 0.55, tint[2] * 0.55], i * 3);
	}
	const mist = createParticles(gl, { home, color });

	let aspect = 1;
	let pixel = 2;
	let can = 0;
	let flash = 0;
	let charging = false;
	let charge = 0;
	let loose = 0;
	let blast = false;
	let spot: [number, number] = [0, 0];
	let radius = 0.12;

	const toUv = (clientX: number, clientY: number): [number, number] => {
		const [x, y] = toWorld(clientX, clientY, canvas.getBoundingClientRect());
		return wallUv(x, y, aspect);
	};

	const throwPaint = ({ u, v, radius: size, hollow }: Throw): void => {
		wall.splat(u, v, CANS[can % CANS.length] ?? CANS[0], size, hollow);
		can++;
	};

	const controller = new AbortController();
	canvas.addEventListener(
		"pointerdown",
		(event) => {
			if (event.button !== 0) return;
			const [u, v] = toUv(event.clientX, event.clientY);
			throwPaint(tapThrow(u, v, Math.random));
		},
		{ signal: controller.signal },
	);
	window.addEventListener(
		DIAL_EVENT,
		(event) => {
			const { phase, points } = (event as CustomEvent<DialDetail>).detail;
			charging = phase === "charge";
			if (phase !== "open") return;
			charge = 0;
			loose = 0.8;
			blast = true;
			flash = 1;
			const throws = blastPlan(
				points.map(([x, y]) => toUv(x, y)),
				Math.random,
			);
			for (const paint of throws) throwPaint(paint);
		},
		{ signal: controller.signal },
	);

	return {
		resize(w, h) {
			aspect = w / h;
			pixel = Math.max(1.2, Math.min(w, h * 1.6) / 900);
			const portrait = aspect < 0.85;
			const lift = canvas.clientHeight < 640 ? 0.03 : 0;
			// On very wide walls type is height-capped and lines drift or collide.
			const squeeze = portrait ? 1 : Math.min(1, 1.6 / aspect);
			post.resize(w, h);
			wall.resize(w, h, {
				lines: (portrait ? TALL_LINES : WIDE_LINES).map((line, i) => ({
					text: line.text,
					x: 0.5 + (line.x - 0.5) * squeeze,
					y: line.y - lift * i,
					width: line.width * squeeze,
				})),
				spots: portrait ? TALL_SPOTS : WIDE_SPOTS,
			});
			const box = dial?.getBoundingClientRect();
			const surface = canvas.getBoundingClientRect();
			if (box && surface.height > 0) {
				spot = toWorld(box.x + box.width / 2, box.y + box.height / 2, surface);
				radius = (box.height / surface.height) * 0.95;
				// The drawn fallback bomb is no longer needed.
				dial?.setAttribute("data-live", "");
			}
		},
		frame(time, dt, pointer) {
			charge = Math.max(
				0,
				Math.min(1, charge + (charging ? (dt * 1000) / HOLD_MS : -dt * 3)),
			);
			loose = Math.max(0, loose - dt);
			flash *= Math.exp(-dt * 2.4);
			wall.update(dt);

			const [x, y] = spot;
			const near = Math.hypot(pointer.x - x, pointer.y - y) < radius * 1.4;
			const wobble = Math.sin(time * 1.4) * radius * 0.05;
			rig.step({
				time,
				dt,
				pointer: NO_POINTER,
				spring: loose > 0 ? 0.6 : 60,
				damping: loose > 0 ? 2.6 : 9,
				shake: charge * charge * 1.4 + (near ? 0.25 : 0),
				blast: blast ? [x, y, 5] : [0, 0, 0],
				turn: [Math.tanh(pointer.x - x) * 0.28, Math.tanh(y - pointer.y) * 0.2],
				offset: [x, y + wobble, 0],
				scale: radius * (near ? 1.08 : 1),
				burn: charge,
			});
			blast = false;
			mist.step({
				time,
				dt,
				pointer,
				spring: pointer.down ? 9 : 1.4,
				shake: 0.5,
				blast: [0, 0, 0],
				turn: [time * 0.4, time * 0.23],
				offset: [pointer.x, pointer.y, 0],
				scale: pointer.down ? 0.16 : 0.75,
			});

			const [u, v] = wallUv(pointer.x, pointer.y, aspect);
			const [su, sv] = wallUv(x, y + wobble, aspect);
			wall.draw({
				time,
				u,
				v,
				flood: flash * 0.8,
				// The shadow lifts while the bomb is in pieces.
				shadow: [su, sv, loose > 0 ? 0 : radius],
			});
			post.begin(0.5);
			mist.draw(aspect, pixel, [0, 0]);
			rig.draw(aspect, pixel, [0, 0]);
			post.endOver();
		},
		destroy() {
			controller.abort();
			dial?.removeAttribute("data-live");
		},
	};
}

export { blastPlan, createSplatScene, tapThrow };
