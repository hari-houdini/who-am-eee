/**
 * The impossible spaces. Each takes a ray that has just crossed a face of the
 * cube: `o` is on the face (a square from -1 to 1 at z = 0) and `d` points in,
 * toward +z. None of them is bounded by the cube.
 */
const SPACE_GLSL = `
const vec3 PINK = vec3(1.0, 0.13, 0.55);
const vec3 CYAN = vec3(0.1, 0.85, 1.0);
const vec3 VIOLET = vec3(0.48, 0.18, 1.0);
const vec3 ACID = vec3(0.66, 1.0, 0.16);
const vec3 AMBER = vec3(1.0, 0.62, 0.1);
int gSteps = 56;

mat2 turn2(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

/* A twisting hall of arches with no far wall. */
float arcadeMap(vec3 p) {
	p.xy *= turn2(p.z * 0.16);
	float wall = 1.05 - max(abs(p.x), abs(p.y));
	float z = mod(p.z + uTime * 0.5, 1.1) - 0.55;
	float arch = (p.y > 0.0 ? length(p.xy) : max(abs(p.x), -p.y)) - 0.8;
	return min(wall, max(abs(z) - 0.09, -arch));
}
vec3 arcade(vec3 o, vec3 d) {
	float t = 0.02;
	for (int i = 0; i < gSteps; i++) {
		float h = arcadeMap(o + d * t);
		if (h < 0.002 || t > 14.0) break;
		t += h * 0.8;
	}
	vec3 p = o + d * t;
	float z = mod(p.z + uTime * 0.5, 1.1) - 0.55;
	float edge = smoothstep(0.03, 0.0, abs(abs(z) - 0.09));
	vec3 tone = mix(AMBER, PINK, 0.5 + 0.5 * sin(p.z * 0.45));
	vec2 e = vec2(0.004, 0.0);
	vec3 n = normalize(vec3(arcadeMap(p + e.xyy), arcadeMap(p + e.yxy), arcadeMap(p + e.yyx)) - arcadeMap(p));
	float key = 0.1 + max(n.y, 0.0) * 0.55 + abs(n.x) * 0.3 + max(-n.z, 0.0) * 0.18;
	float tiles = step(0.5, fract(p.z * 2.7)) * step(0.7, abs(n.y));
	vec3 base = tone * (key + tiles * 0.2) + tone * edge * 0.9;
	vec3 far = vec3(0.05, 0.005, 0.07);
	float door = pow(max(d.z, 0.0), 40.0);
	return mix(far, base, exp(-t * 0.2)) + AMBER * door * smoothstep(2.0, 9.0, t) * 1.2;
}

/* A carved solid with rooms inside rooms. */
float spongeMap(vec3 p) {
	p = mod(p + 1.0, 2.0) - 1.0;
	float h = -1e5;
	float s = 1.0;
	for (int i = 0; i < 3; i++) {
		vec3 a = mod(p * s, 2.0) - 1.0;
		s *= 3.0;
		vec3 r = abs(1.0 - 3.0 * abs(a));
		float cross = (min(max(r.x, r.y), min(max(r.y, r.z), max(r.z, r.x))) - 1.0) / s;
		h = max(h, cross);
	}
	return h;
}
vec3 sponge(vec3 o, vec3 d) {
	o = o * 0.26 + vec3(0.0, 0.0, uTime * 0.09);
	float t = 0.005;
	int used = 0;
	for (int i = 0; i < gSteps; i++) {
		used = i;
		float h = spongeMap(o + d * t);
		if (h < 0.0008 * t + 0.0004 || t > 6.0) break;
		t += h;
	}
	vec3 p = o + d * t;
	float cavity = 1.0 - float(used) / float(gSteps);
	vec2 e = vec2(0.0015, 0.0);
	vec3 n = normalize(vec3(spongeMap(p + e.xyy), spongeMap(p + e.yxy), spongeMap(p + e.yyx)) - spongeMap(p) + 1e-6);
	float key = 0.25 + max(n.y, 0.0) * 0.75 + abs(n.x) * 0.45;
	vec3 tone = mix(AMBER, VIOLET, 0.5 + 0.5 * sin(p.z * 2.2 + p.y * 3.0));
	return mix(vec3(0.02, 0.0, 0.05), tone * key * (0.1 + cavity * cavity * 1.2), exp(-t * 0.6));
}

/* A bore that turns as it falls away. */
vec3 vortex(vec3 o, vec3 d) {
	float a = dot(d.xy, d.xy) + 1e-5;
	float b = dot(o.xy, d.xy);
	float c = dot(o.xy, o.xy) - 2.2;
	float t = (-b + sqrt(max(b * b - a * c, 0.0))) / a;
	vec3 p = o + d * t;
	float angle = atan(p.y, p.x);
	float z = p.z + uTime * 1.2;
	float swirl = angle * 3.0 + p.z * 1.1 - uTime * 0.7;
	float ribs = smoothstep(0.75, 1.0, sin(swirl) * 0.5 + 0.5);
	float rings = smoothstep(0.9, 1.0, sin(z * 4.5) * 0.5 + 0.5);
	float churn = noise(vec2(swirl * 1.3, z * 2.0));
	vec3 tone = mix(VIOLET, PINK, churn);
	vec3 wall = tone * (0.1 + churn * 0.25 + ribs * 0.7) + CYAN * rings * 0.9;
	return mix(vec3(0.85, 0.95, 1.0), wall, exp(-t * 0.1));
}

/* A reef with no floor and no ceiling. */
float coralMap(vec3 p) {
	vec3 q = p * 3.0;
	return (abs(dot(sin(q), cos(q.yzx))) - 0.18) * 0.2 - 0.012 * sin(p.z * 9.0 + uTime);
}
vec3 coral(vec3 o, vec3 d) {
	o += vec3(0.4, 0.15 * sin(uTime * 0.2), uTime * 0.16);
	float t = 0.03;
	for (int i = 0; i < gSteps + 12; i++) {
		float h = coralMap(o + d * t);
		if (h < 0.002 || t > 8.0) break;
		t += h * 0.9;
	}
	vec3 p = o + d * t;
	vec2 e = vec2(0.01, 0.0);
	vec3 n = normalize(vec3(coralMap(p + e.xyy), coralMap(p + e.yxy), coralMap(p + e.yyx)) - coralMap(p));
	float rim = pow(1.0 - abs(dot(n, d)), 2.0);
	vec3 tone = mix(CYAN, ACID, 0.5 + 0.5 * sin(p.y * 3.0 + p.z));
	vec3 c = tone * (rim * 0.9 + max(dot(n, vec3(0.3, 0.7, -0.6)), 0.0) * 0.3) + VIOLET * 0.08;
	return mix(vec3(0.0, 0.05, 0.12), c, exp(-t * 0.38));
}

/* The space behind a face: 0 front, 1 right, 2 back, 3 left. */
vec3 space(int face, vec3 o, vec3 d) {
	if (face == 0) return vortex(o, d);
	if (face == 1) return coral(o, d);
	if (face == 2) return sponge(o, d);
	return arcade(o, d);
}

/* The colour a space throws out of its face. */
vec3 spill(int face) {
	if (face == 1) return CYAN;
	if (face == 3) return AMBER;
	return VIOLET;
}
`;

export { SPACE_GLSL };
