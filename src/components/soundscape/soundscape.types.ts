/** One chord of a soundscape's slow cycle, as MIDI note numbers. */
type Chord = {
	/** The note the sub-bass drone sits on. */
	root: number;
	/** The notes of the pad above it. */
	notes: readonly number[];
};

/** Everything a soundscape is made of. */
type Scape = {
	/** Chords, cycled without end. */
	chords: readonly Chord[];
	/** Seconds from one chord's arrival to the next. */
	hold: number;
	/** Seconds one chord takes to dissolve into the next. */
	blend: number;
	/** Strength of each harmonic of a pad voice, from the fundamental up. */
	partials: readonly number[];
	/** Cents between the two or three oscillators of a note. */
	detune: number;
	/** Oscillators a note is made of. */
	unison: number;
	/** Pad low-pass in hertz, about which it slowly moves. */
	cutoff: number;
	/** Tape saturation: 1 is barely, 3 is warm and thick. */
	drive: number;
	/** Tape wow, 0 to 1. */
	wow: number;
	/** Seconds the hall rings. */
	hall: number;
	/** How much of the sound goes to the hall, 0 to 1. */
	wet: number;
	/** Level of the pad. */
	pad: number;
	/** Level of the sub-bass drone. */
	sub: number;
	/** Level of the moving air. */
	air: number;
	/** Level of the electrical hum. */
	hum: number;
	/** Level of the grains. */
	grain: number;
	/** Grains a second, on average. */
	density: number;
	/** Final trim, which keeps it quiet. */
	level: number;
};

export type { Chord, Scape };
