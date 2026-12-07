import {
	CRUISE_SPEED,
	JUMP_FACTOR,
	RUN_FAR,
	RUN_NEAR,
	RUN_SPAN,
	TRACK,
} from "../const/speed.const";

/**
 * How far the run moves in one frame.
 *
 * @param boost - How deep into the jump, 0 (cruise) to 1.
 * @param dt - Frame time in seconds.
 * @returns World units travelled.
 */
function travelStep(boost: number, dt: number): number {
	return CRUISE_SPEED * (1 + boost * (JUMP_FACTOR - 1)) * dt;
}

/**
 * Where something on the run is now. Matches the arithmetic in the streak
 * shader, so a solid and its trail never part company.
 *
 * @param phase - Starting place along the run, 0 to 1.
 * @param travel - Distance travelled so far.
 * @param speed - This object's own speed multiplier.
 * @param dir - `1` to come toward the camera, `-1` to leave it.
 * @returns Its depth, between {@link RUN_FAR} and {@link RUN_NEAR}.
 */
function runDepth(
	phase: number,
	travel: number,
	speed: number,
	dir: 1 | -1,
): number {
	const along = phase * RUN_SPAN + travel * speed;
	const wrapped = ((along % RUN_SPAN) + RUN_SPAN) % RUN_SPAN;
	return dir > 0 ? RUN_FAR + wrapped : RUN_NEAR - wrapped;
}

/**
 * Sums the track's waves, or their first or second derivative.
 *
 * @param waves - `[amplitude, frequency, phase]` terms.
 * @param distance - Distance along the road.
 * @param order - `0` for position, `1` for slope, `2` for curvature.
 * @returns The sum.
 */
function waveSum(
	waves: readonly (readonly [number, number, number])[],
	distance: number,
	order: 0 | 1 | 2,
): number {
	return waves.reduce((sum, [amp, freq, phase]) => {
		const at = distance * freq + phase;
		if (order === 0) return sum + amp * Math.sin(at);
		if (order === 1) return sum + amp * freq * Math.cos(at);
		return sum - amp * freq * freq * Math.sin(at);
	}, 0);
}

/**
 * Where something at a depth sits relative to a viewer riding the road. The
 * road's own direction at the viewer is taken out, so it always leaves dead
 * ahead and only the bends still to come show. Matches the shaders.
 *
 * @param z - Depth in the scene; negative is ahead.
 * @param travel - Distance the viewer has travelled.
 * @returns Sideways and upward shift as `[x, y]`.
 */
function trackOffset(z: number, travel: number): [number, number] {
	const shift = (waves: typeof TRACK.x | typeof TRACK.y): number =>
		waveSum(waves, travel - z, 0) -
		waveSum(waves, travel, 0) +
		waveSum(waves, travel, 1) * z;
	return [shift(TRACK.x), shift(TRACK.y)];
}

/**
 * Which way the road is pointing and how hard it is turning under the viewer.
 *
 * @param travel - Distance travelled.
 * @returns `yaw` in radians, positive turning right, and sideways `curve`.
 */
function trackHeading(travel: number): { yaw: number; curve: number } {
	return {
		yaw: Math.atan(waveSum(TRACK.x, travel, 1)),
		curve: waveSum(TRACK.x, travel, 2),
	};
}

export { runDepth, trackHeading, trackOffset, travelStep };
