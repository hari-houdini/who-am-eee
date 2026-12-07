import {
	bindTarget,
	bindTexture,
	createProgram,
	createTarget,
	FULLSCREEN_VS,
	type Target,
} from "./webgl.utils";

/** Copies a source into a smaller buffer with a wide tent filter. */
const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uTexel;
out vec4 color;
void main() {
	vec3 sum = texture(uSource, vUv).rgb * 4.0;
	for (int i = 0; i < 4; i++) {
		vec2 d = vec2(i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0) * uTexel * 1.5;
		sum += texture(uSource, vUv + d).rgb;
	}
	color = vec4(sum / 8.0, 1.0);
}`;

/** Fades the previous frame to leave light trails. */
const FADE_FS = `#version 300 es
precision highp float;
uniform float uKeep;
out vec4 color;
void main() { color = vec4(0.0, 0.0, 0.0, uKeep); }`;

/** The scene and its glow alone, for screening over a wall. */
const OVERLAY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene, uNear, uFar;
uniform float uGlow;
out vec4 color;
void main() {
	vec3 glow = texture(uNear, vUv).rgb * 0.7 + texture(uFar, vUv).rgb;
	color = vec4(1.0 - exp(-(texture(uScene, vUv).rgb + glow * uGlow) * 1.25), 1.0);
}`;

/**
 * Glow and trails for particles drawn over a wall.
 *
 * @param gl - Context.
 * @param strength - Bloom strength.
 * @returns `resize`, `begin` to start drawing and `endOver` to screen the
 * result over what is on the canvas.
 */
function createPost(gl: WebGL2RenderingContext, strength: number) {
	const blur = createProgram(gl, FULLSCREEN_VS, BLUR_FS);
	const fade = createProgram(gl, FULLSCREEN_VS, FADE_FS);
	const overlay = createProgram(gl, FULLSCREEN_VS, OVERLAY_FS);
	let targets: [Target, Target, Target] | null = null;

	const downsample = (from: Target, to: Target): void => {
		bindTarget(gl, to);
		blur.use();
		bindTexture(gl, blur.at("uSource"), 0, from.texture);
		gl.uniform2f(blur.at("uTexel"), 1 / from.width, 1 / from.height);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	/** Builds the glow buffers and leaves the canvas bound. */
	const bloom = ([scene, near, far]: [Target, Target, Target]): void => {
		gl.disable(gl.BLEND);
		downsample(scene, near);
		downsample(near, far);
		bindTarget(gl, null);
	};

	return {
		resize(width: number, height: number): void {
			const size = (divisor: number) =>
				createTarget(
					gl,
					Math.max(1, Math.round(width / divisor)),
					Math.max(1, Math.round(height / divisor)),
				);
			targets = [size(1), size(4), size(12)];
		},
		/**
		 * @param keep - Fraction of the last frame to keep; 0 clears.
		 */
		begin(keep: number): void {
			if (!targets) return;
			bindTarget(gl, targets[0]);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ZERO, gl.SRC_ALPHA);
			fade.use();
			gl.uniform1f(fade.at("uKeep"), keep);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.blendFunc(gl.ONE, gl.ONE);
		},
		endOver(): void {
			if (!targets) return;
			const [scene, near, far] = targets;
			bloom(targets);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
			overlay.use();
			bindTexture(gl, overlay.at("uScene"), 0, scene.texture);
			bindTexture(gl, overlay.at("uNear"), 1, near.texture);
			bindTexture(gl, overlay.at("uFar"), 2, far.texture);
			gl.uniform1f(overlay.at("uGlow"), strength);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.disable(gl.BLEND);
		},
	};
}

export { createPost };
