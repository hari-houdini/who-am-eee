/** The four spaces. */
type SpaceFamily = "gate" | "eclipse" | "prism" | "speed";

/** The one light speed: a flight through banks of lit gas. */
type SpeedId = "nebula";

/** The black hole of Eclipse. */
type EclipseId = "gargantua";

/** The one Gate: a canyon of diamond-mosaic blocks and a slit door. */
type GateId = "mosaic";

/** How the Gate is built: the steel of its blocks and the colours of its door. */
type GateLook = {
	/** Steel colour in the etched, dark bands. */
	steelDark: string;
	/** Steel colour in the bright, polished bands. */
	steelLight: string;
	/** Colour of the polished door frame. */
	frame: string;
	/** Glow at the foot of the doorway. */
	portalLow: string;
	/** Glow at the head of the doorway. */
	portalHigh: string;
	/** Colour of the lit edge on the left. */
	rimLeft: string;
	/** Colour of the lit edge on the right. */
	rimRight: string;
};

/** The one Prism: a flight through crystal toward a glass sculpture. */
type PrismId = "shards";

/** Identifier of one variation, also its URL hash. */
type SpaceId = GateId | PrismId | EclipseId | SpeedId;

/** A position or direction as `[x, y, z]`. */
type Vec3Tuple = readonly [number, number, number];

/**
 * Colour and star settings of the sky dome.
 *
 * @remarks Colours are CSS hex strings; the dome shader works in linear light,
 * so the scene converts them once on load.
 */
type SkySpec = {
	/** Colour straight overhead. */
	zenith: string;
	/** Colour at the horizon; also the fog colour, so water melts into it. */
	horizon: string;
	/** Nebula colours, near to far. */
	nebula: readonly [string, string, string];
	/** How much of the sky the nebula covers, 0 to 1. */
	nebulaAmount: number;
	/** Star density, 0 (none) to 1 (crowded). */
	stars: number;
	/** Brightness multiplier of the milky band across the sky. */
	band: number;
};

/** Where the camera sits and how it drifts. */
type CameraSpec = {
	/** Resting eye position. */
	eye: Vec3Tuple;
	/** Point it looks at. */
	look: Vec3Tuple;
	/** Vertical field of view in degrees. */
	fov: number;
	/** Peak drift away from the resting eye on each axis. */
	drift: Vec3Tuple;
};

/** Settings of the water floor. */
type WaterSpec = {
	/** Colour seen where nothing is reflected. */
	deep: string;
	/** Base mirror strength, 0 to 1. */
	reflect: number;
	/** Ripple height scale. */
	ripple: number;
	/** Where ambient drops fall, as `[x, z, spread]`. */
	source: Vec3Tuple;
};

/** Bloom and finishing settings. */
type GradeSpec = {
	/** Bloom strength. */
	bloom: number;
	/** Bloom radius. */
	radius: number;
	/** Luminance above which light blooms. */
	threshold: number;
	/** Tone-mapping exposure. */
	exposure: number;
};

/** Everything that tells the variations apart, bar their geometry. */
type SpaceSpec = {
	/** Identifier and URL hash. */
	id: SpaceId;
	/** The space this is a variation of. */
	family: SpaceFamily;
	/** Display name. */
	name: string;
	/** One-line description shown under the picker. */
	caption: string;
	/** Accessible description of the canvas. */
	alt: string;
	/** Sky dome settings. */
	sky: SkySpec;
	/** Exponential fog density. */
	fog: number;
	/** Camera settings. */
	camera: CameraSpec;
	/** Water settings. */
	water: WaterSpec;
	/** Bloom and exposure. */
	grade: GradeSpec;
	/** Mote colour. */
	dust: string;
	/** Set when the visitor flies through open air toward something ahead. */
	travel?: boolean;
};

/** How the twisted prism is drawn out, in world units before {@link PrismLook.scale}. */
type PrismForm = {
	/** Sides of the cross-section. */
	sides: number;
	/** Length of the prism. */
	length: number;
	/** Circumradius of its cross-section. */
	width: number;
	/** Total turn from one end to the other, in radians. */
	twist: number;
	/** `0` for a straight-sided prism, `1` for ends drawn to a point. */
	taper: number;
	/** Narrowness of the cross-section, `1` for regular, small for a ribbon. */
	aspect: number;
};

/**
 * How the glass sculpture is cut, tinted and lit.
 *
 * @remarks Lengths are world units; angles are radians.
 */
type PrismLook = {
	/** Proportions of the twisted prism. */
	form: PrismForm;
	/** Size multiplier on the whole sculpture. */
	scale: number;
	/** Index of refraction; real glass is 1.5, diamond 2.4 (three caps it at 2.33). */
	ior: number;
	/** How strongly white light splits into colour inside the glass. */
	dispersion: number;
	/** Glass tint, applied as absorption along the light's path. */
	tint: string;
	/** Distance light travels before the tint reaches full strength; lower is deeper colour. */
	absorb: number;
	/** How fast the sculpture tumbles through every axis. */
	tumble: number;
	/** Hex colour of the soft light that rims the glass. */
	rim: string;
};

/**
 * How one black hole is seen and lit.
 *
 * @remarks Lengths are in Schwarzschild radii: the horizon is 1, the photon
 * sphere 1.5 and the innermost stable orbit 3.
 */
type BlackHoleLook = {
	/** Camera height above the disk plane, as an angle in radians; 0 is edge-on. */
	elevation: number;
	/** Roll of the picture in radians. */
	roll: number;
	/** Half-width of the picture as a tangent; bigger shows more sky and a smaller hole. */
	span: number;
	/** Outer edge of the disk. */
	outer: number;
	/** Disk colour at the inner edge. */
	hot: string;
	/** Disk colour in the middle. */
	mid: string;
	/** Disk colour at the outer edge. */
	cool: string;
	/** Disk brightness multiplier. */
	brightness: number;
	/** Strength of Doppler beaming, 0 for none. */
	doppler: number;
	/** Angular noise frequency; low gives long streaks. */
	angular: number;
	/** Radial noise frequency; high gives fine bands. */
	radial: number;
	/** How far the streaks spiral inwards. */
	swirl: number;
	/** Orbit speed multiplier. */
	speed: number;
	/** Brightness of the thin ring of light at the shadow's edge. */
	photon: number;
	/** Obsidian shards drifting in the scene. */
	shards: number;
	/** Warm point light on the shards, in candela. */
	light: number;
};

/** One expanding ripple on the water. */
type Drop = {
	/** World x of the centre. */
	x: number;
	/** World z of the centre. */
	z: number;
	/** Scene time it was born. */
	born: number;
	/** Amplitude. */
	strength: number;
};

/** Fixed ring of ripples, oldest overwritten first. */
type DropPool = {
	/** Slots, packed `x, z, born, strength` for the shader. */
	data: Float32Array;
	/** Next slot to write. */
	cursor: number;
	/** Number of slots. */
	size: number;
};

export type {
	BlackHoleLook,
	CameraSpec,
	Drop,
	DropPool,
	EclipseId,
	GateId,
	GateLook,
	GradeSpec,
	PrismForm,
	PrismId,
	PrismLook,
	SkySpec,
	SpaceFamily,
	SpaceId,
	SpaceSpec,
	SpeedId,
	Vec3Tuple,
	WaterSpec,
};
