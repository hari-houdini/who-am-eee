/** Rings the floor can carry at once. */
const RIPPLE_SLOTS = 10;

/**
 * What the floor and its filaments are told, and the colours they are lit in.
 *
 * @remarks Needs `noise`, `unwalk`, `uTime` and `uFloor` from the room.
 */
const GROUND_HEAD_GLSL = `
uniform vec4 uRipple[${RIPPLE_SLOTS}];
uniform vec4 uPoint;
uniform vec4 uPress;
uniform vec3 uTint;

const vec3 GOLD = vec3(1.0, 0.7, 0.32);
const vec3 CYAN = vec3(0.12, 0.72, 1.0);
const vec3 ROSE = vec3(0.95, 0.18, 0.7);
const vec3 IRIS = vec3(0.34, 0.1, 0.95);

/* The rings on the floor, each a short train of waves running outward. */
float wave(vec2 g) {
	float h = 0.0;
	for (int i = 0; i < ${RIPPLE_SLOTS}; i++) {
		vec4 r = uRipple[i];
		if (r.w <= 0.0 || r.z < 0.0) continue;
		float x = length(g - r.xy) - r.z * 0.85;
		if (abs(x) > 0.3) continue;
		h += r.w * cos(x * 30.0) * exp(-x * x * 42.0) * exp(-r.z * 1.1);
	}
	return h;
}

/* How close the cursor is to a point of the floor. */
float reach(vec2 g) {
	vec2 away = g - uPoint.xy;
	return exp(-dot(away, away) * 9.0) * uPoint.z;
}

/* The colour velvet takes from the side it leans to. */
vec3 velvet(vec3 n) {
	vec3 side = unwalk(n);
	vec3 hue = mix(IRIS, ROSE, smoothstep(-0.4, 0.5, side.x));
	return mix(hue, GOLD, smoothstep(0.15, 0.6, -side.z) * 0.7);
}
`;

/**
 * Walking a ray into the floor's relief, the slope where it lands, and the thin
 * air at the end of a floor that has no end.
 *
 * @remarks Placed after the floor's own code, which it calls, and after `sky`.
 */
const GROUND_MARCH_GLSL = `
float floorHit(vec3 o, vec3 d, int steps) {
	if (d.y > -0.00002) return NONE;
	float t1 = (uFloor - o.y) / d.y;
	if (t1 <= 0.0) return NONE;
	float t0 = max((uFloor + HMAX - o.y) / d.y, 0.0);
	/* Far off, the folds are smaller than a pixel: the plane will do. */
	if (t0 > 10.0) return min(t1, 29.9);
	float span = (t1 - t0) / float(steps);
	float before = t0;
	for (int i = 1; i <= steps; i++) {
		float t = t0 + span * float(i);
		vec3 p = o + d * t;
		if (p.y - uFloor < height(p.xz)) {
			float above = before, below = t;
			for (int j = 0; j < 4; j++) {
				float mid = (above + below) * 0.5;
				vec3 q = o + d * mid;
				if (q.y - uFloor < height(q.xz)) below = mid;
				else above = mid;
			}
			return min(below, 29.9);
		}
		before = t;
	}
	return min(t1, 29.9);
}

vec3 slope(vec2 g) {
	vec2 e = vec2(0.004, 0.0);
	return normalize(vec3(
		height(g - e.xy) - height(g + e.xy),
		2.0 * e.x,
		height(g - e.yx) - height(g + e.yx)
	));
}

/*
 * A hair of haze lying along the horizon. It takes its colour only from the sky
 * at the horizon itself, so nothing above is ever mirrored below.
 */
vec3 haze(vec3 d) {
	if (d.y < -0.05) return vec3(0.0);
	return sky(normalize(vec3(d.x, 0.003, d.z))) * exp(min(d.y, 0.0) * 130.0) * 0.45;
}
`;

export { GROUND_HEAD_GLSL, GROUND_MARCH_GLSL, RIPPLE_SLOTS };
