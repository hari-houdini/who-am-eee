import { RUN_FAR, RUN_NEAR, RUN_SPAN } from "../../shared/const/speed.const";
import { NOISE_GLSL } from "./space-stage.shader.const";
import { TRACK_GLSL } from "./space-stage.track.shader.const";

/**
 * Lays a point on the road, then adds the cursor's pull: nothing near the
 * camera, a long lean far off.
 */
const BEND_GLSL = /* glsl */ `
uniform vec2 uSteer;
${TRACK_GLSL}
vec3 bend(vec3 p, float travel) {
	float k = clamp(-p.z / ${RUN_SPAN.toFixed(1)}, 0.0, 1.0);
	vec2 off = trackOffset(p.z, travel) + uSteer * k * k * vec2(40.0, 18.0);
	p.xy += off;
	return p;
}
`;

/**
 * Builds the vertex shader of a family of light streaks: camera-facing ribbons
 * that run down the road, never thinner than a pixel.
 *
 * @param path - GLSL defining `vec3 path(float z, vec4 shape, float s)`, the
 * place of a streak at depth `z` on a straight road, where `s` runs from head
 * (0) to tail (1). The road's bends are added afterwards.
 * @param straight - Leaves the bends out, for a run with something dead ahead.
 * @returns Vertex shader source.
 */
function streakVertex(path: string, straight = false): string {
	return /* glsl */ `
uniform float uTime;
uniform float uTravel;
uniform float uBoost;
uniform float uPixel;
uniform float uStretch;
attribute vec4 aShape;
attribute vec3 aStyle;
attribute vec3 aColor;
varying vec3 vColor;
varying float vAlong;
varying float vAcross;
varying float vFade;
${BEND_GLSL}
${path}
vec3 place(float head, float len, float s) {
	vec3 at = path(head - aStyle.z * len * s, aShape, s);
	return ${straight ? "at" : "bend(at, uTravel)"};
}
void main() {
	float s = position.x;
	float m = mod(aShape.z * ${RUN_SPAN.toFixed(1)} + uTravel * aShape.w, ${RUN_SPAN.toFixed(1)});
	float head = aStyle.z > 0.0 ? ${RUN_FAR.toFixed(1)} + m : ${RUN_NEAR.toFixed(1)} - m;
	float len = aStyle.x * (1.0 + uBoost * uStretch);
	vec3 p = place(head, len, s);
	vec3 q = place(head, len, s + 0.02);
	vec4 wp = modelMatrix * vec4(p, 1.0);
	vec3 toEye = cameraPosition - wp.xyz;
	float dist = length(toEye);
	vec3 side = normalize(cross(q - p, toEye) + vec3(1e-5, 0.0, 0.0));
	float w = aStyle.y * (1.0 - s * 0.55);
	float wide = max(w, dist * uPixel * 0.8);
	wp.xyz += side * position.y * wide * 3.2;
	float z = head - aStyle.z * len * s;
	vFade = smoothstep(${RUN_FAR.toFixed(1)}, ${(RUN_FAR + 70).toFixed(1)}, z)
		* (1.0 - smoothstep(${(RUN_NEAR - 9).toFixed(1)}, ${RUN_NEAR.toFixed(1)}, z))
		* (w / wide) * exp(-dist * 0.0055);
	vColor = aColor * (1.0 + uBoost * 0.35);
	vAlong = s;
	vAcross = position.y;
	gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
}

/** Streak fragment shader: a white-hot core, a coloured halo and a fading tail. */
const STREAK_FRAG = /* glsl */ `
precision highp float;
varying vec3 vColor;
varying float vAlong;
varying float vAcross;
varying float vFade;
void main() {
	float x = abs(vAcross);
	float core = exp(-x * x * 42.0);
	float halo = exp(-x * 4.6) * (1.0 - x) * 0.22;
	float tail = pow(max(1.0 - vAlong, 0.0), 1.5) * smoothstep(0.0, 0.025, vAlong);
	float head = exp(-vAlong * 22.0) * smoothstep(0.0, 0.006, vAlong);
	vec3 col = vColor * (core + halo) * (tail + head * 1.6);
	col += vec3(core * head * 0.7) * max(vColor.r, max(vColor.g, vColor.b)) * 0.4;
	gl_FragColor = vec4(col * vFade, 1.0);
}
`;

/** A straight lane: `sh.x` across, `sh.y` up. The road does the bending. */
const LANE_PATH = /* glsl */ `
vec3 path(float z, vec4 sh, float s) {
	return vec3(sh.x, sh.y, z);
}
`;

/**
 * One cloud of gas, painted once into a texture: warped noise with bright
 * folds and dark lanes, faded to nothing at the rim.
 */
const PUFF_FRAG = /* glsl */ `
precision highp float;
uniform float uSeed;
varying vec2 vUv;
${NOISE_GLSL}
void main() {
	vec2 p = (vUv - 0.5) * 2.0;
	vec3 q = vec3(p * 2.2, uSeed);
	vec2 warp = vec2(fbm(q + 3.1), fbm(q + 8.7)) - 0.5;
	vec3 w = q + vec3(warp * 2.6, 0.0);
	float body = smoothstep(0.34, 0.8, fbm(w));
	float fold = pow(1.0 - abs(fbm(w * 2.4) - 0.5) * 2.0, 6.0);
	float lane = smoothstep(0.45, 0.65, fbm(w * 1.7 + 11.0));
	float rim = smoothstep(1.0, 0.15, length(p + warp * 0.7));
	float v = (body * 0.75 + fold * body * 1.3) * (1.0 - lane * 0.7) * rim;
	gl_FragColor = vec4(vec3(v), 1.0);
}
`;

export { LANE_PATH, PUFF_FRAG, STREAK_FRAG, streakVertex };
