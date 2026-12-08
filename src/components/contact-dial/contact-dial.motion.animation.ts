/** Degrees between neighbouring links on the station. */
const STEP = 72;

/** Seconds in which the spin closes most of the way to a new speed. */
const SPIN_EASE = 0.7;

/** Where one link sits, as a share of the dial's half width. */
type Seat = {
	/** Right of the centre. */
	x: number;
	/** Below the centre, on the screen. */
	y: number;
};

/**
 * @param value - Any number.
 * @returns It, held between 0 and 1.
 */
function unit(value: number): number {
	return Math.min(1, Math.max(0, value));
}

/**
 * @param t - 0 to 1.
 * @returns It, quick to start and long to settle.
 */
function settle(t: number): number {
	return 1 - (1 - unit(t)) ** 4;
}

/**
 * How far in one part of the station is while the whole comes or goes: the hub
 * first, then each link in turn, so that leaving gathers them back first.
 *
 * @param reveal - 0 away, 1 at rest.
 * @param start - Share of the run at which this part sets off.
 * @param span - Share of the run it takes.
 * @returns 0 to 1.
 */
function partAt(reveal: number, start: number, span: number): number {
	return settle((reveal - start) / span);
}

/**
 * @param index - The link.
 * @param turn - The station's turn in degrees; `-72 * k` puts link `k` lowest.
 * @param tilt - How far the plate leans while it comes or goes, in degrees.
 * @param ride - Radius the links ride on.
 * @returns Where the link sits.
 */
function seatFor(
	index: number,
	turn: number,
	tilt: number,
	ride: number,
): Seat {
	const angle = ((index * STEP + turn - 90) * Math.PI) / 180;
	return {
		x: Math.cos(angle) * ride,
		y: -Math.sin(angle) * ride * Math.cos((tilt * Math.PI) / 180),
	};
}

/**
 * @param speed - Present spin in degrees a second.
 * @param goal - The spin it is settling to.
 * @param dt - Seconds since the last frame.
 * @returns The spin after them, the same however the time is cut up.
 */
function spinToward(speed: number, goal: number, dt: number): number {
	return goal + (speed - goal) * Math.exp(-dt / SPIN_EASE);
}

/**
 * @param x - Right of the dial's centre, in pixels.
 * @param y - Below it.
 * @returns The point's bearing in degrees, anticlockwise like the turn.
 */
function bearing(x: number, y: number): number {
	return (Math.atan2(-y, x) * 180) / Math.PI;
}

/**
 * @param degrees - A difference of bearings.
 * @returns The same angle between -180 and 180.
 */
function shortest(degrees: number): number {
	return degrees - Math.round(degrees / 360) * 360;
}

export type { Seat };
export { bearing, partAt, STEP, seatFor, settle, shortest, spinToward };
