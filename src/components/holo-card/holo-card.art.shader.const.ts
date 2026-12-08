/** A single triangle that covers the whole picture. */
const ART_VERT = /* glsl */ `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
	vUv = aPosition * 0.5 + 0.5;
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

/**
 * The Doppler card's painting: light streaks rushing past a focus 44% down the
 * card, blue ahead and red behind, kept dark at the foot where the words sit.
 */
const ART_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

/* One channel of the Doppler streaks, shifted along the line of flight. */
float lanes(vec2 q, float shift) {
	float v = 0.0;
	for (int layer = 0; layer < 3; layer++) {
		float l = float(layer);
		float rows = 55.0 + l * 48.0;
		float row = floor(q.y * rows);
		float h = hash(vec2(row, l + 3.0));
		float off = (fract(q.y * rows) - 0.5) * 2.0;
		float x = fract(q.x * (0.5 + h) + h * 7.0 + shift);
		float dash = smoothstep(0.0, 0.7, x) * smoothstep(0.78, 0.7, x);
		v += dash * dash * exp(-off * off * 5.0) * step(0.45, h) * (0.4 + 1.6 * h * h);
	}
	return v;
}

/* The shift in colour of things rushing at you and away. */
vec3 doppler(vec2 p) {
	float c = cos(-0.72);
	float s = sin(-0.72);
	vec2 q = mat2(c, s, -s, c) * p;
	float ahead = smoothstep(-0.26, 0.34, q.x);
	vec3 tint = mix(vec3(1.0, 0.09, 0.12), vec3(1.0, 0.55, 0.25), smoothstep(0.05, 0.42, ahead));
	tint = mix(tint, vec3(0.95, 0.98, 1.0), smoothstep(0.4, 0.55, ahead));
	tint = mix(tint, vec3(0.12, 0.45, 1.0), smoothstep(0.58, 0.9, ahead));
	vec2 bent = vec2(q.x, q.y * (1.0 + 0.55 * q.x));
	float split = 0.012 + abs(q.x) * 0.03;
	vec3 fringe = vec3(lanes(bent, -split), lanes(bent, 0.0), lanes(bent, split));
	float band = exp(-q.y * q.y * 22.0);
	vec3 col = vec3(0.01, 0.006, 0.025) + tint * 0.14 * band;
	col += mix(tint, fringe, 0.3) * fringe * (0.25 + band * 1.5);
	col += tint * exp(-abs(q.y) * 55.0) * exp(-abs(q.x) * 2.2) * 1.3;
	col += vec3(1.0) * 0.0016 / (dot(p, p) + 0.0022);
	return col;
}

void main() {
	vec2 p = vec2(vUv.x - 0.5, (vUv.y - 0.56) * 1.4);
	vec3 col = doppler(p);
	col = col / (1.0 + col * 0.45) * 1.2;
	col *= mix(0.16, 1.0, smoothstep(0.0, 0.45, vUv.y));
	col *= mix(1.0, 0.6, smoothstep(0.84, 1.0, vUv.y));
	col += (hash(vUv * 931.0) - 0.5) / 90.0;
	gl_FragColor = vec4(col, 1.0);
}
`;

export { ART_FRAG, ART_VERT };
