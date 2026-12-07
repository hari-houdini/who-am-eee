import {
	Color,
	DynamicDrawUsage,
	Group,
	IcosahedronGeometry,
	InstancedMesh,
	MeshPhysicalMaterial,
	Object3D,
	PointLight,
} from "three";
import {
	ECLIPSE_LOOKS,
	HOLE_POSITION,
	HOLE_SIZE,
} from "../../shared/const/eclipse.const";
import type { EclipseId } from "../../shared/types/space.types";
import { createBlackHole } from "./space-stage.blackhole.animation";
import { glowPlane, hdr } from "./space-stage.parts.animation";
import type { BuildContext, World } from "./space-stage.types";

/** Seconds the picture takes to fade in once built. */
const REVEAL_SECONDS = 0.9;

/**
 * Builds Eclipse: a ray-traced black hole with its disk and a scatter of
 * obsidian shards lit by the disk.
 *
 * @param context - Renderer, camera and seeded random source.
 * @param id - Which black hole.
 * @returns The world.
 */
function buildEclipse(
	{ rand, renderer, camera }: BuildContext,
	id: EclipseId,
): World {
	const look = ECLIPSE_LOOKS[id];
	const group = new Group();
	const [hx, hy, hz] = HOLE_POSITION;

	const hole = createBlackHole(renderer, look);
	hole.mesh.renderOrder = 2;
	group.add(hole.mesh);

	const wash = glowPlane(hdr(look.mid, 1), HOLE_SIZE * 1.6, 0.05, 0);
	wash.position.set(hx, hy, hz - 3);
	group.add(wash);

	const warm = new PointLight(new Color(look.mid), look.light, 0, 2);
	warm.position.set(hx, hy + 1, hz + 6);
	group.add(warm);

	let shards: InstancedMesh | null = null;
	const seeds = Array.from({ length: look.shards }, () => ({
		x: (rand() < 0.5 ? -1 : 1) * (4 + rand() ** 1.5 * 18),
		y: 0.9 + rand() ** 1.4 * 11,
		z: -2 - rand() * 36,
		s: 0.25 + rand() ** 2.2 * 1.7,
		spin: (rand() - 0.5) * 0.5,
		tilt: rand() * Math.PI,
		bob: rand() * Math.PI * 2,
	}));
	const dummy = new Object3D();
	if (look.shards > 0) {
		const geometry = new IcosahedronGeometry(1, 1).toNonIndexed();
		const position = geometry.getAttribute("position");
		for (let i = 0; i < position.count; i++) {
			const k = 0.72 + rand() * 0.55;
			position.setXYZ(
				i,
				position.getX(i) * k * (1 + rand() * 0.2),
				position.getY(i) * k * 1.5,
				position.getZ(i) * k,
			);
		}
		geometry.computeVertexNormals();
		shards = new InstancedMesh(
			geometry,
			new MeshPhysicalMaterial({
				color: new Color("#14121a"),
				metalness: 0.85,
				roughness: 0.22,
				clearcoat: 0.6,
				envMapIntensity: 2,
				flatShading: true,
			}),
			look.shards,
		);
		shards.instanceMatrix.setUsage(DynamicDrawUsage);
		group.add(shards);
	}
	const place = (time: number): void => {
		if (!shards) return;
		seeds.forEach((s, i) => {
			dummy.position.set(s.x, s.y + Math.sin(time * 0.4 + s.bob) * 0.3, s.z);
			dummy.rotation.set(
				s.tilt + time * s.spin,
				time * s.spin * 0.7,
				s.tilt * 0.5,
			);
			dummy.scale.setScalar(s.s);
			dummy.updateMatrix();
			shards?.setMatrixAt(i, dummy.matrix);
		});
		shards.instanceMatrix.needsUpdate = true;
	};
	place(0);

	let age = 0;
	return {
		group,
		update(time, dt) {
			age = dt === 0 ? REVEAL_SECONDS : age + dt;
			hole.mesh.quaternion.copy(camera.quaternion);
			hole.tick(time, Math.min(1, age / REVEAL_SECONDS));
			place(time);
			warm.intensity = look.light * (1 + Math.sin(time * 0.9) * 0.05);
		},
		dispose() {
			hole.dispose();
		},
	};
}

export { buildEclipse };
