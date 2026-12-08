import { describe, expect, test } from "bun:test";
import { JOURNEY } from "./journey.const";

describe("JOURNEY", () => {
	test("holds the four phases, oldest first, each with its story", () => {
		const starts = JOURNEY.map((card) => Number.parseInt(card.facts, 10));
		expect(starts).toEqual([2014, 2018, 2021, 2022]);
		for (const card of JOURNEY) expect(card.story).toBeTruthy();
	});
});
