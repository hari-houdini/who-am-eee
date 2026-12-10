import { NOISE_GLSL } from "../../shared/utils/webgl.utils";

/**
 * What the fragment shader starts with: its inputs, the loading
 * screen's light, and the finish that lays light over the page's ink.
 *
 * @remarks `u_bloom` grows the object out of the loading screen's dot and
 * `u_leave` takes it away; both arrive already eased. Nothing may flicker: all
 * motion is driven by `u_time` at periods of several seconds, and no pattern is
 * fine or regular enough to shimmer.
 */
const HEADER = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_bloom;
uniform float u_leave;
uniform vec2 u_pointer;
uniform float u_lift;
out vec4 outColor;

const vec3 INK = vec3(0.031, 0.020, 0.059);
const vec3 CYAN = vec3(0.16, 0.75, 1.0);
const vec3 WASH = vec3(0.43, 0.24, 0.94);
const vec3 ROSE = vec3(0.90, 0.20, 0.67);
const vec3 GOLD = vec3(1.0, 0.67, 0.27);
const float PI = 3.14159265;
${NOISE_GLSL}

float dither(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

vec3 aces(vec3 x) {
	return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

/* The short side spans one unit; the object stands at the origin. */
vec2 screenUv() {
	return (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y) - vec2(0.0, u_lift);
}

mat3 rotY(float a) {
	float c = cos(a), s = sin(a);
	return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}

mat3 rotX(float a) {
	float c = cos(a), s = sin(a);
	return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c);
}

/* Near and far distances along a ray through a sphere; empty when missed. */
vec2 sphere(vec3 ro, vec3 rd, vec3 c, float r) {
	vec3 oc = ro - c;
	float b = dot(oc, rd);
	float h = b * b - dot(oc, oc) + r * r;
	if (h < 0.0) return vec2(1e9, -1e9);
	h = sqrt(h);
	return vec2(-b - h, -b + h);
}

void finish(vec3 light) {
	vec3 c = pow(aces(light), vec3(1.0 / 2.2));
	c = INK + c * (1.0 - INK);
	c += (dither(gl_FragCoord.xy) - 0.5) / 255.0;
	outColor = vec4(c, 1.0);
}
`;

/**
 * Umbra: a sphere of black velvet holding a light back, so only its corona
 * escapes, leaning toward the pointer. The words sit in its dark.
 */
const UMBRA = `
void main() {
	vec2 uv = screenUv();
	float grow = smoothstep(0.1, 1.0, u_bloom);
	float r = mix(0.02, 1.0, grow);
	float focal = 1.28;
	float dist = 4.0;
	float disc = r * focal / sqrt(dist * dist - r * r);
	vec2 lean = u_pointer * 0.22 + vec2(sin(u_time * 0.07), cos(u_time * 0.05)) * 0.16;
	float rho = length(uv) / disc;
	vec2 dir = uv / max(length(uv), 1e-4);
	float fade = u_bloom * (1.0 - u_leave) * (1.0 - u_leave);

	float side = clamp(1.0 + dot(dir, lean) * 2.2, 0.25, 2.2);
	float outside = max(rho - 1.0, 0.0);
	float streams = fbm(dir * 2.4 + dir.yx * vec2(1.0, -1.0) * (rho * 0.6 - u_time * 0.02) + 11.0);
	float streams2 = fbm(dir * 4.0 - vec2(3.0) + dir * (rho * 0.5 + u_time * 0.015));
	vec3 corona = mix(vec3(1.0, 0.93, 0.85), GOLD, smoothstep(0.0, 0.08, outside))
		* exp(-outside * 26.0) * 1.8 * side;
	vec3 tint = mix(CYAN, WASH, smoothstep(-1.0, 1.0, dot(dir, vec2(cos(u_time * 0.02), sin(u_time * 0.02)))));
	tint = mix(tint, ROSE, smoothstep(0.55, 0.9, streams2) * 0.6);
	corona += tint * exp(-outside * 3.2) * 0.38 * mix(0.45, 1.5, streams) * side;
	corona += tint * exp(-outside * 1.1) * 0.025;
	vec2 beadAt = vec2(cos(2.35), sin(2.35)) * disc * 1.015;
	vec2 toBead = uv - beadAt;
	corona += vec3(1.0, 0.9, 0.75) * exp(-dot(toBead, toBead) * 9000.0) * 1.6;

	vec3 ro = vec3(0.0, 0.0, -dist);
	vec3 rd = normalize(vec3(uv, focal));
	vec2 hit = sphere(ro, rd, vec3(0.0), r);
	vec3 velvet = vec3(0.0);
	if (hit.x < hit.y) {
		vec3 n = normalize(ro + rd * hit.x);
		float rim = pow(1.0 - max(dot(n, -rd), 0.0), 2.6);
		float toward = 0.5 + 0.5 * dot(n.xy, normalize(lean + 1e-4));
		float nap = 0.85 + 0.15 * noise(n.xy * 9.0 + n.z * 3.0);
		velvet = mix(WASH, GOLD, toward) * rim * 0.55 * toward * nap;
		velvet += CYAN * pow(rim, 4.0) * 0.25;
	}
	float aa = 1.5 / (min(u_res.x, u_res.y) * disc);
	float cover = smoothstep(1.0 + aa, 1.0 - aa, rho);
	finish(mix(corona, velvet, cover) * fade);
}
`;

/** Umbra's full fragment shader. */
const UMBRA_SHADER = HEADER + UMBRA;

export { UMBRA_SHADER };
