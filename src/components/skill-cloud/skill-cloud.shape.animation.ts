import type { Point } from "./skill-cloud.types";

/** A full turn in radians. */
const TAU = Math.PI * 2;

/** Distance of the eye from the centre, in cloud radii. */
const EYE = 3.2;

/** Share of the half box that one cloud radius covers at the centre's depth. */
const FIT = 0.66;

/** Numbers each mote carries: x, y, z, phase and size. */
const STRIDE = 5;

/**
 * @param n - Any whole number.
 * @returns A fixed pseudo-random number from it, 0 to 1.
 */
function hash(n: number): number {
	const x = Math.sin(n * 91.345 + 1.7) * 47453.13;
	return x - Math.floor(x);
}

/**
 * @param p - A point.
 * @param angle - Radians about the x axis.
 * @returns The point turned.
 */
function aboutX([x, y, z]: Point, angle: number): Point {
	const c = Math.cos(angle);
	const s = Math.sin(angle);
	return [x, y * c - z * s, y * s + z * c];
}

/**
 * @param p - A point.
 * @param angle - Radians about the y axis.
 * @returns The point turned.
 */
function aboutY([x, y, z]: Point, angle: number): Point {
	const c = Math.cos(angle);
	const s = Math.sin(angle);
	return [x * c + z * s, y, z * c - x * s];
}

/**
 * @param p - A point of the cloud.
 * @param yaw - Its spin, in radians.
 * @param pitch - Its nod.
 * @returns Where the point is now.
 */
function turn(p: Point, yaw: number, pitch: number): Point {
	return aboutX(aboutY(p, yaw), pitch);
}

/**
 * @param p - A point of the cloud.
 * @returns The yaw and pitch that bring it straight to the front.
 */
function facing([x, y, z]: Point): { yaw: number; pitch: number } {
	return { yaw: Math.atan2(-x, z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}

/**
 * @param p - A turned point.
 * @returns Where it falls on the box (-1 to 1, y up) and how much nearer than
 *   the centre it looks. The motes' shader does the same sum.
 */
function project([x, y, z]: Point): { x: number; y: number; near: number } {
	const near = EYE / (EYE - z);
	return { x: x * near * FIT, y: y * near * FIT, near };
}

/**
 * @param t - 0 at the foot of the helix, 1 at its head.
 * @param strand - `0` or `1`.
 * @returns The point there.
 */
function onHelix(t: number, strand: number): Point {
	const angle = t * TAU * 1.5 + strand * Math.PI;
	return [Math.cos(angle) * 0.62, (t - 0.5) * 1.74, Math.sin(angle) * 0.62];
}

/**
 * @param count - How many skills hang on the helix.
 * @returns Where each hangs, turn about on the two strands.
 */
function seats(count: number): Point[] {
	const on = Math.ceil(count / 2);
	return Array.from({ length: count }, (_, i) => {
		const strand = i % 2;
		return onHelix((Math.floor(i / 2) + 0.25 + strand * 0.5) / on, strand);
	});
}

/**
 * @param i - Which mote.
 * @returns A mote adrift about the helix: its place, phase and size.
 */
function adrift(i: number): [number, number, number, number, number] {
	const a = hash(i + 17);
	const y = hash(i + 4001) * 2 - 1;
	const r = 0.25 + hash(i + 9001) * 0.85;
	const flat = Math.sqrt(1 - y * y * 0.6) * r;
	return [
		Math.cos(a * TAU) * flat,
		y,
		Math.sin(a * TAU) * flat,
		hash(i + 311),
		0.8 + hash(i + 53) ** 3 * 3.5,
	];
}

export {
	adrift,
	EYE,
	FIT,
	facing,
	hash,
	onHelix,
	project,
	STRIDE,
	seats,
	turn,
};
