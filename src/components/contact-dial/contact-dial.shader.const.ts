import { RIDE } from "./contact-dial.const";

/** A triangle over the whole canvas. */
const DIAL_VERT = /* glsl */ `
attribute vec2 aPosition;
varying vec2 vAt;
void main() {
	vAt = aPosition;
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

/**
 * The station, a perfect circle seen face on: thin rods of glass lit from a
 * fixed sun, so that the highlights stay put while the structure turns under
 * them, five masts of glass solar sails, and at the hub a moon over a sun.
 * Distances are in dial half widths.
 */
const DIAL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vAt;
uniform float uTime;
uniform float uTurn;
uniform float uBuild;

const float TAU = 6.2831853;
const float FIFTH = 1.2566371;
const float HUB = 0.19;
const float COLLAR = 0.255;
const float RIDE = ${RIDE.toFixed(3)};

float hash(float n) {
	return fract(sin(n * 91.345) * 47453.13);
}
float noise(float x) {
	float i = floor(x), f = fract(x);
	return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
}
mat2 rot(float a) {
	return mat2(cos(a), sin(a), -sin(a), cos(a));
}
float seg(vec2 p, vec2 a, vec2 b) {
	vec2 pa = p - a, ba = b - a;
	return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float box(vec2 p, vec2 half_) {
	vec2 q = abs(p) - half_ + 0.008;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.008;
}
/* The station's own frame, in which link k lies at k fifths of a turn. */
vec2 aboard(vec2 p) {
	return rot(TAU * 0.25 - uTurn) * p;
}
/* One fifth of it, folded in half: a link lies along x. */
vec2 sector(vec2 q) {
	float l = mod(atan(q.y, q.x) + FIFTH * 0.5, FIFTH) - FIFTH * 0.5;
	return length(q) * vec2(cos(l), abs(sin(l)));
}
/* The same, measured from the line midway between two links. */
vec2 between(vec2 f) {
	vec2 g = rot(-FIFTH * 0.5) * f;
	return vec2(g.x, abs(g.y));
}

/* Signed distance to the rods. */
float rods(vec2 p) {
	vec2 f = sector(aboard(p));
	vec2 g = between(f);
	float r = length(p);
	float d = abs(r - COLLAR) - 0.007;
	d = min(d, abs(r - RIDE) - 0.0065);
	d = min(d, seg(f, vec2(COLLAR, 0.0), vec2(RIDE, 0.0)) - 0.006);
	d = min(d, seg(g, vec2(COLLAR, 0.0), vec2(0.975, 0.0)) - 0.008);
	d = min(d, seg(g, vec2(0.76, 0.0), vec2(0.76, 0.03)) - 0.004);
	return min(d, seg(g, vec2(0.9, 0.0), vec2(0.9, 0.03)) - 0.004);
}

/* The solar sails: signed distance, then the place on the sail's own face. */
vec3 sails(vec2 p) {
	vec2 g = between(sector(aboard(p)));
	vec2 at = g - vec2(g.x < 0.83 ? 0.76 : 0.9, 0.092);
	return vec3(box(at, vec2(0.062)), at);
}

float height(vec2 p) {
	float x = clamp(-rods(p) / 0.012, 0.0, 1.0);
	return sqrt(x * (2.0 - x)) * 0.012;
}
/* What the glass mirrors: the burning disk to the right, cold light above. */
vec3 room(vec3 d) {
	vec3 col = vec3(0.07, 0.045, 0.04);
	col += vec3(1.0, 0.62, 0.22) * pow(max(dot(d, normalize(vec3(0.75, 0.3, 0.55))), 0.0), 8.0) * 2.6;
	col += vec3(1.0, 0.96, 0.9) * pow(max(dot(d, normalize(vec3(-0.35, 0.75, 0.56))), 0.0), 40.0) * 4.0;
	col += vec3(0.35, 0.6, 1.0) * pow(max(dot(d, normalize(vec3(-0.8, -0.35, 0.48))), 0.0), 14.0) * 1.5;
	return col;
}

void main() {
	vec2 p = vAt;
	float r = length(p);
	float a = atan(p.y, p.x);
	vec2 q = aboard(p);
	float aq = atan(q.y, q.x);
	float px = 0.003;
	// It is built outward from the hub, and taken in the same way.
	float built = smoothstep(0.02, -0.02, r - uBuild * 1.15);
	vec3 col = vec3(0.0);
	float alpha = 0.0;

	// The sails: dark glass cells that flash as they pass the sun.
	vec3 sail = sails(p);
	float on = smoothstep(px, -px, sail.x) * built;
	float sheen = pow(max(cos(a - 0.45), 0.0), 5.0);
	float sweep = pow(max(sin((p.x + p.y) * 9.0 - uTurn * 5.0), 0.0), 6.0);
	vec2 cell = abs(fract(sail.yz * 34.0) - 0.5);
	float grid = smoothstep(0.4, 0.48, max(cell.x, cell.y));
	vec3 face = mix(vec3(0.03, 0.05, 0.16), vec3(0.16, 0.08, 0.24), noise(sail.y * 30.0 + sail.z * 11.0));
	face += vec3(1.0, 0.6, 0.25) * sheen * (0.35 + sweep * 0.9);
	face += vec3(0.3, 0.55, 1.0) * sweep * 0.18;
	face += vec3(0.9, 0.75, 0.5) * grid * (0.16 + sheen * 0.4);
	col = face * on;
	alpha = (0.66 + grid * 0.2) * on;
	float frame = exp(-abs(sail.x) * 300.0) * built;
	col += vec3(1.0, 0.82, 0.55) * frame * (0.4 + sheen);
	alpha += frame * 0.6;

	// The rods: a round section of glass, mirroring the sun.
	float d = rods(p);
	float inside = smoothstep(px, -px, d) * built;
	vec2 e = vec2(0.004, 0.0);
	vec3 n = normalize(vec3(
		height(p - e.xy) - height(p + e.xy),
		height(p - e.yx) - height(p + e.yx),
		2.0 * e.x));
	vec3 mirror = reflect(vec3(0.0, 0.0, -1.0), n);
	vec3 lit = room(mirror);
	lit.r = room(normalize(mirror + vec3(n.xy * 0.14, 0.0))).r;
	lit.b = room(normalize(mirror - vec3(n.xy * 0.14, 0.0))).b;
	vec3 rod = lit + vec3(0.5, 0.36, 0.22) * (0.35 + 0.65 * n.z * n.z)
		+ vec3(1.0, 0.9, 0.75) * pow(max(dot(n, normalize(vec3(0.3, 0.55, 0.78))), 0.0), 30.0);
	col = mix(col, rod, inside);
	alpha = mix(alpha, 0.93, inside);
	float halo = exp(-max(d, 0.0) * 75.0) * (1.0 - inside) * built;
	col += vec3(1.0, 0.55, 0.18) * halo * 0.2;
	alpha += halo * 0.2;

	// A running light goes round the rim, against the spin.
	float run = pow(max(cos(a + uTime * 0.8), 0.0), 60.0) * exp(-abs(r - RIDE) * 90.0) * built;
	col += vec3(1.0, 0.72, 0.35) * run * 2.4;
	alpha += run;

	// Beacons at the five mast heads, winking in turn.
	float k = floor(aq / FIFTH);
	vec2 tip = between(sector(q)) - vec2(0.965, 0.0);
	float wink = pow(max(sin(uTime * 2.4 - k * 1.3), 0.0), 12.0);
	float lamp = exp(-length(tip) * 70.0) * (0.35 + wink * 1.4) * built;
	col += vec3(1.0, 0.82, 0.6) * lamp * 1.6;
	alpha += lamp;

	// The hub: a moon of smoked glass, the corona leaking round it.
	float moon = smoothstep(HUB + px, HUB - px, r);
	float ray = 0.6 + 0.4 * noise(a * 5.0 + uTime * 0.25 + 11.0);
	float corona = exp(-max(r - HUB, 0.0) * 18.0) * ray * (1.0 - moon) * built;
	col += mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.92, 0.72), corona) * corona * 1.4;
	alpha += corona * 0.85;
	float limb = exp(-abs(r - HUB) * 220.0);
	float bead = pow(max(cos(a - 2.3), 0.0), 90.0);
	col += vec3(1.0, 0.9, 0.7) * limb * (0.5 + bead * 5.0);
	alpha += limb;
	float ball = sqrt(max(1.0 - (r * r) / (HUB * HUB), 0.0));
	vec3 smoked = vec3(0.012, 0.006, 0.014);
	smoked += vec3(1.0, 0.46, 0.14) * pow(1.0 - ball, 2.4) * 0.55;
	smoked += vec3(0.75, 0.7, 0.85) * exp(-length(p - vec2(-0.065, 0.078)) * 28.0) * 0.3;
	col = mix(col, smoked, moon);
	alpha = mix(alpha, 0.94, moon);

	col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
	col = pow(col, vec3(0.6));
	alpha = clamp(alpha, 0.0, 1.0);
	gl_FragColor = vec4(col * alpha, alpha);
}
`;

export { DIAL_FRAG, DIAL_VERT };
