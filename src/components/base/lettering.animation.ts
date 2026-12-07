import { BASE, FACE_TILT, LENS } from "./base.const";
import type { Triple } from "./base.types";
import { pointsAlong, strokesOf } from "./glyphs.animation";
import { BLOCKS, DEPTH, HEIGHT, WIDTH } from "./lettering.const";
import type { Stance } from "./lettering.types";

/** Distance from the camera to the point it circles. */
const FOCUS = LENS;

/** Particles strung along the strokes. */
const STRUNG = 9000;

/** Share of the screen's half width the writing may reach. */
const MARGIN = 0.9;

/**
 * Carries a point seen by a camera that has walked round into the world. The
 * shaders do the same to every ray.
 *
 * @param yaw - How far round the camera has walked.
 * @param point - The point as that camera sees it, before tilting.
 * @returns The point in the world.
 */
function walk(yaw: number, [x, y, z]: Triple): Triple {
	const c = Math.cos(yaw);
	const s = Math.sin(yaw);
	return [c * x - s * z, y, s * x + c * z];
}

/**
 * Places every particle of the constellation about its anchor.
 *
 * @returns Four numbers each: x and y from the anchor, 0 for depth, then how far
 * along the strokes the particle is, or -1 for one of the stars.
 */
function constellation(): Float32Array {
	const strokes = BLOCKS.map(strokesOf);
	const strung = pointsAlong(
		strokes.flatMap((s) => s.runs),
		STRUNG,
	);
	const stars = strokes.flatMap((s) => s.stars);
	const count = strung.length / 3;
	const homes = new Float32Array((count + stars.length) * 4);
	for (let i = 0; i < count; i++) {
		// A hair's breadth of scatter keeps the lines from looking ruled.
		const x = (strung[i * 3] ?? 0) + (((i * 0.7548776662) % 1) - 0.5) * 0.006;
		const y =
			(strung[i * 3 + 1] ?? 0) + (((i * 0.5698402909) % 1) - 0.5) * 0.006;
		homes.set([x, y, 0, strung[i * 3 + 2] ?? 0], i * 4);
	}
	for (const [i, [x, y]] of stars.entries()) {
		homes.set([x, y, 0, -1], (count + i) * 4);
	}
	return homes;
}

/**
 * @param yaw - The view's turn, as the controls count it.
 * @param pitch - The view's tilt.
 * @returns Where the camera then stands.
 */
function eyeAt(yaw: number, pitch: number = BASE.pitch): Triple {
	return walk(yaw - FACE_TILT, [
		0,
		Math.sin(pitch) * FOCUS,
		Math.cos(pitch) * FOCUS,
	]);
}

/**
 * Mirrors the particle shader: carries a point of the writing into the world.
 *
 * @param anchor - The middle of its foot.
 * @param home - The point about that anchor.
 * @returns The point in the world.
 */
function place([ax, ay, az]: Triple, [x, y, z]: Triple): Triple {
	return [ax + x, ay + y, az + z];
}

/**
 * @returns 0 below `low`, 1 above `high`, easing between.
 */
function ease(low: number, high: number, value: number): number {
	const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
	return t * t * (3 - 2 * t);
}

/**
 * @param yaw - The view's turn, as the controls count it.
 * @param pitch - The view's tilt.
 * @param point - A point in the world.
 * @returns How far across the screen it falls, in screen units from the middle.
 */
function acrossScreen(yaw: number, pitch: number, point: Triple): number {
	const [x, y, z] = walk(FACE_TILT - yaw, point);
	const depth = (FOCUS - (Math.sin(pitch) * y + Math.cos(pitch) * z)) / FOCUS;
	return x / (depth || 1);
}

/**
 * Where the writing is, and how it is to be drawn, for one view.
 *
 * @param yaw - The view's turn, as the controls count it.
 * @param pitch - The view's tilt.
 * @param reach - Half the screen's width, in screen units.
 * @returns The stance. `shift` slides the picture when the words would
 * otherwise be left off the screen's edge.
 */
function stanceOf(yaw: number, pitch: number, reach: number): Stance {
	const anchor: Triple = [0, BASE.floor, -DEPTH];
	const eye = eyeAt(yaw, pitch);
	const bearing = Math.atan2(eye[0] - anchor[0], eye[2] - anchor[2]);
	// How squarely its readable side is turned to the eye.
	const show = ease(0.05, 0.35, Math.cos(bearing));

	// Where the corners of the writing fall across the screen.
	const corners = [-WIDTH / 2, WIDTH / 2].flatMap((x) =>
		[0, HEIGHT].map((y) => acrossScreen(yaw, pitch, place(anchor, [x, y, 0]))),
	);
	const limit = reach * MARGIN;
	const over =
		Math.max(0, Math.max(...corners) - limit) +
		Math.min(0, Math.min(...corners) + limit);
	return { anchor, show, shift: over * show || 0 };
}

/**
 * Whether the cube stands between an eye and a point.
 *
 * @param eye - Where one looks from.
 * @param point - What one looks at.
 * @returns True if the point is hidden.
 */
function behindCube(eye: Triple, point: Triple): boolean {
	let enter = 0;
	let leave = 1;
	// Both ends in the cube's own frame, where it is square.
	const local = ([x, y, z]: Triple): Triple =>
		walk(FACE_TILT, [x, y - BASE.lift, z]);
	const near = local(eye);
	const far = local(point);
	for (let axis = 0; axis < 3; axis++) {
		const from = near[axis] ?? 0;
		const way = (far[axis] ?? 0) - from || 1e-9;
		const a = (-BASE.half - from) / way;
		const b = (BASE.half - from) / way;
		enter = Math.max(enter, Math.min(a, b));
		leave = Math.min(leave, Math.max(a, b));
	}
	return enter < leave;
}

export { behindCube, constellation, eyeAt, place, stanceOf, walk };
