import { describe, expect, test } from "bun:test";
import {
	damp,
	familyForKey,
	getSpace,
	parseSpaceHash,
	variantsOf,
} from "./space.utils";

describe("parseSpaceHash", () => {
	test("reads a known id with or without the hash", () => {
		expect(parseSpaceHash("#blades")).toBe("blades");
		expect(parseSpaceHash("SHARDS")).toBe("shards");
	});
	test("returns null for anything else", () => {
		expect(parseSpaceHash("#halo")).toBeNull();
		expect(parseSpaceHash("")).toBeNull();
	});
});

describe("getSpace", () => {
	test("returns the spec for an id", () => {
		expect(getSpace("infall").name).toBe("Infall");
	});
	test("throws on an unknown id", () => {
		expect(() => getSpace("nope" as never)).toThrow();
	});
});

describe("families", () => {
	test("variantsOf lists a space's own", () => {
		expect(variantsOf("eclipse")).toHaveLength(1);
	});
	test("letters jump to a space", () => {
		expect(familyForKey("g")).toBe("blades");
		expect(familyForKey("E")).toBe("infall");
		expect(familyForKey("p")).toBe("shards");
		expect(familyForKey("x")).toBeNull();
	});
});

describe("light speed", () => {
	test("is reached by its letter", () => {
		expect(familyForKey("l")).toBe("nebula");
	});
});

describe("damp", () => {
	test("stays put at zero time and approaches the target", () => {
		expect(damp(0, 10, 5, 0)).toBe(0);
		expect(damp(0, 10, 5, 10)).toBeCloseTo(10);
	});
});
