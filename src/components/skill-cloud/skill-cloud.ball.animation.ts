import type { Skill, SkillGroup } from "../../shared/types/skill.types";
import { body } from "./skill-cloud.body.animation";
import { createScene } from "./skill-cloud.gl.animation";
import { facing, project, seats, turn } from "./skill-cloud.shape.animation";
import type { Point } from "./skill-cloud.types";

/** Radians a second a cloud turns when left alone. */
const DRIFT = 0.2;

/** Radians of turn for each pixel of a drag. */
const DRAG_TURN = 0.008;

/** Furthest a cloud can be nodded either way. */
const NOD = 1.2;

/** One cloud, as the element drives it. */
type Ball = {
	/** Reads how wide it stands, in CSS pixels. */
	measure: () => number;
	/**
	 * Moves it on and writes it. `reveal` runs 0 away to 1 at rest; `size` is
	 * what {@link Ball.measure} gave this frame.
	 */
	frame: (dt: number, reveal: number, calm: boolean, size: number) => void;
	/** Adds to its spin, in radians a second. */
	push: (by: number) => void;
	/** Lets its graphics context go. */
	drop: () => void;
};

/**
 * @param value - Any number.
 * @returns It, held between 0 and 1.
 */
function unit(value: number): number {
	return Math.min(1, Math.max(0, value));
}

/**
 * @param t - 0 to 1.
 * @returns It, quick to start and long to settle.
 */
function settle(t: number): number {
	return 1 - (1 - unit(t)) ** 4;
}

/**
 * @param skill - A skill.
 * @param index - Its place in its cloud.
 * @returns A link bearing its icon.
 */
function createItem(skill: Skill, index: number): HTMLLIElement {
	const item = document.createElement("li");
	item.classList.add("cloud__item");
	const link = document.createElement("a");
	link.classList.add("cloud__link");
	link.href = skill.href;
	link.target = "_blank";
	link.rel = "noopener noreferrer";
	link.draggable = false;
	link.setAttribute("data-index", String(index));
	link.setAttribute("aria-label", `${skill.name}, opens in a new tab`);
	const space = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(space, "svg");
	svg.setAttribute("viewBox", skill.viewBox);
	svg.setAttribute("aria-hidden", "true");
	svg.classList.add("cloud__icon");
	for (const outline of skill.paths) {
		const path = document.createElementNS(space, "path");
		path.setAttribute("d", outline);
		if (skill.shift) path.setAttribute("transform", skill.shift);
		if (skill.evenOdd) path.setAttribute("fill-rule", "evenodd");
		svg.appendChild(path);
	}
	link.appendChild(svg);
	item.appendChild(link);
	return item;
}

/**
 * @param host - The cloud's element, whose tokens name its light.
 * @param tint - Which of the face's two lights.
 * @returns It as red, green and blue from 0 to 1.
 */
function readTint(host: Element, tint: string): [number, number, number] {
	const [r = 255, g = 255, b = 255] = getComputedStyle(host)
		.getPropertyValue(`--face-nebula-${tint}`)
		.trim()
		.split(/\s+/)
		.map(Number);
	return [r / 255, g / 255, b / 255];
}

/**
 * Makes one cloud of skills inside `root` and wires every way of handling it:
 * it drifts, rests under the mouse, is spun by dragging, and brings a skill
 * reached by keyboard to the front. Pointing at a skill names it below; a
 * press follows its link, though a first tap only names it.
 *
 * @param root - The cloud's section, holding its ball, list and words.
 * @param group - What hangs in it.
 * @param wake - Asks for frames after the visitor has done something.
 * @param signal - Ends the listening.
 * @returns The cloud.
 */
function createBall(
	root: HTMLElement,
	group: SkillGroup,
	wake: () => void,
	signal: AbortSignal,
): Ball {
	const find = <T extends HTMLElement>(part: string): T =>
		root.querySelector(`.cloud__${part}`) as T;
	root.classList.add(`cloud--${group.id}`);
	find("title").textContent = group.title;
	const said = find("said");
	said.textContent = group.note;
	const globe = find("ball");
	const list = find("list");
	list.setAttribute("aria-label", `${group.title} skills`);
	const items = group.skills.map(createItem);
	list.replaceChildren(...items);
	const canvas = find<HTMLCanvasElement>("dust");
	const scene = createScene(
		canvas,
		readTint(root, group.tint),
		readTint(root, group.tint === "main" ? "spark" : "main"),
	);

	const points: Point[] = seats(group.skills.length);
	scene?.shape(body());
	let yaw = group.id === "technical" ? 0.4 : 2.1;
	let pitch = 0.25;
	let spin = group.id === "technical" ? DRIFT : -DRIFT;
	const home = spin;
	let time = group.id === "technical" ? 0 : 2;
	let chosen = -1;
	let goal: { yaw: number; pitch: number } | null = null;
	let hover = false;
	let press: { x: number; y: number; at: number } | null = null;
	let dragged = false;

	const choose = (index: number): void => {
		chosen = index;
		said.textContent = group.skills[index]?.name ?? group.note;
		for (const [i, item] of items.entries()) {
			item.classList.toggle("cloud__item--on", i === index);
		}
		wake();
	};
	const indexOf = (target: EventTarget | null): number => {
		const link = (target as Element | null)?.closest?.("[data-index]");
		return link ? Number(link.getAttribute("data-index")) : -1;
	};

	for (const [index, item] of items.entries()) {
		item.addEventListener(
			"pointerenter",
			(e) => {
				if (e.pointerType === "mouse" && !press) choose(index);
			},
			{ signal },
		);
	}
	globe.addEventListener(
		"pointerenter",
		(e) => {
			hover = e.pointerType === "mouse";
		},
		{ signal },
	);
	globe.addEventListener(
		"pointerleave",
		() => {
			hover = false;
		},
		{ signal },
	);
	list.addEventListener(
		"focusin",
		(e) => {
			const index = indexOf(e.target);
			const point = points[index];
			if (!point || !(e.target as Element).matches(":focus-visible")) return;
			goal = facing(point);
			choose(index);
		},
		{ signal },
	);
	list.addEventListener(
		"focusout",
		() => {
			goal = null;
			wake();
		},
		{ signal },
	);
	list.addEventListener(
		"click",
		(e) => {
			if (dragged) {
				e.preventDefault();
				dragged = false;
				return;
			}
			const index = indexOf(e.target);
			if (index < 0 || index === chosen) return;
			if (e.metaKey || e.ctrlKey || e.shiftKey) return;
			e.preventDefault();
			choose(index);
		},
		{ signal },
	);
	globe.addEventListener(
		"pointerdown",
		(e) => {
			dragged = false;
			if (!e.isPrimary || e.button !== 0) return;
			press = { x: e.clientX, y: e.clientY, at: e.timeStamp };
		},
		{ signal },
	);
	globe.addEventListener(
		"pointermove",
		(e) => {
			if (!press || !e.isPrimary) return;
			const dx = e.clientX - press.x;
			const dy = e.clientY - press.y;
			if (!dragged && Math.hypot(dx, dy) < 6) return;
			if (!dragged) globe.setPointerCapture(e.pointerId);
			dragged = true;
			goal = null;
			const seconds = Math.max(0.016, (e.timeStamp - press.at) / 1000);
			yaw += dx * DRAG_TURN;
			pitch = Math.max(-NOD, Math.min(NOD, pitch + dy * DRAG_TURN));
			spin = Math.max(-4, Math.min(4, (dx * DRAG_TURN) / seconds));
			press = { x: e.clientX, y: e.clientY, at: e.timeStamp };
			wake();
		},
		{ signal },
	);
	for (const type of ["pointerup", "pointercancel"] as const) {
		window.addEventListener(
			type,
			() => {
				press = null;
			},
			{ signal },
		);
	}

	return {
		push: (by) => {
			spin = Math.max(-4, Math.min(4, spin + by));
		},
		measure: () => globe.offsetWidth,
		frame: (dt, reveal, calm, size) => {
			if (!calm) {
				time += dt;
				if (goal) {
					const ease = 1 - Math.exp(-dt * 5);
					const way = goal.yaw - yaw;
					yaw += (way - Math.round(way / (Math.PI * 2)) * Math.PI * 2) * ease;
					pitch += (goal.pitch - pitch) * ease;
					spin = 0;
				} else if (!press) {
					const ease = Math.exp(-dt / 0.8);
					const rest = hover ? 0 : home;
					spin = rest + (spin - rest) * ease;
					yaw += spin * dt;
					pitch += (0.25 - pitch) * (1 - Math.exp(-dt * 0.5));
				}
			} else if (goal) {
				({ yaw, pitch } = goal);
			}
			const half = size / 2;
			for (const [index, item] of items.entries()) {
				const part = settle((reveal - 0.2 - index * 0.025) / 0.45);
				const [x, y, z] = turn(points[index] ?? [0, 0, 1], yaw, pitch);
				const at = project([x * part, y * part, z * part]);
				const front = unit((z + 1) / 2);
				const grow =
					at.near * (index === chosen ? 1 : 0.82) * (0.3 + 0.7 * part);
				item.style.transform = `translate(${(at.x * half).toFixed(1)}px, ${(-at.y * half).toFixed(1)}px) scale(${grow.toFixed(3)})`;
				item.style.opacity = (part * (0.62 + 0.38 * front)).toFixed(3);
				item.style.zIndex = String(Math.round(20 + z * 15));
			}
			const side = Math.round(size * Math.min(2, window.devicePixelRatio || 1));
			if (side && canvas.width !== side) {
				canvas.width = side;
				canvas.height = side;
			}
			canvas.style.opacity = unit(reveal * 3).toFixed(3);
			const words = settle((reveal - 0.45) / 0.5);
			find("head").style.opacity = words.toFixed(3);
			said.style.opacity = words.toFixed(3);
			scene?.draw({ yaw, pitch, time, build: settle(reveal / 0.9) });
		},
		drop: () => scene?.drop(),
	};
}

export type { Ball };
export { createBall };
