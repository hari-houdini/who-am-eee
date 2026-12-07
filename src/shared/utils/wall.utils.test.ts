import { describe, expect, test } from "bun:test";
import { wallUv } from "./wall.utils";

describe("wallUv", () => {
	test("maps the world corners to the uv corners", () => {
		expect(wallUv(-2, -1, 2)).toEqual([0, 0]);
		expect(wallUv(2, 1, 2)).toEqual([1, 1]);
	});
});
