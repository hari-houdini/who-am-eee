import { Vector2, WebGLRenderer } from "three";
import { MAX_DPR } from "../../shared/const/stage.const";
import type { SpaceId } from "../../shared/types/space.types";
import { adaptScale } from "../../shared/utils/space.utils";
import { createPipeline } from "./space-stage.pipeline.animation";
import { createRealm, type Realm } from "./space-stage.realm.animation";

/** Lowest pixel ratio the adaptive scaler will drop to. */
const MIN_DPR = 0.75;

/** Frames averaged before the scaler reconsiders the pixel ratio. */
const ADAPT_FRAMES = 90;

/** How the page hears about the stage. */
type StageCallbacks = {
	/** The first frame of the first space is on screen. */
	onReady: () => void;
	/** The scene could not start. */
	onError: (message: string) => void;
	/** A space finished loading. */
	onShown: (id: SpaceId) => void;
};

/** The running stage. */
type Stage = {
	/**
	 * Swaps to another space.
	 *
	 * @param id - Space to show.
	 */
	show: (id: SpaceId) => void;
	/**
	 * Stops or resumes motion; a stopped stage redraws only when asked.
	 *
	 * @param frozen - Whether motion is stopped.
	 */
	freeze: (frozen: boolean) => void;
	/** Draws one more frame, for a stopped stage. */
	redraw: () => void;
	/**
	 * Tells the stage where the cursor is.
	 *
	 * @param x - NDC x, -1 to 1.
	 * @param y - NDC y, -1 to 1.
	 * @param active - Whether the cursor is over the stage.
	 */
	pointer: (x: number, y: number, active: boolean) => void;
	/**
	 * Starts or ends the jump; only light-speed spaces answer.
	 *
	 * @param held - Whether the visitor is holding.
	 */
	jump: (held: boolean) => void;
	/**
	 * Resizes the drawing surface.
	 *
	 * @param width - CSS pixel width.
	 * @param height - CSS pixel height.
	 */
	resize: (width: number, height: number) => void;
	/** Stops the loop and frees the GPU. */
	dispose: () => void;
};

/**
 * Starts the stage: renderer, post-processing, the space on show and the loop.
 *
 * @param canvas - Canvas to draw into.
 * @param callbacks - How the page hears about progress.
 * @returns Controls for the running stage.
 */
function createStage(
	canvas: HTMLCanvasElement,
	callbacks: StageCallbacks,
): Stage {
	const renderer = new WebGLRenderer({
		canvas,
		antialias: false,
		powerPreference: "high-performance",
	});
	const pipeline = createPipeline(renderer, true);
	let realm: Realm | null = null;

	let width = 2;
	let height = 2;
	let scale = Math.min(devicePixelRatio, MAX_DPR);
	let last = 0;
	let frozen = false;
	let dirty = true;
	let ready = false;
	let raf = 0;
	let frameMs = 0;
	let frames = 0;
	let held = false;
	const pointer = new Vector2();
	let active = false;

	/** Applies the drawing-buffer size and pixel ratio everywhere it matters. */
	const applySize = (): void => {
		renderer.setPixelRatio(scale);
		renderer.setSize(width, height, false);
		pipeline.resize(width, height, scale);
		realm?.resize(width * scale, height * scale);
		dirty = true;
	};

	/**
	 * Builds and shows a space, replacing the one on screen.
	 *
	 * @param id - Space to build.
	 */
	const load = (id: SpaceId): void => {
		realm?.dispose();
		realm = createRealm(renderer, id);
		realm.resize(width * scale, height * scale);
		dirty = true;
		callbacks.onShown(id);
	};

	/** Draws one frame. */
	const frame = (now: number): void => {
		raf = requestAnimationFrame(frame);
		if (!realm) return;
		const dt = Math.min((now - last) / 1000, 0.05);
		last = now;
		if (frozen && !dirty) return;
		dirty = false;
		const time = realm.update(dt, { pointer, active, held, frozen });
		pipeline.render(realm, time, dt, frozen);
		if (!ready) {
			ready = true;
			callbacks.onReady();
		}

		if (!frozen) {
			frameMs += dt * 1000;
			frames += 1;
			if (frames >= ADAPT_FRAMES) {
				const next = adaptScale(
					scale,
					frameMs / frames,
					Math.min(devicePixelRatio, MAX_DPR),
					MIN_DPR,
				);
				frameMs = 0;
				frames = 0;
				if (next !== scale) {
					scale = next;
					applySize();
				}
			}
		}
	};

	raf = requestAnimationFrame((now) => {
		last = now;
		raf = requestAnimationFrame(frame);
	});

	return {
		show(id) {
			try {
				load(id);
			} catch (error) {
				callbacks.onError(
					error instanceof Error ? error.message : String(error),
				);
			}
		},
		freeze(next) {
			frozen = next;
			dirty = true;
		},
		redraw() {
			dirty = true;
		},
		pointer(x, y, over) {
			pointer.set(x, y);
			active = over;
			dirty = true;
		},
		jump(next) {
			held = next;
		},
		resize(w, h) {
			width = Math.max(2, Math.round(w));
			height = Math.max(2, Math.round(h));
			applySize();
		},
		dispose() {
			cancelAnimationFrame(raf);
			realm?.dispose();
			pipeline.dispose();
			renderer.dispose();
		},
	};
}

export type { Stage, StageCallbacks };
export { createStage };
