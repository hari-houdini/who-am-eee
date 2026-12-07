import { FACE_TILT, LENS } from "./base.const";

/**
 * The constellation: particles strung along the strokes of the words, with a
 * star at each corner. Light runs along the lines, and the cursor scatters them.
 * `aHome.xyz` is measured from `uAnchor`; `aHome.w` is how far along the strokes
 * a particle is, or -1 for a star.
 */
const SWARM_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aHome;
uniform float uTime, uPitch, uYaw, uHalf, uLift, uAspect, uFit, uPixel, uStir;
uniform vec4 uPointer;
uniform vec3 uAnchor;
uniform float uShow, uShift, uDist, uRise;
uniform highp int uPale;
out vec3 vColor;
out float vStar;

float rand(float n) { return fract(sin(n * 91.345) * 47453.5453); }

/* From what the walking camera sees into the world, and back. */
vec3 walk(vec3 v) {
	float c = cos(uYaw), s = sin(uYaw);
	return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
}
vec3 unwalk(vec3 v) {
	float c = cos(uYaw), s = sin(uYaw);
	return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
}

vec3 toLocal(vec3 v) {
	float c = cos(${FACE_TILT.toFixed(4)}), s = sin(${FACE_TILT.toFixed(4)});
	return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
}

bool blocked(vec3 a, vec3 b) {
	vec3 o = toLocal(a - vec3(0.0, uLift, 0.0)), d = toLocal(b - a);
	vec3 m = 1.0 / d, n = m * o, k = abs(m) * uHalf;
	vec3 lo = -n - k, hi = -n + k;
	float enter = max(max(lo.x, lo.y), lo.z), leave = min(min(hi.x, hi.y), hi.z);
	return enter < leave && enter < 0.999 && leave > 0.001;
}

void main() {
	float i = float(gl_VertexID);
	float a = rand(i), b = rand(i + 0.17);
	float cp = cos(uPitch), sp = sin(uPitch);
	vec3 eye = walk(vec3(0.0, sp * uDist + uRise, cp * uDist));
	bool star = aHome.w < 0.0;
	vec3 p = uAnchor + aHome.xyz;
	p += vec3(sin(uTime * 0.5 + a * 6.283), cos(uTime * 0.4 + b * 6.283), 0.0) * 0.0022;

	float lit, size;
	if (star) {
		lit = 0.7 + 0.3 * sin(uTime * (1.5 + a * 2.0) + b * 6.283);
		size = (5.5 + a * 3.0) * lit;
	} else {
		/* A comet of light running the strokes. */
		float comet = fract(aHome.w * 3.0 - uTime * 0.22);
		lit = exp(-comet * 11.0);
		size = 1.25 + b * 0.75 + lit * 1.6;
	}

	vec3 seen = unwalk(p - vec3(0.0, uRise, 0.0));
	vec3 view = vec3(seen.x, cp * seen.y - sp * seen.z, sp * seen.y + cp * seen.z);
	float w = (uDist - view.z) / ${LENS.toFixed(2)};
	float stirred = 0.0;
	if (w > 0.1) {
		vec2 off = view.xy / w - uPointer.xy;
		stirred = exp(-dot(off, off) * 38.0) * uStir;
		vec2 push = normalize(off + 1e-4) * stirred * (0.07 + 0.16 * b) + uPointer.zw * stirred * 0.05;
		p += walk(vec3(push.x, cp * push.y, -sp * push.y) * w);
		seen = unwalk(p - vec3(0.0, uRise, 0.0));
		view = vec3(seen.x, cp * seen.y - sp * seen.z, sp * seen.y + cp * seen.z);
	}

	float depth = (uDist - view.z) / ${LENS.toFixed(2)};
	if (uShow <= 0.0 || blocked(eye, p) || depth < 0.15) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		gl_PointSize = 0.0;
		return;
	}
	gl_Position = vec4((view.x - uShift * depth) * uFit / uAspect, view.y * uFit, 0.0, depth);
	bool pale = uPale == 1;
	vStar = star ? 1.0 : 0.0;
	gl_PointSize = uPixel * size * (pale ? 1.3 : 1.0) / depth;
	vec3 gold = vec3(1.0, 0.72, 0.32), ice = vec3(0.86, 0.95, 1.0), cyan = vec3(0.1, 0.85, 1.0);
	if (pale) {
		vColor = mix(vec3(0.02, 0.015, 0.05), vec3(0.36, 0.18, 0.01), clamp((star ? 1.0 : a * 0.4) + stirred + lit * 0.4, 0.0, 1.0));
	} else {
		vec3 tone = star ? gold : mix(mix(vec3(0.55, 0.75, 0.95), ice, b), gold, lit);
		vColor = mix(tone, cyan, clamp(stirred * 1.5, 0.0, 1.0)) * (star ? 1.0 : 0.7 + lit * 0.45);
	}
}`;

/** Round sprite, or a four-pointed star: light on dark, solid ink on pale. */
const SWARM_FS = `#version 300 es
precision mediump float;
uniform highp int uPale;
in vec3 vColor;
uniform highp float uShow;
in float vStar;
out vec4 color;
void main() {
	vec2 q = (gl_PointCoord - 0.5) * 2.0;
	float d = length(q);
	float soft = 1.0 - smoothstep(uPale == 1 ? 0.6 : 0.3, 1.0, d);
	if (vStar > 0.5) {
		float rays = exp(-abs(q.x * q.y) * 38.0) * (1.0 - smoothstep(0.35, 1.0, d));
		soft = max(rays, 1.0 - smoothstep(0.1, 0.34, d));
	}
	color = uPale == 1 ? vec4(vColor, soft * uShow) : vec4(vColor * soft * uShow, 1.0);
}`;

export { SWARM_FS, SWARM_VS };
