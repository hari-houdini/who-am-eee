import {
	PASSAGE_RETURN_EVENT,
	PASSAGE_SPACES,
	PASSAGE_THROUGH_EVENT,
} from "../../shared/const/passage.const";
import { SPACE_PICK_EVENT } from "../../shared/const/space.const";
import { REDRAW_EVENT } from "../../shared/const/stage.const";
import { toWorld } from "../../shared/utils/math.utils";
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
import { eyeRay } from "./ground.animation";
import type { Sight } from "./ground.types";
import {
	faceYaw,
	facingFace,
	stepOrbit,
	stepTilt,
	stepYaw,
} from "./orbit.animation";
import {
	faceHit,
	type Passage,
	type Pose,
	passagePose,
	squareYaw,
	stepPassage,
} from "./passage.animation";
import { BLIT_FS } from "./room.const";

/**
 * Drag, arrow keys and face buttons that turn and tilt the cube, and the ways
 * through a face: pressing that face of the cube, the button naming the space,
 * the Enter key, or pressing the name of the face already shown.
 *
 * @param canvas - Receives drags.
 * @param root - Shadow root holding the face buttons.
 * @param config - Face names, resting tilt and tilt range.
 * @returns `step` and `look`, called once a frame, `faceAt` and `faceUnder`
 * to ask what face a point is on, `awake` and `destroy`.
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
	if (hint) hint.textContent = "Drag to walk round. Press the cube to go in.";
	const door = root.querySelector<HTMLButtonElement>(".hero__enter");

	let orbit: Orbit = { yaw: FACE_TILT, spin: 0, goal: null, idle: 0 };
	let tilt: Tilt = { pitch: config.pitch, idle: 0 };
	let grab: { id: number; x: number; y: number; at: number } | null = null;
	let press: { x: number; y: number; at: number } | null = null;
	let shown = -1;
	let passage: Passage = { face: 0, progress: 0, way: 0 };
	/** A face asked for from elsewhere, walked to once the visitor is outside. */
	let wanted: number | null = null;
	let held = false;

	/** The page names a space here when the address asks to start inside it. */
	const start = PASSAGE_SPACES.findIndex(
		(space) => space.id === (root.host as HTMLElement).dataset.inside,
	);
	if (start >= 0) {
		passage = { face: start, progress: 1, way: 0 };
		orbit = { ...orbit, yaw: faceYaw(start, orbit.yaw) };
	}

	/** The camera of the last picture drawn, which a press is judged against. */
	let seen: (Sight & { fit: number; shift: number; lift: number }) | undefined;

	/**
	 * The face at a point of the picture, in the stage pointer's measure: the one
	 * a press there goes into. The top and bottom stand for the face most toward
	 * the camera; `null` is off the cube.
	 */
	const faceAt = (x: number, y: number): number | null => {
		if (!seen) return null;
		const ray = eyeRay(seen, x / seen.fit + seen.shift, y / seen.fit);
		const face = faceHit(ray, seen.lift);
		return face === -1 ? facingFace(orbit.yaw) : face;
	};
	/** {@link faceAt} for a point of the window. */
	const faceUnder = (x: number, y: number): number | null =>
		faceAt(...toWorld(x, y, canvas.getBoundingClientRect()));

	/** Whether the cube, not a space, is what the visitor is steering. */
	const awake = (): boolean => passage.progress === 0;
	const still = (): boolean =>
		reduced.matches || document.documentElement.hasAttribute("data-frozen");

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
	const arrive = (): void => {
		const space = PASSAGE_SPACES[passage.face];
		if (space) {
			dispatchEvent(
				new CustomEvent(PASSAGE_THROUGH_EVENT, { detail: space.id }),
			);
		}
	};
	const enter = (face: number): void => {
		if (passage.progress > 0) return;
		orbit = { ...orbit, spin: 0, goal: null, idle: 0 };
		// A stilled stage cannot walk there, so it is simply there.
		if (still()) {
			passage = { face, progress: 1, way: 0 };
			orbit = { ...orbit, yaw: faceYaw(face, orbit.yaw) };
			arrive();
			redraw();
			return;
		}
		passage = { face, progress: 0, way: 1 };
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
			if (event.button !== 0 || passage.progress > 0) return;
			press = { x: event.clientX, y: event.clientY, at: event.timeStamp };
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
	canvas.addEventListener(
		"pointerup",
		(event) => {
			release();
			const from = press;
			press = null;
			if (!from || event.timeStamp - from.at > 450) return;
			if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 8)
				return;
			const face = faceUnder(event.clientX, event.clientY);
			if (face !== null) enter(face);
		},
		{ signal },
	);
	canvas.addEventListener("pointercancel", release, { signal });
	window.addEventListener(
		"keydown",
		(event) => {
			if (!awake() || passage.progress > 0) return;
			// A focused button or link keeps the Enter key for itself.
			if (event.key === "Enter" && event.composedPath()[0] === document.body) {
				enter(facingFace(orbit.yaw));
				return;
			}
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
		button.addEventListener(
			"click",
			() => {
				const goal = faceYaw(index, orbit.yaw);
				if (Math.abs(goal - orbit.yaw) < 0.25) enter(index);
				else turnTo(goal);
			},
			{ signal },
		);
	}
	door?.addEventListener("click", () => enter(facingFace(orbit.yaw)), {
		signal,
	});
	const retreat = (): void => {
		if (passage.progress === 0) return;
		passage = still()
			? { ...passage, progress: 0, way: 0 }
			: { ...passage, way: -1 };
		redraw();
	};
	window.addEventListener(
		PASSAGE_RETURN_EVENT,
		() => {
			wanted = null;
			retreat();
		},
		{ signal },
	);
	window.addEventListener(
		SPACE_PICK_EVENT,
		(event) => {
			const id = (event as CustomEvent<string>).detail;
			const face = PASSAGE_SPACES.findIndex((space) => space.id === id);
			if (face < 0) return;
			if (passage.progress > 0 && passage.face === face && passage.way >= 0) {
				return;
			}
			if (still()) {
				// Nothing moves, so one space is simply exchanged for the other.
				passage = { face: passage.face, progress: 0, way: 0 };
				enter(face);
				return;
			}
			wanted = face;
			retreat();
			redraw();
		},
		{ signal },
	);
	// Inside, holding the space or the space bar is the jump.
	canvas.addEventListener(
		"pointerdown",
		() => {
			held = passage.progress === 1;
		},
		{ signal },
	);
	for (const type of ["pointerup", "pointercancel", "blur"] as const) {
		window.addEventListener(
			type,
			() => {
				held = false;
			},
			{ signal },
		);
	}
	for (const [type, down] of [
		["keydown", true],
		["keyup", false],
	] as const) {
		window.addEventListener(
			type,
			(event) => {
				if (event.code !== "Space" || passage.progress < 1) return;
				// A focused button or link keeps the space bar for itself.
				if (event.composedPath()[0] !== document.body) return;
				event.preventDefault();
				held = down;
			},
			{ signal },
		);
	}

	return {
		awake,
		faceAt,
		faceUnder,
		look(view: Sight & { fit: number; shift: number; lift: number }): void {
			seen = view;
		},
		step(
			time: number,
			dt: number,
		): Pose & { face: number; inside: boolean; held: boolean } {
			const moving = reduced.matches || passage.progress > 0 ? 0 : dt;
			if (!grab) {
				orbit = stepOrbit(orbit, moving, config.drift);
				tilt = stepTilt(tilt, moving, time, range, config.pitch, config.sway);
			}
			const walked = stepPassage(passage, dt);
			passage = walked.passage;
			if (walked.through) arrive();
			if (wanted !== null && passage.progress === 0) {
				// First round to the face, then in.
				const goal = faceYaw(wanted, orbit.yaw);
				if (Math.abs(goal - orbit.yaw) < 0.06) {
					const next = wanted;
					wanted = null;
					enter(next);
				} else if (orbit.goal === null) {
					turnTo(goal);
				}
			}
			root.host.toggleAttribute("data-passing", passage.progress > 0);
			const face = passage.progress > 0 ? passage.face : facingFace(orbit.yaw);
			if (face !== shown) {
				shown = face;
				if (door) {
					door.textContent = `Step into ${config.spaces[face] ?? ""}`;
				}
				for (const [index, button] of buttons.entries()) {
					button.setAttribute("aria-pressed", String(index === face));
				}
			}
			const square = squareYaw(face, orbit.yaw);
			// `yaw` here is the walking camera's turn, zero where it started.
			const pose = passagePose(
				passage.progress,
				{ yaw: orbit.yaw - FACE_TILT, pitch: tilt.pitch },
				square,
			);
			return { ...pose, face, inside: passage.progress === 1, held };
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
