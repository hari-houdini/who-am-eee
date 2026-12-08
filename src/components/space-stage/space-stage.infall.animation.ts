import {
	Color,
	DirectionalLight,
	Group,
	IcosahedronGeometry,
	InstancedMesh,
	MeshPhysicalMaterial,
} from "three";
import { NOISE_GLSL } from "./space-stage.shader.const";
import {
	AXIS_Y,
	createSpray,
	type Runner,
	streamer,
} from "./space-stage.streamer.animation";
import type { BuildContext, World } from "./space-stage.types";

/** The hot colours of everything near the hole. */
const EMBERS = ["#fff1d0", "#ffa23c", "#ff6a1a", "#ffd27a", "#7fc4ff"];

/** Boulders on the run. */
const BOULDERS = 130;

/** Pebbles on the run. */
const PEBBLES = 260;

/**
 * Black glass rock split by molten seams. The seams are drawn from the rock's
 * own shape and its place across the run, so no two glow alike.
 *
 * @param clock - Shared time uniform, for the seams' slow pulse.
 * @returns The material.
 */
function moltenRock(clock: { value: number }): MeshPhysicalMaterial {
	const material = new MeshPhysicalMaterial({
		color: new Color("#17110f"),
		metalness: 0.75,
		roughness: 0.34,
		clearcoat: 0.7,
		envMapIntensity: 2,
		flatShading: true,
	});
	material.onBeforeCompile = (shader) => {
		shader.uniforms.uTime = clock;
		shader.vertexShader = shader.vertexShader
			.replace("#include <common>", "#include <common>\nvarying vec3 vRock;")
			.replace(
				"#include <begin_vertex>",
				`#include <begin_vertex>
				vRock = position + instanceMatrix[3].xyz * vec3(1.7, 2.3, 0.0);`,
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				`#include <common>
				uniform float uTime;
				varying vec3 vRock;
				${NOISE_GLSL}`,
			)
			.replace(
				"#include <emissivemap_fragment>",
				`#include <emissivemap_fragment>
				float grain = fbm(vRock * 1.5);
				float seam = pow(max(1.0 - abs(grain - 0.5) * 2.0, 0.0), 46.0);
				totalEmissiveRadiance += mix(vec3(0.9, 0.1, 0.01), vec3(1.0, 0.55, 0.14), seam)
					* seam * (2.2 + 0.7 * sin(uTime * 1.6 + grain * 30.0));`,
			);
	};
	return material;
}

/**
 * Lights what flies toward the hole from behind the visitor, so the near faces
 * are not flat black: a warm key and a cold edge.
 *
 * @returns The two lights.
 */
function fillLights(): Group {
	const group = new Group();
	const key = new DirectionalLight("#ffb56b", 0.55);
	key.position.set(-6, 5, 12);
	const edge = new DirectionalLight("#4f9bff", 0.5);
	edge.position.set(10, -2, 4);
	group.add(key, edge);
	return group;
}

/**
 * Infall: a storm of broken black rock with fire in its seams, and embers.
 *
 * @param context - Drive and seeded random source.
 * @returns The scenery.
 */
function buildInfall(context: BuildContext): World {
	const { rand, drive } = context;
	const group = new Group();
	const clock = { value: 0 };
	const rock = (): IcosahedronGeometry => {
		const geometry = new IcosahedronGeometry(1, 1);
		const position = geometry.getAttribute("position");
		for (let i = 0; i < position.count; i++) {
			const x = position.getX(i);
			const y = position.getY(i);
			const z = position.getZ(i);
			// Matched by place, so shared corners move together.
			const k = 0.74 + Math.abs(Math.sin(x * 7.1 + y * 3.7 + z * 5.3)) * 0.55;
			position.setXYZ(i, x * k, y * k, z * k);
		}
		geometry.computeVertexNormals();
		return geometry;
	};
	const spread = (
		count: number,
		inner: number,
		reach: number,
		size: () => number,
	): Runner[] =>
		Array.from({ length: count }, (_, i) => {
			const a = rand() * Math.PI * 2;
			const r = inner + rand() ** 1.2 * reach;
			const s = size();
			return {
				x: Math.cos(a) * r,
				y: AXIS_Y + Math.sin(a) * r,
				phase: (i + rand()) / count,
				size: [s, s * (0.6 + rand() * 1.1), s * (0.6 + rand() * 0.7)],
				turn: [rand() * 6, rand() * 6, rand() * 6],
				spin: [
					(rand() - 0.5) * 0.7,
					(rand() - 0.5) * 0.7,
					(rand() - 0.5) * 0.7,
				],
			};
		});
	const material = moltenRock(clock);
	const big = spread(BOULDERS, 9, 18, () => 0.5 + rand() ** 3 * 2.8);
	const small = spread(PEBBLES, 7, 22, () => 0.1 + rand() ** 2 * 0.45);
	const boulders = new InstancedMesh(rock(), material, big.length);
	const pebbles = new InstancedMesh(rock(), material, small.length);
	const moveBig = streamer(boulders, big, 0.62);
	const moveSmall = streamer(pebbles, small, 0.9);
	const spray = createSpray(context, 240, 6, EMBERS);
	spray.mesh.renderOrder = 3;
	group.add(boulders, pebbles, spray.mesh, fillLights());
	const update = (time: number): void => {
		clock.value = time;
		moveBig(drive.travel, time);
		moveSmall(drive.travel, time);
		spray.tick(time);
	};
	update(0);
	return { group, update };
}

export { buildInfall };
