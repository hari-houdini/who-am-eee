import { CARD_THEMES, CAREER, FAN_TUNE, MOTIONS } from "../const/cards.const";
import { PROJECTS } from "../const/project.const";
import type {
	CardAccent,
	CardData,
	CardPose,
	CardThemeId,
	MotionId,
} from "../types/cards.types";

/** Accents the projects take in turn. */
const PROJECT_ACCENTS: readonly CardAccent[] = ["acid", "pink", "cyan"];

/**
 * Builds every card in the order the carousel shows them: work and projects
 * interleaved, so neighbours never look alike.
 *
 * @returns Seven cards.
 */
function buildCards(): CardData[] {
	const projects: CardData[] = PROJECTS.map((project, index) => ({
		id: project.slug,
		kicker: "Side project",
		lead: project.lead,
		rest: project.rest,
		line: project.tagline,
		facts: `Started ${project.started} · ${project.built}`,
		tags: project.stack.join(" / "),
		accent: PROJECT_ACCENTS[index % PROJECT_ACCENTS.length] ?? "acid",
	}));
	const [pixel, zoho, warwick, anna] = CAREER;
	const [goneBad, portfolio, yoMama] = projects;
	return [pixel, goneBad, portfolio, yoMama, zoho, warwick, anna].filter(
		(card): card is CardData => card !== undefined,
	);
}

/**
 * Turns a URL hash into a card design id.
 *
 * @param hash - Raw `location.hash`, with or without the `#`.
 * @returns The design it names, or `null` when it names none.
 */
function parseThemeHash(hash: string): CardThemeId | null {
	const parts = hash.replace(/^#/, "").toLowerCase().split("/");
	for (const part of parts) {
		const found = CARD_THEMES.find((spec) => spec.id === part);
		if (found) return found.id;
	}
	return null;
}

/**
 * Turns a URL hash into an intro and outro id.
 *
 * @param hash - Raw `location.hash`, with or without the `#`.
 * @returns The motion it names, or `null` when it names none.
 */
function parseMotionHash(hash: string): MotionId | null {
	const parts = hash.replace(/^#/, "").toLowerCase().split("/");
	for (const part of parts) {
		const found = MOTIONS.find((spec) => spec.id === part);
		if (found) return found.id;
	}
	return null;
}

/**
 * Writes the design and the motion as a URL hash.
 *
 * @param theme - The design showing.
 * @param motion - The intro and outro in use.
 * @returns The hash without its `#`, such as `mosaic/deal`.
 */
function writeHash(theme: CardThemeId, motion: MotionId): string {
	return `${theme}/${motion}`;
}

/**
 * Works out where one card sits in the Fan, from its distance to the place the
 * cards are at. The place need not be a whole card: between two cards the pose
 * glides from one to the other, which is what lets scrolling feel continuous.
 *
 * @param index - The card.
 * @param position - Where the cards are, in cards; `3.5` is halfway from the
 *   fourth to the fifth.
 * @param theme - The card design, which bends the Fan.
 * @returns Its place, in card widths and degrees.
 */
function poseFor(
	index: number,
	position: number,
	theme: CardThemeId,
): CardPose {
	const tune = FAN_TUNE[theme];
	const d = index - position;
	const far = Math.abs(d);
	const near = Math.max(0, 1 - far);
	const focus = near * near * (3 - 2 * near);
	return {
		x: 0,
		y: (far * tune.stair + 0.02) * (1 - focus) - 0.12 * focus,
		z: 0,
		ry: d * tune.twist,
		rz: d * tune.step,
		scale: 1 + 0.08 * focus,
		opacity: 1 - Math.max(0, Math.min(1, (far - 3.6) / 0.8)),
		layer: Math.round(1000 - far * 100),
	};
}

export { buildCards, parseMotionHash, parseThemeHash, poseFor, writeHash };
