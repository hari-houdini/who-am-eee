import { createProgram, FULLSCREEN_VS } from "../../shared/utils/webgl.utils";
import { MAX_DPR, RENDER_SCALE } from "./light-warning.const";
import { UMBRA_SHADER } from "./light-warning.shader.const";
import type { SceneFrame } from "./light-warning.types";

/** The warning's picture, drawn on its own small WebGL context. */
type Scene = {
	/** Draws one frame. */
	draw(frame: SceneFrame): void;
	/** Matches the drawing buffer to the canvas's size on screen. */
	resize(): void;
	/** Gives the context back. */
	dispose(): void;
};

/**
 * Starts compiling the warning's picture on a canvas of its own.
 *
 * @param canvas - Where to draw; sized by its stylesheet.
 * @returns The scene, or `null` without WebGL2, in which case the warning
 * stands on plain dark.
 * @remarks The program compiles in the background where the browser can, so
 * starting this while the loading screen is still up costs the cube nothing.
 */
function createScene(canvas: HTMLCanvasElement): Scene | null {
	const gl = canvas.getContext("webgl2", {
		alpha: false,
		antialias: false,
		depth: false,
		powerPreference: "low-power",
	});
	if (!gl) return null;
	let program: ReturnType<typeof createProgram<WebGL2RenderingContext>>;
	try {
		program = createProgram(gl, FULLSCREEN_VS, UMBRA_SHADER);
	} catch (error) {
		console.error(error);
		return null;
	}
	let broken = false;
	return {
		draw(frame) {
			if (broken) return;
			try {
				program.use();
			} catch (error) {
				// A picture that will not compile leaves the plain dark behind it.
				console.error(error);
				broken = true;
				return;
			}
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform2f(program.at("u_res"), canvas.width, canvas.height);
			gl.uniform1f(program.at("u_time"), frame.time);
			gl.uniform1f(program.at("u_bloom"), frame.bloom);
			gl.uniform1f(program.at("u_leave"), frame.leave);
			gl.uniform2f(program.at("u_pointer"), ...frame.pointer);
			gl.uniform1f(program.at("u_lift"), frame.lift);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		resize() {
			const ratio = Math.min(MAX_DPR, window.devicePixelRatio || 1);
			const scale = ratio * RENDER_SCALE;
			canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
			canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
		},
		dispose() {
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		},
	};
}

export type { Scene };
export { createScene };
