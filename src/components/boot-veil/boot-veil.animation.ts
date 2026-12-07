import {
	CEILING,
	LANDING_SECONDS,
	PACE,
	SAMPLES,
	SWEEP_SECONDS,
} from "./boot-veil.const";

/** Where a sweep is and how fast it is going. */
type Moment = {
	/** Progress, 0 to 1. */
	at: number;
	/** Progress a second. */
	speed: number;
};

/**
 * The sweep while there is still something to wait for: it starts from rest and
 * slows toward {@link CEILING} without ever reaching it.
 *
 * @param seconds - Since the screen came up.
 * @returns Where it is.
 */
function creep(seconds: number): Moment {
	const x = Math.max(0, seconds) / PACE;
	const under = 1 + x * x;
	return {
		at: CEILING * (1 - 1 / under),
		speed: (CEILING * 2 * x) / (under * under * PACE),
	};
}

/**
 * The last stretch, once everything is ready. It leaves the waiting sweep at the
 * same speed, so the two read as one motion, and comes to rest at 1.
 *
 * @param from - The waiting sweep at the moment everything was ready.
 * @param elapsed - Seconds the screen had been up by then.
 * @returns How long the stretch takes and where it is along the way.
 */
function landing(
	from: Moment,
	elapsed: number,
): { seconds: number; at: (seconds: number) => number } {
	const left = 1 - from.at;
	const wanted = Math.min(
		LANDING_SECONDS.max,
		Math.max(LANDING_SECONDS.min, SWEEP_SECONDS - elapsed),
	);
	// Any longer at this speed and the curve would run past the end and come back.
	const seconds =
		from.speed > 0 ? Math.min(wanted, (3 * left) / from.speed) : wanted;
	return {
		seconds,
		at(time) {
			const s = Math.min(1, Math.max(0, time / seconds));
			return (
				from.at +
				from.speed * seconds * s * (1 - s) * (1 - s) +
				left * s * s * (3 - 2 * s)
			);
		},
	};
}

/**
 * @param seconds - Length of the stretch.
 * @param at - Progress at a time within it.
 * @returns Evenly spaced progress values, both ends included.
 */
function sample(seconds: number, at: (seconds: number) => number): number[] {
	const count = Math.max(2, Math.ceil(seconds * SAMPLES) + 1);
	return Array.from({ length: count }, (_, index) =>
		at((index / (count - 1)) * seconds),
	);
}

export type { Moment };
export { creep, landing, sample };
