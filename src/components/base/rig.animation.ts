import type { Light, Triple } from "./base.types";

/** Gold lamp, matching the rings. */
const WARM: Triple = [1.0, 0.78, 0.48];
/** Cyan lamp, matching the water. */
const CYAN: Triple = [0.12, 0.76, 1.0];

/** How fast the beams widen, per unit of length. */
const SPREAD = 0.075;

/** A lamp that sweeps: where it stands, which way it rests, and its colour. */
type Sweep = readonly [from: Triple, aim: Triple, color: Triple];

/** The six lamps standing on the water. */
const SWEEPS: readonly Sweep[] = [
	[[-1.5, -0.6, -0.5], [0.4, 2.4, 0.2], CYAN],
	[[1.5, -0.6, -0.5], [-0.4, 2.4, 0.2], WARM],
	[[-0.9, -0.6, -1.7], [-0.2, 2.4, 0.4], WARM],
	[[0.9, -0.6, -1.7], [0.2, 2.4, 0.4], CYAN],
	[[-1.5, -0.6, 1.4], [0, 2.4, -0.4], WARM],
	[[1.5, -0.6, 1.4], [0, 2.4, -0.4], CYAN],
];

/**
 * Turns resting aims into searching ones: each lamp wanders at its own pace.
 *
 * @param time - Seconds since start.
 * @returns The lamps as they point now.
 */
function lightRig(time: number): Light[] {
	return SWEEPS.map(([from, aim, color], index) => {
		const across = Math.sin(time * (0.23 + index * 0.025) + index * 2.1);
		const along = Math.cos(time * (0.17 + index * 0.018) + index * 1.3);
		return {
			from,
			to: [
				from[0] + aim[0] + across * 0.95,
				from[1] + aim[1],
				from[2] + aim[2] + along * 0.6,
			],
			color,
		};
	});
}

export { lightRig, SPREAD };
