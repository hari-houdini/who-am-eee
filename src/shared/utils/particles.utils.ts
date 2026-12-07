import type { Pointer } from "../types/stage.types";
import { createProgram } from "./webgl.utils";

/** Rotates a point by yaw then pitch; shared by simulation and drawing. */
const ROTATE_GLSL = `
vec3 rotate(vec3 p, vec2 a) {
	float cy = cos(a.x), sy = sin(a.x), cx = cos(a.y), sx = sin(a.y);
	p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
	return vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
}`;

/** Spring toward the home shape, stirred by noise, cursor and blasts. */
const SIM_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aVelocity;
layout(location = 2) in vec3 aHome;
layout(location = 5) in float aSeed;
uniform float uTime, uDt, uSpring, uShake, uStir;
uniform vec4 uPointer;
uniform vec3 uBlast;
uniform vec2 uTurn;
uniform vec3 uOffset;
uniform float uScale, uDamping;
out vec3 vPosition;
out vec3 vVelocity;
${ROTATE_GLSL}
vec3 flow(vec3 p) {
	return vec3(
		sin(p.y * 3.1 + uTime * 0.9) + cos(p.z * 4.3 - uTime * 0.6),
		sin(p.z * 2.7 + uTime * 0.7) + cos(p.x * 3.7 + uTime * 0.8),
		sin(p.x * 2.9 - uTime * 0.5) + cos(p.y * 4.1 + uTime * 0.4));
}
void main() {
	bool loose = aSeed > 0.92;
	vec3 home = rotate(aHome * uScale, uTurn) + uOffset;
	vec3 force = loose ? -aPosition * 0.12 : (home - aPosition) * uSpring * (0.5 + aSeed);
	force += flow(aPosition * 1.6 + aSeed * 0.6) * (loose ? 0.35 : 0.07 + uShake);

	vec2 away = aPosition.xy - uPointer.xy;
	float reach = exp(-dot(away, away) * 22.0) * uStir;
	force.xy += normalize(away + 1e-4) * reach * 7.0;
	force.xy += (uPointer.zw - aVelocity.xy * 0.4) * reach * 9.0;
	force.xy += vec2(-away.y, away.x) * reach * 18.0 * (aSeed - 0.35);
	force.z += reach * (aSeed - 0.5) * 22.0;

	vec3 velocity = aVelocity + force * uDt;
	if (uBlast.z > 0.0) {
		vec3 from = aPosition - vec3(uBlast.xy, -0.15);
		float d = length(from);
		velocity += from / max(d, 0.05) * uBlast.z * exp(-d * 1.3) * (0.35 + aSeed);
	}
	velocity *= exp(-uDt * uDamping);
	vVelocity = velocity;
	vPosition = aPosition + velocity * uDt;
}`;

/** Discards: the simulation pass writes only transform feedback. */
const EMPTY_FS = `#version 300 es
precision mediump float;
out vec4 color;
void main() { color = vec4(0.0); }`;

/** Perspective projection; fast particles stretch brighter. */
const DRAW_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aVelocity;
layout(location = 3) in vec3 aColor;
layout(location = 5) in float aSeed;
uniform float uAspect, uPixel;
uniform vec2 uCamera;
out vec3 vColor;
out float vSoft;
${ROTATE_GLSL}
void main() {
	vec3 p = rotate(aPosition, uCamera);
	float w = max((3.2 - p.z) / 3.2, 0.12);
	gl_Position = vec4(p.x / uAspect, p.y, 0.0, w);
	bool bokeh = aSeed > 0.985;
	float speed = min(length(aVelocity), 3.0);
	gl_PointSize = uPixel * (bokeh ? 7.0 : 0.6 + aSeed * 1.1 + speed * 0.35) / w;
	vColor = aColor * (bokeh ? 0.16 : 0.34 + speed * 0.28);
	vSoft = bokeh ? 1.0 : 0.0;
}`;

/** Round soft sprite. */
const DRAW_FS = `#version 300 es
precision mediump float;
in vec3 vColor;
in float vSoft;
out vec4 color;
void main() {
	float d = length(gl_PointCoord - 0.5) * 2.0;
	float a = 1.0 - smoothstep(mix(0.35, 0.7, vSoft), 1.0, d);
	color = vec4(vColor * a, 1.0);
}`;

/** Initial data for a particle system. */
type ParticleData = {
	/** Home positions, three floats per particle. */
	home: Float32Array;
	/** Colours, three floats per particle. */
	color: Float32Array;
};

/** Per-frame forces. */
type ParticleStep = {
	/** Seconds since start. */
	time: number;
	/** Frame delta in seconds. */
	dt: number;
	/** Cursor position and velocity. */
	pointer: Pointer;
	/** Pull toward the home shape. */
	spring: number;
	/** Extra turbulence. */
	shake: number;
	/** One-off impulse as x, y, strength; strength 0 for none. */
	blast: readonly [number, number, number];
	/** Yaw and pitch of the home shape. */
	turn: readonly [number, number];
	/** Translation of the home shape. */
	offset: readonly [number, number, number];
	/** Uniform scale of the home shape. */
	scale: number;
	/** Velocity damping per second; raise it to settle a small shape. */
	damping?: number;
};

/**
 * A GPU particle system driven by transform feedback.
 *
 * @remarks Particle counts far exceed the 200-per-scene background budget in
 * CLAUDE.md on purpose: here the particles are the subject, not the backdrop,
 * they are simulated entirely on the GPU, and the brief asks for a
 * graphics-intensive piece.
 *
 * @param gl - Context.
 * @param data - Home shape and colours.
 * @returns `step` and `draw`.
 */
function createParticles(gl: WebGL2RenderingContext, data: ParticleData) {
	const count = data.home.length / 3;
	const sim = createProgram(gl, SIM_VS, EMPTY_FS, ["vPosition", "vVelocity"]);
	const draw = createProgram(gl, DRAW_VS, DRAW_FS);

	const state = new Float32Array(count * 6);
	const seeds = new Float32Array(count);
	for (let i = 0; i < count; i++) {
		seeds[i] = (i * 0.6180339887) % 1;
		state[i * 6] = (data.home[i * 3] ?? 0) * 2.2 + Math.sin(i * 12.9) * 0.8;
		state[i * 6 + 1] = (data.home[i * 3 + 1] ?? 0) * 2.2 + Math.cos(i * 78.2);
		state[i * 6 + 2] = Math.sin(i * 37.7) * 1.2;
	}

	const buffer = (values: Float32Array, usage: number): WebGLBuffer => {
		const handle = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, handle);
		gl.bufferData(gl.ARRAY_BUFFER, values, usage);
		return handle;
	};
	const states = [
		buffer(state, gl.DYNAMIC_COPY),
		buffer(state, gl.DYNAMIC_COPY),
	];
	const home = buffer(data.home, gl.STATIC_DRAW);
	const color = buffer(data.color, gl.STATIC_DRAW);
	const seed = buffer(seeds, gl.STATIC_DRAW);

	const attribute = (
		location: number,
		handle: WebGLBuffer,
		size: number,
		stride = 0,
		offset = 0,
	): void => {
		gl.bindBuffer(gl.ARRAY_BUFFER, handle);
		gl.enableVertexAttribArray(location);
		gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
	};
	const arrays = states.map((handle) => {
		const vao = gl.createVertexArray();
		gl.bindVertexArray(vao);
		attribute(0, handle, 3, 24, 0);
		attribute(1, handle, 3, 24, 12);
		attribute(2, home, 3);
		attribute(3, color, 3);
		attribute(5, seed, 1);
		return vao;
	});
	gl.bindVertexArray(null);
	gl.bindBuffer(gl.ARRAY_BUFFER, null);
	const feedback = gl.createTransformFeedback();
	let current = 0;

	return {
		step(options: ParticleStep): void {
			const { pointer } = options;
			sim.use();
			gl.uniform1f(sim.at("uTime"), options.time);
			gl.uniform1f(sim.at("uDt"), options.dt);
			gl.uniform1f(sim.at("uSpring"), options.spring);
			gl.uniform1f(sim.at("uShake"), options.shake);
			// An idle, self-steered cursor only brushes the shape.
			gl.uniform1f(sim.at("uStir"), pointer.auto ? 0.07 : 1);
			gl.uniform4f(
				sim.at("uPointer"),
				pointer.x,
				pointer.y,
				pointer.vx,
				pointer.vy,
			);
			gl.uniform3f(sim.at("uBlast"), ...options.blast);
			gl.uniform2f(sim.at("uTurn"), ...options.turn);
			gl.uniform3f(sim.at("uOffset"), ...options.offset);
			gl.uniform1f(sim.at("uScale"), options.scale);
			gl.uniform1f(sim.at("uDamping"), options.damping ?? 2.6);
			gl.bindVertexArray(arrays[current] ?? null);
			gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
			gl.bindBufferBase(
				gl.TRANSFORM_FEEDBACK_BUFFER,
				0,
				states[1 - current] ?? null,
			);
			gl.enable(gl.RASTERIZER_DISCARD);
			gl.beginTransformFeedback(gl.POINTS);
			gl.drawArrays(gl.POINTS, 0, count);
			gl.endTransformFeedback();
			gl.disable(gl.RASTERIZER_DISCARD);
			gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
			gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
			gl.bindVertexArray(null);
			current = 1 - current;
		},
		draw(aspect: number, pixel: number, camera: readonly [number, number]) {
			draw.use();
			gl.uniform1f(draw.at("uAspect"), aspect);
			gl.uniform1f(draw.at("uPixel"), pixel);
			gl.uniform2f(draw.at("uCamera"), ...camera);
			gl.bindVertexArray(arrays[current] ?? null);
			gl.drawArrays(gl.POINTS, 0, count);
			gl.bindVertexArray(null);
		},
	};
}

export type { ParticleStep };
export { createParticles };
