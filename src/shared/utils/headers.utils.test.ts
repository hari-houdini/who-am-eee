import { describe, expect, test } from "bun:test";
import { forLocalServer, headersFor, parseHeaderRules } from "./headers.utils";

const RULES = parseHeaderRules(`# a note
/*
  X-A: one
  X-Url: https://example.com/

/chunks/*
  Cache-Control: immutable
`);

describe("parseHeaderRules", () => {
	test("keeps each block's headers, colons in values included", () => {
		expect(RULES).toEqual([
			{
				pattern: "/*",
				headers: [
					["X-A", "one"],
					["X-Url", "https://example.com/"],
				],
			},
			{ pattern: "/chunks/*", headers: [["Cache-Control", "immutable"]] },
		]);
	});
});

describe("headersFor", () => {
	test("adds every matching block", () => {
		expect(headersFor(RULES, "/chunks/a.js")).toEqual({
			"X-A": "one",
			"X-Url": "https://example.com/",
			"Cache-Control": "immutable",
		});
	});

	test("leaves out a block for another folder", () => {
		expect(Object.hasOwn(headersFor(RULES, "/"), "Cache-Control")).toBeFalse();
	});

	test("matches a path without a star only exactly", () => {
		const exact = parseHeaderRules("/a\n  X: 1\n");
		expect(headersFor(exact, "/a")).toEqual({ X: "1" });
		expect(headersFor(exact, "/ab")).toEqual({});
	});
});

describe("forLocalServer", () => {
	test("drops only the order to upgrade to HTTPS", () => {
		expect(
			forLocalServer({
				"Content-Security-Policy":
					"default-src 'self'; upgrade-insecure-requests",
				"X-A": "one",
			}),
		).toEqual({
			"Content-Security-Policy": "default-src 'self'",
			"X-A": "one",
		});
	});

	test("leaves headers without a policy alone", () => {
		expect(forLocalServer({ "X-A": "one" })).toEqual({ "X-A": "one" });
	});
});
