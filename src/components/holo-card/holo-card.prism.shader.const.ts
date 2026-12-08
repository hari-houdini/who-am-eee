/**
 * The painting of a project: a cluster of crystal among the Prism's lights. What
 * is built of it (`uDone`) is solid glass; what is not is only light. `uSeed`
 * turns each project's cluster its own way. Painted once, to a still.
 */
const PRISM_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uDone;
uniform float uSeed;
uniform vec3 uTint;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
mat2 rot(float a) {
	return mat2(cos(a), sin(a), -sin(a), cos(a));
}
float spike(vec3 p, float r, float h) {
	vec2 q = abs(p.xz);
	float side = max(q.x * 0.866 + q.y * 0.5, q.y);
	return max(max(side - r, -p.y), (p.y - h) * 0.52 + side * 0.85);
}
float full(vec3 p) {
	p.y += 1.0;
	p.xz *= rot(uSeed * 1.9 + 0.35);
	float d = spike(p, 0.3, 2.15);
	vec3 q = p; q.xy *= rot(0.5); d = min(d, spike(q, 0.21, 1.55));
	q = p; q.xy *= rot(-0.62); d = min(d, spike(q, 0.18, 1.35));
	q = p; q.zy *= rot(0.55); d = min(d, spike(q, 0.16, 1.15));
	q = p; q.zy *= rot(-0.45); q.xy *= rot(0.25); d = min(d, spike(q, 0.2, 1.4));
	return d * 0.85;
}
float cut(vec3 p) {
	return p.y + 0.16 * p.x - mix(-1.0, 1.15, uDone);
}
float solid(vec3 p) {
	return max(full(p), cut(p));
}

vec3 backdrop(vec3 d) {
	vec3 col = mix(vec3(0.03, 0.035, 0.11), vec3(0.003, 0.004, 0.014), smoothstep(-0.15, 0.45, d.y));
	col += uTint * exp(-abs(d.y + 0.04) * 7.0) * 0.1;
	col += vec3(0.2, 0.85, 1.0) * exp(-abs(d.x + d.y * 0.6 + 0.3 - uSeed * 0.2) * 55.0) * 0.22;
	col += vec3(0.7, 1.0, 0.25) * exp(-abs(d.x - d.y * 0.4 - 0.34 + uSeed * 0.11) * 90.0) * 0.15;
	col += vec3(0.8) * step(0.997, hash(floor(d.xy * 240.0))) * 0.6;
	return col;
}
vec3 env(vec3 d) {
	vec3 col = backdrop(d);
	col += vec3(1.0, 0.97, 0.95) * smoothstep(0.9, 0.98, dot(d, normalize(vec3(-0.3, 0.8, -0.5)))) * 4.0;
	col += vec3(0.15, 0.8, 1.0) * pow(max(1.0 - abs(d.x + 0.8) * 3.0, 0.0), 2.0) * 2.6;
	col += vec3(0.75, 1.0, 0.2) * pow(max(1.0 - abs(d.x - 0.85) * 4.0, 0.0), 2.0) * 2.0;
	col += uTint * pow(max(1.0 - abs(d.y + 0.65) * 2.5, 0.0), 2.0) * 1.6;
	vec3 band = 0.5 + 0.5 * cos(6.2831 * (d.y * 1.3 + d.x * 0.5 + vec3(0.0, 0.33, 0.67)));
	col += band * pow(max(sin(d.y * 11.0 + d.x * 6.0), 0.0), 10.0) * smoothstep(0.0, 0.5, d.z) * 1.1;
	return col;
}
vec3 normalAt(vec3 p) {
	vec2 e = vec2(0.004, -0.004);
	return normalize(e.xyy * solid(p + e.xyy) + e.yyx * solid(p + e.yyx)
		+ e.yxy * solid(p + e.yxy) + e.xxx * solid(p + e.xxx));
}
/* The body is how much of the object is here; the rest of the sheet is only as
   solid as it is bright, so the glass stays clear around it. */
void finish(vec3 col, float body) {
	col = max(col, 0.0);
	col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
	col = pow(col, vec3(0.4545));
	col += (hash(vUv * 913.0) - 0.5) / 70.0;
	float lit = max(col.r, max(col.g, col.b));
	float alpha = max(body, smoothstep(0.18, 0.9, lit));
	vec2 v = abs(vUv - 0.5) * 2.0;
	alpha *= smoothstep(1.0, 0.82, max(v.x, v.y));
	gl_FragColor = vec4(col * alpha, alpha);
}
void main() {
	vec3 ro = vec3(0.0, 0.8, -4.3);
	vec3 f = normalize(-ro);
	vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f));
	vec2 s = vec2(vUv.x - 0.5, (vUv.y - 0.69) * 1.4);
	vec3 rd = normalize(f * 1.22 + r * s.x + cross(f, r) * s.y);
	float t = 2.4;
	float hitAt = -1.0;
	float ghost = 0.0;
	for (int i = 0; i < 220; i++) {
		vec3 p = ro + rd * t;
		float d = solid(p);
		if (d < 0.0015) { hitAt = t; break; }
		float whole = abs(full(p));
		float stride = min(d, max(whole, 0.01));
		if (d > 0.03) ghost += exp(-whole * 150.0) * stride;
		t += max(stride, 0.004);
		if (t > 6.5) break;
	}
	vec3 col = backdrop(rd);
	if (hitAt > 0.0) {
		vec3 p = ro + rd * hitAt;
		vec3 n = normalAt(p);
		float facing = clamp(dot(-rd, n), 0.0, 1.0);
		vec3 inward = refract(rd, n, 0.67);
		vec3 q = p - n * 0.012;
		float len = 0.012;
		for (int i = 0; i < 48; i++) {
			float d = -solid(q);
			if (d < 0.001) break;
			float stride = max(d * 0.8, 0.006);
			q += inward * stride;
			len += stride;
		}
		vec3 back = -normalAt(q);
		vec3 through;
		for (int c = 0; c < 3; c++) {
			float ior = 1.42 + 0.09 * float(c);
			vec3 out_ = refract(inward, back, ior);
			if (dot(out_, out_) < 0.5) out_ = reflect(inward, back);
			vec3 seen = env(out_);
			if (c == 0) through.r = seen.r;
			else if (c == 1) through.g = seen.g;
			else through.b = seen.b;
		}
		through *= mix(vec3(1.0), uTint + 0.3, 0.5) * exp(-len * 0.2);
		through += uTint * len * 0.22;
		float fres = 0.05 + 0.95 * pow(1.0 - facing, 4.0);
		col = mix(through, env(reflect(rd, n)), fres);
		col += uTint * pow(1.0 - facing, 2.0) * 0.45;
		col += mix(uTint, vec3(1.0), 0.6) * exp(-abs(cut(p)) * 55.0) * 1.8;
	}
	col += mix(uTint, vec3(0.7, 0.9, 1.0), 0.4) * min(ghost * 3.0, 0.45);
	finish(col, hitAt > 0.0 ? 0.96 : 0.0);
}
`;

/** Colour of each project, matching its card's accent: acid, pink, cyan. */
const PRISM_TINTS = [
	[0.5, 1.0, 0.3],
	[1.0, 0.2, 0.55],
	[0.1, 0.85, 1.0],
] as const;

export { PRISM_FRAG, PRISM_TINTS };
