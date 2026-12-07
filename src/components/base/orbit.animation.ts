import { FACE_TILT } from "./base.const";
import type { Orbit, Tilt } from "./base.types";

/** A quarter turn: the angle between neighbouring faces. */
const QUARTER = Math.PI / 2;

/**
 * @param face - 0 front, 1 right, 2 back, 3 left.
 * @param yaw - The current angle.
 * @returns The angle nearest to `yaw` that shows that face.
 */
function faceYaw(face: number, yaw: number): number {
	const base = FACE_TILT - face * QUARTER;
	return base + Math.round((yaw - base) / (QUARTER * 4)) * QUARTER * 4;
}

/**
 * One press of an arrow key: half the way from one face to the next, so that
 * what lies beyond the cube comes into view.
 *
 * @param yaw - The current angle, or the one being eased to.
 * @param way - 1 for right, -1 for left.
 * @returns The next angle along.
 */
function stepYaw(yaw: number, way: number): number {
	const half = QUARTER / 2;
	return FACE_TILT + (Math.round((yaw - FACE_TILT) / half) - way) * half;
}

/**
 * @param yaw - The current angle.
 * @returns Which face is most toward the camera.
 */
function facingFace(yaw: number): number {
	return ((Math.round((FACE_TILT - yaw) / QUARTER) % 4) + 4) % 4;
}

/**
 * Moves the cube on by one frame while nobody is holding it.
 *
 * @param orbit - Current turn.
 * @param dt - Seconds elapsed.
 * @param pace - Radians a second it wanders once left alone.
 * @returns The next turn: easing to a goal, coasting, or drifting when idle.
 */
function stepOrbit(orbit: Orbit, dt: number, pace = 0.11): Orbit {
	const idle = orbit.idle + dt;
	if (orbit.goal !== null) {
		const yaw = orbit.yaw + (orbit.goal - orbit.yaw) * (1 - Math.exp(-dt * 4));
		const arrived = Math.abs(orbit.goal - yaw) < 0.002;
		return {
			yaw: arrived ? orbit.goal : yaw,
			spin: 0,
			goal: arrived ? null : orbit.goal,
			// A chosen face is left to be looked at before drifting resumes.
			idle: 0,
		};
	}
	const drift = idle > 5 ? pace : 0;
	return {
		yaw: orbit.yaw + (orbit.spin + drift) * dt,
		spin: orbit.spin * Math.exp(-dt * 2.4),
		goal: null,
		idle,
	};
}

/**
 * Tilts the view by one frame while nobody is holding it.
 *
 * @param tilt - Current tilt.
 * @param dt - Seconds elapsed.
 * @param time - Seconds since start.
 * @param range - Lowest and highest tilt allowed.
 * @param rest - Tilt the idle sway is centred on.
 * @param sway - How far the idle sway goes either side of `rest`.
 * @returns The next tilt: after a pause it sways so both mirrors come into view.
 */
function stepTilt(
	tilt: Tilt,
	dt: number,
	time: number,
	range: readonly [number, number],
	rest: number,
	sway = (range[1] - range[0]) * 0.45,
): Tilt {
	const idle = tilt.idle + dt;
	if (idle <= 6) return { pitch: tilt.pitch, idle };
	const [low, high] = range;
	const wanted = Math.max(
		low,
		Math.min(high, rest + Math.sin(time * 0.23) * sway),
	);
	return {
		pitch: tilt.pitch + (wanted - tilt.pitch) * (1 - Math.exp(-dt * 0.9)),
		idle,
	};
}

export { faceYaw, facingFace, stepOrbit, stepTilt, stepYaw };
