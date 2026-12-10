import { describe, expect, test } from "bun:test";
import { CLARITY } from "../const/clarity.const";
import type { ClarityQueue } from "./clarity.utils";
import { eventName, startClarity } from "./clarity.utils";

/** A page that keeps what it is asked to load. */
function fakePage(hostname: string = CLARITY.host): {
	page: Parameters<typeof startClarity>[1];
	loaded: string[];
	scope: { clarity?: ClarityQueue };
} {
	const loaded: string[] = [];
	const scope: { clarity?: ClarityQueue } = {};
	return {
		loaded,
		scope,
		page: { hostname, scope, load: (src) => loaded.push(src) },
	};
}

describe("eventName", () => {
	test("names sections and links without the leading slash", () => {
		expect(eventName("/journey")).toBe("journey");
		expect(eventName("/out/github.com")).toBe("out-github.com");
	});
});

describe("startClarity", () => {
	test("loads nothing off the real host", () => {
		const { page, loaded, scope } = fakePage("localhost");
		expect(startClarity(CLARITY, page)).toBeNull();
		expect(loaded).toEqual([]);
		expect(scope.clarity).toBeUndefined();
	});

	test("loads the project's tag once", () => {
		const { page, loaded } = fakePage();
		startClarity(CLARITY, page);
		expect(loaded).toEqual([
			`https://www.clarity.ms/tag/${CLARITY.project}?ref=bwt`,
		]);
	});

	test("queues events until the tag arrives", () => {
		const { page, scope } = fakePage();
		const sink = startClarity(CLARITY, page);
		sink?.({ kind: "opened", section: "blades" });
		sink?.({ kind: "linked", to: "github.com" });
		expect(scope.clarity?.q).toEqual([
			["event", "journey"],
			["event", "out-github.com"],
		]);
	});

	test("hands events to the tag once it has replaced the queue", () => {
		const { page, scope } = fakePage();
		const sink = startClarity(CLARITY, page);
		const calls: unknown[][] = [];
		scope.clarity = (...args: unknown[]) => calls.push(args);
		sink?.({ kind: "opened", section: "nebula" });
		expect(calls).toEqual([["event", "skills"]]);
	});

	test("keeps a queue that is already there", () => {
		const { page, scope } = fakePage();
		const existing: ClarityQueue = () => {};
		scope.clarity = existing;
		startClarity(CLARITY, page);
		expect(scope.clarity).toBe(existing);
	});
});

describe("the security policy", () => {
	test("lets Clarity load and report", async () => {
		const headers = await Bun.file(
			new URL("../../../public/_headers", import.meta.url),
		).text();
		const policy = headers.match(/Content-Security-Policy: (.*)/)?.[1] ?? "";
		const sources = (name: string) =>
			policy.match(new RegExp(`${name} ([^;]*)`))?.[1]?.split(" ") ?? [];
		expect(sources("script-src")).toContain("https://www.clarity.ms");
		expect(sources("script-src")).toContain("https://scripts.clarity.ms");
		expect(sources("connect-src")).toContain("https://*.clarity.ms");
		expect(sources("script-src")).not.toContain("'unsafe-inline'");
	});

	test("does not use require-corp, which refuses Clarity's tag", async () => {
		const headers = await Bun.file(
			new URL("../../../public/_headers", import.meta.url),
		).text();
		// www.clarity.ms/tag/* sends no Cross-Origin-Resource-Policy header.
		expect(headers).toContain("Cross-Origin-Embedder-Policy: credentialless");
		expect(headers).not.toContain("Cross-Origin-Embedder-Policy: require-corp");
	});
});
