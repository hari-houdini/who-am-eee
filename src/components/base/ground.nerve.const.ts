/**
 * Nerve: light running in the creases of the velvet, from the horizon in to the
 * cube, and the same web hung faintly across the sky. The cursor wakes the web
 * round it and joins itself to the cube; a press fires a pulse along the web
 * that the cube's doors answer.
 */
const NERVE_GLSL = `
float crease(vec2 g, float power) {
	return pow(1.0 - abs(noise(g) * 2.0 - 1.0), power);
}

/* Trunks running in to the middle, and the branches between them. */
float web(vec2 g) {
	float r = length(g);
	float bent = noise(g * 1.4) * 4.2 + noise(g * 4.1) * 1.3;
	/* Hair-fine, so that they read as filaments and not as bands. */
	float trunk = pow(0.5 + 0.5 * sin(atan(g.y, g.x + 1e-5) * 13.0 + bent), 260.0);
	float branch = crease(g * 2.6 + vec2(noise(g * 1.9), noise(g * 1.9 + 7.0)) * 1.6, 70.0);
	return max(trunk * smoothstep(0.25, 0.7, r), branch * 0.65);
}

/* The charge a press sends through, as far off as this point. */
float shot(float away) {
	if (uPress.w <= 0.0) return 0.0;
	float x = away - uPress.z * 2.6;
	return exp(-x * x * 14.0) * exp(-uPress.z * 0.7);
}

vec3 floorGlow(vec3 p, vec3 n, vec3 d) {
	vec2 g = p.xz;
	float r = length(g);
	float far = exp(-max(r - 2.0, 0.0) * 0.24);
	if (far < 0.04) return vec3(0.0);
	float line = web(g);
	/* Signals travelling inward. */
	float flow = pow(0.5 + 0.5 * sin(r * 4.4 + uTime * 2.6 + noise(g * 0.9) * 5.0), 9.0);
	vec3 hue = mix(IRIS, CYAN, flow);
	float near = exp(-dot(g - uPoint.xy, g - uPoint.xy) * 2.6) * uPoint.z;
	vec3 col = hue * line * (0.3 + 2.4 * flow) * far;
	col += uTint * line * near * 4.0;
	col += mix(uTint, vec3(1.0), 0.4) * line * shot(length(g - uPress.xy)) * 4.0;
	/* A living thread from the cursor to the cube. */
	if (uPoint.z > 0.01) {
		float along = clamp(dot(g, uPoint.xy) / max(dot(uPoint.xy, uPoint.xy), 1e-4), 0.0, 1.0);
		vec2 side = normalize(vec2(-uPoint.y, uPoint.x) + 1e-5);
		float jag = (noise(vec2(along * 9.0, uTime * 3.0)) - 0.5) * 0.16 * sin(along * 3.14159);
		float off = length(g - uPoint.xy * along - side * jag);
		col += mix(GOLD, vec3(1.0), 0.25) * (exp(-off * off * 1100.0) * 2.6 + exp(-off * 14.0) * 0.3) * uPoint.z;
	}
	return col;
}

/* The web again, high and faint, where the rays escape. */
vec3 airGlow(vec3 o, vec3 d, float tmax) {
	if (tmax < 29.95 || d.y < 0.0) return vec3(0.0);
	vec2 g = d.xz / (d.y + 0.16) * 1.4;
	float r = length(g);
	float line = web(g);
	float flow = pow(0.5 + 0.5 * sin(r * 3.2 + uTime * 1.7 + noise(g * 0.9) * 5.0), 9.0);
	float rise = smoothstep(0.0, 0.05, d.y) * exp(-d.y * 1.2);
	vec3 col = mix(IRIS, ROSE, 0.5 + 0.5 * sin(g.x * 0.7)) * line * (0.4 + 2.2 * flow) * rise;
	return col + uTint * line * shot(abs(7.0 - r)) * rise * 2.0;
}
`;

export { NERVE_GLSL };
