/** One skill as it hangs in a cloud. */
type Skill = {
	/** Identifier. */
	id: string;
	/** Display name. */
	name: string;
	/** Where to read about it. */
	href: string;
	/** The icon's own frame. */
	viewBox: string;
	/** The icon's outlines. */
	paths: readonly string[];
	/** Moves outlines drawn far from their frame back into it. */
	shift?: string;
	/** Set where overlapping outlines cut holes. */
	evenOdd?: boolean;
};

/** One cloud of skills. */
type SkillGroup = {
	/** Identifier. */
	id: "technical" | "managerial";
	/** Its heading. */
	title: string;
	/** The aside under it. */
	note: string;
	/** Which of the face's two lights it is dressed in. */
	tint: "main" | "spark";
	/** What hangs in it. */
	skills: readonly Skill[];
};

/** A point about a cloud's centre: x right, y up, z toward the visitor. */
type Point = readonly [number, number, number];

/** Everything drawn for one helix. */
type Body = {
	/** Short lines: place, phase and weight for each end. */
	lines: Float32Array;
	/** Points of light: place, phase and size for each. */
	motes: Float32Array;
};

export type { Body, Point, Skill, SkillGroup };
