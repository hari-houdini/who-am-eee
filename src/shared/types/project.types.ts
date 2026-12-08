/**
 * One side project, as the owner describes it.
 *
 * @remarks The title is split in two, set like the fighting-fish poster: a short
 * red lead word over a large grey word.
 */
type Project = {
	/** Stable id for anchors and labels. */
	slug: string;
	/** First word of the title, set small and red. */
	lead: string;
	/** Rest of the title, set large. */
	rest: string;
	/** Word repeated huge and faint behind the title. */
	ghost: string;
	/** One-line summary in the owner's voice. */
	tagline: string;
	/** Longer description in the owner's voice. */
	overview: string;
	/** When it was started, as the owner wrote it. */
	started: string;
	/** How far along it is, out of 100; the owner's estimate. */
	progress: number;
	/** Main technologies. */
	stack: readonly string[];
	/** Public source repository. */
	url: string;
};

export type { Project };
