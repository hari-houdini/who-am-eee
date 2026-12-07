import { CANS, NOTES } from "../const/wall.const";
import type { NameLine, Spot, WallLayout, WallView } from "../types/wall.types";
import { createRandom } from "./math.utils";
import {
	bindTexture,
	createProgram,
	FULLSCREEN_VS,
	NOISE_GLSL,
	uploadCanvas,
} from "./webgl.utils";

/** Concrete lit by a moving UV lamp, with name, spray and secret layers. */
const WALL_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 color;
uniform sampler2D uPaint, uSecret, uSpray;
uniform vec2 uLamp;
uniform float uAspect, uTime, uFlood;
uniform vec3 uShadow;
${NOISE_GLSL}
float height(vec2 p) {
	float h = fbm(p * 5.0) * 0.7 + fbm(p * 23.0) * 0.22;
	h -= smoothstep(0.035, 0.0, abs(fbm(p * 2.3 + 11.0) - 0.5)) * 0.12;
	vec2 slab = abs(fract(p * vec2(0.72, 1.15) + vec2(0.31, 0.17)) - 0.5);
	h -= smoothstep(0.494, 0.5, max(slab.x, slab.y)) * 0.18;
	return h;
}
void main() {
	vec2 p = vec2(vUv.x * uAspect, vUv.y);
	vec2 lamp = vec2(uLamp.x * uAspect, uLamp.y);
	float e = 0.0016;
	float h = height(p);
	vec3 normal = normalize(vec3(h - height(p + vec2(e, 0)), h - height(p + vec2(0, e)), e * 5.5));
	vec3 toLamp = vec3(lamp - p, 0.24);
	float dist = length(toLamp.xy);
	float diffuse = max(dot(normal, normalize(toLamp)), 0.0);
	float reach = exp(-dist * dist * 11.0);
	float key = max(dot(normal, normalize(vec3(-0.4, 0.7, 0.6))), 0.0);

	vec3 concrete = vec3(0.12, 0.1, 0.17) * (0.55 + h * 0.75) * (0.35 + key * 0.8);
	concrete += vec3(0.28, 0.1, 0.75) * diffuse * reach * 0.75;
	concrete += vec3(0.28, 0.1, 0.75) * uFlood * 0.3;
	concrete += vec3(0.5, 0.0, 0.18) * smoothstep(1.1, 0.0, length(p - vec2(uAspect, 0.0))) * 0.22;

	vec2 rough = (vec2(noise(p * 90.0), noise(p * 90.0 + 7.0)) - 0.5) * 0.004;
	vec4 paint = texture(uPaint, vUv + rough);
	vec4 spray = texture(uSpray, vUv + rough);
	vec4 secret = texture(uSecret, vUv + rough);
	float wear = 0.72 + 0.38 * noise(p * 140.0);

	vec3 result = mix(concrete, paint.rgb * (0.38 + key * 0.5 + reach * diffuse * 0.5), paint.a * wear);
	result = mix(result, spray.rgb * (0.55 + key * 0.35 + reach * 0.6), spray.a * wear);
	float glow = max(smoothstep(0.42, 0.05, dist), uFlood) * (0.92 + 0.08 * sin(uTime * 31.0));
	result += secret.rgb * secret.a * glow * wear * 1.35;
	for (int i = 0; i < 8; i++) {
		float a = float(i) * 0.785;
		vec4 halo = texture(uSecret, vUv + vec2(cos(a) / uAspect, sin(a)) * 0.008);
		result += halo.rgb * halo.a * glow * 0.06;
	}
	result += vec3(0.45, 0.2, 1.0) * exp(-dist * dist * 900.0) * 0.5;
	if (uShadow.z > 0.0) {
		float far = length(p - vec2(uShadow.x * uAspect, uShadow.y));
		result *= 1.0 - 0.62 * (1.0 - smoothstep(uShadow.z * 0.4, uShadow.z * 1.5, far));
	}
	result *= 1.0 - 0.5 * pow(length(vUv - 0.5) * 1.3, 3.0);
	result += (hash(gl_FragCoord.xy + fract(uTime) * 33.0) - 0.5) * 0.04;
	color = vec4(result, 1.0);
}`;

/** Paint running down the wall. */
type Drip = {
	x: number;
	y: number;
	left: number;
	color: string;
	width: number;
};

/**
 * Converts a world-space point to the wall's uv space.
 *
 * @param x - World x; half-width equals the aspect.
 * @param y - World y; half-height is 1.
 * @param aspect - Canvas width over height.
 * @returns u and v, both 0 to 1 on screen, v up.
 */
function wallUv(x: number, y: number, aspect: number): [number, number] {
	return [x / aspect / 2 + 0.5, y / 2 + 0.5];
}

/**
 * @returns A transparent canvas of the given size and its 2D context.
 * @throws Error when 2D canvas is unavailable.
 */
function createLayer(
	width: number,
	height: number,
): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) throw new Error("2D canvas unavailable");
	return { canvas, context };
}

/**
 * Paints the permanent layer: the name as graffiti with drips.
 *
 * @param width - Canvas width.
 * @param height - Canvas height.
 * @param lines - Lines of the name; colours alternate from the first.
 * @returns The painted canvas.
 */
function paintName(
	width: number,
	height: number,
	lines: readonly NameLine[],
): HTMLCanvasElement {
	const { canvas, context } = createLayer(width, height);
	context.textAlign = "center";
	context.lineJoin = "round";
	const random = createRandom(13);
	// Very wide and upright walls need a lower cap, or stacked lines collide.
	const shape = width / height;
	const tallest = height * (shape < 0.85 ? 0.2 : shape > 1.9 ? 0.27 : 0.34);
	for (const [index, line] of lines.entries()) {
		context.font = '100px "Sedgwick Ave Display"';
		const size = Math.min(
			(100 * width * line.width) / context.measureText(line.text).width,
			tallest,
		);
		context.font = `${size}px "Sedgwick Ave Display"`;
		const x = width * line.x;
		const y = height * line.y;
		context.fillStyle = index ? "#2be8ff" : "#ff2e9a";
		context.fillText(line.text, x + size * 0.035, y + size * 0.035);
		context.strokeStyle = "#120a22";
		context.lineWidth = size * 0.05;
		context.strokeText(line.text, x, y);
		context.fillStyle = index ? "#ff2e9a" : "#fdeee0";
		context.fillText(line.text, x, y);
		const span = context.measureText(line.text).width;
		for (let i = 0; i < 9; i++) {
			const dx = x + (random() - 0.5) * span * 0.9;
			const length = size * (0.08 + random() * 0.32);
			const radius = size * (0.006 + random() * 0.008);
			context.fillRect(dx - radius / 2, y - size * 0.05, radius, length);
			context.beginPath();
			context.arc(dx, y - size * 0.05 + length, radius, 0, Math.PI * 2);
			context.fill();
		}
	}
	return canvas;
}

/**
 * Paints the hidden layer: notes and doodled marks in fluorescent paint.
 *
 * @param width - Canvas width.
 * @param height - Canvas height.
 * @param spots - One position per entry of the shared notes.
 * @returns The painted canvas.
 */
function paintSecrets(
	width: number,
	height: number,
	spots: readonly Spot[],
): HTMLCanvasElement {
	const { canvas, context } = createLayer(width, height);
	const portrait = width / height < 0.85;
	const unit = Math.min(width, height) * (portrait ? 1.2 : 1);
	context.textAlign = "center";
	context.lineCap = "round";
	for (const [i, note] of NOTES.entries()) {
		const [x, y] = spots[i] ?? [0.5, 0.2];
		context.save();
		context.translate(width * x, height * y);
		context.rotate(note.tilt);
		context.font = `${unit * note.size}px "Sedgwick Ave Display"`;
		context.fillStyle = note.color;
		context.strokeStyle = note.color;
		context.fillText(note.text, 0, 0);
		const span = context.measureText(note.text).width;
		context.lineWidth = unit * 0.005;
		context.beginPath();
		context.moveTo(-span / 2, unit * 0.018);
		context.quadraticCurveTo(0, unit * 0.034, span / 2, unit * 0.012);
		context.stroke();
		context.restore();
	}
	const random = createRandom(29);
	for (let i = 0; i < 26; i++) {
		const x = random() * width;
		const y = random() * height;
		const r = unit * (0.012 + random() * 0.026);
		context.strokeStyle = CANS[i % CANS.length] ?? CANS[0];
		context.lineWidth = unit * 0.004;
		context.beginPath();
		if (i % 3 === 0) {
			for (let k = 0; k <= 5; k++) {
				const a = (k * 4 * Math.PI) / 5;
				context.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
			}
		} else if (i % 3 === 1) {
			context.moveTo(x - r, y - r);
			context.lineTo(x + r, y + r);
			context.moveTo(x + r, y - r);
			context.lineTo(x - r, y + r);
		} else {
			for (let a = 0; a < Math.PI * 6; a += 0.3) {
				const s = (a / (Math.PI * 6)) * r;
				context.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
			}
		}
		context.stroke();
	}
	return canvas;
}

/**
 * A concrete wall with a painted name, hidden notes and a layer of fresh
 * paint that can be splattered.
 *
 * @param gl - Context.
 * @returns `resize`, `splat`, `update` and `draw`.
 */
function createWall(gl: WebGL2RenderingContext) {
	const program = createProgram(gl, FULLSCREEN_VS, WALL_FS);
	const sprayCanvas = document.createElement("canvas");
	const context = sprayCanvas.getContext("2d");
	let paint: WebGLTexture | undefined;
	let secret: WebGLTexture | undefined;
	let sprayTexture: WebGLTexture | undefined;
	let aspect = 1;
	let dirty = true;
	let drips: Drip[] = [];

	const addDrip = (drip: Drip): void => {
		if (drips.length < 40) drips.push(drip);
	};

	return {
		/** Repaints for a new size. Fresh paint is lost. */
		resize(width: number, height: number, layout: WallLayout): void {
			aspect = width / height;
			paint = uploadCanvas(gl, paintName(width, height, layout.lines), paint);
			secret = uploadCanvas(
				gl,
				paintSecrets(width, height, layout.spots),
				secret,
			);
			sprayCanvas.width = Math.max(1, Math.round(width / 2));
			sprayCanvas.height = Math.max(1, Math.round(height / 2));
			drips = [];
			dirty = true;
		},
		/**
		 * A paint explosion.
		 *
		 * @param radius - Fraction of the wall height.
		 * @param hollow - Leaves the middle bare, as a ring of paint.
		 */
		splat(
			u: number,
			v: number,
			color: string,
			radius: number,
			hollow = false,
		): void {
			if (!context) return;
			const x = u * sprayCanvas.width;
			const y = (1 - v) * sprayCanvas.height;
			const r = radius * sprayCanvas.height;
			context.fillStyle = color;
			context.strokeStyle = color;
			context.lineCap = "round";
			context.globalAlpha = 0.9;
			if (!hollow) {
				context.beginPath();
				for (let i = 0; i <= 44; i++) {
					const a = (i / 44) * Math.PI * 2;
					const spike = Math.random() < 0.16 ? 1.3 : 0.6 + Math.random() * 0.3;
					context.lineTo(
						x + Math.cos(a) * r * spike,
						y + Math.sin(a) * r * spike,
					);
				}
				context.fill();
			}
			for (let i = 0; i < 130; i++) {
				const a = Math.random() * Math.PI * 2;
				const d = r * (0.85 + Math.random() ** 2 * 1.2);
				context.beginPath();
				context.arc(
					x + Math.cos(a) * d,
					y + Math.sin(a) * d,
					r * 0.07 * Math.random() * Math.max(0.2, 2.1 - d / r),
					0,
					Math.PI * 2,
				);
				context.fill();
			}
			for (let i = 0; i < 16; i++) {
				const a = Math.random() * Math.PI * 2;
				const from = r * (hollow ? 0.95 : 0.5);
				const to = r * (1.15 + Math.random() * 0.65);
				context.lineWidth = r * (0.02 + Math.random() * 0.045);
				context.beginPath();
				context.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from);
				context.lineTo(x + Math.cos(a) * to, y + Math.sin(a) * to);
				context.stroke();
				context.beginPath();
				context.arc(
					x + Math.cos(a) * to,
					y + Math.sin(a) * to,
					context.lineWidth * 0.9,
					0,
					Math.PI * 2,
				);
				context.fill();
			}
			context.globalAlpha = 1;
			for (let i = 0; i < 4; i++) {
				const dx = (Math.random() - 0.5) * r * 1.3;
				addDrip({
					x: x + dx,
					y: y + Math.sqrt(Math.max(0, r * r * 0.5 - dx * dx * 0.5)),
					left: r * (0.4 + Math.random() * 1.2),
					color,
					width: Math.max(2.8, r * 0.05),
				});
			}
			dirty = true;
		},
		/** Lets drips run. */
		update(dt: number): void {
			if (!context || drips.length === 0) return;
			for (const drip of drips) {
				const fall = Math.min(drip.left, dt * (10 + drip.left * 0.7));
				context.fillStyle = drip.color;
				context.beginPath();
				context.arc(drip.x, drip.y, drip.width * 0.57, 0, Math.PI * 2);
				context.fill();
				context.fillRect(drip.x - drip.width / 2, drip.y, drip.width, fall + 1);
				drip.y += fall;
				drip.left -= fall;
			}
			drips = drips.filter((drip) => drip.left > 0.5);
			dirty = true;
		},
		/** Draws to the canvas, replacing what was there. */
		draw(view: WallView): void {
			if (!paint || !secret) return;
			if (dirty) {
				sprayTexture = uploadCanvas(gl, sprayCanvas, sprayTexture);
				dirty = false;
			}
			if (!sprayTexture) return;
			gl.disable(gl.BLEND);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
			program.use();
			bindTexture(gl, program.at("uPaint"), 0, paint);
			bindTexture(gl, program.at("uSecret"), 1, secret);
			bindTexture(gl, program.at("uSpray"), 2, sprayTexture);
			gl.uniform2f(program.at("uLamp"), view.u, view.v);
			gl.uniform1f(program.at("uAspect"), aspect);
			gl.uniform1f(program.at("uTime"), view.time);
			gl.uniform1f(program.at("uFlood"), view.flood ?? 0);
			gl.uniform3f(program.at("uShadow"), ...(view.shadow ?? [0, 0, 0]));
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
}

export { createWall, paintName, paintSecrets, wallUv };
