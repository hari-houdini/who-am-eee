import { DROP_SLOTS } from "../../shared/const/space.const";

/**
 * Value-noise helpers shared by the sky and the corona. Hash-based, so no
 * texture is fetched and nothing has to load.
 */
const NOISE_GLSL = /* glsl */ `
float h31(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}
float vnoise(vec3 x) {
	vec3 i = floor(x);
	vec3 f = fract(x);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x),
			mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x),
			mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y),
		f.z);
}
float fbm(vec3 p) {
	float a = 0.5;
	float s = 0.0;
	for (int i = 0; i < 5; i++) {
		s += a * vnoise(p);
		p = p * 2.03 + vec3(1.7, 9.2, 3.1);
		a *= 0.5;
	}
	return s;
}
`;

/** Sky dome vertex shader: passes the direction the pixel looks in. */
const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
	vDir = normalize(position);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Sky dome fragment shader: horizon glow, fbm nebula, a milky band and three
 * layers of cell-hashed stars. Stars are never smaller than a pixel, so they
 * dim instead of shimmering out when far.
 */
const SKY_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uNebA;
uniform vec3 uNebB;
uniform vec3 uNebC;
uniform float uTime;
uniform float uStars;
uniform float uNeb;
uniform float uBand;
uniform float uVoid;
varying vec3 vDir;
${NOISE_GLSL}
vec3 starLayer(vec3 d, float scale, float density, float seed) {
	vec3 p = d * scale;
	vec3 id = floor(p);
	vec3 f = fract(p);
	float h = h31(id + seed);
	if (h > density) return vec3(0.0);
	vec3 c = vec3(h31(id + seed + 1.3), h31(id + seed + 2.7), h31(id + seed + 4.1)) * 0.6 + 0.2;
	float size0 = 0.05 + 0.09 * h31(id + seed + 9.0);
	float size = max(size0, length(fwidth(p)) * 1.1);
	float b = smoothstep(size, 0.0, length(f - c));
	float dim = min(1.0, (size0 * size0) / (size * size));
	float tw = 0.78 + 0.22 * sin(uTime * (1.0 + h * 6.0) + h * 60.0);
	float lum = 0.5 + 2.2 * pow(h31(id + seed + 7.0), 4.0);
	vec3 tint = mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.86, 0.68), h31(id + seed + 5.5));
	return tint * (b * b * dim * tw * lum);
}
void main() {
	vec3 d = normalize(vDir);
	float up = clamp(d.y, 0.0, 1.0);
	vec3 col = mix(uHorizon, uZenith, pow(up, 0.45));
	col += uHorizon * exp(-max(d.y, 0.0) * 9.0) * 0.9 * (1.0 - uVoid);
	col = mix(col, uZenith, uVoid);

	vec3 bn = normalize(vec3(0.3, 0.8, -0.5));
	float band = exp(-pow(dot(d, bn) * 3.2, 2.0));

	vec3 q = d * 2.2;
	float w = fbm(q * 1.4 + fbm(q * 2.7 + uTime * 0.004) * 1.3);
	float n1 = smoothstep(0.35, 0.85, w);
	float n2 = smoothstep(0.45, 0.9, fbm(q * 3.1 + 7.0));
	vec3 neb = (mix(uNebA, uNebB, w) * n1 + uNebC * n2 * 0.7) * uNeb * (0.3 + band * uBand * 1.5);
	float above = max(smoothstep(-0.02, 0.22, d.y), uVoid);
	col += neb * 0.6 * above;

	vec3 st = starLayer(d, 18.0, uStars * 0.04, 11.0) * 0.6
		+ starLayer(d, 38.0, uStars * 0.3, 1.0)
		+ starLayer(d, 70.0, uStars * 0.4, 2.0)
		+ starLayer(d, 130.0, uStars * 0.5, 3.0) * 0.8;
	col += st * (1.0 + band * uBand * 2.2) * max(smoothstep(-0.02, 0.12, d.y), uVoid) * 1.5;

	col = mix(col, uHorizon * 0.4, smoothstep(0.0, -0.25, d.y) * (1.0 - uVoid));
	gl_FragColor = vec4(col, 1.0);
}
`;

/** Water vertex shader: Reflector's projective texture lookup plus world position. */
const WATER_VERT = /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vWorld;
void main() {
	vUv = textureMatrix * vec4(position, 1.0);
	vec4 wp = modelMatrix * vec4(position, 1.0);
	vWorld = wp.xyz;
	gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

/**
 * Water fragment shader. Eight travelling waves and {@link DROP_SLOTS} expanding
 * rings give a slope; the slope bends the mirror image, and Fresnel decides how
 * much of it shows.
 */
const WATER_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec3 color;
uniform float uTime;
uniform float uRipple;
uniform float uReflect;
uniform float uFogDensity;
uniform vec3 uDeep;
uniform vec3 uFog;
uniform vec4 uDrops[${DROP_SLOTS}];
varying vec4 vUv;
varying vec3 vWorld;

const vec4 WAVES[8] = vec4[8](
	vec4(0.05, 1.0, 2.2, 0.040),
	vec4(0.97, 0.24, 0.9, 0.045),
	vec4(-0.6, 0.8, 1.7, 0.030),
	vec4(0.2, 0.98, 3.4, 0.022),
	vec4(-0.9, -0.43, 4.6, 0.011),
	vec4(0.5, -0.86, 7.3, 0.007),
	vec4(0.99, -0.1, 11.0, 0.0045),
	vec4(-0.3, 0.95, 17.0, 0.003)
);

vec2 slope(vec2 p, float t) {
	vec2 g = vec2(0.0);
	for (int i = 0; i < 8; i++) {
		vec4 w = WAVES[i];
		vec2 dir = normalize(w.xy);
		float omega = sqrt(9.8 * w.z) * 0.35;
		g += dir * (w.w * w.z * cos(w.z * dot(dir, p) - omega * t));
	}
	for (int i = 0; i < ${DROP_SLOTS}; i++) {
		vec4 dr = uDrops[i];
		float age = t - dr.z;
		if (age < 0.0 || age > 9.0) continue;
		vec2 off = p - dr.xy;
		float r = length(off) + 1e-4;
		float front = 3.2 * age;
		float env = exp(-pow((r - front) * 0.42, 2.0)) * exp(-age * 0.5) * dr.w;
		g += (off / r) * (cos((r - front) * 6.5) * 6.5 * 0.05 * env);
	}
	return g;
}

void main() {
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 V = toEye / dist;
	vec2 g = slope(vWorld.xz, uTime) * uRipple / (1.0 + dist * 0.012);
	vec3 N = normalize(vec3(-g.x, 1.0, -g.y));

	vec2 uv = vUv.xy / vUv.w + g * 0.4;
	float blur = 0.0008 + dist * 0.00004 + length(g) * 0.004;
	vec3 refl = texture2D(tDiffuse, uv).rgb * 0.4
		+ texture2D(tDiffuse, uv + vec2(blur, 0.0)).rgb * 0.15
		+ texture2D(tDiffuse, uv - vec2(blur, 0.0)).rgb * 0.15
		+ texture2D(tDiffuse, uv + vec2(0.0, blur)).rgb * 0.15
		+ texture2D(tDiffuse, uv - vec2(0.0, blur)).rgb * 0.15;

	float fres = pow(1.0 - max(dot(N, V), 0.0), 5.0);
	float k = clamp(mix(0.14, 1.0, fres) * uReflect, 0.0, 1.0);
	vec3 col = mix(uDeep, refl, k);

	float fog = (1.0 - exp(-pow(uFogDensity * dist, 2.0))) * 0.6;
	col = mix(col, uFog * 0.5, fog);
	gl_FragColor = vec4(col, 1.0);
}
`;

/** Billboard vertex shader shared by the corona and the glow planes. */
const BILLBOARD_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** Soft radial glow with an optional horizontal anamorphic streak. */
const GLOW_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uStreak;
varying vec2 vUv;
void main() {
	vec2 p = (vUv - 0.5) * 2.0;
	float r = length(p);
	float core = exp(-r * 7.0) * 1.4 + exp(-r * 2.4) * 0.35;
	float streak = exp(-abs(p.y) * 55.0) * exp(-abs(p.x) * 2.6) * uStreak;
	float edge = smoothstep(1.0, 0.7, r);
	gl_FragColor = vec4(uColor * (core * edge + streak) * uIntensity, 1.0);
}
`;

/**
 * Throws away broken pixels before bloom sees them. One not-a-number or
 * infinite value would otherwise be blurred across the whole frame as black.
 */
const GUARD_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tDiffuse;
varying vec2 vUv;
float sane(float v) {
	return v >= 0.0 && v < 4000.0 ? v : 0.0;
}
void main() {
	vec4 c = texture2D(tDiffuse, vUv);
	gl_FragColor = vec4(sane(c.r), sane(c.g), sane(c.b), 1.0);
}
`;

/** Final pass: chromatic fringe, vignette and film grain, in display space. */
const FX_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uFringe;
uniform float uVignette;
uniform float uGrain;
uniform float uRush;
uniform vec2 uCentre;
varying vec2 vUv;
float rnd(vec2 p) {
	return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
void main() {
	vec2 c = vUv - 0.5;
	float r2 = dot(c, c);
	vec2 off = c * r2 * uFringe;
	vec3 col = vec3(
		texture2D(tDiffuse, vUv - off).r,
		texture2D(tDiffuse, vUv).g,
		texture2D(tDiffuse, vUv + off).b);
	if (uRush > 0.0) {
		// Everything smears away from the point being flown at.
		vec2 away = vUv - uCentre;
		float jitter = rnd(vUv * 913.0 + fract(uTime));
		vec3 acc = col;
		for (int i = 0; i < 9; i++) {
			float s = (float(i) + jitter) / 9.0 * uRush * 0.085;
			acc += texture2D(tDiffuse, vUv - away * s).rgb;
		}
		col = mix(col, acc / 10.0, smoothstep(0.06, 0.42, length(away)));
	}
	col *= 1.0 - uVignette * smoothstep(0.1, 0.62, r2 * 2.0);
	col += (rnd(vUv * 1731.0 + fract(uTime) * 91.0) - 0.5) * uGrain;
	gl_FragColor = vec4(col, 1.0);
}
`;

export {
	BILLBOARD_VERT,
	FX_FRAG,
	GLOW_FRAG,
	GUARD_FRAG,
	NOISE_GLSL,
	SKY_FRAG,
	SKY_VERT,
	WATER_FRAG,
	WATER_VERT,
};
