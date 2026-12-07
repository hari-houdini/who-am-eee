/** A point or colour as three numbers. */
type Triple = readonly [number, number, number];

/** Dark or light background. */
type Theme = "dark" | "light";

/** The colours of the sky in one theme. */
type Sky = {
	/** Where the smoke is thinnest. */
	deep: Triple;
	/** Where the smoke gathers. */
	shade: Triple;
	/** The rings of fire. */
	glow: Triple;
};

/** One searching lamp. */
type Light = {
	/** Where its beam starts. */
	from: Triple;
	/** The point it is aimed at. */
	to: Triple;
	/** Colour of its beam. */
	color: Triple;
};

/**
 * How the base is set up.
 *
 * @remarks Lengths are in stage units: the screen is two units tall at the
 * camera's focus.
 */
type BaseConfig = {
	/** Names of the spaces behind the front, right, back and left faces. */
	spaces: readonly [string, string, string, string];
	/** Camera tilt in radians; positive looks down. */
	pitch: number;
	/** Height of the cube's centre. */
	lift: number;
	/** Half the cube's edge. */
	half: number;
	/** Height of the water. */
	floor: number;
	/** How far the cube bobs. */
	bob: number;
	/** How thick the drifting smoke is. */
	smoke: number;
	/** Direction of the ring behind the cube, from the camera. */
	glow: Triple;
	/** Strength of the band of light along the horizon. */
	horizon: number;
	/** Sky colours, dark and light. */
	sky: Readonly<Record<Theme, Sky>>;
	/** Lowest and highest camera tilt a visitor may choose. */
	tilt: readonly [number, number];
	/** How far the idle view sways, where the full range is too much. */
	sway?: number;
	/** Radians a second the view wanders once left alone. */
	drift?: number;
};

/** The view's tilt. */
type Tilt = {
	/** Camera pitch in radians. */
	pitch: number;
	/** Seconds since the visitor last tilted it. */
	idle: number;
};

/** The cube's turn about its vertical axis. */
type Orbit = {
	/** Current angle in radians. */
	yaw: number;
	/** Angular speed left over from a drag. */
	spin: number;
	/** Angle being eased to, if a face was asked for. */
	goal: number | null;
	/** Seconds since the visitor last turned it. */
	idle: number;
};

export type { BaseConfig, Light, Orbit, Sky, Theme, Tilt, Triple };
