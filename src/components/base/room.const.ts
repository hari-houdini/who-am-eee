import { NOISE_GLSL } from "../../shared/utils/webgl.utils";
import { FACE_TILT, LENS } from "./base.const";
import { DOORLIGHT_GLSL } from "./lamp.const";
import { DOOR_GLSL, PORTAL_GLSL } from "./portal.const";

/**
 * The searching lamps: lens position, aim (with the beam's length in `w`) and
 * colour, shared by the room and the dust that its beams light.
 */
const LAMPS_GLSL = `
uniform vec4 uFrom[8], uDir[8];
uniform vec3 uTone[8];
uniform int uCount;
uniform float uSpread;
`;

/**
 * The world, traced with real mirrors. Each ray reflects about the surface
 * normal (angle out equals angle in). The cube's mirrors hand on all of the
 * light; the water keeps a little. A ray ends in a portal or in the smoke.
 */
const ROOM_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 color;
uniform float uAspect, uFit, uTime, uPitch, uYaw, uHalf, uFloor, uLift;
uniform vec2 uLamp;
uniform highp int uPale;
uniform float uSmoke, uHorizon, uShift;
uniform float uDist, uRise, uHover, uDive;
uniform int uChosen;
uniform vec3 uDeep, uShade, uGlow, uGlowDir;
uniform highp sampler3D uNoise;
${NOISE_GLSL}
${DOOR_GLSL}
${PORTAL_GLSL}
${LAMPS_GLSL}

const float NONE = 1e5;

float n3(vec3 p) { return textureLod(uNoise, p, 0.0).r; }
vec3 drift() { return vec3(uTime * 0.007, uTime * 0.0028, uTime * 0.0045); }
${DOORLIGHT_GLSL}

/* From what the walking camera sees into the world, and back. */
vec3 walk(vec3 v) {
	float c = cos(uYaw), s = sin(uYaw);
	return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
}
vec3 unwalk(vec3 v) {
	float c = cos(uYaw), s = sin(uYaw);
	return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
}

/* The cube stands turned a little, square to nothing the camera starts with. */
const float TURN = ${FACE_TILT.toFixed(4)};
vec3 toLocal(vec3 v) {
	float c = cos(TURN), s = sin(TURN);
	return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
}
vec3 toWorld(vec3 v) {
	float c = cos(TURN), s = sin(TURN);
	return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
}

vec2 box(vec3 o, vec3 d, out vec3 normal) {
	vec3 m = 1.0 / d, n = m * o, k = abs(m) * uHalf;
	vec3 a = -n - k, b = -n + k;
	float enter = max(max(a.x, a.y), a.z);
	normal = -sign(d) * step(a.yzx, a.xyz) * step(a.zxy, a.xyz);
	return vec2(enter, min(min(b.x, b.y), b.z));
}

/* The beam of one lamp along one leg of a ray, and the glare off its lens. */
vec3 beam(int i, vec3 o, vec3 d, float tmax) {
	vec3 a = uFrom[i].xyz, u = uDir[i].xyz;
	float reach = uDir[i].w * 1.5;
	vec3 w = o - a;
	float b = dot(d, u);
	float den = max(1.0 - b * b, 0.002);
	float t = clamp((b * dot(u, w) - dot(d, w)) / den, 0.0, tmax);
	float s = clamp(dot(u, o + d * t - a), 0.0, reach);
	t = clamp(dot(d, a + u * s - o), 0.0, tmax);
	vec3 p = o + d * t;
	float r = 0.045 + s * uSpread;
	vec3 off = p - a - u * s;
	float q = dot(off, off) / (r * r);
	float dens = exp(-q * 2.2) + exp(-q * 9.0) * 0.45;
	float sum = 0.0;
	if (dens > 0.004) {
		float haze = 0.55 + 0.95 * smoothstep(0.3, 0.7, n3(p * 0.9 - drift() * 3.0));
		float ends = smoothstep(0.0, 0.1, s) * (1.0 - smoothstep(reach * 0.6, reach, s));
		sum = dens * haze * ends * 0.036 / (r * max(sqrt(den), 0.35)) / (1.0 + s * s * 0.25);
	}
	float tl = dot(a - o, d);
	if (tl > 0.0 && tl < tmax + 0.2) {
		float gap = length(o + d * tl - a);
		sum += exp(-gap * gap * 70.0) * 0.28 + exp(-gap * 7.0) * 0.1;
	}
	return uTone[i] * sum;
}

/* Light hanging in the air along one leg of a ray. */
vec3 air(vec3 o, vec3 d, float tmax) {
	vec3 sum = vec3(0.0);
	for (int i = 0; i < uCount; i++) sum += beam(i, o, d, tmax);
	return sum;
}

/* How much of a lamp the cube hides from a point on the floor. */
float shade(vec3 p, vec3 lamp) {
	vec3 o = toLocal(p - vec3(0.0, uLift, 0.0)), d = toLocal(lamp - p);
	vec3 m = 1.0 / d, n = m * o, k = abs(m) * uHalf;
	vec3 a = -n - k, b = -n + k;
	float enter = max(max(max(a.x, a.y), a.z), 0.0);
	float leave = min(min(min(b.x, b.y), b.z), 1.0);
	return smoothstep(-0.025, 0.035, leave - enter);
}

/* Pools thrown on the floor by every lamp, with the cube's shadows in them. */
vec3 pools(vec3 p) {
	vec3 sum = vec3(0.0);
	for (int i = 0; i < uCount; i++) {
		vec3 v = p - uFrom[i].xyz, u = uDir[i].xyz;
		float s = dot(v, u);
		if (s <= 0.0) continue;
		float r = 0.06 + s * uSpread * 1.15;
		vec3 off = v - u * s;
		float q = dot(off, off) / (r * r);
		float lit = exp(-q * q * 1.6) / (1.0 + s * s * 0.35) * max(-u.y, 0.0);
		if (lit < 0.004) continue;
		sum += uTone[i] * lit * (1.0 - shade(p, uFrom[i].xyz));
	}
	return sum;
}

/* A ring of fire about a point of the sky, ragged where the smoke crosses it. */
float corona(float off, float cloud, float fine) {
	return exp(-off * off * 3200.0) * (0.8 + 0.5 * fine) + exp(-abs(off) * 13.0) * (0.12 + 0.7 * cloud * fine);
}

/*
 * Smoke with no walls and no horizon: it depends only on the way you look, so
 * it is the same distance off in every direction, however far.
 */
vec3 sky(vec3 d) {
	vec3 flow = drift();
	float a = n3(d * 0.43 + flow);
	float b = n3(d * 1.05 - flow * 1.7 + a * 0.3);
	float c = n3(d * 2.7 + flow * 2.3 + b * 0.24);
	float cloud = smoothstep(0.3, 0.74, a * 0.48 + b * 0.34 + c * 0.2);
	vec3 col = mix(uDeep, uShade, cloud);
	/* One ring of fire to each quarter, so every mirrored face holds its own. */
	vec3 quarter = abs(d.x) > abs(d.z) ? vec3(sign(d.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(d.z));
	vec3 centre = normalize(quarter + vec3(0.0, d.z < -abs(d.x) ? uGlowDir.y : 0.13, 0.0));
	float off = length(d - centre) - 0.21;
	float lit = corona(off, cloud, c);
	col = mix(col, uDeep, (1.0 - smoothstep(-0.09, 0.0, off)) * (uPale == 1 ? 0.0 : 0.8));
	if (uPale == 1) {
		/*
		 * Dusk behind the viewer and overhead, where only the mirrors look, so a
		 * perfect mirror reads as chrome against the bright sky beyond it.
		 */
		float behind_ = max(smoothstep(-0.35, 0.8, unwalk(d).z), smoothstep(0.2, 0.8, d.y));
		col = mix(col, uShade * (0.22 + 0.45 * cloud), behind_ * 0.92);
	}
	float level = d.y - uGlowDir.y;
	lit += uHorizon * exp(-abs(level) * 11.0) * (0.35 + cloud);
	col = mix(col, uGlow, clamp(lit, 0.0, 1.0));
	/* The heart of the light burns past its own colour. */
	col += uPale == 1 ? 0.0 : max(lit - 0.9, 0.0) * 0.35;
	return col;
}

/*
 * Wisps between the eye and whatever it meets, thickest along the ground. The
 * cursor parts them.
 */
vec4 wisps(vec3 o, vec3 d, float tmax, vec3 centre, vec2 away) {
	vec4 sum = vec4(0.0);
	const float NEAR = 1.6, STEP = 0.4;
	float jitter = hash(gl_FragCoord.xy);
	vec3 flow = drift();
	float stir = exp(-dot(away, away) * 7.0);
	vec3 behind = centre + vec3(0.1, -0.15, -1.7);
	for (int i = 0; i < 13; i++) {
		float t = NEAR + (float(i) + jitter) * STEP;
		if (t > tmax) break;
		vec3 p = o + d * t;
		float low = exp(-max(p.y - uFloor, 0.0) * 4.0);
		vec3 q = p;
		q.xy -= away * stir * 0.55;
		float n = n3(q * 0.26 + flow * 1.6) + n3(q * 0.85 - flow * 3.0) * 0.45;
		float thick = smoothstep(0.64, 1.02, n) * (0.22 + low * 2.8) * uSmoke;
		/* Kept off the cube, so nothing dulls the mirrors. */
		thick *= smoothstep(uHalf * 1.1, uHalf * 2.3, length(p - centre));
		thick *= 1.0 - stir * 0.75;
		float a = 1.0 - exp(-thick * STEP * 1.25);
		vec3 back = p - behind;
		float lit = exp(-dot(back, back) * 0.45);
		vec3 tone = mix(uShade * (uPale == 1 ? 1.05 : 1.15), uGlow, clamp(lit * 0.85, 0.0, 1.0));
		sum.rgb += (1.0 - sum.a) * a * tone;
		sum.a += (1.0 - sum.a) * a;
		if (sum.a > 0.95) break;
	}
	return sum;
}

/* Where on screen a point of the world is seen directly. */
vec2 seenAt(vec3 p) {
	vec3 c = unwalk(p - vec3(0.0, uRise, 0.0));
	float cp = cos(uPitch), sp = sin(uPitch);
	vec3 s = vec3(c.x, cp * c.y - sp * c.z, sp * c.y + cp * c.z);
	vec2 screen = s.xy * ${LENS.toFixed(2)} / max(uDist - s.z, 0.004);
	return vec2((screen.x - uShift) * uFit / uAspect, screen.y * uFit) * 0.5 + 0.5;
}

void main() {
	vec2 screen = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0) / uFit;
	screen.x += uShift;
	/* A level ray from a level eye divides nothing by nothing. */
	screen.y += 1e-5;
	/* Past the face there is no cube left to trace. */
	if (uDive >= -0.012) {
		color = vec4(worldAt(uChosen, vUv), 1.0);
		return;
	}
	/* How much of the cube's own air is left between the eye and the face. */
	float near = smoothstep(0.0, 1.5, -uDive);
	float cp = cos(uPitch), sp = sin(uPitch);
	vec3 v = normalize(vec3(screen, -${LENS.toFixed(2)}));
	vec3 d = vec3(v.x, cp * v.y + sp * v.z, -sp * v.y + cp * v.z);
	vec3 o = vec3(0.0, sp * uDist + uRise, cp * uDist);
	vec3 centre = vec3(0.0, uLift, 0.0);
	o = walk(o);
	d = walk(d);
	vec3 eye = o, first = d;
	bool pale = uPale == 1;

	vec3 result = vec3(0.0);
	vec3 carry = vec3(1.0);
	/* Beams and lamp light, kept apart: on a pale sky they stain, not add. */
	vec3 shafts = vec3(0.0);
	float travelled = 0.0;
	float reachFirst = 30.0;

	for (int bounce = 0; bounce < 8; bounce++) {
		vec3 lo = toLocal(o - centre), ld = toLocal(d), normal;
		vec2 hit = box(lo, ld, normal);
		float tb = hit.x > 0.0005 && hit.x < hit.y ? hit.x : NONE;
		float tf = d.y < -0.0005 ? (uFloor - o.y) / d.y : NONE;
		if (tf <= 0.0) tf = NONE;
		float t = min(tb, tf);
		float far = min(t, 30.0);
		if (bounce == 0) reachFirst = far;

		shafts += carry * air(o, d, far);
		shafts += carry * doorAir(lo / uHalf, ld, far / uHalf);

		if (t >= 30.0) {
			/* Rays too long to reach the water mirror the sky as it would. */
			result += carry * sky(vec3(d.x, abs(d.y), d.z));
			break;
		}

		travelled += t;
		vec3 p = o + d * t;

		if (t == tb) {
			vec3 q = (lo + ld * t) / uHalf;
			vec3 n = toWorld(normal);
			/* Face 0 front, 1 right, 2 back, 3 left; also the space behind it. */
			int face = normal.z > 0.5 ? 0 : normal.x > 0.5 ? 1 : normal.z < -0.5 ? 2 : 3;
			vec3 right = vec3(normal.z, 0.0, -normal.x);
			vec2 from = vec2(dot(q, right), q.y);
			float door = abs(normal.y) > 0.5 ? 1.0 : doorway(from);

			if (door < 0.0) {
				/* In a reflection, the picture is that of the point reflected. */
				vec3 on = toWorld((lo + ld * t)) + centre;
				vec3 seen = worldAt(face, seenAt(on));
				/* A door with no frame: only the sky it catches at a slant. */
				float slant = pow(1.0 - clamp(-dot(ld, normal), 0.0, 1.0), 5.0);
				vec3 shine = reflect(d, n);
				shine.y = abs(shine.y);
				result += carry * mix(seen, sky(shine), (0.03 + 0.85 * slant) * near);
				break;
			}

			/* A perfect mirror: every bit of light handed on. Only the lamps lie on it. */
			if (abs(normal.y) < 0.5) {
				float charge = face == uChosen && bounce == 0 ? uHover : 0.0;
				shafts += carry * doorFace(face, from, charge);
			}
			o = p + n * 0.001;
			d = reflect(d, n);
			continue;
		}

		/* Still water. */
		vec2 g = p.xz;
		vec2 swell = vec2(noise(g * 3.0 + uTime * 0.12), noise(g * 3.0 - uTime * 0.1 + 9.0)) - 0.5;
		vec3 n = normalize(vec3(swell.x * 0.006, 1.0, swell.y * 0.006));
		float glance = pow(1.0 - abs(d.y), 3.0);
		vec3 lit = pools(p);
		/* It runs on until the smoke swallows it: no edge, no horizon line. */
		float gone = 1.0 - exp(-max(travelled - 2.6, 0.0) * 0.07);
		/* Whole before the ray's reach runs out, or the cut shows as a line. */
		gone = max(gone, 1.0 - smoothstep(0.048, 0.15, -d.y));
		float mottle = n3(vec3(g * 0.55, 0.35));
		float pit = n3(vec3(g * 2.6, 0.8));
		float mist = smoothstep(0.42, 0.75, n3(vec3(g * 0.2, uTime * 0.012) + drift())) * uSmoke;
		/* Water takes up the sky above its horizon, completing what sits on it. */
		result += carry * gone * sky(vec3(d.x, abs(d.y), d.z));
		carry *= 1.0 - gone;
		vec3 stone = pale
			? mix(uShade, uDeep, 0.35 + mottle * 0.55) * (0.93 + pit * 0.1)
			: uShade * (0.1 + mottle * 0.5) * (0.5 + pit);
		float keep = 0.9 * (0.55 + glance * 0.45);
		if (pale) keep *= 0.7;
		vec3 under = stone * (1.0 - keep);
		vec3 back = vec3(g.x - 0.1, 0.0, g.y + 1.6);
		/* The great light lies along the water in front of itself. */
		under += uGlow * exp(-dot(back, back) * 0.5) * (pale ? 0.1 : 0.12 + pit * 0.1);
		under += lit * (pale ? 0.0 : 0.3 + pit * 0.3);
		under = mix(under, mix(uShade, uGlow, 0.18), mist * 0.5);
		result += carry * under;
		carry *= keep * (1.0 - mist * 0.45);
		/* The doorways light the water before them. */
		for (int i = 0; i < 4; i++) {
			vec2 f = i == 0 ? vec2(0, 1) : i == 1 ? vec2(1, 0) : i == 2 ? vec2(0, -1) : vec2(-1, 0);
			vec2 local = toLocal(p - centre).xz / uHalf;
			shafts += carry * doorWater(i, dot(local, vec2(f.y, -f.x)), dot(local, f) - 1.0);
		}
		o = p + vec3(0.0, 0.001, 0.0);
		d = reflect(d, n);
		if (max(carry.r, max(carry.g, carry.b)) < 0.03) break;
	}

	float most = max(shafts.r, max(shafts.g, shafts.b));
	if (pale) {
		vec3 hue = shafts / max(most, 1e-4);
		result = mix(result, hue * 0.86 + 0.1, clamp(most * 0.8, 0.0, 0.78));
	} else {
		result += shafts;
	}
	vec4 smoke = wisps(eye, first, reachFirst, centre, screen - uLamp);
	result = mix(result, smoke.rgb + (1.0 - smoke.a) * result, near);

	result += (pale ? vec3(0.0) : vec3(0.55, 0.5, 0.75)) * exp(-dot(screen - uLamp, screen - uLamp) * 11.0) * 0.035 * near;
	/* Only the brightest parts are rolled off, so colour stays saturated. */
	result /= 1.0 + max(0.0, max(result.r, max(result.g, result.b)) - 0.85) * 0.8 * near;
	result *= 1.0 - (pale ? 0.14 : 0.45) * near * pow(length(vUv - 0.5) * 1.3, 3.0);
	result += (hash(gl_FragCoord.xy + fract(uTime) * 31.0) - 0.5) * 0.022 * near;
	color = vec4(result, 1.0);
}`;

/**
 * Particles placed by formula, so the same point can be drawn again as its
 * reflection. An image is shown only where the line from the eye to it crosses
 * the mirror itself, with the cube not in the way.
 */
const MOTE_VS = `#version 300 es
precision highp float;
uniform float uTime, uPitch, uYaw, uHalf, uLift, uFloor, uAspect, uFit, uPixel, uStir;
uniform vec4 uPointer;
uniform int uMirror;
uniform float uShift, uDist, uRise;
uniform highp int uPale;
out vec3 vColor;
${LAMPS_GLSL}
${DOOR_GLSL}

float rand(float n) { return fract(sin(n * 91.345) * 47453.5453); }

vec3 place(float i) {
	float a = rand(i) * 6.2831853, h = rand(i + 0.17), k = rand(i + 0.31), j = rand(i + 0.53);
	float radius = 0.55 + h * 1.5;
	a += uTime * 0.07 * (0.5 + j);
	float y = mix(uFloor, 1.25, fract(k + uTime * 0.008 * (0.4 + j)));
	return vec3(cos(a) * radius, y, sin(a) * radius);
}

/* From what the walking camera sees into the world, and back. */
vec3 walk(vec3 v) {
	float c = cos(uYaw), s = sin(uYaw);
	return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
}
vec3 unwalk(vec3 v) {
	float c = cos(uYaw), s = sin(uYaw);
	return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
}

/* The cube stands turned a little, square to nothing the camera starts with. */
const float TURN = ${FACE_TILT.toFixed(4)};
vec3 toLocal(vec3 v) {
	float c = cos(TURN), s = sin(TURN);
	return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
}
vec3 toWorld(vec3 v) {
	float c = cos(TURN), s = sin(TURN);
	return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
}

/* Whether the cube stands between a and b. */
bool blocked(vec3 a, vec3 b) {
	vec3 o = toLocal(a - vec3(0.0, uLift, 0.0)), d = toLocal(b - a);
	vec3 m = 1.0 / d, n = m * o, k = abs(m) * uHalf;
	vec3 lo = -n - k, hi = -n + k;
	float enter = max(max(lo.x, lo.y), lo.z), leave = min(min(hi.x, hi.y), hi.z);
	return enter < leave && enter < 0.999 && leave > 0.001;
}

/* The light a speck of dust catches from the lamps. */
vec3 caught(vec3 p) {
	vec3 sum = vec3(0.0);
	for (int i = 0; i < uCount; i++) {
		vec3 v = p - uFrom[i].xyz, u = uDir[i].xyz;
		float s = dot(v, u);
		if (s <= 0.0 || s >= uDir[i].w) continue;
		float r = 0.06 + s * uSpread;
		vec3 off = v - u * s;
		sum += uTone[i] * exp(-dot(off, off) / (r * r) * 1.8) / (1.0 + s * s * 0.25);
	}
	return sum;
}

void main() {
	float i = float(gl_VertexID);
	float cp = cos(uPitch), sp = sin(uPitch);
	vec3 eye = walk(vec3(0.0, sp * uDist + uRise, cp * uDist));
	vec3 p = place(i);

	/* The cursor stirs the real particle; its reflections follow. */
	vec3 near = unwalk(p - vec3(0.0, uRise, 0.0));
	vec3 view = vec3(near.x, cp * near.y - sp * near.z, sp * near.y + cp * near.z);
	float w = (uDist - view.z) / ${LENS.toFixed(2)};
	float stirred = 0.0;
	if (w > 0.1) {
		vec2 from = view.xy / w - uPointer.xy;
		float reach = exp(-dot(from, from) * 16.0) * uStir;
		stirred = reach;
		vec2 push = normalize(from + 1e-4) * reach * (0.1 + 0.12 * rand(i + 0.7)) + uPointer.zw * reach * 0.06;
		p += walk(vec3(push.x, cp * push.y, -sp * push.y) * w);
	}

	bool seen = true;
	float dim = 1.0;
	vec3 shown = p;
	if (uMirror == 0) {
		seen = !blocked(eye, p);
	} else {
		/* The mirror as a plane n.x = k: 1 top, 2 bottom, 3 floor, 4-7 sides. */
		vec3 face = uMirror == 4 ? vec3(0, 0, 1) : uMirror == 5 ? vec3(1, 0, 0) : uMirror == 6 ? vec3(0, 0, -1) : vec3(-1, 0, 0);
		vec3 n = uMirror == 2 ? vec3(0, -1, 0) : uMirror < 4 ? vec3(0, 1, 0) : toWorld(face);
		float k = uMirror == 1 ? uLift + uHalf : uMirror == 2 ? uHalf - uLift : uMirror == 3 ? uFloor : uHalf;
		float eyeSide = dot(n, eye) - k, side = dot(n, p) - k;
		/* Eye and particle must both be on the polished side. */
		seen = eyeSide > 0.0 && side > 0.0;
		if (seen) {
			shown = p - 2.0 * side * n;
			vec3 at = mix(eye, shown, eyeSide / (eyeSide + side));
			vec3 q = toLocal(at - vec3(0.0, uLift, 0.0));
			if (uMirror < 3) {
				seen = max(abs(q.x), abs(q.z)) < uHalf * 0.96;
				dim = 0.85;
			} else if (uMirror == 3) {
				seen = !blocked(eye, at) && !blocked(at, p);
				dim = 0.35;
			} else {
				vec2 on = vec2(dot(q, vec3(face.z, 0.0, -face.x)), q.y) / uHalf;
				seen = max(abs(on.x), abs(on.y)) < 0.96 && doorway(on) > 0.075;
				if (uPale == 1) seen = false;
				dim = 0.8;
			}
		}
	}

	vec3 turned = unwalk(shown - vec3(0.0, uRise, 0.0));
	vec3 s = vec3(turned.x, cp * turned.y - sp * turned.z, sp * turned.y + cp * turned.z);
	float depth = (uDist - s.z) / ${LENS.toFixed(2)};
	if (!seen || depth < 0.15) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		gl_PointSize = 0.0;
		return;
	}
	gl_Position = vec4((s.x - uShift * depth) * uFit / uAspect, s.y * uFit, 0.0, depth);
	float size = rand(i + 0.9);
	gl_PointSize = uPixel * (size > 0.988 ? 5.0 : 0.8 + size * 1.3) / depth;
	vec3 glint = uTone[int(mod(i, float(uCount)))];
	vec3 beamed = caught(p);
	if (uPale == 1) {
		/* On a pale sky the specks are ash, taking a tint from any beam. */
		vColor = mix(vec3(0.14, 0.13, 0.18), glint * 0.75, clamp(max(beamed.r, beamed.g) + stirred, 0.0, 1.0));
	} else {
		/* Dust shows where a beam passes through it. */
		vColor = (beamed * 2.1 + vec3(0.09, 0.075, 0.13) + glint * stirred * 0.9) * dim * (size > 0.988 ? 0.4 : 1.0);
	}
}`;

/** Round soft sprite. */
const MOTE_FS = `#version 300 es
precision mediump float;
uniform highp int uPale;
in vec3 vColor;
out vec4 color;
void main() {
	float d = length(gl_PointCoord - 0.5) * 2.0;
	float soft = 1.0 - smoothstep(0.3, 1.0, d);
	color = uPale == 1 ? vec4(vColor, soft * 0.55) : vec4(vColor * soft, 1.0);
}`;

/** Copies the offscreen picture to the canvas. */
const BLIT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSource;
out vec4 color;
void main() { color = texture(uSource, vUv); }`;

export { BLIT_FS, MOTE_FS, MOTE_VS, ROOM_FS };
