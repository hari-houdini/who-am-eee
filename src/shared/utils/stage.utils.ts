import {
	FREEZE_EVENT,
	IDLE_SECONDS,
	MAX_DPR,
	REDRAW_EVENT,
} from "../const/stage.const";
import type { Pointer, Scene } from "../types/stage.types";
import { toWorld } from "./math.utils";
import { createQuality } from "./quality.utils";

/** Frames simulated before the first reduced-motion still is shown. */
const STILL_FRAMES = 150;

/**
 * Frames that bring a still up to date afterwards. Each one is a real draw, so
 * simulating the full run again would freeze the page.
 */
const STILL_AGAIN_FRAMES = 8;

/**
 * Owns everything around a scene: sizing, resolution, pointer, frame loop,
 * freezing, reduced motion and teardown.
 *
 * @param surface - Element that receives pointer input and defines the size.
 * @param canvas - Canvas to size.
 * @param scene - Scene to drive.
 * @returns Cleanup function.
 */
function runStage(
	surface: HTMLElement,
	canvas: HTMLCanvasElement,
	scene: Scene,
): () => void {
	const controller = new AbortController();
	const { signal } = controller;
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const pointer: Pointer = {
		x: 0,
		y: 0,
		vx: 0,
		vy: 0,
		down: false,
		auto: true,
	};
	let targetX = 0;
	let targetY = 0;
	let lastInput = -IDLE_SECONDS;
	let time = 0;
	let previous = 0;
	let frameId = 0;
	let frozen = document.documentElement.hasAttribute("data-frozen");
	let stills = STILL_FRAMES;
	const quality = createQuality();

	const step = (dt: number): void => {
		time += dt;
		pointer.auto = !pointer.down && time - lastInput > IDLE_SECONDS;
		if (pointer.auto) {
			const aspect = canvas.width / Math.max(canvas.height, 1);
			targetX = Math.sin(time * 0.7) * aspect * 0.62;
			targetY = Math.sin(time * 1.13 + 1.4) * 0.42;
		}
		const follow = 1 - Math.exp(-dt * (pointer.auto ? 4 : 22));
		const dx = (targetX - pointer.x) * follow;
		const dy = (targetY - pointer.y) * follow;
		pointer.x += dx;
		pointer.y += dy;
		const blend = 1 - Math.exp(-dt * 14);
		pointer.vx += (dx / dt - pointer.vx) * blend;
		pointer.vy += (dy / dt - pointer.vy) * blend;
		scene.frame(time, dt, pointer);
	};

	/** Whether the last frame was held back while cards were moving. */
	let held = false;

	const loop = (now: number): void => {
		// While cards move over the stage every other frame is let pass; the next
		// takes the time of both, so it moves as fast as before.
		if (document.documentElement.hasAttribute("data-shifting")) {
			held = !held;
			if (held) {
				frameId = requestAnimationFrame(loop);
				return;
			}
		} else {
			held = false;
		}
		const taken = previous ? (now - previous) / 1000 : 1 / 60;
		const dt = Math.min(Math.max(taken, 1 / 240), 1 / 30);
		previous = now;
		// Behind the loading screen the frames are heavy and nobody's to judge by.
		if (
			document.documentElement.dataset.boot !== "loading" &&
			// A gap this long is a stall or a hidden tab, not how fast it draws.
			taken < 0.5 &&
			quality.step(taken)
		) {
			resize();
		}
		step(dt);
		frameId = requestAnimationFrame(loop);
	};

	const stop = (): void => {
		cancelAnimationFrame(frameId);
		frameId = 0;
		previous = 0;
	};

	const start = (): void => {
		stop();
		if (frozen || document.hidden) return;
		if (reduced.matches) {
			for (let i = 0; i < stills; i++) step(1 / 60);
			stills = STILL_AGAIN_FRAMES;
			return;
		}
		frameId = requestAnimationFrame(loop);
	};

	const resize = (): void => {
		const dpr = Math.min(devicePixelRatio || 1, MAX_DPR) * quality.scale;
		const width = Math.max(1, Math.round(surface.clientWidth * dpr));
		const height = Math.max(1, Math.round(surface.clientHeight * dpr));
		if (canvas.width === width && canvas.height === height) return;
		canvas.width = width;
		canvas.height = height;
		scene.resize(width, height);
		if (frozen || reduced.matches) step(1 / 60);
		if (reduced.matches) start();
	};

	const aim = (event: PointerEvent): void => {
		[targetX, targetY] = toWorld(
			event.clientX,
			event.clientY,
			surface.getBoundingClientRect(),
		);
		lastInput = time;
		pointer.auto = false;
	};

	window.addEventListener("pointermove", aim, { signal });
	surface.addEventListener(
		"pointerdown",
		(event) => {
			aim(event);
			pointer.x = targetX;
			pointer.y = targetY;
			pointer.down = true;
			// A stilled stage draws one frame so the press still shows.
			if (!frameId) step(1 / 60);
		},
		{ signal },
	);
	const lift = (): void => {
		pointer.down = false;
	};
	addEventListener("pointerup", lift, { signal });
	addEventListener("pointercancel", lift, { signal });
	addEventListener(
		FREEZE_EVENT,
		(event) => {
			frozen = (event as CustomEvent<boolean>).detail;
			start();
		},
		{ signal },
	);
	addEventListener(
		REDRAW_EVENT,
		() => {
			if (!frameId) step(1 / 60);
		},
		{ signal },
	);
	document.addEventListener("visibilitychange", start, { signal });
	reduced.addEventListener("change", start, { signal });

	const observer = new ResizeObserver(resize);
	observer.observe(surface);
	resize();
	start();

	return () => {
		stop();
		observer.disconnect();
		controller.abort();
		scene.destroy?.();
	};
}

export { runStage };
