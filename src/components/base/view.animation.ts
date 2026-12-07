import { REDRAW_EVENT } from "../../shared/const/stage.const";
import {
	bindTarget,
	bindTexture,
	createProgram,
	createTarget,
	FULLSCREEN_VS,
	type Target,
} from "../../shared/utils/webgl.utils";
import { FACE_TILT } from "./base.const";
import type { BaseConfig, Orbit, Tilt } from "./base.types";
import {
	faceYaw,
	facingFace,
	stepOrbit,
	stepTilt,
	stepYaw,
} from "./orbit.animation";
import { BLIT_FS } from "./room.const";

/**
 * Drag, arrow keys and face buttons that turn and tilt the cube.
 *
 * @param canvas - Receives drags.
 * @param root - Shadow root holding the face buttons.
 * @param config - Face names, resting tilt and tilt range.
 * @returns `step`, called once a frame, and `destroy`.
 */
function createTurning(
	canvas: HTMLCanvasElement,
	root: ShadowRoot,
	config: BaseConfig,
) {
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const range = config.tilt;
	const buttons = Array.from(
		root.querySelectorAll<HTMLButtonElement>(".hero__face"),
	);
	for (const [index, button] of buttons.entries()) {
		button.textContent = config.spaces[index] ?? "";
	}
	const hint = root.querySelector(".hero__hint");
	if (hint) hint.textContent = "Drag to walk around the cube";

	let orbit: Orbit = { yaw: FACE_TILT, spin: 0, goal: null, idle: 0 };
	let tilt: Tilt = { pitch: config.pitch, idle: 0 };
	let grab: { id: number; x: number; y: number; at: number } | null = null;
	let shown = -1;

	const redraw = (): void => {
		dispatchEvent(new Event(REDRAW_EVENT));
	};
	const clamp = (pitch: number): number =>
		Math.max(range[0], Math.min(range[1], pitch));
	const turnTo = (goal: number): void => {
		orbit = reduced.matches
			? { yaw: goal, spin: 0, goal: null, idle: 0 }
			: { ...orbit, spin: 0, goal, idle: 0 };
		redraw();
	};
	const lean = (by: number): void => {
		tilt = { pitch: clamp(tilt.pitch + by), idle: 0 };
		redraw();
	};

	const controller = new AbortController();
	const { signal } = controller;
	canvas.addEventListener(
		"pointerdown",
		(event) => {
			if (event.button !== 0) return;
			canvas.setPointerCapture(event.pointerId);
			const { pointerId: id, clientX: x, clientY: y, timeStamp: at } = event;
			grab = { id, x, y, at };
			orbit = { ...orbit, spin: 0, goal: null, idle: 0 };
			tilt = { ...tilt, idle: 0 };
		},
		{ signal },
	);
	canvas.addEventListener(
		"pointermove",
		(event) => {
			if (grab?.id !== event.pointerId) return;
			const turned = ((event.clientX - grab.x) / canvas.clientWidth) * 4.2;
			const seconds = Math.max((event.timeStamp - grab.at) / 1000, 1 / 120);
			orbit = {
				yaw: orbit.yaw + turned,
				spin: Math.max(-5, Math.min(5, turned / seconds)),
				goal: null,
				idle: 0,
			};
			lean(((event.clientY - grab.y) / canvas.clientHeight) * 2);
			const { pointerId: id, clientX: x, clientY: y, timeStamp: at } = event;
			grab = { id, x, y, at };
		},
		{ signal },
	);
	const release = (): void => {
		grab = null;
		if (reduced.matches) orbit = { ...orbit, spin: 0 };
	};
	canvas.addEventListener("pointerup", release, { signal });
	canvas.addEventListener("pointercancel", release, { signal });
	window.addEventListener(
		"keydown",
		(event) => {
			if (event.key === "ArrowUp" || event.key === "ArrowDown") {
				event.preventDefault();
				lean(event.key === "ArrowUp" ? 0.18 : -0.18);
				return;
			}
			const way =
				event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
			if (!way) return;
			turnTo(stepYaw(orbit.goal ?? orbit.yaw, way));
		},
		{ signal },
	);
	for (const [index, button] of buttons.entries()) {
		button.addEventListener("click", () => turnTo(faceYaw(index, orbit.yaw)), {
			signal,
		});
	}

	return {
		step(time: number, dt: number): { yaw: number; pitch: number } {
			const moving = reduced.matches ? 0 : dt;
			if (!grab) {
				orbit = stepOrbit(orbit, moving, config.drift);
				tilt = stepTilt(tilt, moving, time, range, config.pitch, config.sway);
			}
			const face = facingFace(orbit.yaw);
			if (face !== shown) {
				shown = face;
				for (const [index, button] of buttons.entries()) {
					button.setAttribute("aria-pressed", String(index === face));
				}
			}
			return { yaw: orbit.yaw, pitch: tilt.pitch };
		},
		destroy(): void {
			controller.abort();
		},
	};
}

/**
 * The offscreen picture of the room, drawn below full resolution and dropped
 * further if frames stay slow.
 *
 * @param gl - Context.
 * @param start - Fraction of full resolution to begin at.
 * @returns `resize`, `adapt`, `begin` to draw into it and `present` to copy it
 * to the canvas.
 */
function createSurface(gl: WebGL2RenderingContext, start = 0.85) {
	const blit = createProgram(gl, FULLSCREEN_VS, BLIT_FS);
	let target: Target | null = null;
	let scale = start;
	let width = 1;
	let height = 1;
	let slow = 0;

	const allocate = (): void => {
		if (target) {
			gl.deleteFramebuffer(target.fbo);
			gl.deleteTexture(target.texture);
		}
		target = createTarget(
			gl,
			Math.max(1, Math.round(width * scale)),
			Math.max(1, Math.round(height * scale)),
		);
	};

	return {
		resize(w: number, h: number): void {
			width = w;
			height = h;
			allocate();
		},
		adapt(dt: number): void {
			slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 1);
			if (slow > 45 && scale > 0.42) {
				scale -= 0.1;
				slow = 0;
				allocate();
			}
		},
		begin(): void {
			gl.disable(gl.BLEND);
			bindTarget(gl, target);
		},
		present(): void {
			if (!target) return;
			bindTarget(gl, null);
			blit.use();
			bindTexture(gl, blit.at("uSource"), 0, target.texture);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
}

export { createSurface, createTurning };
