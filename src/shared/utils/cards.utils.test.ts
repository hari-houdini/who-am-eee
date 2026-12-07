import { describe, expect, test } from "bun:test";
import { CARD_THEMES } from "../const/cards.const";
import { buildCards, parseThemeHash, poseFor } from "./cards.utils";

describe("buildCards", () => {
	test("makes seven cards with unique ids", () => {
		const cards = buildCards();
		expect(cards).toHaveLength(7);
		expect(new Set(cards.map((c) => c.id)).size).toBe(7);
	});
	test("projects carry the owner's progress and stack", () => {
		const bad = buildCards().find((c) => c.id === "gone-bad");
		expect(bad?.facts).toContain("03/2026");
		expect(bad?.tags).toContain("Supabase");
	});
});

describe("parseThemeHash", () => {
	test("reads a known design with or without the hash", () => {
		expect(parseThemeHash("#mosaic")).toBe("mosaic");
		expect(parseThemeHash("RIBBON")).toBe("ribbon");
	});
	test("returns null for anything else", () => {
		expect(parseThemeHash("#nope")).toBeNull();
		expect(parseThemeHash("")).toBeNull();
	});
	test("every design can be reached", () => {
		for (const spec of CARD_THEMES) {
			expect(parseThemeHash(spec.id)).toBe(spec.id);
		}
	});
});

describe("poseFor", () => {
	test("the chosen card is lifted, enlarged and in front", () => {
		const mid = poseFor(3, 3, "gargantua");
		const next = poseFor(4, 3, "gargantua");
		expect(mid.y).toBeLessThan(0);
		expect(mid.scale).toBeGreaterThan(1);
		expect(mid.layer).toBeGreaterThan(next.layer);
	});
	test("cards tilt either side of the chosen one", () => {
		expect(poseFor(2, 3, "mosaic").rz).toBeLessThan(0);
		expect(poseFor(4, 3, "mosaic").rz).toBeGreaterThan(0);
	});
	test("cards far from the chosen one fade out", () => {
		expect(poseFor(6, 0, "ribbon").opacity).toBe(0);
		expect(poseFor(1, 0, "ribbon").opacity).toBe(1);
	});
	test("each design bends the fan its own way", () => {
		const steps = CARD_THEMES.map((t) => poseFor(4, 3, t.id).rz);
		expect(new Set(steps).size).toBe(CARD_THEMES.length);
	});
	test("ribbon twists neighbours about the vertical, the others do not", () => {
		expect(poseFor(4, 3, "ribbon").ry).toBeGreaterThan(0);
		expect(poseFor(4, 3, "mosaic").ry).toBe(0);
	});
});
