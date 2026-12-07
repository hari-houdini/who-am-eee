import { CARD_THEMES, CAREER, FAN_TUNE } from "../const/cards.const";
import { PROJECTS } from "../const/project.const";
import type {
	CardAccent,
	CardData,
	CardPose,
	CardThemeId,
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
 * Works out where one card sits in the Fan, from its distance to the chosen card.
 *
 * @param index - The card.
 * @param active - The chosen card.
 * @param theme - The card design, which bends the Fan.
 * @returns Its place, in card widths and degrees.
 */
function poseFor(index: number, active: number, theme: CardThemeId): CardPose {
	const tune = FAN_TUNE[theme];
	const d = index - active;
	const far = Math.abs(d);
	return {
		x: 0,
		y: d === 0 ? -0.12 : far * tune.stair + 0.02,
		z: 0,
		ry: d * tune.twist,
		rz: d * tune.step,
		scale: d === 0 ? 1.08 : 1,
		opacity: far > 4 ? 0 : 1,
		layer: d === 0 ? 120 : 100 - far,
	};
}

export { buildCards, parseThemeHash, poseFor };
