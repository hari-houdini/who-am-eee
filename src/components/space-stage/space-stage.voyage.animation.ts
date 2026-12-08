import {
	Color,
	CylinderGeometry,
	DoubleSide,
	Group,
	InstancedMesh,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	type Texture,
} from "three";
import { hdr } from "./space-stage.parts.animation";
import {
	AXIS_Y,
	createSpray,
	type Runner,
	streamer,
} from "./space-stage.streamer.animation";
import type { BuildContext, World } from "./space-stage.types";

/** The cold lights of Prism. */
const PRISM_LIGHTS = ["#7af3ff", "#c6ff3a", "#ffffff", "#5ad8ff", "#8d6bff"];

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
	const spray = createSpray(context, 220, 6, PRISM_LIGHTS);
	group.add(stones, lights, spray.mesh);
	const update = (time: number): void => {
		moveStones(drive.travel, time);
		moveLights(drive.travel, time);
		spray.tick(time);
	};
	update(0);
	return { group, update };
}

export { buildShards };
