/**
 * The doorway on a side face, which is a square from -1 to 1: a tall opening,
 * 0.84 wide and 1.64 tall, standing on the lower edge. The result is negative in
 * the opening.
 *
 * @remarks Shared by the room and the dust, so that the reflected dust stops at
 * the same edge the mirror does.
 */
const DOOR_GLSL = `
float doorway(vec2 on) {
	return max(abs(on.x) - 0.42, abs(on.y + 0.18) - 0.82);
}
`;

/**
 * What is seen through a doorway. The picture is the real space, drawn from the
 * visitor's own eye and lens, so it is read exactly where it is wanted and is
 * never stretched, mirrored or repeated to fill an opening.
 *
 * @remarks Needs `noise` and `uTime`.
 */
const PORTAL_GLSL = `
uniform sampler2D uWorld0, uWorld1, uWorld2, uWorld3;
uniform vec4 uReady;

/* The colour a space throws out of its face. */
vec3 spill(int face) {
	if (face == 0) return vec3(0.25, 0.65, 1.0);
	if (face == 1) return vec3(1.0, 0.55, 0.12);
	if (face == 2) return vec3(0.3, 1.0, 0.7);
	return vec3(0.85, 0.2, 0.85);
}

/* The space behind a face, read from its picture of this screen. */
vec3 worldAt(int face, vec2 uv) {
	uv = clamp(uv, 0.001, 0.999);
	float ready = face == 0 ? uReady.x : face == 1 ? uReady.y : face == 2 ? uReady.z : uReady.w;
	/* Not built yet: a slow dark shimmer in the space's colour. */
	if (ready < 0.5) return spill(face) * (0.03 + 0.1 * pow(noise(uv * 5.0 + uTime * 0.3), 3.0));
	if (face == 0) return textureLod(uWorld0, uv, 0.0).rgb;
	if (face == 1) return textureLod(uWorld1, uv, 0.0).rgb;
	if (face == 2) return textureLod(uWorld2, uv, 0.0).rgb;
	return textureLod(uWorld3, uv, 0.0).rgb;
}
`;

export { DOOR_GLSL, PORTAL_GLSL };
