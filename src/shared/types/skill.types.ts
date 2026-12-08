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

export type { Skill, SkillGroup };
