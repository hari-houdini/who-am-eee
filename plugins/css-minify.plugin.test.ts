import { describe, expect, test } from "bun:test";
import { minifyCss } from "./css-minify.plugin";

describe("minifyCss", () => {
	test("keeps the spaces a sum inside calc() cannot do without", () => {
		expect(minifyCss(".a {\n\ttop: calc(50% + 2rem);\n}")).toBe(
			".a{top:calc(50% + 2rem)}",
		);
	});

	test("keeps them when the sum runs over several lines", () => {
		expect(minifyCss(".a { bottom: calc(\n\tvar(--x) +\n\t1rem\n); }")).toBe(
			".a{bottom:calc( var(--x) + 1rem )}",
		);
	});

	test("strips comments, spare space and the last semicolon", () => {
		expect(minifyCss("/* note */\n.a > .b ,\n.c {\n\tcolor : red ;\n}")).toBe(
			".a>.b,.c{color:red}",
		);
	});
});
