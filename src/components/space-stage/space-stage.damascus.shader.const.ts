/**
 * GLSL for pattern-welded ("damascus") steel in the mosaic pattern: diamonds.
 *
 * @remarks The patterns are laid out in world space on whichever plane the
 * face points along, so neighbouring blocks read as one forged billet that was
 * cut, not as a texture stamped on each box.
 */
const DAMASCUS_GLSL = /* glsl */ `
varying vec3 vDamascus;
float dHash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float dNoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(dHash(i), dHash(i + vec2(1.0, 0.0)), f.x),
		mix(dHash(i + vec2(0.0, 1.0)), dHash(i + vec2(1.0, 1.0)), f.x),
		f.y);
}
float dFbm(vec2 p) {
	float a = 0.5;
	float s = 0.0;
	for (int i = 0; i < 4; i++) {
		s += a * dNoise(p);
		p = p * 2.03 + 17.0;
		a *= 0.5;
	}
	return s;
}
float bands(float s) {
	return smoothstep(0.38, 0.62, 0.5 + 0.5 * sin(s * 6.2831853));
}
float damascus(vec2 p) {
	p *= 1.9;
	float warp = dFbm(p * 0.55) * 4.0;
	vec2 q = vec2(p.x + p.y, p.x - p.y) * 0.8;
	vec2 id = floor(q);
	vec2 f = fract(q) - 0.5;
	float d = max(abs(f.x), abs(f.y));
	float parity = mod(id.x + id.y, 2.0);
	float m = bands(d * 3.2 + parity * 0.5 + warp * 0.05);
	return clamp(m, 0.0, 1.0);
}
`;

/** Vertex addition: hands the fragment shader the block's world position. */
const DAMASCUS_VERT = /* glsl */ `
vec4 dWorld = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
	dWorld = instanceMatrix * dWorld;
#endif
vDamascus = (modelMatrix * dWorld).xyz;
`;

/**
 * Fragment addition: picks the plane the face points along, reads the pattern
 * there and turns it into steel colour, roughness and metalness.
 */
const DAMASCUS_FRAG = /* glsl */ `
vec3 dFace = normalize(cross(dFdx(vDamascus), dFdy(vDamascus)));
vec3 dAbs = abs(dFace);
vec2 dPlane = dAbs.x > 0.6 ? vDamascus.zy : (dAbs.y > 0.6 ? vDamascus.xz : vDamascus.xy);
float dPat = damascus(dPlane);
float dEtch = dPat;
`;

export { DAMASCUS_FRAG, DAMASCUS_GLSL, DAMASCUS_VERT };
