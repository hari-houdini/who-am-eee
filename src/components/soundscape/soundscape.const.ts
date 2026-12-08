import type { Scape } from "./soundscape.types";

/** How far ahead notes are booked, in seconds. */
const LOOKAHEAD = 6;

/**
 * Abyss, the chosen soundscape: dark and slow, deep in bass, hum and hall. It is
 * made from oscillators and noise as it plays, so there is no recording to
 * license and no seam where a loop joins.
 */
const SCAPE = {
	// Cm9, Abmaj7, Fm11, Ebmaj7.
	chords: [
		{ root: 36, notes: [48, 51, 55, 58, 62] },
		{ root: 32, notes: [48, 51, 55, 56, 63] },
		{ root: 41, notes: [48, 51, 53, 58, 63] },
		{ root: 39, notes: [46, 50, 55, 58, 63] },
	],
	hold: 26,
	blend: 15,
	partials: [1, 0.34, 0.12, 0.05],
	detune: 9,
	unison: 3,
	cutoff: 560,
	drive: 2.8,
	wow: 0.5,
	hall: 9,
	wet: 0.7,
	pad: 0.38,
	sub: 0.3,
	air: 0.035,
	hum: 0.022,
	grain: 0.012,
	density: 0.6,
	level: 0.19,
} as const satisfies Scape;

/** Where the visitor's choice of silence is remembered. */
const MUTE_KEY = "sound-muted";

export { LOOKAHEAD, MUTE_KEY, SCAPE };
