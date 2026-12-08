import { createProgram, type Program } from "../../shared/utils/webgl.utils";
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
	if (!gl) return null;
	let program: Program;
	try {
		program = createProgram(gl, DIAL_VERT, DIAL_FRAG, ["aPosition"]).use();
	} catch {
		return null;
	}
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	const timeAt = program.at("uTime");
	const turnAt = program.at("uTurn");
	const buildAt = program.at("uBuild");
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
