import { DIAL_FRAG, DIAL_VERT } from "./contact-dial.shader.const";

/** One frame of the station. */
type Frame = {
	/** Seconds of its own motion. */
	time: number;
	/** Its turn in degrees. */
	turn: number;
	/** `0` unbuilt, `1` whole. */
	build: number;
};

/** Draws the station. */
type Glass = {
	/** Draws one frame. */
	draw: (frame: Frame) => void;
	/** Gives the graphics context back. */
	drop: () => void;
};

/**
 * @param canvas - A square canvas.
 * @returns Its glass, or `null` without WebGL, where the links circle alone.
 */
function createGlass(canvas: HTMLCanvasElement): Glass | null {
	const gl = canvas.getContext("webgl");
	const program = gl?.createProgram();
	if (!gl || !program) return null;
	for (const [type, source] of [
		[gl.VERTEX_SHADER, DIAL_VERT],
		[gl.FRAGMENT_SHADER, DIAL_FRAG],
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) return null;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	);
	const position = gl.getAttribLocation(program, "aPosition");
	gl.enableVertexAttribArray(position);
	gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
	const at = (name: string) => gl.getUniformLocation(program, name);
	const timeAt = at("uTime");
	const turnAt = at("uTurn");
	const buildAt = at("uBuild");
	return {
		draw: ({ time, turn, build }) => {
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform1f(timeAt, time);
			gl.uniform1f(turnAt, (turn * Math.PI) / 180);
			gl.uniform1f(buildAt, build);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		drop: () => {
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		},
	};
}

export type { Frame, Glass };
export { createGlass };
