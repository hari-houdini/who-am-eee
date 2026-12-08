import type { CardThemeId } from "../../shared/types/cards.types";
import { ART_FRAG, ART_VERT } from "./holo-card.art.shader.const";
import { JOURNEY_FRAG, PHASE_TINTS } from "./holo-card.journey.shader.const";
import { PRISM_FRAG, PRISM_TINTS } from "./holo-card.prism.shader.const";

/** Width of a painting in pixels: twice the widest card. */
const ART_WIDTH = 560;

/** Height of a painting, keeping the card's 1 to 1.4 shape. */
const ART_HEIGHT = 784;

/** Paintings once made, so cards share them. */
const painted = new Map<string, string>();

/** Paintings waiting their turn, one to a frame of the page. */
let queue: Promise<unknown> = Promise.resolve();

/** Makes a canvas to paint on. */
const newCanvas = (): HTMLCanvasElement => document.createElement("canvas");

/**
 * Runs one fragment shader over a card-shaped canvas, once.
 *
 * @param fragment - Fragment shader source.
 * @param createCanvas - Makes the canvas to paint on.
 * @param prepare - Sets the shader's uniforms.
 * @returns A data URL, or `null` where it cannot be painted.
 */
function paint(
	fragment: string,
	createCanvas: () => HTMLCanvasElement,
	prepare?: (gl: WebGLRenderingContext, program: WebGLProgram) => void,
): string | null {
	const canvas = createCanvas();
	canvas.width = ART_WIDTH;
	canvas.height = ART_HEIGHT;
	const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
	const program = gl?.createProgram();
	if (!gl || !program) return null;
	for (const [type, source] of [
		[gl.VERTEX_SHADER, ART_VERT],
		[gl.FRAGMENT_SHADER, fragment],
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
	prepare?.(gl, program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	);
	const position = gl.getAttribLocation(program, "aPosition");
	gl.enableVertexAttribArray(position);
	gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
	gl.viewport(0, 0, ART_WIDTH, ART_HEIGHT);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	const url = canvas.toDataURL("image/webp", 0.92);
	gl.getExtension("WEBGL_lose_context")?.loseContext();
	return url;
}

/**
 * Paints the picture behind the light-speed card, once.
 *
 * @param theme - The card design.
 * @param createCanvas - Makes the canvas to paint on.
 * @returns A data URL, or `null` for a design without a painting and for a
 *   browser without WebGL, where the engraving stands alone.
 */
function artUrlFor(
	theme: CardThemeId,
	createCanvas: () => HTMLCanvasElement = newCanvas,
): string | null {
	if (theme !== "doppler") return null;
	const url = painted.get(theme) ?? paint(ART_FRAG, createCanvas);
	if (url) painted.set(theme, url);
	return url;
}

/** One painting to be made: its shader and what is told to it. */
type Scene = {
	/** Fragment shader source. */
	fragment: string;
	/** Sets the shader's uniforms. */
	prepare: (gl: WebGLRenderingContext, program: WebGLProgram) => void;
};

/**
 * @param scene - `land:<phase>` for the journey, `crystal:<project>:<progress>`
 *   inside the Prism, with progress out of 100.
 * @returns How to paint it, or `null` if there is no such scene.
 */
function readScene(scene: string): Scene | null {
	const [name, first, second] = scene.split(":");
	const index = Number(first);
	if (name === "land") {
		const tint = PHASE_TINTS[index];
		if (!tint) return null;
		return {
			fragment: JOURNEY_FRAG,
			prepare: (gl, program) => {
				gl.uniform1i(gl.getUniformLocation(program, "uPhase"), index);
				gl.uniform3f(
					gl.getUniformLocation(program, "uTint"),
					tint[0],
					tint[1],
					tint[2],
				);
			},
		};
	}
	const tint = PRISM_TINTS[index];
	const progress = Number(second);
	if (name !== "crystal" || !tint || !(progress >= 0 && progress <= 100)) {
		return null;
	}
	return {
		fragment: PRISM_FRAG,
		prepare: (gl, program) => {
			const at = (uniform: string) => gl.getUniformLocation(program, uniform);
			gl.uniform1f(at("uDone"), progress / 100);
			gl.uniform1f(at("uSeed"), index);
			gl.uniform3f(at("uTint"), tint[0], tint[1], tint[2]);
		},
	};
}

/**
 * Paints the scene held in a glass card, after any painting already waiting, so
 * that the page keeps moving between them.
 *
 * @param scene - See {@link readScene}.
 * @param createCanvas - Makes the canvas to paint on.
 * @returns A data URL, or `null` for an unknown scene or without WebGL.
 */
function sceneUrlFor(
	scene: string,
	createCanvas: () => HTMLCanvasElement = newCanvas,
): Promise<string | null> {
	const wanted = readScene(scene);
	if (!wanted) return Promise.resolve(null);
	const made = queue.then(async () => {
		const known = painted.get(scene);
		if (known) return known;
		await new Promise((resolve) => setTimeout(resolve, 16));
		const url = paint(wanted.fragment, createCanvas, wanted.prepare);
		if (url) painted.set(scene, url);
		return url;
	});
	queue = made.catch(() => null);
	return made;
}

export { artUrlFor, sceneUrlFor };
