import {
	AdditiveBlending,
	Group,
	HalfFloatType,
	Mesh,
	MeshBasicMaterial,
	OrthographicCamera,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	type Texture,
	type WebGLRenderer,
	WebGLRenderTarget,
} from "three";
import { runDepth } from "../../shared/utils/speed.utils";
import { glowPlane, hdr } from "./space-stage.parts.animation";
import { BILLBOARD_VERT } from "./space-stage.shader.const";
import { onRoad } from "./space-stage.speed.road.animation";
import { LANE_PATH, PUFF_FRAG } from "./space-stage.speed.shader.const";
import { createStreaks } from "./space-stage.streaks.animation";
import type { BuildContext, World } from "./space-stage.types";

/** Gas clouds on the run. */
const CLOUDS = 90;

/** Bright young stars among them. */
const STARS = 16;

/**
 * Paints a few cloud shapes once, so each cloud on screen costs one texture
 * read instead of a stack of noise.
 *
 * @param renderer - Renderer to paint with.
 * @returns One render target per shape.
 */
function bakePuffs(renderer: WebGLRenderer): WebGLRenderTarget<Texture>[] {
	const scene = new Scene();
	const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
	const material = new ShaderMaterial({
		uniforms: { uSeed: { value: 0 } },
		vertexShader: BILLBOARD_VERT,
		fragmentShader: PUFF_FRAG,
		depthTest: false,
	});
	const quad = new Mesh(new PlaneGeometry(2, 2), material);
	scene.add(quad);
	const previous = renderer.getRenderTarget();
	const targets = [1.3, 7.9, 15.2, 23.6].map((seed) => {
		const target = new WebGLRenderTarget(512, 512, {
			type: HalfFloatType,
			depthBuffer: false,
		});
		if (material.uniforms.uSeed) material.uniforms.uSeed.value = seed;
		renderer.setRenderTarget(target);
		renderer.render(scene, camera);
		return target;
	});
	renderer.setRenderTarget(previous);
	quad.geometry.dispose();
	material.dispose();
	return targets;
}

/**
 * Builds Nebula: a flight through banks of lit gas, rose, teal, violet and
 * amber, with young stars flaring inside them and grit streaking past.
 *
 * @param context - Renderer, drive and seeded random source.
 * @returns The world.
 */
function buildNebula({ renderer, rand, drive }: BuildContext): World {
	const group = new Group();
	const puffs = bakePuffs(renderer);
	const palette = [
		"#ff3d78",
		"#1fd8c8",
		"#7a4bff",
		"#ff9a3c",
		"#2a6bff",
		"#ff5ac8",
	];
	const plane = new PlaneGeometry(1, 1);
	const clouds = Array.from({ length: CLOUDS }, (_, i) => {
		const material = new MeshBasicMaterial({
			map: puffs[i % puffs.length]?.texture ?? null,
			color: hdr(
				palette[Math.floor((i / CLOUDS) * 18) % palette.length] ?? "#ffffff",
				0.26 + rand() ** 3 * 0.8,
			),
			transparent: true,
			blending: AdditiveBlending,
			depthWrite: false,
			fog: false,
		});
		const mesh = new Mesh(plane, material);
		group.add(mesh);
		const a = rand() * Math.PI * 2;
		const r = 7 + rand() * 20;
		return {
			mesh,
			x: Math.cos(a) * r,
			y: 6 + Math.sin(a) * r * 0.8,
			phase: i / CLOUDS,
			size: 14 + rand() * 30,
			turn: rand() * Math.PI * 2,
			spin: (rand() - 0.5) * 0.15,
		};
	});
	const stars = Array.from({ length: STARS }, (_, i) => {
		const glow = glowPlane(
			hdr(i % 3 === 0 ? "#ffd9a0" : "#cfe4ff", 1),
			2 + rand() * 7,
			0.7 + rand() * 1.5,
			1.6,
		);
		glow.material.fog = false;
		group.add(glow);
		const a = rand() * Math.PI * 2;
		const r = 4 + rand() * 16;
		return {
			glow,
			x: Math.cos(a) * r,
			y: 6 + Math.sin(a) * r,
			phase: i / STARS,
		};
	});
	const grit = createStreaks({
		count: 700,
		path: LANE_PATH,
		drive,
		segments: 8,
		stretch: 7,
		make: () => {
			const a = rand() * Math.PI * 2;
			const r = 2 + rand() ** 1.4 * 24;
			return {
				a: Math.cos(a) * r,
				b: 6 + Math.sin(a) * r,
				phase: rand(),
				speed: 1.2 + rand() * 1.6,
				length: 0.6 + rand() ** 3 * 9,
				width: 0.012 + rand() ** 4 * 0.06,
				dir: 1,
				color: hdr(
					palette[Math.floor(rand() * palette.length)] ?? "#ffffff",
					0.8 + rand() ** 3 * 3,
				),
			};
		},
	});
	const heart = glowPlane(hdr("#c9a0ff", 1), 60, 0.22, 1);
	heart.material.fog = false;
	group.add(heart, grit.mesh);

	const update = (time: number): void => {
		for (const c of clouds) {
			const z = runDepth(c.phase, drive.travel, 1, 1);
			onRoad(c.mesh, c.x, c.y, z, drive);
			c.mesh.rotation.z = c.turn + time * c.spin;
			c.mesh.scale.setScalar(c.size);
			c.mesh.material.opacity = Math.max(
				0,
				Math.min(1, (z + 230) / 80, (10 - z) / 30),
			);
		}
		for (const s of stars) {
			const z = runDepth(s.phase, drive.travel, 1, 1);
			onRoad(s.glow, s.x, s.y, z, drive);
			s.glow.scale.setScalar(
				Math.max(0, Math.min(1, (z + 230) / 60, (6 - z) / 20)),
			);
		}
		grit.tick(time);
		onRoad(heart, 0, 6, -200, drive);
	};
	update(0);

	return {
		group,
		update,
		dispose() {
			for (const target of puffs) target.dispose();
		},
	};
}

export { buildNebula };
