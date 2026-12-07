import { Euler, type InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { runDepth } from "../../shared/utils/speed.utils";
import { hdr } from "./space-stage.parts.animation";
import { LANE_PATH } from "./space-stage.speed.shader.const";
import { createStreaks, type Streaks } from "./space-stage.streaks.animation";
import type { BuildContext } from "./space-stage.types";

/** Height of the line of flight toward whatever stays ahead. */
const AXIS_Y = 6.2;

/** One instance on the run. */
type Runner = {
	/** Place across the run. */
	x: number;
	/** Height. */
	y: number;
	/** Starting place along the run, 0 to 1. */
	phase: number;
	/** Width, height and depth. */
	size: readonly [number, number, number];
	/** Resting turn about each axis. */
	turn: readonly [number, number, number];
	/** Tumble about each axis, in radians per second. */
	spin: readonly [number, number, number];
};

/**
 * Makes a mover for instances that stream toward the visitor and come round
 * again from far ahead.
 *
 * @param mesh - Instanced mesh with one instance per runner.
 * @param runners - Where each one is.
 * @param speed - Share of the run's speed they close at.
 * @returns Moves every instance to its place for a distance and a time.
 */
function streamer(
	mesh: InstancedMesh,
	runners: readonly Runner[],
	speed: number,
): (travel: number, time: number) => void {
	const matrix = new Matrix4();
	const at = new Vector3();
	const turn = new Quaternion();
	const euler = new Euler();
	const size = new Vector3();
	mesh.frustumCulled = false;
	return (travel, time) => {
		runners.forEach((one, i) => {
			at.set(one.x, one.y, runDepth(one.phase, travel, speed, 1));
			euler.set(
				one.turn[0] + one.spin[0] * time,
				one.turn[1] + one.spin[1] * time,
				one.turn[2] + one.spin[2] * time,
			);
			turn.setFromEuler(euler);
			size.set(...one.size);
			mesh.setMatrixAt(i, matrix.compose(at, turn, size));
		});
		mesh.instanceMatrix.needsUpdate = true;
	};
}

/**
 * A near spray of flecks, the strongest sign that the visitor is the one moving.
 *
 * @param context - Drive and seeded random source.
 * @param count - How many.
 * @param inner - Clear radius about the line of flight.
 * @param palette - Colours, taken in turn.
 * @returns The streaks.
 */
function createSpray(
	{ rand, drive }: BuildContext,
	count: number,
	inner: number,
	palette: readonly string[],
): Streaks {
	return createStreaks({
		count,
		path: LANE_PATH,
		drive,
		segments: 2,
		stretch: 6,
		straight: true,
		make: (i) => {
			const a = rand() * Math.PI * 2;
			const r = inner + rand() ** 1.5 * 18;
			return {
				a: Math.cos(a) * r,
				b: AXIS_Y + Math.sin(a) * r,
				phase: rand(),
				speed: 0.9 + rand() * 1.1,
				length: 0.8 + rand() ** 2 * 5,
				width: 0.008 + rand() ** 3 * 0.025,
				dir: 1,
				color: hdr(
					palette[i % palette.length] ?? "#ffffff",
					0.6 + rand() ** 2 * 1.8,
				),
			};
		},
	});
}

export type { Runner };
export { AXIS_Y, createSpray, streamer };
