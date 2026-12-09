import { PASSAGE_SPAN } from "../../shared/const/passage.const";
import type { Pane, WorldView } from "../../shared/types/passage.types";
import { BASE, FACE_TILT, LENS } from "./base.const";
import { walk } from "./ground.animation";
import type { Ray } from "./ground.types";
import { faceYaw } from "./orbit.animation";

/** How long the flight through a face takes, in seconds. */
const PASSAGE_SECONDS = 3;

/** How far the camera stands from the cube's centre when at rest. */
const AFAR = LENS;

/** The nearest the traced camera comes to a face before it is through it. */
const SKIN = 0.004;

/**
 * How much of the visitor's turn and tilt about the cube reaches the space.
 * A window taken literally looks past its scene as soon as one stands aside, so
 * the eye is swung round the opening by less: still a true viewpoint with true
 * parallax, but one that keeps the subject in the frame.
 */
const EASE_YAW = 0.4;

/** The same for tilt. */
const EASE_PITCH = 0.3;

/** Where a walk through a face has got to. */
type Passage = {
	/** Face being passed through: 0 front, 1 right, 2 back, 3 left. */
	face: number;
	/** 0 outside the cube, 1 through the face. */
	progress: number;
	/** 1 going in, -1 coming back out, 0 standing still. */
	way: -1 | 0 | 1;
};

/** The camera as the shader needs it. */
type Pose = {
	/** Turn about the cube. */
	yaw: number;
	/** Tilt of the view. */
	pitch: number;
	/** Distance from the cube's centre. */
	dist: number;
	/** Eased progress, 0 to 1. */
	enter: number;
	/** How far the view has squared up to the face, 0 to 1. */
	turn: number;
	/**
	 * Where the eye is along the flight, in half-widths of the cube: negative
	 * short of the face, positive past it.
	 */
	dive: number;
};

/** The traced camera, as needed to say where the eye is from a face. */
type Lens = {
	/** Turn about the cube, zero where it started. */
	yaw: number;
	/** Tilt of the view. */
	pitch: number;
	/** Distance from the point looked at. */
	dist: number;
	/** Height of the point looked at. */
	rise: number;
	/** Height of the cube's centre. */
	lift: number;
	/** Zoom that keeps the cube clear on narrow screens. */
	fit: number;
};

/**
 * Which face of the cube a line of sight strikes first, by the same geometry as
 * the room shader, so that a press goes into the face the visitor sees there.
 *
 * @param ray - Line of sight.
 * @param lift - Height of the cube's centre.
 * @returns 0 front, 1 right, 2 back, 3 left; -1 for the top or bottom, which
 * have no door; `null` if the ray misses the cube.
 */
function faceHit(ray: Ray, lift: number): number | null {
	const [fx, fy, fz] = ray.from;
	const from = walk([fx, fy - lift, fz], FACE_TILT);
	const to = walk(ray.to, FACE_TILT);
	let enter = -Infinity;
	let leave = Infinity;
	let axis = 0;
	for (const i of [0, 1, 2] as const) {
		const near = (-Math.sign(to[i] || 1) * BASE.half - from[i]) / to[i];
		const far = (Math.sign(to[i] || 1) * BASE.half - from[i]) / to[i];
		if (near > enter) {
			enter = near;
			axis = i;
		}
		leave = Math.min(leave, far);
	}
	if (enter > leave || enter <= 0) return null;
	if (axis === 1) return -1;
	if (axis === 2) return (to[2] ?? 0) < 0 ? 0 : 2;
	return (to[0] ?? 0) < 0 ? 1 : 3;
}

/** The door's edges on its face, as `portal.const.ts` cuts them. */
const DOOR = { left: -0.42, right: 0.42, foot: -1, head: 0.64 } as const;

/**
 * The part of the screen a face's door takes up. Outside the cube a space is
 * seen nowhere else, its reflections included, so it need not be drawn
 * anywhere else.
 *
 * @param face - 0 front, 1 right, 2 back, 3 left.
 * @param lens - The traced camera.
 * @param aspect - Screen width over height.
 * @returns The box round the door, cut to the screen, or `undefined` if the
 * door reaches too near the eye to be boxed.
 */
function doorPane(face: number, lens: Lens, aspect: number): Pane | undefined {
	const turned = (face * Math.PI) / 2;
	const nx = Math.sin(turned);
	const nz = Math.cos(turned);
	const angle = lens.yaw + FACE_TILT;
	const ca = Math.cos(angle);
	const sa = Math.sin(angle);
	const cp = Math.cos(lens.pitch);
	const sp = Math.sin(lens.pitch);
	const across: number[] = [];
	const upward: number[] = [];
	for (const x of [DOOR.left, DOOR.right]) {
		for (const y of [DOOR.foot, DOOR.head]) {
			const lx = (nx + nz * x) * BASE.half;
			const lz = (nz - nx * x) * BASE.half;
			const cx = ca * lx + sa * lz;
			const cz = ca * lz - sa * lx;
			const cy = y * BASE.half + lens.lift - lens.rise;
			const depth = lens.dist - (sp * cy + cp * cz);
			if (depth < SKIN) return undefined;
			const reach = (LENS / depth) * lens.fit * 0.5;
			across.push((cx * reach) / aspect + 0.5);
			upward.push((cp * cy - sp * cz) * reach + 0.5);
		}
	}
	const clamp = (v: number) => Math.max(0, Math.min(1, v));
	const x = clamp(Math.min(...across));
	const y = clamp(Math.min(...upward));
	return {
		x,
		y,
		w: clamp(Math.max(...across)) - x,
		h: clamp(Math.max(...upward)) - y,
	};
}

/**
 * Moves a passage on by one frame.
 *
 * @param passage - Current state.
 * @param dt - Seconds elapsed.
 * @returns The next state, and whether the far side was reached on this step.
 */
function stepPassage(
	passage: Passage,
	dt: number,
): { passage: Passage; through: boolean } {
	if (!passage.way) return { passage, through: false };
	const progress = Math.max(
		0,
		Math.min(1, passage.progress + (passage.way * dt) / PASSAGE_SECONDS),
	);
	const done = progress === (passage.way > 0 ? 1 : 0);
	return {
		passage: { ...passage, progress, way: done ? 0 : passage.way },
		through: done && passage.way > 0,
	};
}

/**
 * The cube stands turned from the camera by {@link FACE_TILT}, so a face shown
 * at rest is still a little aslant; flying in needs it dead ahead.
 *
 * @param face - 0 front, 1 right, 2 back, 3 left.
 * @param yaw - The current angle of the orbit.
 * @returns The walking camera's turn that is square on to the face.
 */
function squareYaw(face: number, yaw: number): number {
	return faceYaw(face, yaw) - FACE_TILT * 2;
}

/**
 * Blends the visitor's own view into one straight flight: toward the face,
 * through it and on into the space.
 *
 * @param progress - {@link Passage.progress}.
 * @param from - The view as the visitor has it.
 * @param square - Turn that looks straight at the face.
 * @returns Where the camera stands.
 */
function passagePose(
	progress: number,
	from: { yaw: number; pitch: number },
	square: number,
): Pose {
	const enter = progress * progress * (3 - 2 * progress);
	// The view squares up to the face early, then flies.
	const aim = Math.min(1, progress * 2.2);
	const turn = aim * aim * (3 - 2 * aim);
	const start = 1 - AFAR / BASE.half;
	const dive = start + (PASSAGE_SPAN - start) * enter;
	return {
		yaw: from.yaw + (square - from.yaw) * turn,
		pitch: from.pitch * (1 - turn),
		dist: Math.max(BASE.half + SKIN, BASE.half * (1 - dive)),
		enter,
		turn,
		dive,
	};
}

/**
 * Where the eye stands relative to a face, so the space behind it can be seen
 * from that very spot.
 *
 * @param face - 0 front, 1 right, 2 back, 3 left.
 * @param lens - The traced camera.
 * @param dive - {@link Pose.dive} when this is the face being flown into, which
 * takes over once the eye is through; omit otherwise.
 * @returns The view to draw the space with.
 */
function spaceView(face: number, lens: Lens, dive?: number): WorldView {
	const angle = (face * Math.PI) / 2 + FACE_TILT + lens.yaw;
	const turned = Math.atan2(Math.sin(angle), Math.cos(angle)) * EASE_YAW;
	const tilted = lens.pitch * EASE_PITCH;
	const through = dive !== undefined && dive >= -SKIN / BASE.half;
	const level = Math.cos(tilted) * lens.dist;
	const short = through ? -dive : (level * Math.cos(turned)) / BASE.half - 1;
	return {
		right: through ? 0 : (-level * Math.sin(turned)) / BASE.half,
		up: through
			? 0
			: (lens.rise + Math.sin(tilted) * lens.dist - lens.lift) / BASE.half,
		short,
		back: short + PASSAGE_SPAN,
		yaw: -turned,
		pitch: -tilted,
		lens: LENS,
		fit: lens.fit,
	};
}

export type { Lens, Passage, Pose };
export {
	AFAR,
	doorPane,
	faceHit,
	PASSAGE_SECONDS,
	passagePose,
	SKIN,
	spaceView,
	squareYaw,
	stepPassage,
};
