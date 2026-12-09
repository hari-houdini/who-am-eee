import { REDRAW_EVENT } from "../../shared/const/stage.const";
import { toWorld } from "../../shared/utils/math.utils";
import {
	bindTarget,
	bindTexture,
	createProgram,
	createTarget,
	FULLSCREEN_VS,
	type Program,
	type Target,
} from "../../shared/utils/webgl.utils";
import { distanceField, segmentsOf } from "./title.field.animation";
import { layoutOf } from "./title.layout.animation";
import { EMIT_FS, RAYS_FS, TITLE_FS } from "./title.shader.const";
import type { Block, Layout, Reveal, TitleFrame } from "./title.types";

/** Tallest the distance pictures are made, in pixels; hairlines need it. */
const FINEST = 1440;

/** The flare is drawn this many times smaller than the screen. */
const SHRINK = 3;

/** Seconds the title stays up after a tap. */
const LINGER = 3.5;

/**
 * Moves the title's showing on by one frame: it comes up quickly, leaves a
 * little slower, and draws its outline anew each time it returns.
 *
 * @param reveal - Current state.
 * @param wanted - Whether the title should be showing.
 * @param dt - Seconds elapsed.
 * @returns The next state.
 */
function stepReveal(reveal: Reveal, wanted: boolean, dt: number): Reveal {
	const rate = wanted ? 6 : 4.5;
	const goal = wanted ? 1 : 0;
	const level =
		reveal.level + (goal - reveal.level) * (1 - Math.exp(-dt * rate));
	if (!wanted && level < 0.004) return { level: 0, draw: 0 };
	return { level, draw: Math.min(1, reveal.draw + dt / 1.1) };
}

/**
 * The name and designation, unseen until the cursor is outside the cube, with
 * shafts of light thrown from their edges away from it.
 *
 * @param gl - Context.
 * @param canvas - The cube's canvas.
 * @param onCube - Whether a point in the stage pointer's measure is on the cube.
 * @returns `resize`, `prepare` before the first showing, `draw` once a frame
 * after the room, and `destroy`.
 * @remarks A touch screen has no hover: a tap beside the cube shows the title
 * for a few seconds. Keyboard focus on the cube shows it too.
 */
function createTitle(
	gl: WebGL2RenderingContext,
	canvas: HTMLCanvasElement,
	onCube: (x: number, y: number) => boolean,
) {
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const emit = createProgram(gl, FULLSCREEN_VS, EMIT_FS);
	const shafts = createProgram(gl, FULLSCREEN_VS, RAYS_FS);
	const paint = createProgram(gl, FULLSCREEN_VS, TITLE_FS);
	const wordsName = gl.createTexture();
	const wordsRole = gl.createTexture();
	let layout: Layout | null = null;
	let small: [Target, Target] | null = null;
	let size: readonly [number, number] = [2, 2];
	let reveal: Reveal = { level: 0, draw: 0 };
	/** Where the cursor is, in screen half-heights; `null` when it is away. */
	let cursor: readonly [number, number] | null = null;
	let light: [number, number] = [0, 0.4];
	let lingerFor = 0;

	const upload = (texture: WebGLTexture, blocks: readonly Block[]): void => {
		const height = Math.min(FINEST, size[1]);
		const width = Math.max(1, Math.round((height * size[0]) / size[1]));
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RG16F,
			width,
			height,
			0,
			gl.RG,
			gl.FLOAT,
			distanceField(segmentsOf(blocks), width, height),
		);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	};

	/** The words are measured when first wanted, not before. */
	const set = (): Layout => {
		if (layout) return layout;
		layout = layoutOf(size[0] / size[1]);
		upload(wordsName, layout.name);
		upload(wordsRole, layout.role);
		return layout;
	};

	const redraw = (): void => {
		if (reduced.matches) dispatchEvent(new Event(REDRAW_EVENT));
	};
	const controller = new AbortController();
	const { signal } = controller;
	const place = (event: PointerEvent): void => {
		cursor = toWorld(
			event.clientX,
			event.clientY,
			canvas.getBoundingClientRect(),
		);
		redraw();
	};
	window.addEventListener("pointermove", place, { signal });
	window.addEventListener(
		"pointerdown",
		(event) => {
			place(event);
			if (event.pointerType === "touch") lingerFor = LINGER;
		},
		{ signal },
	);
	const away = (): void => {
		cursor = null;
		redraw();
	};
	document.documentElement.addEventListener("pointerleave", away, { signal });
	/**
	 * Draws the three passes at whatever the reveal has reached.
	 *
	 * @param frame - Where the camera is.
	 * @param beside - Whether the cursor is off the cube.
	 * @param focused - Whether the cube holds keyboard focus.
	 */
	const render = (
		{ time, dt, sight, fit, lift }: TitleFrame,
		beside: boolean,
		focused: boolean,
	): void => {
		if (!small) return;
		const words = set();
		const aspect = size[0] / size[1];
		// With no cursor the light drifts above the name by itself.
		const goal = cursor ?? [
			Math.sin(time * 0.5) * aspect * 0.4,
			words.anchor + 0.2,
		];
		const ease = reduced.matches ? 1 : 1 - Math.exp(-dt * 7);
		light = [
			light[0] + (goal[0] - light[0]) * ease,
			light[1] + (goal[1] - light[1]) * ease,
		];
		// The plane leans a little after the cursor.
		const swing = 0.09;
		const full = !beside && (focused || lingerFor > 0) ? 1 : 0;
		const share = (program: Program): void => {
			program.use();
			bindTexture(gl, program.at("uName"), 0, wordsName);
			bindTexture(gl, program.at("uRole"), 1, wordsRole);
			gl.uniform1f(program.at("uAspect"), aspect);
			gl.uniform1f(program.at("uTime"), time);
			gl.uniform1f(program.at("uLevel"), reveal.level);
			gl.uniform1f(program.at("uDraw"), reveal.draw);
			gl.uniform1f(program.at("uFull"), full);
			gl.uniform1f(program.at("uNameW"), words.nameWeight);
			gl.uniform1f(program.at("uRoleW"), words.roleWeight);
			gl.uniform1f(program.at("uAnchor"), words.anchor);
			gl.uniform2f(program.at("uLight"), light[0], light[1]);
			gl.uniform2f(
				program.at("uTilt"),
				(light[1] - words.anchor) * swing * 0.5,
				(-light[0] / aspect) * swing,
			);
			gl.uniform4f(
				program.at("uSight"),
				sight.yaw,
				sight.pitch,
				sight.dist,
				sight.rise,
			);
			gl.uniform2f(program.at("uCube"), lift, fit);
		};
		const [glow, rays] = small;
		gl.disable(gl.BLEND);
		bindTarget(gl, glow);
		share(emit);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		bindTarget(gl, rays);
		share(shafts);
		bindTexture(gl, shafts.at("uEmit"), 2, glow.texture);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		bindTarget(gl, null);
		share(paint);
		bindTexture(gl, paint.at("uRays"), 2, rays.texture);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		gl.disable(gl.BLEND);
		gl.activeTexture(gl.TEXTURE0);
	};

	return {
		resize(width: number, height: number): void {
			size = [width, height];
			layout = null;
			for (const target of small ?? []) {
				gl.deleteFramebuffer(target.fbo);
				gl.deleteTexture(target.texture);
			}
			const w = Math.max(1, Math.round(width / SHRINK));
			const h = Math.max(1, Math.round(height / SHRINK));
			small = [createTarget(gl, w, h), createTarget(gl, w, h)];
		},
		/**
		 * Does the work of a first showing while nobody is watching: lays out the
		 * letters and runs each program once, which took a quarter of a second at
		 * the first tap. The caller must draw over the whole canvas afterwards.
		 *
		 * @param frame - Where the camera is.
		 */
		prepare(frame: TitleFrame): void {
			const was = reveal;
			reveal = { level: 1, draw: 1 };
			render(frame, false, false);
			reveal = was;
		},
		draw(frame: TitleFrame): void {
			const { dt, open } = frame;
			const focused = canvas.matches(":focus-visible");
			const beside = cursor !== null && !onCube(cursor[0], cursor[1]);
			const wanted = open && (beside || focused || lingerFor > 0);
			lingerFor = Math.max(0, lingerFor - dt);
			reveal = reduced.matches
				? { level: wanted ? 1 : 0, draw: 1 }
				: stepReveal(reveal, wanted, dt);
			if (reveal.level <= 0) return;
			render(frame, beside, focused);
		},
		destroy(): void {
			controller.abort();
		},
	};
}

export { createTitle, stepReveal };
