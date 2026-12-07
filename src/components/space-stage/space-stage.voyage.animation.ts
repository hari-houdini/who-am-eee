import {
	Color,
	CylinderGeometry,
	DoubleSide,
	Euler,
	Group,
	InstancedMesh,
	Matrix4,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	Quaternion,
	type Texture,
	Vector3,
} from "three";
import { runDepth } from "../../shared/utils/speed.utils";
import { hdr } from "./space-stage.parts.animation";
import { LANE_PATH } from "./space-stage.speed.shader.const";
import { createStreaks } from "./space-stage.streaks.animation";
import type { BuildContext, World } from "./space-stage.types";

/** Height of the line of flight: the middle of the glass sculpture. */
const AXIS_Y = 6.2;

/** The cold lights of Prism. */
const PRISM_LIGHTS = ["#7af3ff", "#c6ff3a", "#ffffff", "#5ad8ff", "#8d6bff"];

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
 * @returns The streaks.
 */
function createSpray(
	{ rand, drive }: BuildContext,
	count: number,
	inner: number,
) {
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
					PRISM_LIGHTS[i % PRISM_LIGHTS.length] ?? "#ffffff",
					0.6 + rand() ** 2 * 1.8,
				),
			};
		},
	});
}

/**
 * Shards: a storm of cut crystal, tumbling past, each face catching the studio
 * the sculpture is lit by.
 *
 * @param context - Drive and seeded random source.
 * @param envMap - The studio.
 * @returns The scenery.
 */
function buildShards(context: BuildContext, envMap: Texture): World {
	const { rand, drive } = context;
	const group = new Group();
	const spread = (count: number, inner: number, reach: number): Runner[] =>
		Array.from({ length: count }, (_, i) => {
			const a = rand() * Math.PI * 2;
			const r = inner + rand() ** 1.3 * reach;
			return {
				x: Math.cos(a) * r,
				y: AXIS_Y + Math.sin(a) * r,
				phase: (i + rand()) / count,
				size: [1, 1, 1],
				turn: [rand() * 6, rand() * 6, rand() * 6],
				spin: [
					(rand() - 0.5) * 0.9,
					(rand() - 0.5) * 0.9,
					(rand() - 0.5) * 0.9,
				],
			};
		});
	const prism = new CylinderGeometry(1, 1, 1, 3).toNonIndexed();
	prism.computeVertexNormals();
	const crystals = spread(340, 7.5, 18).map((one): Runner => {
		const wide = 0.45 + rand() ** 3 * 2.4;
		return { ...one, size: [wide, wide * (1 + rand() * 5), wide * 0.35] };
	});
	const slivers = spread(80, 7.5, 18).map(
		(one): Runner => ({ ...one, size: [0.03, 0.8 + rand() * 3, 0.1] }),
	);
	const glass = new MeshPhysicalMaterial({
		color: new Color("#9fd8ff"),
		metalness: 1,
		roughness: 0.03,
		iridescence: 1,
		iridescenceIOR: 1.8,
		iridescenceThicknessRange: [200, 760],
		envMap,
		envMapIntensity: 1.35,
		side: DoubleSide,
		flatShading: true,
	});
	const stones = new InstancedMesh(prism, glass, crystals.length);
	const lights = new InstancedMesh(
		prism.clone(),
		new MeshBasicMaterial(),
		slivers.length,
	);
	slivers.forEach((_, i) => {
		lights.setColorAt(
			i,
			hdr(PRISM_LIGHTS[i % PRISM_LIGHTS.length] ?? "#ffffff", 1.05),
		);
	});
	const moveStones = streamer(stones, crystals, 0.7);
	const moveLights = streamer(lights, slivers, 0.7);
	const spray = createSpray(context, 220, 6);
	group.add(stones, lights, spray.mesh);
	const update = (time: number): void => {
		moveStones(drive.travel, time);
		moveLights(drive.travel, time);
		spray.tick(time);
	};
	update(0);
	return { group, update };
}

export { AXIS_Y, buildShards };
