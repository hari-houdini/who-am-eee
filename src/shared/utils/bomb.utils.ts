import { PAINT } from "../const/stage.const";
import { createRandom } from "./math.utils";
import { createParticles, type ParticleStep } from "./particles.utils";

/** RGB triplet. */
type Color = readonly [number, number, number];

/**
 * Paint on the front of the bomb: a crossed-out eye, a ringed eye and a
 * jagged grin.
 *
 * @param x - Surface x on the unit sphere.
 * @param y - Surface y on the unit sphere.
 * @param z - Surface z on the unit sphere; positive faces the viewer.
 * @returns Face colour, or `null` where the casing shows.
 */
function facePaint(x: number, y: number, z: number): Color | null {
	if (z < 0.35) return null;
	const ex = x + 0.36;
	const ey = y - 0.24;
	if (
		Math.abs(ex) < 0.22 &&
		Math.abs(ey) < 0.22 &&
		Math.abs(Math.abs(ex) - Math.abs(ey)) < 0.085
	) {
		return PAINT.pink;
	}
	const ring = Math.hypot(x - 0.36, y - 0.26);
	if (Math.abs(ring - 0.18) < 0.058 || ring < 0.07) return PAINT.cyan;
	const smile = -0.46 + x * x * 0.75;
	const teeth = Math.abs(((((x * 5.5) % 1) + 1) % 1) - 0.5) * 0.2;
	if (Math.abs(x) < 0.62) {
		const top = smile + 0.13 - teeth * 0.35;
		const bottom = smile - 0.07 + teeth * 0.35;
		if (Math.abs(y - top) < 0.032 || Math.abs(y - bottom) < 0.032) {
			return PAINT.bone;
		}
		if (y < top && y > bottom && Math.abs(((x * 5.5) % 1) + 0) < 0.1) {
			return PAINT.bone;
		}
	}
	return null;
}

/**
 * Point along the fuse, which curls up and over from the cap.
 *
 * @param t - 0 at the cap, 1 at the tip.
 * @returns Position relative to the bomb centre, in bomb radii.
 */
function fusePoint(t: number): [number, number, number] {
	return [
		Math.sin(t * Math.PI * 1.15) * 0.55 + t * 0.15,
		1.22 + Math.sin(t * Math.PI * 0.75) * 0.45,
		Math.sin(t * Math.PI * 2) * 0.12,
	];
}

/** Builds the point cloud of the bomb: casing, cap and fuse. */
function bombShape(count: number): { home: Float32Array; color: Float32Array } {
	const random = createRandom(11);
	const home = new Float32Array(count * 3);
	const color = new Float32Array(count * 3);
	for (let i = 0; i < count; i++) {
		const pick = i / count;
		let p: [number, number, number];
		let c: Color;
		if (pick < 0.84) {
			const z = 1 - 2 * random();
			const a = random() * Math.PI * 2;
			const r = Math.sqrt(1 - z * z);
			p = [Math.cos(a) * r, Math.sin(a) * r, z];
			const face = facePaint(p[0], p[1], p[2]);
			const rim = (1 - Math.abs(p[2])) ** 2;
			const side = p[0] > 0 ? PAINT.pink : PAINT.cyan;
			// The far side is dimmed so it does not muddy the painted face.
			const back = p[2] < 0 ? 0.25 : 1;
			c = face
				? [face[0] * 3.2, face[1] * 3.2, face[2] * 3.2]
				: [
						(0.05 + side[0] * rim * 0.55) * back,
						(0.015 + side[1] * rim * 0.55) * back,
						(0.12 + side[2] * rim * 0.55) * back,
					];
		} else if (pick < 0.93) {
			const a = random() * Math.PI * 2;
			p = [Math.cos(a) * 0.3, 0.93 + random() * 0.3, Math.sin(a) * 0.3];
			c = [0.55, 0.4, 0.16];
		} else {
			const [x, y, z] = fusePoint(random());
			p = [
				x + (random() - 0.5) * 0.05,
				y + (random() - 0.5) * 0.05,
				z + (random() - 0.5) * 0.05,
			];
			c = PAINT.amber;
		}
		home.set(p, i * 3);
		color.set(c, i * 3);
	}
	return { home, color };
}

/**
 * World position of the burning point, which walks from the fuse tip toward
 * the cap.
 *
 * @param burn - Fraction of the fuse spent.
 * @param turn - Yaw and pitch of the bomb.
 * @param offset - Bomb centre.
 * @param scale - Bomb radius.
 * @returns The flame position.
 */
function flameAt(
	burn: number,
	turn: readonly [number, number],
	offset: readonly [number, number, number],
	scale: number,
): [number, number, number] {
	const [fx, fy, fz] = fusePoint(1 - burn);
	const cy = Math.cos(turn[0]);
	const sy = Math.sin(turn[0]);
	const cx = Math.cos(turn[1]);
	const sx = Math.sin(turn[1]);
	const x = cy * fx + sy * fz;
	const z = -sy * fx + cy * fz;
	return [
		offset[0] + x * scale,
		offset[1] + (cx * fy - sx * z) * scale,
		(sx * fy + cx * z) * scale,
	];
}

/** Sparks that spray from the burning point of the fuse. */
const SPARK_COUNT = 900;

/** Per-frame input for the bomb and its sparks. */
type BombStep = ParticleStep & {
	/** Fraction of the fuse spent. */
	burn: number;
};

/**
 * The particle bomb together with the sparks on its fuse.
 *
 * @param gl - Context.
 * @param count - Particles in the bomb; use fewer for a small one.
 * @returns `step` and `draw`.
 */
function createBombRig(gl: WebGL2RenderingContext, count = 80000) {
	const bomb = createParticles(gl, bombShape(count));
	const color = new Float32Array(SPARK_COUNT * 3);
	for (let i = 0; i < SPARK_COUNT; i++) {
		color.set(i % 3 === 0 ? PAINT.bone : PAINT.amber, i * 3);
	}
	// Sparks reuse the particle system: a tiny, loosely held shape at the flame.
	const random = createRandom(3);
	const home = Float32Array.from(
		{ length: SPARK_COUNT * 3 },
		() => (random() - 0.5) * 0.5,
	);
	const sparks = createParticles(gl, { home, color });

	return {
		step(options: BombStep): void {
			const { time, dt, pointer, turn, offset, scale, burn } = options;
			bomb.step(options);
			const flame = flameAt(burn, turn, offset, scale);
			sparks.step({
				time,
				dt,
				pointer,
				spring: 2.2,
				shake: 3 + burn * 6,
				blast:
					Math.random() < dt * (6 + burn * 30)
						? [flame[0], flame[1], 1.1 + burn * 2]
						: [0, 0, 0],
				turn: [time * 3, time * 2],
				offset: flame,
				scale: scale * 0.35,
			});
		},
		draw(
			aspect: number,
			pixel: number,
			camera: readonly [number, number],
		): void {
			bomb.draw(aspect, pixel, camera);
			sparks.draw(aspect, pixel * 1.1, camera);
		},
	};
}

export { bombShape, createBombRig, facePaint, flameAt, fusePoint };
