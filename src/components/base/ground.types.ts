import type { Triple } from "./base.types";

/** A ring spreading over the floor. */
type Ripple = {
	/** Where it began, across. */
	x: number;
	/** Where it began, in depth. */
	z: number;
	/** Stage time it began. */
	born: number;
	/** Its height. */
	strength: number;
};

/** A line of sight into the world. */
type Ray = {
	/** The eye. */
	from: Triple;
	/** Unit direction. */
	to: Triple;
};

/** The camera, as the room shader builds it. */
type Sight = {
	/** The walking camera's turn. */
	yaw: number;
	/** Tilt of the view. */
	pitch: number;
	/** Distance from the cube. */
	dist: number;
	/** Height the view is raised by. */
	rise: number;
};

export type { Ray, Ripple, Sight };
