/**
 * @param note - MIDI note number.
 * @returns Its pitch in hertz.
 */
function midiHz(note: number): number {
	return 440 * 2 ** ((note - 69) / 12);
}

/**
 * The soft knee of tape: quiet passes as it is, loud is rounded off.
 *
 * @param drive - How hard the tape is pushed, above zero.
 * @param length - Points in the curve.
 * @returns A shaper curve from -1 to 1 that never exceeds full scale.
 */
function saturationCurve(
	drive: number,
	length = 1025,
): Float32Array<ArrayBuffer> {
	const curve = new Float32Array(length);
	for (let i = 0; i < length; i++) {
		const x = (i / (length - 1)) * 2 - 1;
		curve[i] = Math.tanh(drive * x) / Math.tanh(drive);
	}
	return curve;
}

/**
 * An equal-power fade, so two chords crossing keep the same loudness.
 *
 * @param peak - Level at the loud end.
 * @param rising - Fading in rather than out.
 * @param length - Points in the curve.
 * @returns Levels to hand to `setValueCurveAtTime`.
 */
function fadeCurve(
	peak: number,
	rising: boolean,
	length = 64,
): Float32Array<ArrayBuffer> {
	const curve = new Float32Array(length);
	for (let i = 0; i < length; i++) {
		const part = i / (length - 1);
		curve[i] = peak * Math.sin((rising ? part : 1 - part) * (Math.PI / 2));
	}
	return curve;
}

/**
 * @param length - Points in the curve.
 * @returns A swell from silence to full and back, for a grain.
 */
function bell(length = 32): Float32Array<ArrayBuffer> {
	return Float32Array.from(
		{ length },
		(_, i) => Math.sin((i / (length - 1)) * Math.PI) ** 2,
	);
}

/**
 * Soft noise, weighted toward the low end, that repeats without a click.
 *
 * @param length - Samples in one turn of the loop.
 * @param random - Source of numbers from 0 to 1.
 * @returns Samples between -1 and 1.
 */
function noiseLoop(
	length: number,
	random: () => number = Math.random,
): Float32Array<ArrayBuffer> {
	const spare = Math.floor(length / 8);
	const raw = new Float32Array(length + spare);
	let a = 0;
	let b = 0;
	let c = 0;
	for (let i = 0; i < raw.length; i++) {
		const white = random() * 2 - 1;
		a = 0.99765 * a + white * 0.099046;
		b = 0.963 * b + white * 0.2965164;
		c = 0.57 * c + white * 1.0526913;
		raw[i] = (a + b + c + white * 0.1848) * 0.12;
	}
	const loop = raw.slice(0, length);
	// What follows the end is folded over the start, so the join cannot be heard.
	for (let i = 0; i < spare; i++) {
		const part = (i / spare) * (Math.PI / 2);
		loop[i] =
			(raw[i] as number) * Math.sin(part) +
			(raw[length + i] as number) * Math.cos(part);
	}
	return loop.map((v) => Math.max(-1, Math.min(1, v)));
}

/**
 * One ear of a large hall: a dense tail that darkens as it dies.
 *
 * @param length - Samples until silence.
 * @param random - Source of numbers from 0 to 1.
 * @returns An impulse response.
 */
function hallImpulse(
	length: number,
	random: () => number = Math.random,
): Float32Array<ArrayBuffer> {
	const impulse = new Float32Array(length);
	let smooth = 0;
	for (let i = 0; i < length; i++) {
		const part = i / length;
		// The walls are some way off, and take the highs first.
		const arrive = Math.min(1, part * 40);
		smooth += (random() * 2 - 1 - smooth) * (0.65 - 0.55 * part);
		impulse[i] = smooth * arrive * Math.exp(-6.9 * part);
	}
	return impulse;
}

export { bell, fadeCurve, hallImpulse, midiHz, noiseLoop, saturationCurve };
