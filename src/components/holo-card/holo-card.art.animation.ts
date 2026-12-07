import type { CardThemeId } from "../../shared/types/cards.types";
import { ART_FRAG, ART_VERT } from "./holo-card.art.shader.const";

/** Width of a painting in pixels: twice the widest card. */
const ART_WIDTH = 560;

/** Height of a painting, keeping the card's 1 to 1.4 shape. */
const ART_HEIGHT = 784;

/** The painting once made, so seven cards share it. */
let painted: string | null = null;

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
	createCanvas: () => HTMLCanvasElement = () =>
		document.createElement("canvas"),
): string | null {
	if (theme !== "doppler") return null;
	if (painted) return painted;
	const canvas = createCanvas();
	canvas.width = ART_WIDTH;
	canvas.height = ART_HEIGHT;
	const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
	const program = gl?.createProgram();
	if (!gl || !program) return null;
	for (const [type, source] of [
		[gl.VERTEX_SHADER, ART_VERT],
		[gl.FRAGMENT_SHADER, ART_FRAG],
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
	gl.viewport(0, 0, ART_WIDTH, ART_HEIGHT);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	const url = canvas.toDataURL("image/webp", 0.92);
	gl.getExtension("WEBGL_lose_context")?.loseContext();
	painted = url;
	return url;
}

export { artUrlFor };
