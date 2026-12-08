import { TRACK } from "../../shared/const/speed.const";

/**
 * Writes one axis of the road as GLSL.
 *
 * @param waves - `[amplitude, frequency, phase]` terms.
 * @param slope - Whether to write the derivative instead.
 * @returns An expression in `d`.
 */
function wave(
	waves: readonly (readonly [number, number, number])[],
	slope: boolean,
): string {
	return waves
		.map(([amp, freq, phase]) =>
			slope
				? `${(amp * freq).toFixed(6)} * cos(d * ${freq.toFixed(5)} + ${phase.toFixed(3)})`
				: `${amp.toFixed(3)} * sin(d * ${freq.toFixed(5)} + ${phase.toFixed(3)})`,
		)
		.join(" + ");
}

/** The road in GLSL; the twin of `trackOffset` in the speed utils. */
const TRACK_GLSL = /* glsl */ `
vec2 road(float d) {
	return vec2(${wave(TRACK.x, false)}, ${wave(TRACK.y, false)});
}
vec2 roadSlope(float d) {
	return vec2(${wave(TRACK.x, true)}, ${wave(TRACK.y, true)});
}
vec2 trackOffset(float z, float travel) {
	return road(travel - z) - road(travel) + roadSlope(travel) * z;
}
`;

export { TRACK_GLSL };
