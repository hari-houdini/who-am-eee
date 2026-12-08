import { LINE_FRAG, MOTE_FRAG, MOTE_VERT } from "./skill-cloud.shader.const";
import { STRIDE, turn } from "./skill-cloud.shape.animation";
import type { Body } from "./skill-cloud.types";

/** One frame of a helix. */
type Frame = {
	/** Its spin in radians. */
	yaw: number;
	/** Its nod. */
	pitch: number;
	/** Seconds of its own motion. */
	time: number;
	/** `0` scattered, `1` gathered. */
	build: number;
};

/** Draws one helix. */
type Scene = {
	/** Takes up its body. */
	shape: (body: Body) => void;
	/** Draws one frame. */
	draw: (frame: Frame) => void;
	/** Gives the graphics context back. */
	drop: () => void;
};

/** A colour as red, green and blue from 0 to 1. */
type Rgb = readonly [number, number, number];

/** One program with the buffer it draws. */
type Pass = {
	/** Fills the buffer. */
	load: (data: Float32Array) => void;
	/** Draws it, if there is anything in it. */
	draw: (mode: number, frame: Frame, pixel: number) => void;
};

/**
 * @param gl - The context.
 * @param fragment - Fragment shader.
 * @param tint - The helix's light.
 * @param bounce - The other light, caught on the near fibres.
 * @returns The pass, or `null` if it will not build.
 */
function createPass(
	gl: WebGLRenderingContext,
	fragment: string,
	tint: Rgb,
	bounce: Rgb,
): Pass | null {
	const program = gl.createProgram();
	if (!program) return null;
	for (const [type, source] of [
		[gl.VERTEX_SHADER, MOTE_VERT],
		[gl.FRAGMENT_SHADER, fragment],
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) return null;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	// Both passes read alike, so give them the same places.
	gl.bindAttribLocation(program, 0, "aPosition");
	gl.bindAttribLocation(program, 1, "aTrait");
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	gl.useProgram(program);
	gl.uniform3f(gl.getUniformLocation(program, "uTint"), ...tint);
	gl.uniform3f(gl.getUniformLocation(program, "uBounce"), ...bounce);
	const buffer = gl.createBuffer();
	const turnAt = gl.getUniformLocation(program, "uTurn");
	const timeAt = gl.getUniformLocation(program, "uTime");
	const buildAt = gl.getUniformLocation(program, "uBuild");
	const pixelAt = gl.getUniformLocation(program, "uPixel");
	let count = 0;
	return {
		load: (data) => {
			count = data.length / STRIDE;
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		},
		draw: (mode, { yaw, pitch, time, build }, pixel) => {
			gl.useProgram(program);
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.enableVertexAttribArray(0);
			gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE * 4, 0);
			gl.enableVertexAttribArray(1);
			gl.vertexAttribPointer(1, 2, gl.FLOAT, false, STRIDE * 4, 12);
			gl.uniformMatrix3fv(turnAt, false, [
				...turn([1, 0, 0], yaw, pitch),
				...turn([0, 1, 0], yaw, pitch),
				...turn([0, 0, 1], yaw, pitch),
			]);
			gl.uniform1f(timeAt, time);
			gl.uniform1f(buildAt, build);
			gl.uniform1f(pixelAt, pixel);
			gl.drawArrays(mode, 0, count);
		},
	};
}

/**
 * @param canvas - A square canvas.
 * @param tint - The helix's light.
 * @param bounce - The other helix's light.
 * @returns Its scene, or `null` without WebGL, where the icons float alone.
 */
function createScene(
	canvas: HTMLCanvasElement,
	tint: Rgb,
	bounce: Rgb,
): Scene | null {
	const gl = canvas.getContext("webgl");
	if (!gl) return null;
	const lines = createPass(gl, LINE_FRAG, tint, bounce);
	const motes = createPass(gl, MOTE_FRAG, tint, bounce);
	if (!lines || !motes) return null;
	gl.enable(gl.BLEND);
	return {
		shape: (body) => {
			lines.load(body.lines);
			motes.load(body.motes);
		},
		draw: (frame) => {
			const pixel = canvas.width / 260;
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.clear(gl.COLOR_BUFFER_BIT);
			// Laid over rather than added, so they hold their colour on bright gas.
			gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
			lines.draw(gl.LINES, frame, pixel);
			gl.blendFunc(gl.ONE, gl.ONE);
			motes.draw(gl.POINTS, frame, pixel);
		},
		drop: () => {
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		},
	};
}

export type { Frame, Scene };
export { createScene };
