/**
 * The painting of each phase: land at night under the far slit. `uPhase` picks
 * it: 0 signal's ripples, 1 the ledger's terraces, 2 two ridges meeting, 3
 * towers going up. Painted once, to a still.
 *
 * The horizon sits high enough for the land to clear the words at the foot.
 */
const JOURNEY_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform int uPhase;
uniform vec3 uTint;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
	float v = 0.0, a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * noise(p);
		p = mat2(1.6, 1.2, -1.2, 1.6) * p;
		a *= 0.5;
	}
	return v;
}
vec2 frame() {
	return vec2(vUv.x - 0.5, (vUv.y - 0.62) * 1.4);
}
vec3 aim(vec3 from, vec3 at, float lens) {
	vec3 f = normalize(at - from);
	vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f));
	vec2 p = frame();
	return normalize(f * lens + r * p.x + cross(f, r) * p.y);
}
void finish(vec3 col) {
	col = max(col, 0.0);
	col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
	col = pow(col, vec3(0.4545));
	col *= mix(0.22, 1.0, smoothstep(0.02, 0.46, vUv.y));
	vec2 v = vUv - 0.5;
	col *= 1.0 - 0.45 * dot(v, v);
	col += (hash(vUv * 913.0) - 0.5) / 70.0;
	gl_FragColor = vec4(col, 1.0);
}

float height(vec2 p) {
	if (uPhase == 0) {
		float a = length(p - vec2(-0.9, 0.4));
		float b = length(p - vec2(0.9, 0.9));
		return 0.14 * (sin(a * 9.0) * exp(-a * 0.35) + sin(b * 9.0) * exp(-b * 0.35)) + 0.2;
	}
	if (uPhase == 1) {
		vec2 cell = floor(p / 0.42);
		vec2 in_ = abs(fract(p / 0.42) - 0.5);
		float step_ = floor(hash(cell) * 5.0) * 0.13 * exp(-pow((p.x) / 1.7, 2.0));
		return step_ * smoothstep(0.47, 0.43, max(in_.x, in_.y));
	}
	if (uPhase == 2) {
		vec2 q = p - vec2(0.0, 0.8);
		float a = exp(-abs(dot(q, vec2(0.707, 0.707))) * 3.4);
		float b = exp(-abs(dot(q, vec2(0.707, -0.707))) * 3.4);
		return (a + b) * 0.55 * (0.35 + 1.1 * fbm(p * 2.4)) * exp(-dot(q, q) * 0.12);
	}
	vec2 cell = floor(p / 0.34);
	vec2 in_ = abs(fract(p / 0.34) - 0.5);
	float r = length((cell + 0.5) * 0.34 - vec2(0.0, 0.8));
	float tall = max(2.3 - r * 1.25, 0.0) * (0.3 + 0.7 * hash(cell));
	return tall * step(max(in_.x, in_.y), 0.34);
}
vec3 sky(vec3 d) {
	float up = max(d.y, 0.0);
	vec3 col = mix(vec3(0.03, 0.07, 0.2), vec3(0.002, 0.003, 0.012), smoothstep(0.0, 0.35, up));
	col += uTint * exp(-up * 14.0) * 0.4;
	col += uTint * pow(fbm(d.xy * vec2(3.0, 7.0)), 3.0) * exp(-up * 4.0) * 0.8;
	col += vec3(0.75, 0.92, 1.0) * (exp(-abs(d.x) * 150.0) * 2.5 + exp(-abs(d.x) * 12.0) * 0.2) * exp(-up * 3.5);
	col += vec3(0.8) * step(0.997, hash(floor(d.xy * 260.0))) * smoothstep(0.02, 0.2, up);
	return col;
}
void main() {
	vec3 ro = vec3(0.0, 1.75, -4.4);
	vec3 rd = aim(ro, vec3(0.0, 1.35, 0.6), 1.45);
	float t = 1.0;
	float hitAt = -1.0;
	for (int i = 0; i < 360; i++) {
		vec3 p = ro + rd * t;
		float gap = p.y - height(p.xz);
		if (gap < 0.003) { hitAt = t; break; }
		t += clamp(gap * 0.3, 0.008, 0.2);
		if (t > 16.0 || (p.y > 1.8 && rd.y > 0.0)) break;
	}
	vec3 col = sky(rd);
	if (hitAt > 0.0) {
		vec3 p = ro + rd * hitAt;
		float h = height(p.xz);
		float e = 0.012;
		vec3 n = normalize(vec3(h - height(p.xz + vec2(e, 0.0)), e, h - height(p.xz + vec2(0.0, e))));
		vec3 sun = normalize(vec3(0.0, 0.22, 1.0));
		float facing = clamp(dot(-rd, n), 0.0, 1.0);
		vec3 up = reflect(rd, n);
		float gloss = uPhase == 3 && h > 0.05 ? 0.3 : 1.0;
		col = vec3(0.004, 0.007, 0.018);
		col += sky(vec3(up.x, abs(up.y), up.z)) * (0.12 + 0.88 * pow(1.0 - facing, 3.0)) * gloss;
		col += vec3(0.6, 0.85, 1.0) * pow(max(dot(up, sun), 0.0), 40.0) * 2.5 * gloss;
		col += uTint * pow(max(dot(n, normalize(vec3(-0.8, 0.4, -0.2))), 0.0), 3.0) * 0.3;
		float contour = smoothstep(0.09, 0.0, abs(fract(h * 7.0 + 0.5) - 0.5));
		if (uPhase != 3) col += uTint * contour * (uPhase == 0 ? 0.4 : 0.7) * smoothstep(0.02, 0.3, h);
		if (uPhase == 3 && n.y < 0.5) {
			col += mix(uTint, vec3(1.0), 0.3) * step(0.72, hash(floor(vec2(p.x + p.z, p.y) * 18.0))) * 1.4;
			col += uTint * 0.12 * smoothstep(0.5, 0.0, p.y);
		}
		col = mix(col, sky(vec3(rd.x, 0.01, rd.z)), 1.0 - exp(-pow(hitAt * 0.085, 2.5)));
	}
	finish(col);
}
`;

/** Colour of each phase, matching its card's accent: pink, acid, violet, cyan. */
const PHASE_TINTS = [
	[1.0, 0.2, 0.55],
	[0.5, 1.0, 0.3],
	[0.55, 0.3, 1.0],
	[0.1, 0.85, 1.0],
] as const;

export { JOURNEY_FRAG, PHASE_TINTS };
