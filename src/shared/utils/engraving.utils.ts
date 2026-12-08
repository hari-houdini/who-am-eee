import type { CardThemeId } from "../types/cards.types";

/** A point as `[x, y]`. */
type Point = readonly [number, number];

/** The strokes of one card design. */
type Engraving = {
	/** The pattern across the whole card, in a 100 by 140 box. */
	field: string;
	/** The picture at the centre, in a 100 by 100 box. */
	centre: string;
	/** Finer lines that fill out the centre. */
	etch: string;
};

/**
 * Writes a run of points as an SVG path.
 *
 * @param points - At least two points.
 * @param close - `true` to close the shape.
 * @returns A path `d` string.
 */
function polyline(points: readonly Point[], close = false): string {
	const f = (n: number): string => n.toFixed(1);
	const body = points
		.map((p, i) => `${i === 0 ? "M" : "L"}${f(p[0])} ${f(p[1])}`)
		.join("");
	return close ? `${body}Z` : body;
}

/**
 * Samples an ellipse, tilted about its centre.
 *
 * @param cx - Centre x.
 * @param cy - Centre y.
 * @param rx - Radius along its own x.
 * @param ry - Radius along its own y.
 * @param tilt - Turn in radians.
 * @param steps - Points to sample.
 * @returns A closed path.
 */
function ellipseD(
	cx: number,
	cy: number,
	rx: number,
	ry: number,
	tilt = 0,
	steps = 72,
): string {
	const pts: Point[] = [];
	for (let i = 0; i < steps; i++) {
		const a = (i / steps) * Math.PI * 2;
		const x = Math.cos(a) * rx;
		const y = Math.sin(a) * ry;
		pts.push([
			cx + x * Math.cos(tilt) - y * Math.sin(tilt),
			cy + x * Math.sin(tilt) + y * Math.cos(tilt),
		]);
	}
	return polyline(pts, true);
}

/**
 * Samples part of a circle.
 *
 * @param cx - Centre x.
 * @param cy - Centre y.
 * @param r - Radius.
 * @param from - Start angle in degrees, `0` to the right, clockwise on screen.
 * @param to - End angle in degrees.
 * @param steps - Points to sample.
 * @returns An open path.
 */
function arcD(
	cx: number,
	cy: number,
	r: number,
	from: number,
	to: number,
	steps = 40,
): string {
	const pts: Point[] = [];
	for (let i = 0; i <= steps; i++) {
		const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
		pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
	}
	return polyline(pts);
}

/**
 * Draws a diamond.
 *
 * @param cx - Centre x.
 * @param cy - Centre y.
 * @param half - Distance from the centre to each point.
 * @returns A closed path.
 */
function diamondD(cx: number, cy: number, half: number): string {
	return polyline(
		[
			[cx, cy - half],
			[cx + half, cy],
			[cx, cy + half],
			[cx - half, cy],
		],
		true,
	);
}

/**
 * Draws Gargantua: rings of pull across the card, and at the centre a black
 * hole edge-on, its disk crossing in front and bending over and under.
 *
 * @returns The strokes.
 */
function gargantuaD(): Engraving {
	const tilt = -0.16;
	const rings: string[] = [];
	for (let k = 3; k <= 26; k++) {
		const r = 9 + k * 3.7;
		const pts: Point[] = [];
		for (let i = 0; i < 72; i++) {
			const a = (i / 72) * Math.PI * 2;
			const rr = r * (1 + 0.035 * Math.sin(3 * a + k * 0.45));
			pts.push([50 + Math.cos(a) * rr, 70 + Math.sin(a) * rr]);
		}
		rings.push(polyline(pts, true));
	}
	const disk: string[] = [];
	for (let i = 0; i < 9; i++) {
		const rx = 15 + i * 3.4;
		disk.push(ellipseD(50, 50, rx, rx * 0.13, tilt));
	}
	const lens: string[] = [];
	for (let i = 0; i < 6; i++) {
		const r = 12.6 + i * 2.5;
		lens.push(arcD(50, 50, r, 205, 335));
		if (i < 4) lens.push(arcD(50, 50, r, 30, 150));
	}
	const etch: string[] = [];
	for (let i = 0; i < 7; i++) {
		const rx = 16.7 + i * 3.4;
		etch.push(ellipseD(50, 50, rx, rx * 0.1, tilt));
	}
	return {
		field: rings.join(""),
		centre: [
			ellipseD(50, 50, 9.4, 9.4),
			ellipseD(50, 50, 10.8, 10.8),
			ellipseD(50, 50, 11.6, 11.6),
			...disk,
			...lens,
		].join(""),
		etch: etch.join(""),
	};
}

/**
 * Draws Mosaic: a lattice of nested diamonds across the card, and at the
 * centre a tall slit of light in a double frame, with its reflection below.
 *
 * @returns The strokes.
 */
function mosaicD(): Engraving {
	const lattice: string[] = [];
	const cell = 14;
	for (let row = -1; row <= 11; row++) {
		for (let col = -1; col <= 8; col++) {
			const cx = col * cell + (row % 2 === 0 ? 0 : cell / 2);
			const cy = row * cell;
			if (Math.abs(cx - 50) < 17 && cy > 2 && cy < 104) continue;
			const depth = (col + row) % 2 === 0 ? 4 : 3;
			for (let d = 0; d < depth; d++) {
				lattice.push(diamondD(cx, cy, 6.6 - d * 1.7));
			}
		}
	}
	const frame = (x0: number, y0: number, x1: number, y1: number): string =>
		polyline(
			[
				[x0, y1],
				[x0, y0 + 2],
				[x0 + 2, y0],
				[x1 - 2, y0],
				[x1, y0 + 2],
				[x1, y1],
			],
			false,
		);
	const reflection: string[] = [];
	for (let i = 0; i < 7; i++) {
		const y = 94 + i * 3.4;
		const half = 6 - i * 0.7;
		reflection.push(
			polyline([
				[50 - half, y],
				[50 + half, y],
			]),
		);
	}
	const beams: string[] = [];
	for (const x of [46.5, 50, 53.5]) {
		beams.push(
			polyline([
				[x, 14],
				[x, 91],
			]),
		);
	}
	return {
		field: lattice.join(""),
		centre: [
			frame(38.5, 7, 61.5, 92),
			frame(43.5, 12, 56.5, 92),
			polyline([
				[30, 92],
				[70, 92],
			]),
			...reflection,
		].join(""),
		etch: beams.join(""),
	};
}

/**
 * Draws Ribbon: waves of foil across the card, and at the centre a blade
 * wrung through a turn and a half, narrowing to a line where it is edge-on.
 *
 * @returns The strokes.
 */
function ribbonD(): Engraving {
	const waves: string[] = [];
	for (let i = 0; i < 30; i++) {
		const base = 3 + i * 4.8;
		const pts: Point[] = [];
		for (let x = -2; x <= 102; x += 3) {
			pts.push([
				x,
				base +
					3.2 * Math.sin(x * 0.13 + i * 0.35) +
					2 * Math.sin(x * 0.05 - i * 0.2),
			]);
		}
		waves.push(polyline(pts));
	}
	const rows = 64;
	const turns = Math.PI * 3;
	const widthAt = (t: number, phase: number): number =>
		19 * Math.abs(Math.cos((t - 0.5) * turns + phase));
	const yAt = (t: number): number => 9 + t * 82;
	const left: Point[] = [];
	const right: Point[] = [];
	const innerL: Point[] = [];
	const innerR: Point[] = [];
	for (let i = 0; i <= rows; i++) {
		const t = i / rows;
		const w = widthAt(t, 0);
		const v = widthAt(t, Math.PI / 2) * 0.55;
		left.push([50 - w, yAt(t)]);
		right.push([50 + w, yAt(t)]);
		innerL.push([50 - v, yAt(t)]);
		innerR.push([50 + v, yAt(t)]);
	}
	const rungs: string[] = [];
	for (let i = 0; i <= 34; i++) {
		const t = i / 34;
		const w = widthAt(t, 0);
		rungs.push(
			polyline([
				[50 - w, yAt(t)],
				[50 + w, yAt(t)],
			]),
		);
	}
	return {
		field: waves.join(""),
		centre: [polyline(left), polyline(right), ...rungs].join(""),
		etch: [polyline(innerL), polyline(innerR)].join(""),
	};
}

/**
 * Draws Doppler: wavefronts crowded ahead of a moving source and stretched
 * behind it, with a row of spectrum lines shifted off their marks.
 *
 * @returns The strokes.
 */
function dopplerD(): Engraving {
	const fronts: string[] = [];
	for (let k = 1; k <= 34; k++) {
		const r = k * 3.6;
		fronts.push(ellipseD(50 + 13 - k * 1.5, 62 - 11 + k * 1.3, r, r, 0, 96));
	}
	const spectrum: string[] = [];
	const marks: string[] = [];
	for (const [i, x] of [18, 23, 26, 34, 47, 53, 56, 71, 82].entries()) {
		spectrum.push(
			polyline([
				[x, 36],
				[x, i % 3 === 0 ? 50 : 46],
			]),
		);
		marks.push(
			polyline([
				[x - 2.4, 52],
				[x - 2.4, 55],
			]),
		);
	}
	return {
		field: fronts.join(""),
		centre: [
			diamondD(63, 28, 3),
			polyline([
				[14, 36],
				[86, 36],
			]),
			...spectrum,
		].join(""),
		etch: marks.join(""),
	};
}

/** The strokes of each card design, built once. */
const ENGRAVINGS: Record<CardThemeId, Engraving> = {
	gargantua: gargantuaD(),
	mosaic: mosaicD(),
	ribbon: ribbonD(),
	doppler: dopplerD(),
};

/**
 * Looks up the strokes of a card design.
 *
 * @param theme - The design.
 * @returns Its strokes.
 */
function engravingFor(theme: CardThemeId): Engraving {
	return ENGRAVINGS[theme];
}

/**
 * Wraps strokes as an SVG image for use as a CSS mask.
 *
 * @param d - Path data.
 * @param box - Width and height of the drawing's box.
 * @param width - Stroke width in box units.
 * @returns A `url("data:…")` CSS value; only the strokes are opaque.
 */
function strokeMaskUrl(
	d: string,
	box: readonly [number, number],
	width: number,
): string {
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box[0]} ${box[1]}">` +
		`<path d="${d}" fill="none" stroke="#000" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
	return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Builds the two masks the foil shows through: the pattern across the card and
 * the picture at its centre.
 *
 * @param theme - The design.
 * @returns CSS `mask-image` values, field first.
 */
function maskUrlsFor(theme: CardThemeId): readonly [string, string] {
	const { field, centre, etch } = ENGRAVINGS[theme];
	return [
		strokeMaskUrl(field, [100, 140], 0.34),
		strokeMaskUrl(centre + etch, [100, 100], 0.6),
	];
}

export type { Engraving };
export { arcD, diamondD, ellipseD, engravingFor, maskUrlsFor, polyline };
