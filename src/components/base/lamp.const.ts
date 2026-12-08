/**
 * The lamps of the doors: a bar of light over each, opening into two conic fans,
 * with a spotlight down the middle and a lit line under the sill. They light
 * three places: the mirror about the door ({@link doorFace}), the air before it
 * ({@link doorAir}) and the water below ({@link doorWater}). Nothing here frames
 * the opening.
 *
 * Places are given from a face, in half-widths of the cube: x to its right, y up
 * from its centre, z out from the mirror.
 *
 * @remarks Needs `spill`, `doorway`, `noise`, `n3`, `drift` and `uTime`. Light
 * in the air within a short way of the eye fades out, so that flying through it
 * changes nothing of what is seen in the door.
 */
const DOORLIGHT_GLSL = `
const float SILL = -1.0, JAMB = 0.42;

/* The second colour of each space's lamps. */
vec3 tint(int face) {
	if (face == 0) return vec3(0.82, 0.92, 1.0);
	if (face == 1) return vec3(1.0, 0.84, 0.45);
	if (face == 2) return vec3(0.52, 0.34, 1.0);
	return vec3(0.14, 0.78, 1.0);
}

/* A conic gradient: from the space's colour to its second and back, by angle. */
vec3 sweep(int face, float turn) {
	return mix(spill(face), tint(face), 0.5 + 0.5 * cos(turn));
}

/* A glowing line, by the distance to it: a white-hot core in a soft skirt. */
float neon(float d) {
	return exp(-d * d * 3000.0) + exp(-abs(d) * 22.0) * 0.2;
}

/* The light a ray catches from a filament from p to q. */
float strand(vec3 o, vec3 d, float reach, vec3 p, vec3 q) {
	vec3 u = q - p;
	float len = length(u);
	u /= len;
	vec3 w = o - p;
	float k = dot(d, u);
	float t = clamp((k * dot(u, w) - dot(d, w)) / max(1.0 - k * k, 1e-4), 0.0, reach);
	float s = clamp(dot(o + d * t - p, u), 0.0, len);
	t = clamp(dot(p + u * s - o, d), 0.0, reach);
	return neon(length(o + d * t - p - u * s)) * smoothstep(0.05, 0.5, t);
}

/* A spotlight's cone in the haze, with the glare of its lens. */
float spot(vec3 o, vec3 d, float reach, vec3 apex, vec3 to, float spread) {
	vec3 u = to - apex;
	float len = length(u);
	u /= len;
	vec3 w = o - apex;
	float k = dot(d, u);
	float den = max(1.0 - k * k, 0.002);
	float t = clamp((k * dot(u, w) - dot(d, w)) / den, 0.0, reach);
	float s = clamp(dot(o + d * t - apex, u), 0.0, len);
	t = clamp(dot(apex + u * s - o, d), 0.0, reach);
	vec3 p = o + d * t;
	vec3 off = p - apex - u * s;
	float r = 0.035 + s * spread;
	float q = dot(off, off) / (r * r);
	float sum = 0.0;
	if (q < 3.0) {
		float haze = 0.45 + 1.1 * smoothstep(0.3, 0.7, n3(p * 0.45 - drift() * 5.0));
		float ends = smoothstep(0.0, 0.12, s) * (1.0 - smoothstep(len * 0.55, len, s));
		sum = (exp(-q * 2.2) + exp(-q * 9.0) * 0.4) * haze * ends * 0.075 / (r * max(sqrt(den), 0.4));
	}
	float tl = dot(apex - o, d);
	if (tl > 0.0 && tl < reach) {
		float gap = length(o + d * tl - apex);
		sum += exp(-gap * gap * 420.0) * 0.9 + exp(-gap * 14.0) * 0.16;
	}
	return sum * smoothstep(0.1, 0.8, t);
}

/* Where a ray crosses an upright sheet of haze standing z before the face. */
bool sheet(vec3 o, vec3 d, float reach, float z, out vec2 p, out float keep) {
	float t = (z - o.z) / d.z;
	p = o.xy + d.xy * t;
	/* The opening itself is left all but clear. */
	keep = smoothstep(0.05, 0.5, t) * mix(0.18, 1.0, smoothstep(-0.14, 0.08, doorway(p)));
	return t > 0.0 && t < reach && abs(p.x) < 2.2 && p.y < 2.4 && p.y > -2.2;
}

/* Lamp: a bar of light over the door, opening into two conic fans. */
vec3 lampFan(int face, vec2 p) {
	float dy = 0.86 - p.y, dx = 0.58 - abs(p.x);
	float fan = smoothstep(-0.015, 0.015, dy) * exp(-max(dy, 0.0) * 1.05) * smoothstep(-0.28 - dy * 0.5, 0.26, dx);
	float turn = atan(p.x, max(dy, 0.0) + 0.32);
	float rays = 0.55 + 0.75 * noise(vec2(turn * 17.0, uTime * 0.2 + float(face)));
	vec3 col = sweep(face, turn * 3.0) * fan * rays;
	col += mix(spill(face), vec3(1.0), 0.45) * exp(-(p.x * p.x * 6.0 + dy * dy * 90.0));
	return col + spill(face) * exp(-max(-dy, 0.0) * 8.0) * step(dy, 0.0) * smoothstep(-0.2, 0.3, dx) * 0.3;
}

/* The light lying on the mirror about a door; it brightens as the cursor nears. */
vec3 doorFace(int face, vec2 p, float charge) {
	return lampFan(face, p) * 0.55 * (1.0 + charge * 0.7);
}

/* The light in the air before one face, along a ray. */
vec3 doorLight(int face, vec3 o, vec3 d, float reach) {
	vec3 col = vec3(0.0);
	vec3 white = mix(spill(face), vec3(1.0), 0.6);
	vec2 p;
	float keep;
	for (int i = 0; i < 2; i++) {
		if (sheet(o, d, reach, i == 0 ? 0.12 : 0.34, p, keep)) col += lampFan(face, p) * keep * 0.24;
	}
	col += white * strand(o, d, reach, vec3(-0.6, 0.86, 0.22), vec3(0.6, 0.86, 0.22)) * 1.7;
	col += spill(face) * strand(o, d, reach, vec3(-JAMB, SILL - 0.07, 0.1), vec3(JAMB, SILL - 0.07, 0.1)) * 1.1;
	return col + spill(face) * spot(o, d, reach, vec3(0.0, 0.84, 0.3), vec3(0.0, -1.7, 0.8), 0.2) * 0.45;
}

/* The light in the air about every door that a leg of a ray can see. */
vec3 doorAir(vec3 o, vec3 d, float reach) {
	vec3 sum = vec3(0.0);
	for (int face = 0; face < 4; face++) {
		vec3 n = face == 0 ? vec3(0, 0, 1) : face == 1 ? vec3(1, 0, 0) : face == 2 ? vec3(0, 0, -1) : vec3(-1, 0, 0);
		vec3 right = vec3(n.z, 0.0, -n.x);
		vec3 from = vec3(dot(o, right), o.y, dot(o, n) - 1.0);
		vec3 way = vec3(dot(d, right), d.y, dot(d, n));
		/* Behind the mirror and going further in: nothing to see. */
		if (from.z < 0.0 && way.z <= 0.0) continue;
		sum += doorLight(face, from, way, reach);
	}
	return sum;
}

/* What a door throws on the water: x across it, ahead out from the face. */
vec3 doorWater(int face, float x, float ahead) {
	if (ahead < 0.0 || ahead > 3.5 || abs(x) > 2.6) return vec3(0.0);
	float lead = smoothstep(0.0, 0.12, ahead) * exp(-ahead * 0.85);
	float turn = atan(x, ahead + 0.3);
	float wedge = 1.0 - smoothstep(-0.1, 0.4, abs(x) - 0.5 - ahead * 0.45);
	float rays = 0.45 + 0.9 * noise(vec2(turn * 15.0, uTime * 0.2));
	vec2 pool = vec2(x, (ahead - 0.8) * 0.8);
	return sweep(face, turn * 3.0) * wedge * rays * lead * 0.4 + spill(face) * exp(-dot(pool, pool) * 5.0) * 0.3;
}
`;

export { DOORLIGHT_GLSL };
