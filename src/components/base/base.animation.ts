import { BOOT_STEP_EVENT } from "../../shared/const/boot.const";
import type { BootStep } from "../../shared/types/boot.types";
import type { Worlds, WorldsFactory } from "../../shared/types/passage.types";
import type {
	Pointer,
	Scene,
	SceneContext,
} from "../../shared/types/stage.types";
import {
	bindTarget,
	bindTexture,
	createProgram,
	FULLSCREEN_VS,
	type Program,
} from "../../shared/utils/webgl.utils";
import { BASE, FACE_TILT } from "./base.const";
import type { Light, Sky, Theme, Triple } from "./base.types";
import { createGround } from "./ground.animation";
import { constellation, stanceOf } from "./lettering.animation";
import { spaceView } from "./passage.animation";
import { lightRig, SPREAD } from "./rig.animation";
import { BLIT_FS, MOTE_FS, MOTE_VS, ROOM_FS } from "./room.const";
import { smokeNoise } from "./smoke.animation";
import { createSurface, createTurning } from "./view.animation";
import { SWARM_FS, SWARM_VS } from "./words.const";

/** Particles in the air; each is drawn again in every mirror. */
const MOTES = 5000;

/** Voxels along each side of the smoke's noise block. */
const BLOCK = 64;

/** Lamps the shaders have room for. */
const LAMPS = 8;

/**
 * Which images of the particles to draw: 0 direct, 1 top face, 2 bottom face,
 * 4 to 7 the side faces. The velvet floor gives none back.
 */
const PASSES = [0, 1, 2, 4, 5, 6, 7] as const;

/** The colour each space throws out of its face, as in the portal shader. */
const SPILL: readonly Triple[] = [
	[0.25, 0.65, 1],
	[1, 0.55, 0.12],
	[0.3, 1, 0.7],
	[0.85, 0.2, 0.85],
];

/**
 * Puts the constellation's particles on the GPU.
 *
 * @param gl - Context.
 * @param homes - Four numbers a particle, from {@link constellation}.
 * @returns What to bind, and how many to draw.
 */
function uploadStars(gl: WebGL2RenderingContext, homes: Float32Array) {
	const array = gl.createVertexArray();
	gl.bindVertexArray(array);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, homes, gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
	gl.bindVertexArray(null);
	return { array, count: homes.length / 4 };
}

/**
 * Lays the lamps out as the shaders read them.
 *
 * @param lights - Up to eight lamps.
 * @returns Lens positions, unit aims with beam length in `w`, and colours.
 */
function packLights(lights: readonly Light[]): {
	from: Float32Array;
	dir: Float32Array;
	tone: Float32Array;
} {
	const from = new Float32Array(LAMPS * 4);
	const dir = new Float32Array(LAMPS * 4);
	const tone = new Float32Array(LAMPS * 3);
	for (const [index, light] of lights.slice(0, LAMPS).entries()) {
		const aim = light.to.map((v, axis) => v - (light.from[axis] ?? 0));
		const length = Math.hypot(...aim) || 1;
		from.set(light.from, index * 4);
		dir.set([...aim.map((v) => v / length), length * 1.15], index * 4);
		tone.set(light.color, index * 3);
	}
	return { from, dir, tone };
}

/**
 * @param yaw - The walking camera's turn.
 * @param pitch - Tilt of the view.
 * @param dist - Distance from the cube's centre.
 * @returns The side faces the camera can see.
 */
function facesSeen(yaw: number, pitch: number, dist: number): number[] {
	// The camera in the cube's own frame, which stands turned by FACE_TILT.
	const flat = Math.cos(pitch) * dist;
	const angle = yaw + FACE_TILT;
	const x = -Math.sin(angle) * flat;
	const z = Math.cos(angle) * flat;
	return [z, x, -z, -x].flatMap((out, face) => (out > BASE.half ? [face] : []));
}

/**
 * Uploads the smoke's noise to texture unit 1, repeating in all directions.
 *
 * @param gl - Context.
 */
function uploadSmoke(gl: WebGL2RenderingContext): WebGLTexture {
	const smoke = gl.createTexture();
	gl.activeTexture(gl.TEXTURE1);
	gl.bindTexture(gl.TEXTURE_3D, smoke);
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
	gl.texImage3D(
		gl.TEXTURE_3D,
		0,
		gl.R8,
		BLOCK,
		BLOCK,
		BLOCK,
		0,
		gl.RED,
		gl.UNSIGNED_BYTE,
		smokeNoise(BLOCK),
	);
	for (const wrap of [
		gl.TEXTURE_WRAP_S,
		gl.TEXTURE_WRAP_T,
		gl.TEXTURE_WRAP_R,
	]) {
		gl.texParameteri(gl.TEXTURE_3D, wrap, gl.REPEAT);
	}
	gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.activeTexture(gl.TEXTURE0);
	return smoke;
}

/**
 * Tells the page that something is ready to be shown.
 *
 * @param step - What.
 */
function report(step: BootStep): void {
	dispatchEvent(new CustomEvent(BOOT_STEP_EVENT, { detail: step }));
}

/**
 * The cube with a different space behind each side, traced with real
 * reflections.
 *
 * @param context - WebGL context and the shadow root with the face buttons.
 * @returns The scene.
 */
function createBaseScene({ gl, canvas, root }: SceneContext): Scene {
	const room = createProgram(gl, FULLSCREEN_VS, ROOM_FS);
	const ground = createGround(
		canvas,
		(x, y) => turning.faceUnder(x, y) !== null,
	);
	const motes = createProgram(gl, MOTE_VS, MOTE_FS);
	const empty = gl.createVertexArray();
	const surface = createSurface(gl, 0.85);
	const swarm = createProgram(gl, SWARM_VS, SWARM_FS);
	const stars = uploadStars(gl, constellation());
	const turning = createTurning(canvas, root, BASE);
	const length = Math.hypot(...BASE.glow) || 1;
	const glow = BASE.glow.map((v) => v / length) as [number, number, number];
	const smoke = uploadSmoke(gl);
	const blit = createProgram(gl, FULLSCREEN_VS, BLIT_FS);
	const host = root.host as HTMLElement & { worlds?: WorldsFactory };
	let worlds: Worlds | null = null;
	let size: readonly [number, number] = [2, 2];
	let count = 0;
	let lastEye = 0;
	let aspect = 1;
	let fit = 1;
	let pixel = 2;
	/** How awake the door under the cursor is, 0 to 1. */
	let wake = 0;
	/** Spaces that have been built and drawn once. */
	const warmed = new Set<number>();
	/** Set once a frame holding all four spaces has been traced. */
	let traced = false;

	return {
		resize(width, height) {
			aspect = width / height;
			// Narrow and short screens pull back so the whole cube stays clear.
			fit = Math.min(
				canvas.clientHeight < 500 ? 0.8 : 1,
				aspect / Math.max(0.82, BASE.half * 1.8),
			);
			pixel = Math.max(1.1, Math.min(width, height * 1.6) / 950);
			surface.resize(width, height);
			// The spaces are drawn at the same fineness as the room around them.
			size = [width * 0.85, height * 0.85];
			worlds?.resize(...size);
		},
		frame(time: number, dt: number, pointer: Pointer) {
			// Behind the loading screen the frames are heavy and nobody's to judge by.
			const veiled = document.documentElement.dataset.boot === "loading";
			if (!veiled) surface.adapt(dt);
			const pose = turning.step(time, dt);
			const { pitch, enter, inside, dive } = pose;
			count++;
			if (!worlds && host.worlds) {
				worlds = host.worlds(canvas, gl);
				worlds.resize(...size);
			}
			const yaw = pose.yaw + FACE_TILT;
			// Passing through, the picture settles square on the face.
			const frame = fit + (1 - fit) * enter;
			const lift = BASE.lift + Math.sin(time * 0.7) * BASE.bob;
			const rise = lift * pose.turn;
			const stance = stanceOf(yaw, pitch, aspect / fit);
			const shift = stance.shift * (1 - enter);
			const lens = {
				yaw: pose.yaw,
				pitch,
				dist: pose.dist,
				rise,
				lift,
				fit: frame,
				shift,
			};
			const viewOf = (face: number) =>
				spaceView(face, lens, face === pose.face ? dive : undefined);
			// While the eye moves, every picture in sight must move with it. The
			// slow sway at rest is too little for a frame's delay to show.
			const eye = pose.yaw + pitch + pose.dist;
			const moving = Math.abs(eye - lastEye) > 0.0015;
			lastEye = eye;
			const frozen = document.documentElement.hasAttribute("data-frozen");
			const input = {
				x: pointer.x / aspect,
				y: pointer.y,
				active: !pointer.auto,
				held: pose.held,
				frozen,
			};
			const cold = [pose.face, 0, 1, 2, 3].find((face) => !warmed.has(face));
			if (worlds && cold !== undefined) {
				// Built one at a time, a few frames apart, so the loading screen can
				// paint between them. A first draw is what compiles a space's shaders.
				if (count % 4 === 0) {
					const view = viewOf(cold);
					worlds.draw(cold, dt, { ...input, active: false, view });
					warmed.add(cold);
					report(`face${cold}` as BootStep);
				}
			} else if (worlds) {
				const seen = inside ? [] : facesSeen(pose.yaw, pitch, pose.dist);
				// The space ahead moves every frame; one seen aslant, every other at rest.
				worlds.draw(pose.face, dt, { ...input, view: viewOf(pose.face) });
				for (const face of seen) {
					if (face === pose.face) continue;
					if (moving || !worlds.texture(face) || (count + face) % 2 === 0) {
						const view = viewOf(face);
						worlds.draw(face, dt * 2, { ...input, active: false, view });
					}
				}
				// A resize empties the pictures; those out of sight are redrawn in turn.
				const empty = [0, 1, 2, 3].find((face) => !worlds?.texture(face));
				if (empty !== undefined && count % 20 === 0) {
					const view = viewOf(empty);
					worlds.draw(empty, dt, { ...input, active: false, view });
				}
			}
			// Nothing of this is seen yet, and tracing it every frame would starve the
			// loading screen. Draw the first frame, and one with every space in it.
			if (veiled && count > 1) {
				if (traced || warmed.size < 4) return;
				traced = true;
			}
			if (inside) {
				// The screen is the space: nothing of the cube is traced.
				const picture = worlds?.texture(pose.face);
				if (picture) {
					bindTarget(gl, null);
					gl.disable(gl.BLEND);
					blit.use();
					bindTexture(gl, blit.at("uSource"), 0, picture);
					gl.drawArrays(gl.TRIANGLES, 0, 3);
				}
				if (count === 1) report("cube");
				return;
			}
			turning.look({ ...lens, rise });
			ground.step(
				time,
				dt,
				pointer,
				{
					yaw: pose.yaw,
					pitch,
					dist: pose.dist,
					rise,
					fit: frame,
					shift,
				},
				BASE.floor,
			);
			const lights = lightRig(time);
			const lamps = packLights(lights);
			const theme: Theme =
				document.documentElement.dataset.theme === "light" ? "light" : "dark";
			const pale = theme === "light" ? 1 : 0;
			const colours: Sky = BASE.sky[theme];
			// The cursor, where it falls in the slid picture.
			const cursor: readonly [number, number] = [
				pointer.x / frame + shift,
				pointer.y / frame,
			];
			// The door a press would go into wakes under the cursor.
			const over =
				pointer.auto || pose.enter > 0
					? null
					: turning.faceAt(pointer.x, pointer.y);
			wake += ((over === null ? 0 : 1) - wake) * (1 - Math.exp(-dt * 10));
			// A still cursor keeps its hand; only a moving or passing one changes it.
			if (!pointer.auto || pose.enter > 0) {
				canvas.style.cursor = over === null ? "" : "pointer";
			}
			const shared = (program: Program): void => {
				gl.uniform1f(program.at("uShift"), shift);
				gl.uniform1f(program.at("uAspect"), aspect);
				gl.uniform1f(program.at("uFit"), frame);
				gl.uniform1f(program.at("uDist"), pose.dist);
				gl.uniform1f(program.at("uRise"), rise);
				gl.uniform1f(program.at("uTime"), time);
				gl.uniform1f(program.at("uPitch"), pitch);
				// The camera walks; at rest it has walked nowhere.
				gl.uniform1f(program.at("uYaw"), yaw - FACE_TILT);
				gl.uniform1f(program.at("uHalf"), BASE.half);
				gl.uniform1f(program.at("uFloor"), BASE.floor);
				gl.uniform1f(program.at("uLift"), lift);
				gl.uniform1i(program.at("uPale"), pale);
				gl.uniform4fv(program.at("uFrom[0]"), lamps.from);
				gl.uniform4fv(program.at("uDir[0]"), lamps.dir);
				gl.uniform3fv(program.at("uTone[0]"), lamps.tone);
				gl.uniform1i(program.at("uCount"), Math.min(lights.length, LAMPS));
				gl.uniform1f(program.at("uSpread"), SPREAD);
			};

			surface.begin();
			room.use();
			shared(room);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_3D, smoke);
			const ready = [0, 0, 0, 0];
			for (let face = 0; face < 4; face++) {
				const picture = worlds?.texture(face);
				if (picture) {
					ready[face] = 1;
					bindTexture(gl, room.at(`uWorld${face}`), 2 + face, picture);
				} else {
					gl.uniform1i(room.at(`uWorld${face}`), 2 + face);
				}
			}
			gl.uniform4fv(room.at("uReady"), ready);
			gl.uniform1f(room.at("uDive"), dive);
			gl.uniform1i(room.at("uNoise"), 1);
			gl.uniform1f(room.at("uSmoke"), BASE.smoke);
			gl.uniform1f(room.at("uHorizon"), BASE.horizon);
			gl.uniform3f(room.at("uGlowDir"), ...glow);
			gl.uniform3f(room.at("uDeep"), ...colours.deep);
			gl.uniform3f(room.at("uShade"), ...colours.shade);
			gl.uniform3f(room.at("uGlow"), ...colours.glow);
			gl.uniform2f(room.at("uLamp"), ...cursor);
			gl.uniform1f(room.at("uHover"), wake + ground.flare * 1.6);
			gl.uniform1i(room.at("uHot"), over ?? pose.face);
			gl.uniform1i(room.at("uChosen"), pose.face);
			gl.uniform3f(room.at("uTint"), ...(SPILL[pose.face] as Triple));
			ground.upload(gl, room);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			surface.present();

			motes.use();
			shared(motes);
			gl.uniform1f(motes.at("uPixel"), pixel);
			gl.uniform1f(motes.at("uStir"), pointer.auto ? 0.15 : 1);
			gl.uniform4f(motes.at("uPointer"), ...cursor, pointer.vx, pointer.vy);
			gl.bindVertexArray(empty);
			gl.enable(gl.BLEND);
			// Light adds to a dark sky; ash covers a pale one.
			if (pale) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
			else gl.blendFunc(gl.ONE, gl.ONE);
			// Past the face there is no dust of the cube's to pass.
			for (const pass of dive < -0.012 ? PASSES : []) {
				gl.uniform1i(motes.at("uMirror"), pass);
				gl.drawArrays(gl.POINTS, 0, MOTES);
			}
			swarm.use();
			shared(swarm);
			gl.uniform1f(swarm.at("uPixel"), pixel);
			gl.uniform1f(swarm.at("uStir"), pointer.auto ? 0 : 1);
			gl.uniform3f(swarm.at("uAnchor"), ...stance.anchor);
			// The lettering stands behind the cube, which hides it on the way in.
			gl.uniform1f(swarm.at("uShow"), dive < -0.012 ? stance.show : 0);
			gl.uniform4f(swarm.at("uPointer"), ...cursor, pointer.vx, pointer.vy);
			gl.bindVertexArray(stars.array);
			gl.drawArrays(gl.POINTS, 0, stars.count);
			gl.disable(gl.BLEND);
			gl.bindVertexArray(null);
			if (count === 1) report("cube");
		},
		destroy() {
			turning.destroy();
			ground.destroy();
			worlds?.dispose();
		},
	};
}

export { createBaseScene, packLights };
