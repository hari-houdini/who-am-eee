import type { PASSAGE_SPACES } from "../../shared/const/passage.const";

/** A face of the cube, by the space behind it. */
type FaceId = (typeof PASSAGE_SPACES)[number]["id"];

/** The light of one face, as CSS colour strings. */
type FaceTints = {
	/** The dark it sits in. */
	deep: string;
	/** Its colour. */
	main: string;
	/** Its second colour. */
	spark: string;
	/** White. */
	light: string;
};

/** Everything one picture of a face depends on. */
type FaceFrame = {
	/** Width in CSS pixels. */
	width: number;
	/** Height in CSS pixels. */
	height: number;
	/** Seconds of the picture's own motion. */
	time: number;
	/** 0 waiting, 1 shown or reached for. */
	pull: number;
	/** The face's light. */
	tints: FaceTints;
};

export type { FaceFrame, FaceId, FaceTints };
