import {
	bell,
	fadeCurve,
	hallImpulse,
	midiHz,
	noiseLoop,
	saturationCurve,
} from "./soundscape.signal.utils";
import type { Chord, Scape } from "./soundscape.types";

/** A soundscape that is playing. */
type Playing = {
	/** Books every note and grain that begins before the given time. */
	schedule(until: number): void;
	/** Moves its loudness to a level over some seconds. */
	fade(level: number, seconds: number): void;
};

/**
 * Builds a soundscape and starts its endless parts: the drone, the air and the
 * hum. Chords and grains are booked a little ahead by {@link Playing.schedule},
 * so it can run for ever without ever repeating itself exactly.
 *
 * @param context - Live or offline audio context.
 * @param scape - What to play.
 * @param out - Where to send it.
 * @returns The playing soundscape, silent until faded up.
 */
function createSoundscape(
	context: BaseAudioContext,
	scape: Scape,
	out: AudioNode,
): Playing {
	const start = context.currentTime;
	const rate = context.sampleRate;

	const gain = (level: number, ...to: AudioNode[]): GainNode => {
		const node = new GainNode(context, { gain: level });
		for (const target of to) node.connect(target);
		return node;
	};
	const filter = (
		type: BiquadFilterType,
		frequency: number,
		Q: number,
		to: AudioNode,
	): BiquadFilterNode => {
		const node = new BiquadFilterNode(context, { type, frequency, Q });
		node.connect(to);
		return node;
	};
	const tone = (frequency: number, to: AudioNode): OscillatorNode => {
		const node = new OscillatorNode(context, { frequency });
		node.connect(to);
		node.start(start);
		return node;
	};
	/** A very slow wave added onto a setting. */
	const sway = (param: AudioParam, hertz: number, depth: number): void => {
		const amount = gain(depth);
		amount.connect(param);
		tone(hertz, amount);
	};

	// Faded as a whole, then trimmed to its quiet level.
	const master = gain(0, gain(scape.level, out));

	// The hall: its own return is thinned below so the drone stays clean.
	const hall = new ConvolverNode(context);
	const ring = context.createBuffer(2, Math.round(rate * scape.hall), rate);
	for (const ear of [0, 1]) ring.copyToChannel(hallImpulse(ring.length), ear);
	hall.buffer = ring;
	hall.connect(filter("highpass", 140, 0.5, gain(scape.wet * 1.4, master)));
	const room = gain(1, hall);
	const dry = gain(1 - scape.wet * 0.5, master);

	// Pad: tape saturation, a slow filter, then the wow of an uneven reel.
	const reel = new DelayNode(context, { delayTime: 0.014, maxDelayTime: 0.05 });
	reel.connect(dry);
	reel.connect(room);
	sway(reel.delayTime, 0.43, 0.0016 * scape.wow);
	sway(reel.delayTime, 5.7, 0.00005 * scape.wow);
	const lowpass = filter("lowpass", scape.cutoff, 0.6, reel);
	sway(lowpass.frequency, 0.019, scape.cutoff * 0.3);
	sway(lowpass.frequency, 0.0071, scape.cutoff * 0.18);
	const tape = new WaveShaperNode(context, {
		curve: saturationCurve(scape.drive),
		oversample: "2x",
	});
	tape.connect(lowpass);
	const pad = gain(scape.pad, tape);

	// Sub-bass: a sine and a trace of its octave, for small speakers.
	const deep = gain(scape.sub, dry);
	sway(deep.gain, 0.043, scape.sub * 0.18);
	const first = scape.chords[0] as Chord;
	const drone = tone(midiHz(first.root), deep);
	const octave = gain(0.22, deep);
	const above = tone(midiHz(first.root + 12), octave);

	// Air: looped noise through a band that wanders.
	const breath = gain(scape.air, dry);
	breath.connect(room);
	sway(breath.gain, 0.061, scape.air * 0.55);
	const band = filter("bandpass", 900, 0.45, breath);
	sway(band.frequency, 0.033, 520);
	const wind = context.createBuffer(1, Math.round(rate * 11), rate);
	wind.copyToChannel(noiseLoop(wind.length), 0);
	const gust = new AudioBufferSourceNode(context, { buffer: wind, loop: true });
	gust.connect(band);
	gust.start(start);

	// Hum: mains harmonics, a hair out of tune so they beat.
	const mains = gain(scape.hum, dry);
	for (const [hertz, level] of [
		[100, 1],
		[150.3, 0.4],
		[200.7, 0.2],
		[300.2, 0.08],
	] as const) {
		tone(hertz, gain(level, mains));
	}

	// Chords.
	const wave = context.createPeriodicWave(
		new Float32Array(scape.partials.length + 1),
		Float32Array.from([0, ...scape.partials]),
	);
	const voices = scape.chords[0]?.notes.length ?? 1;
	const loudness = 1 / (voices * Math.sqrt(scape.unison));
	let step = 0;
	let nextChord = start;
	let nextGrain = start + 3;
	let sounding = first;

	const book = (node: AudioScheduledSourceNode, from: number, to: number) => {
		node.start(from);
		node.stop(to);
		node.onended = () => node.disconnect();
	};

	const playChord = (chord: Chord, at: number): void => {
		const end = at + scape.hold;
		const swell = gain(0, pad);
		swell.gain.setValueCurveAtTime(fadeCurve(1, true), at, scape.blend);
		swell.gain.setValueCurveAtTime(fadeCurve(1, false), end, scape.blend);
		for (const [n, note] of chord.notes.entries()) {
			const side = (n / Math.max(1, chord.notes.length - 1)) * 2 - 1;
			const seat = new StereoPannerNode(context, { pan: side * 0.55 });
			seat.connect(swell);
			const level = gain(loudness, seat);
			for (let u = 0; u < scape.unison; u++) {
				const spread = scape.unison > 1 ? u / (scape.unison - 1) - 0.5 : 0;
				const voice = new OscillatorNode(context, {
					periodicWave: wave,
					frequency: midiHz(note),
					detune: spread * scape.detune * 2 + (Math.random() - 0.5) * 2,
				});
				voice.connect(level);
				book(voice, at, end + scape.blend);
			}
		}
		drone.frequency.setTargetAtTime(midiHz(chord.root), at, scape.blend / 4);
		above.frequency.setTargetAtTime(
			midiHz(chord.root + 12),
			at,
			scape.blend / 4,
		);
	};

	// A grain: a tiny high note of the chord, mostly heard as its echo.
	const sprinkle = (at: number): void => {
		const note =
			sounding.notes[Math.floor(Math.random() * sounding.notes.length)] ?? 60;
		const length = 0.08 + Math.random() * 0.3;
		const seat = new StereoPannerNode(context, {
			pan: Math.random() * 1.8 - 0.9,
		});
		seat.connect(room);
		seat.connect(gain(0.35, dry));
		const level = gain(0, seat);
		level.gain.setValueCurveAtTime(bell(), at, length);
		const strength = gain(scape.grain * (0.4 + Math.random() * 0.6), level);
		const speck = new OscillatorNode(context, {
			frequency: midiHz(note + (Math.random() < 0.6 ? 24 : 36)),
		});
		speck.connect(strength);
		book(speck, at, at + length + 0.02);
	};

	return {
		schedule(until) {
			while (nextChord < until) {
				sounding = scape.chords[step % scape.chords.length] as Chord;
				playChord(sounding, nextChord);
				step++;
				nextChord += scape.hold;
			}
			while (nextGrain < until) {
				sprinkle(nextGrain);
				// Scattered as dust is, not on a beat.
				nextGrain += -Math.log(1 - Math.random() * 0.98) / scape.density;
			}
		},
		fade(level, seconds) {
			const now = context.currentTime;
			master.gain.cancelScheduledValues(now);
			master.gain.setValueAtTime(master.gain.value, now);
			master.gain.linearRampToValueAtTime(level, now + seconds);
		},
	};
}

export type { Playing };
export { createSoundscape };
