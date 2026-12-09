import { describe, expect, test } from "bun:test";
import type { MeasureEvent } from "../types/measure.types";
import { createMeasure, eventForLink } from "./measure.utils";

const link = (href: string) => {
	const url = new URL(href);
	return {
		protocol: url.protocol,
		hostname: url.hostname,
		origin: url.origin,
	} as HTMLAnchorElement;
};

describe("createMeasure", () => {
	test("sends nothing anywhere until a sink is added", () => {
		expect(() =>
			createMeasure().record({ kind: "opened", section: "blades" }),
		).not.toThrow();
	});

	test("tells every sink what happened", () => {
		const measure = createMeasure();
		const a: MeasureEvent[] = [];
		const b: MeasureEvent[] = [];
		measure.add((event) => a.push(event));
		measure.add((event) => b.push(event));
		measure.record({ kind: "linked", to: "github.com" });
		expect(a).toEqual(b);
		expect(a).toHaveLength(1);
	});

	test("counts staying in one section once, and each move once", () => {
		const measure = createMeasure();
		const seen: MeasureEvent[] = [];
		measure.add((event) => seen.push(event));
		measure.record({ kind: "opened", section: "blades" });
		measure.record({ kind: "opened", section: "blades" });
		measure.record({ kind: "opened", section: "shards" });
		measure.record({ kind: "opened", section: "blades" });
		expect(seen.map((e) => (e.kind === "opened" ? e.section : ""))).toEqual([
			"blades",
			"shards",
			"blades",
		]);
	});

	test("lets a link event through however often it repeats", () => {
		const measure = createMeasure();
		const seen: MeasureEvent[] = [];
		measure.add((event) => seen.push(event));
		measure.record({ kind: "linked", to: "github.com" });
		measure.record({ kind: "linked", to: "github.com" });
		expect(seen).toHaveLength(2);
	});

	test("survives a sink that throws, and still reaches the next", () => {
		const measure = createMeasure();
		const seen: MeasureEvent[] = [];
		measure.add(() => {
			throw new Error("tool is down");
		});
		measure.add((event) => seen.push(event));
		expect(() =>
			measure.record({ kind: "opened", section: "nebula" }),
		).not.toThrow();
		expect(seen).toHaveLength(1);
	});
});

describe("eventForLink", () => {
	const here = "https://harihoudini.dev";

	test("says only the host of a link off the site", () => {
		expect(
			eventForLink(link("https://github.com/hari-houdini/gone-bad"), here),
		).toEqual({ kind: "linked", to: "github.com" });
	});

	test("says email for a mail link, not the address", () => {
		expect(eventForLink(link("mailto:bonjour@harihoudini.com"), here)).toEqual({
			kind: "linked",
			to: "email",
		});
	});

	test("ignores a link that stays on the site", () => {
		expect(
			eventForLink(link("https://harihoudini.dev/#shards"), here),
		).toBeNull();
	});
});
