import { describe, expect, test } from "bun:test";
import {
	adaptScale,
	addDrop,
	createDropPool,
	damp,
	familyForKey,
	familyOf,
	getSpace,
	parseSpaceHash,
	rayHitsPlane,
	variantsOf,
} from "./space.utils";

describe("parseSpaceHash", () => {
	test("reads a known id with or without the hash", () => {
		expect(parseSpaceHash("#mosaic")).toBe("mosaic");
		expect(parseSpaceHash("SHARDS")).toBe("shards");
	});
	test("returns null for anything else", () => {
		expect(parseSpaceHash("#halo")).toBeNull();
		expect(parseSpaceHash("")).toBeNull();
	});
});

describe("getSpace", () => {
	test("returns the spec for an id", () => {
		expect(getSpace("gargantua").name).toBe("Gargantua");
	});
	test("throws on an unknown id", () => {
		expect(() => getSpace("nope" as never)).toThrow();
	});
});

describe("families", () => {
	test("variantsOf and familyOf agree", () => {
		expect(variantsOf("eclipse")).toHaveLength(1);
		expect(familyOf("shards")).toBe("prism");
	});
	test("letters jump to a space", () => {
		expect(familyForKey("g")).toBe("mosaic");
		expect(familyForKey("E")).toBe("gargantua");
		expect(familyForKey("p")).toBe("shards");
		expect(familyForKey("x")).toBeNull();
	});
});

describe("light speed", () => {
	test("is reached by its letter", () => {
		expect(familyForKey("l")).toBe("nebula");
		expect(familyOf("nebula")).toBe("speed");
	});
});

describe("drop pool", () => {
	test("starts dead", () => {
		const pool = createDropPool(3);
		expect(pool.data.length).toBe(12);
		expect(pool.data[2]).toBe(-1000);
	});
	test("writes in order and wraps", () => {
		const pool = createDropPool(2);
		addDrop(pool, 1, 2, 3, 4);
		addDrop(pool, 5, 6, 7, 8);
		addDrop(pool, 9, 10, 11, 12);
		expect(Array.from(pool.data)).toEqual([9, 10, 11, 12, 5, 6, 7, 8]);
		expect(pool.cursor).toBe(1);
	});
});

describe("rayHitsPlane", () => {
	test("finds the hit", () => {
		expect(rayHitsPlane([0, 2, 0], [0, -1, -1], 0)).toEqual([0, -2]);
	});
	test("rejects parallel and backward rays", () => {
		expect(rayHitsPlane([0, 2, 0], [1, 0, 0], 0)).toBeNull();
		expect(rayHitsPlane([0, 2, 0], [0, 1, 0], 0)).toBeNull();
	});
});

describe("adaptScale", () => {
	test("drops when slow, rises when fast, holds between", () => {
		expect(adaptScale(1.5, 30, 1.6, 0.8)).toBeCloseTo(1.35);
		expect(adaptScale(0.85, 40, 1.6, 0.8)).toBe(0.8);
		expect(adaptScale(1, 8, 1.6, 0.8)).toBeCloseTo(1.1);
		expect(adaptScale(1.58, 8, 1.6, 0.8)).toBe(1.6);
		expect(adaptScale(1, 16, 1.6, 0.8)).toBe(1);
	});
});

describe("damp", () => {
	test("stays put at zero time and approaches the target", () => {
		expect(damp(0, 10, 5, 0)).toBe(0);
		expect(damp(0, 10, 5, 10)).toBeCloseTo(10);
	});
});
