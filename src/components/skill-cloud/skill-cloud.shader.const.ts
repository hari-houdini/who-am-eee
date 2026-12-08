import { EYE, FIT } from "./skill-cloud.shape.animation";

/**
 * Each mote turned and projected exactly as the icons are. Light runs along
 * whatever line it lies on, and while the cloud is being gathered the motes
 * spiral in from far out.
 */
const MOTE_VERT = /* glsl */ `
attribute vec3 aPosition;
attribute vec2 aTrait;
uniform mat3 uTurn;
uniform float uTime;
uniform float uBuild;
uniform float uPixel;
varying float vLight;
varying float vPulse;
void main() {
	float away = 1.0 - uBuild;
	float swirl = away * (2.5 + aTrait.x * 3.0);
	vec3 p = aPosition * (1.0 + away * away * (0.6 + aTrait.y * 0.5));
	p.xz = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * p.xz;
	p = uTurn * p;
	float near = ${EYE.toFixed(3)} / (${EYE.toFixed(3)} - p.z);
	vPulse = pow(max(sin((aTrait.x * 2.0 - uTime * 0.28) * 6.2831853), 0.0), 14.0);
	vLight = mix(0.34, 1.0, clamp((p.z + 1.0) * 0.5, 0.0, 1.0)) * uBuild;
	gl_Position = vec4(p.xy * near * ${FIT.toFixed(3)}, 0.0, 1.0);
	gl_PointSize = aTrait.y * uPixel * near * (1.0 + vPulse * 1.4);
}
`;

/** A soft point of light, white hot where the pulse is passing. */
const MOTE_FRAG = /* glsl */ `
precision mediump float;
uniform vec3 uTint;
varying float vLight;
varying float vPulse;
void main() {
	vec2 at = gl_PointCoord * 2.0 - 1.0;
	float d = dot(at, at);
	float glow = exp(-d * 4.0) * (1.0 - smoothstep(0.8, 1.0, d));
	vec3 col = mix(uTint, vec3(1.0), clamp(vPulse * 0.8 + glow * glow * 0.35, 0.0, 1.0));
	float a = glow * clamp(vLight + vPulse * 0.7, 0.0, 1.0);
	gl_FragColor = vec4(col * a, a * 0.8);
}
`;

/** A hair of light, brighter where the pulse is passing. */
const LINE_FRAG = /* glsl */ `
precision mediump float;
uniform vec3 uTint;
uniform vec3 uBounce;
varying float vLight;
varying float vPulse;
void main() {
	vec3 col = mix(uTint, uBounce, smoothstep(0.55, 0.9, vLight) * 0.2);
	col = mix(col, vec3(1.0), clamp(vPulse, 0.0, 1.0));
	float a = clamp(vLight * 0.8 + vPulse * 0.8, 0.0, 1.0);
	gl_FragColor = vec4(col * a, a);
}
`;

export { LINE_FRAG, MOTE_FRAG, MOTE_VERT };
