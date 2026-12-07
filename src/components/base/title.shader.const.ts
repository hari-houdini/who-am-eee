import { NOISE_GLSL } from "../../shared/utils/webgl.utils";
import { BASE, FACE_TILT, LENS } from "./base.const";
import { REACH } from "./title.field.animation";

/**
 * What both title passes share: the words as distances, the tilted plane they
 * lie on, the cube that stands in front of them and the circle of light that
 * follows the cursor.
 */
const COMMON = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 color;

uniform sampler2D uName, uRole;
uniform float uAspect, uTime, uLevel, uDraw, uFull;
uniform float uNameW, uRoleW, uAnchor;
uniform vec2 uLight, uTilt;
uniform vec4 uSight; /* yaw, pitch, distance, rise */
uniform vec2 uCube; /* lift, fit */

const float REACH = ${REACH.toFixed(3)};
${NOISE_GLSL}

vec2 field(sampler2D map, vec2 p) {
	vec2 uv = p / vec2(uAspect, 1.0) * 0.5 + 0.5;
	if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec2(REACH, 0.0);
	return texture(map, uv).rg;
}

/* Where the line of sight through a point of the screen crosses the name's
 * plane, set back from its face by the given depth. */
vec2 plane(vec2 screen, float depth) {
	float cx = cos(uTilt.x), sx = sin(uTilt.x), cy = cos(uTilt.y), sy = sin(uTilt.y);
	vec3 right = vec3(cy, 0.0, -sy);
	vec3 up = vec3(sy * sx, cx, cy * sx);
	vec3 out_ = cross(right, up);
	vec3 eye = vec3(0.0, 0.0, 3.2);
	vec3 ray = vec3(screen, 0.0) - eye;
	vec3 pivot = vec3(0.0, uAnchor, 0.0);
	float t = dot(pivot - out_ * depth - eye, out_) / dot(ray, out_);
	vec3 hit = eye + ray * t - pivot;
	return vec2(dot(hit, right), dot(hit, up) + uAnchor);
}

vec3 turned(vec3 v, float a) {
	float c = cos(a), s = sin(a);
	return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
}

/* Whether the cube is in front of this point, by the same camera as the room. */
bool hidden(vec2 screen) {
	vec3 v = normalize(vec3(screen / uCube.y, -${LENS.toFixed(2)}));
	float cp = cos(uSight.y), sp = sin(uSight.y);
	v = vec3(v.x, cp * v.y + sp * v.z, -sp * v.y + cp * v.z);
	vec3 from = turned(vec3(0.0, sp * uSight.z + uSight.w, cp * uSight.z), uSight.x);
	from = turned(from - vec3(0.0, uCube.x, 0.0), ${FACE_TILT.toFixed(2)});
	vec3 to = turned(turned(v, uSight.x), ${FACE_TILT.toFixed(2)});
	vec3 a = (-vec3(${BASE.half.toFixed(2)}) - from) / to;
	vec3 b = (vec3(${BASE.half.toFixed(2)}) - from) / to;
	vec3 near = min(a, b), far = max(a, b);
	float enter = max(max(near.x, near.y), near.z);
	return enter > 0.0 && enter < min(min(far.x, far.y), far.z);
}

/* A faint whole, and everything near the cursor. */
float lens(vec2 screen) {
	vec2 away = screen - uLight;
	away.x *= 0.72;
	float near = exp(-dot(away, away) * 4.5);
	return uLevel * mix(0.46 + 0.54 * near, 1.0, uFull);
}

/* The outline draws itself in from the left as the title wakes. */
float drawn(float along) {
	return smoothstep(0.0, 0.12, uDraw * 1.15 - along);
}

/* One quiet white. */
const vec3 WHITE = vec3(0.95, 0.96, 1.0);
`;

/** What glows, drawn small: the strokes the shafts of light are thrown from. */
const EMIT_FS = `${COMMON}
void main() {
	vec2 screen = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
	color = vec4(0.0);
	if (hidden(screen)) return;
	float level = lens(screen);
	vec2 name = field(uName, plane(screen, 0.0));
	vec2 role = field(uRole, screen);
	float lit = exp(-abs(name.x - uNameW) * 190.0) * drawn(name.y);
	float small = exp(-abs(role.x - uRoleW) * 330.0) * drawn(role.y) * 0.16;
	color.rgb = WHITE * (lit + small) * level * level * 1.6;
}`;

/**
 * The flare: from each point a walk toward the light, gathering what glows on
 * the way, so that shafts fall away from the letters on the far side of it.
 */
const RAYS_FS = `${COMMON}
uniform sampler2D uEmit;
const int STEPS = 44;

void main() {
	vec2 screen = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
	vec2 source = uLight / vec2(uAspect, 1.0) * 0.5 + 0.5;
	vec2 stride = (source - vUv) * (0.62 / float(STEPS));
	float jitter = hash(gl_FragCoord.xy + fract(uTime * 7.0) * 91.0);
	vec3 sum = vec3(0.0);
	float weight = 1.0;
	for (int i = 0; i < STEPS; i++) {
		sum += texture(uEmit, vUv + stride * (float(i) + jitter)).rgb * weight;
		weight *= 0.945;
	}
	sum *= 0.14;
	/* A wide soft bloom close to the edges. */
	vec3 bloom = vec3(0.0);
	for (int i = 0; i < 12; i++) {
		float a = (float(i) + jitter) * 2.39996;
		float r = 0.004 + 0.0032 * float(i);
		bloom += texture(uEmit, vUv + vec2(cos(a) / uAspect, sin(a)) * r).rgb;
	}
	sum += bloom * 0.04;
	/* Upright screens crowd the letters together: less light, or they drown. */
	sum *= clamp(uAspect * 0.8, 0.34, 1.0);
	color = vec4(sum * (0.9 + 0.1 * sin(uTime * 1.7 + screen.x * 3.0)), 1.0);
}`;

/** The title itself over the room, with its flare added. */
const TITLE_FS = `${COMMON}
uniform sampler2D uRays;

/* One slow glint that crosses the words and comes back. */
float glint(vec2 p) {
	float at = sin(uTime * 0.42) * uAspect * 0.75;
	float away = (p.x + p.y * 0.35 - at) * 3.4;
	return exp(-away * away);
}

void main() {
	vec2 screen = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
	float px = 2.0 * fwidth(vUv.y);
	/* The words come into focus as they are drawn. */
	float soft = px * (1.0 + (1.0 - uDraw) * 7.0);
	vec3 rays = texture(uRays, vUv).rgb * 0.38;
	/* Premultiplied: what is added, and how much of the room it covers. */
	vec3 add = vec3(0.0);
	float cover = 0.0;
	if (!hidden(screen)) {
		float level = lens(screen);
		vec2 p = plane(screen, 0.0);
		vec2 name = field(uName, p);
		float d = name.x - uNameW;
		float shown = level * drawn(name.y);
		/* The room steps back a little behind the words. */
		cover = exp(-max(d, 0.0) * 30.0) * 0.42 * uLevel;
		add += WHITE * smoothstep(soft, -soft, d) * (0.82 + glint(p) * 0.9) * shown;
		add += WHITE * exp(-max(d, 0.0) * 170.0) * 0.14 * shown;

		vec2 role = field(uRole, screen);
		float small = role.x - uRoleW;
		float roleShown = max(level, uLevel * 0.72) * drawn(role.y);
		add += WHITE * smoothstep(soft, -soft, small) * roleShown * 0.9;
		cover = max(cover, exp(-max(small, 0.0) * 75.0) * 0.55 * uLevel);
	}
	color = vec4(add + rays, cover);
}`;

export { EMIT_FS, RAYS_FS, TITLE_FS };
