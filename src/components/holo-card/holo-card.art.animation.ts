import type { CardThemeId } from "../../shared/types/cards.types";
import { createProgram, type Program } from "../../shared/utils/webgl.utils";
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
 * @returns The painted canvas and how to give its context back once it has been
 *   read, or `null` where it cannot be painted.
 */
function paint(
	fragment: string,
	createCanvas: () => HTMLCanvasElement,
	prepare?: (program: Program) => void,
): { canvas: HTMLCanvasElement; drop: () => void } | null {
	const canvas = createCanvas();
	canvas.width = ART_WIDTH;
	canvas.height = ART_HEIGHT;
	const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
	if (!gl) return null;
	let program: Program;
	try {
		program = createProgram(gl, ART_VERT, fragment, ["aPosition"]).use();
	} catch {
		return null;
	}
	prepare?.(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.viewport(0, 0, ART_WIDTH, ART_HEIGHT);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	return {
		canvas,
		drop: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
	};
}

/**
 * Turns a painting into an image without holding the page up, which
 * `toDataURL` does for tens of milliseconds a card.
 *
 * @param canvas - The painting.
 * @returns A URL for it that lasts as long as the page, or `null` if the
 *   browser could not encode it.
 */
function encode(canvas: HTMLCanvasElement): Promise<string | null> {
	return new Promise((resolve) => {
		canvas.toBlob(
			(blob) => resolve(blob ? URL.createObjectURL(blob) : null),
			"image/webp",
			0.92,
		);
	});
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
	const known = painted.get(theme);
	if (known) return known;
	const made = paint(ART_FRAG, createCanvas);
	if (!made) return null;
	const url = made.canvas.toDataURL("image/webp", 0.92);
	made.drop();
	painted.set(theme, url);
	return url;
}

/** One painting to be made: its shader and what is told to it. */
type Scene = {
	/** Fragment shader source. */
	fragment: string;
	/** Sets the shader's uniforms. */
	prepare: (program: Program) => void;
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
			prepare: ({ gl, at }) => {
				gl.uniform1i(at("uPhase"), index);
				gl.uniform3f(at("uTint"), tint[0], tint[1], tint[2]);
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
		prepare: ({ gl, at }) => {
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
 * @returns An image URL, or `null` for an unknown scene or without WebGL.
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
		const art = paint(wanted.fragment, createCanvas, wanted.prepare);
		if (!art) return null;
		const url = await encode(art.canvas);
		art.drop();
		if (url) painted.set(scene, url);
		return url;
	});
	queue = made.catch(() => null);
	return made;
}

export { artUrlFor, sceneUrlFor };
