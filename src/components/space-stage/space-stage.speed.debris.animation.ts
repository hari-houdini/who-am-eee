import {
	CapsuleGeometry,
	Color,
	DynamicDrawUsage,
	Group,
	IcosahedronGeometry,
	InstancedMesh,
	MeshPhysicalMaterial,
	Object3D,
	TorusGeometry,
} from "three";
import { runDepth } from "../../shared/utils/speed.utils";
import { glowPlane, hdr } from "./space-stage.parts.animation";
import { onRoad } from "./space-stage.speed.road.animation";
import { bakeStudio } from "./space-stage.speed.studio.animation";
import type { BuildContext } from "./space-stage.types";

/** Things of each shape in the field. */
const EACH = 34;

/** Coloured suns that flare past. */
const FLARES = 14;

/** The abstract things that fly past the light-speed world. */
type Debris = {
	/** Everything in the field. */
	group: Group;
	/**
	 * Moves the field on.
	 *
	 * @param time - Scene time in seconds.
	 */
	update: (time: number) => void;
	/** Frees the baked studio. */
	dispose: () => void;
};

/**
 * Builds the field: chrome shards, rings and pills tumbling past, with soft
 * suns among them. Nothing comes nearer the axis than `inner`.
 *
 * @param context - Renderer, drive and seeded random source.
 * @param inner - Clear radius round the road, so the world inside stays seen.
 * @returns The field.
 */
function createDebris(
	{ renderer, rand, drive }: BuildContext,
	inner: number,
): Debris {
	const group = new Group();
	const studio = bakeStudio(renderer, [
		"#ffffff",
		"#49c8ff",
		"#ff4fb0",
		"#ffc46a",
		"#8a63ff",
	]);
	const material = new MeshPhysicalMaterial({
		color: new Color("#aeb6cc"),
		metalness: 1,
		roughness: 0.09,
		clearcoat: 1,
		iridescence: 1,
		iridescenceIOR: 1.9,
		iridescenceThicknessRange: [200, 900],
		envMap: studio.texture,
		envMapIntensity: 1.2,
		flatShading: true,
		fog: false,
	});
	const shapes = [
		new IcosahedronGeometry(0.9, 0).scale(1, 0.55, 1.9),
		new TorusGeometry(1, 0.17, 5, 40),
		new CapsuleGeometry(0.32, 2.2, 2, 7),
	];
	const fields = shapes.map((geometry) => {
		const mesh = new InstancedMesh(geometry, material, EACH);
		mesh.instanceMatrix.setUsage(DynamicDrawUsage);
		mesh.frustumCulled = false;
		group.add(mesh);
		const seeds = Array.from({ length: EACH }, () => {
			const a = rand() * Math.PI * 2;
			const r = inner + rand() ** 1.6 * 22;
			return {
				x: Math.cos(a) * r,
				y: 6 + Math.sin(a) * r,
				phase: rand(),
				speed: 1 + rand() * 1.2,
				size: 0.25 + rand() ** 3 * 1.5,
				spin: [rand() - 0.5, rand() - 0.5, rand() - 0.5] as const,
				turn: rand() * Math.PI * 2,
			};
		});
		return { mesh, seeds };
	});
	const palette = ["#6a8cff", "#ff5aa8", "#4fe8d0", "#ffb060", "#a86bff"];
	const flares = Array.from({ length: FLARES }, (_, i) => {
		const glow = glowPlane(
			hdr(palette[i % palette.length] ?? "#ffffff", 1),
			3 + rand() * 9,
			0.5 + rand(),
			i % 3 === 0 ? 1.4 : 0,
		);
		glow.material.fog = false;
		group.add(glow);
		const a = rand() * Math.PI * 2;
		const r = inner + 3 + rand() * 24;
		return {
			glow,
			x: Math.cos(a) * r,
			y: 6 + Math.sin(a) * r,
			phase: i / FLARES + rand() * 0.05,
			speed: 1.4 + rand(),
		};
	});

	const dummy = new Object3D();
	const update = (time: number): void => {
		for (const { mesh, seeds } of fields) {
			seeds.forEach((s, i) => {
				const z = runDepth(s.phase, drive.travel, s.speed, 1);
				onRoad(dummy, s.x, s.y, z, drive);
				dummy.rotation.set(
					s.turn + time * s.spin[0] * 2,
					s.turn + time * s.spin[1] * 2,
					time * s.spin[2] * 2,
				);
				dummy.scale.setScalar(s.size * Math.min(1, (z + 230) / 60));
				dummy.updateMatrix();
				mesh.setMatrixAt(i, dummy.matrix);
			});
			mesh.instanceMatrix.needsUpdate = true;
		}
		for (const f of flares) {
			const z = runDepth(f.phase, drive.travel, f.speed, 1);
			onRoad(f.glow, f.x, f.y, z, drive);
			// Fade out before the camera, where a flat glow would show its edges.
			f.glow.scale.setScalar(
				Math.max(0, Math.min(1, (z + 230) / 60, (4 - z) / 20)),
			);
		}
	};
	update(0);
	return { group, update, dispose: () => studio.dispose() };
}

export type { Debris };
export { createDebris };
