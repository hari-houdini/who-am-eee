import {
	AdditiveBlending,
	type Color,
	DoubleSide,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	PlaneGeometry,
	ShaderMaterial,
	Vector2,
} from "three";
import { STREAK_FRAG, streakVertex } from "./space-stage.speed.shader.const";
import type { Drive } from "./space-stage.types";

/** One streak of light. */
type Streak = {
	/** First path parameter; its meaning belongs to the path. */
	a: number;
	/** Second path parameter. */
	b: number;
	/** Starting place along the run, 0 to 1. */
	phase: number;
	/** Speed multiplier on the run. */
	speed: number;
	/** Length at cruise. */
	length: number;
	/** Half-width of the core. */
	width: number;
	/** `1` to come toward the camera, `-1` to leave it. */
	dir: 1 | -1;
	/** Linear colour, above 1 so it blooms. */
	color: Color;
};

/** A drawn family of streaks. */
type Streaks = {
	/** The instanced ribbons. */
	mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
	/**
	 * Copies the stage's drive into the shader.
	 *
	 * @param time - Scene time in seconds.
	 */
	tick: (time: number) => void;
};

/** What a family of streaks is made of. */
type StreakOptions = {
	/** How many. */
	count: number;
	/** GLSL of the path, see {@link streakVertex}. */
	path: string;
	/** Makes the streak at an index. */
	make: (index: number) => Streak;
	/** Shared speed, boost and steering. */
	drive: Drive;
	/** Segments along each ribbon; more for curved paths. */
	segments?: number;
	/** How much longer a full jump draws them. */
	stretch?: number;
	/** Whether the run ignores the road's bends. */
	straight?: boolean;
};

/**
 * Builds a family of light streaks drawn in one call.
 *
 * @param options - Count, path, per-streak values and the shared drive.
 * @returns The mesh and its clock.
 */
function createStreaks({
	count,
	path,
	make,
	drive,
	segments = 40,
	stretch = 3,
	straight = false,
}: StreakOptions): Streaks {
	const strip = new PlaneGeometry(1, 2, segments, 1).translate(0.5, 0, 0);
	const geometry = new InstancedBufferGeometry();
	geometry.index = strip.index;
	geometry.setAttribute("position", strip.getAttribute("position"));
	const shape = new Float32Array(count * 4);
	const style = new Float32Array(count * 3);
	const color = new Float32Array(count * 3);
	for (let i = 0; i < count; i++) {
		const one = make(i);
		shape.set([one.a, one.b, one.phase, one.speed], i * 4);
		style.set([one.length, one.width, one.dir], i * 3);
		color.set([one.color.r, one.color.g, one.color.b], i * 3);
	}
	geometry.setAttribute("aShape", new InstancedBufferAttribute(shape, 4));
	geometry.setAttribute("aStyle", new InstancedBufferAttribute(style, 3));
	geometry.setAttribute("aColor", new InstancedBufferAttribute(color, 3));
	geometry.instanceCount = count;

	const uniforms = {
		uTime: { value: 0 },
		uTravel: { value: 0 },
		uBoost: { value: 0 },
		uPixel: { value: 0.001 },
		uStretch: { value: stretch },
		uSteer: { value: new Vector2() },
	};
	const material = new ShaderMaterial({
		uniforms,
		vertexShader: streakVertex(path, straight),
		fragmentShader: STREAK_FRAG,
		transparent: true,
		blending: AdditiveBlending,
		depthWrite: false,
		side: DoubleSide,
	});
	const mesh = new Mesh(geometry, material);
	mesh.frustumCulled = false;
	return {
		mesh,
		tick(time) {
			uniforms.uTime.value = time;
			uniforms.uTravel.value = drive.travel;
			uniforms.uBoost.value = drive.boost;
			uniforms.uPixel.value = drive.pixel;
			uniforms.uSteer.value.copy(drive.steer);
		},
	};
}

export type { Streak, Streaks };
export { createStreaks };
