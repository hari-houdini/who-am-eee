/**
 * Shroud, the chosen floor: deep black velvet lying in slow folds to the
 * horizon, seen only by the sheen on its crests. The cursor presses a hollow
 * into it and leaves rings; a press snaps a wave through it.
 */
const SHROUD_GLSL = `
const float HMAX = 0.34;

float folds(vec2 g) {
	vec2 q = g * 1.9;
	float warp = noise(q * 0.8 + vec2(uTime * 0.09, 0.0));
	float a = noise(q + vec2(warp * 2.2, -uTime * 0.07));
	float b = noise(q * 2.3 + vec2(-uTime * 0.1, warp * 1.6));
	float ridge = 1.0 - abs(a * 2.0 - 1.0);
	return ridge * ridge * ridge * 0.75 + (1.0 - abs(b * 2.0 - 1.0)) * 0.2;
}

float height(vec2 g) {
	float h = 0.025 + 0.2 * folds(g) * (1.0 - 0.9 * reach(g)) + 0.075 * wave(g);
	return clamp(h, 0.0, HMAX - 0.01);
}

vec4 floorTone(vec3 p, vec3 n, vec3 d) {
	float across = 1.0 - abs(dot(n, d));
	float sheen = pow(across, 5.0);
	float lit = 0.25 + 0.75 * clamp((p.y - uFloor) / 0.16, 0.0, 1.0);
	vec3 col = velvet(n) * (sheen * 0.95 + pow(across, 2.5) * 0.045) * lit;
	col += uTint * abs(wave(p.xz)) * sheen * 1.8;
	col += uTint * reach(p.xz) * pow(across, 2.0) * 0.28;
	return vec4(col + floorGlow(p, n, d), 0.0);
}
`;

export { SHROUD_GLSL };
