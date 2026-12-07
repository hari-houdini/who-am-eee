import { NOISE_GLSL } from "./space-stage.shader.const";

/** Fullscreen-triangle vertex shader for the bake (raw GLSL 3). */
const BAKE_VERT = /* glsl */ `
precision highp float;
in vec3 position;
in vec2 uv;
out vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4(position, 1.0);
}
`;

/**
 * Light-path bake. Each pixel follows one ray backwards from the camera
 * through the Schwarzschild bending of light (acceleration -1.5 h² p / r⁵ in
 * units of the horizon radius) and records where it crosses the disk plane,
 * twice at most, and how it ended. The disk is shaded later, every frame,
 * from this one-off result.
 *
 * Output A: first hit xz, second hit xz (0 when missed).
 * Output B: hit count, swallowed, escaped, path length spent near the
 * photon sphere.
 */
const BAKE_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uElev;
uniform float uRoll;
uniform float uSpan;
uniform float uOuter;
uniform float uDist;
in vec2 vUv;
layout(location = 0) out highp vec4 gA;
layout(location = 1) out highp vec4 gB;

const float ISCO = 3.0;
const int MAX_STEPS = 600;

vec3 accel(vec3 p, vec3 v) {
	float r2 = max(dot(p, p), 1e-4);
	vec3 L = cross(p, v);
	return -1.5 * dot(L, L) * p / (r2 * r2 * sqrt(r2));
}

void main() {
	vec2 s = vUv * 2.0 - 1.0;
	float aspect = uRes.x / uRes.y;
	vec2 scr = vec2(s.x, s.y / aspect) * uSpan;
	float cr = cos(uRoll);
	float sr = sin(uRoll);
	scr = vec2(scr.x * cr - scr.y * sr, scr.x * sr + scr.y * cr);

	vec3 pos = vec3(0.0, sin(uElev) * uDist, cos(uElev) * uDist);
	vec3 fwd = -normalize(pos);
	vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
	vec3 up = cross(right, fwd);
	vec3 vel = normalize(fwd + right * scr.x + up * scr.y);

	float escapeR = max(40.0, uDist + 12.0);
	vec2 h1 = vec2(0.0);
	vec2 h2 = vec2(0.0);
	float hits = 0.0;
	float swallowed = 0.0;
	float escaped = 0.0;
	float near = 0.0;

	for (int i = 0; i < MAX_STEPS; i++) {
		float r = length(pos);
		if (r < 1.004) { swallowed = 1.0; break; }
		if (r > escapeR && dot(pos, vel) > 0.0) { escaped = 1.0; break; }
		float stepSize = clamp((r - 1.0) * 0.035, 0.0045, 0.075 * max(1.0, r / 6.0));
		if (r < 1.62) near += stepSize;

		vec3 prevPos = pos;
		vec3 prevVel = vel;
		vel += accel(pos, vel) * (0.5 * stepSize);
		pos += vel * stepSize;
		vel += accel(pos, vel) * (0.5 * stepSize);
		vel = normalize(vel);

		if ((prevPos.y >= 0.0) != (pos.y >= 0.0)) {
			float t = clamp(prevPos.y / (prevPos.y - pos.y), 0.0, 1.0);
			vec3 hit = mix(prevPos, pos, t);
			float pr = length(hit.xz);
			if (pr >= ISCO && pr <= uOuter) {
				if (hits < 0.5) h1 = hit.xz; else h2 = hit.xz;
				hits += 1.0;
				if (hits > 1.5) { escaped = 1.0; break; }
			}
		}
		if (i == MAX_STEPS - 1) swallowed = 1.0;
	}
	gA = vec4(h1, h2);
	gB = vec4(hits, swallowed, escaped, near);
}
`;

/**
 * Per-frame disk shading from the baked light paths: streaked, sheared noise
 * in disk polar coordinates, a colour ramp from hot to cool, and Doppler
 * beaming that brightens the side turning towards the viewer.
 */
const HOLE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uTime;
uniform float uReveal;
uniform float uBright;
uniform float uDoppler;
uniform float uAng;
uniform float uRad;
uniform float uSwirl;
uniform float uSpeed;
uniform float uPhoton;
uniform float uOuter;
uniform vec3 uHot;
uniform vec3 uMid;
uniform vec3 uCool;
varying vec2 vUv;
${NOISE_GLSL}
const float ISCO = 3.0;
const float TAU = 6.2831853;
const float SHEAR = 10.0;

float streak(float az, float r) {
	float v = 0.0;
	float amp = 0.5;
	float tot = 0.0;
	float a = uAng;
	float rr = uRad;
	float off = 0.0;
	for (int i = 0; i < 3; i++) {
		v += amp * vnoise(vec3(cos(az) * a, sin(az) * a, r * rr + off));
		tot += amp;
		a *= 1.7;
		rr *= 1.9;
		off += 23.7;
		amp *= 0.55;
	}
	float n = vnoise(vec3(cos(az) * uAng * 0.9, sin(az) * uAng * 0.9, r * uRad * 1.3 + 41.0));
	float ridge = pow(1.0 - abs(n * 2.0 - 1.0), 2.0);
	return mix(v / tot, ridge, 0.45);
}

vec4 disk(vec2 p) {
	float r = length(p);
	if (r < ISCO || r > uOuter) return vec4(0.0);
	float az = atan(p.y, p.x);
	float omega = uSpeed * 0.55 / pow(r, 1.5);
	float omegaRef = uSpeed * 0.55 / pow(6.5, 1.5);
	float rigid = fract(uTime * omegaRef / TAU) * TAU;
	float base = az - rigid + uSwirl * log(r / ISCO);
	float cycle = uTime / SHEAR;
	float u0 = fract(cycle);
	float u1 = fract(cycle + 0.5);
	float w0 = 1.0 - abs(2.0 * u0 - 1.0);
	float w1 = 1.0 - w0;
	float f = w0 * streak(base - (omega - omegaRef) * (u0 - 0.5) * SHEAR, r)
		+ w1 * streak(base - (omega - omegaRef) * (u1 - 0.5) * SHEAR, r);

	float t = clamp((r - ISCO) / (uOuter - ISCO), 0.0, 1.0);
	float edge = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.45, 1.0, t));
	float inten = pow(ISCO / r, 2.0) * (0.18 + 1.7 * f) * edge;
	vec3 col = mix(uHot, uMid, smoothstep(0.0, 0.3, t));
	col = mix(col, uCool, smoothstep(0.25, 0.9, t));
	float beta = sqrt(0.5 / r) * uDoppler;
	float boost = pow(clamp(1.0 + beta * 1.3 * (p.x / r), 0.25, 3.0), 3.0);
	float alpha = clamp(0.3 + inten * 1.3, 0.0, 1.0) * edge;
	return vec4(col * inten * uBright * boost, alpha);
}

void main() {
	vec4 A = texture2D(uA, vUv);
	vec4 B = texture2D(uB, vUv);
	float hits = B.x;
	float swallowed = B.y;
	vec3 c = vec3(0.0);
	float a = 0.0;
	if (hits > 0.5) {
		vec4 d = disk(A.xy);
		c = d.rgb;
		a = d.a;
	}
	if (hits > 1.5) {
		vec4 d = disk(A.zw);
		c += (1.0 - a) * d.rgb * 0.9;
		a += (1.0 - a) * d.a * 0.9;
	}
	float outA = swallowed > 0.5 ? 1.0 : a;
	if (swallowed < 0.5) {
		float ring = pow(clamp(B.w / 5.0, 0.0, 1.0), 2.2) * uPhoton;
		c += uHot * ring;
		outA = max(outA, clamp(ring * 0.6, 0.0, 1.0));
	}
	vec2 e = min(vUv, 1.0 - vUv);
	float fade = smoothstep(0.0, 0.05, min(e.x, e.y * 2.0)) * uReveal;
	gl_FragColor = vec4(c, outA) * fade;
}
`;

export { BAKE_FRAG, BAKE_VERT, HOLE_FRAG };
