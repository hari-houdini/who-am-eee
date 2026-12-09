/**
 * Swaps cards and spins the cube in every browser this machine can run, and
 * fails where frames come too slowly. `ONLY=ios,chrome` runs just those.
 */

import { describe, expect, test } from "bun:test";
import { TARGETS, type Target } from "./browsers.utils";
import type { ProbeReport, Scenario } from "./probe.utils";
import { FRAME_LIMITS } from "./site.const";
import { serveSite, TEST_MS } from "./site.utils";

/** What to drive, and the address that holds it. */
const SCENARIOS: readonly { scenario: Scenario; hash: string }[] = [
	{ scenario: "cards", hash: "#blades" },
	{ scenario: "cube", hash: "" },
];

/**
 * @returns What the probe saw, or `null` when the browser cannot be run here.
 */
async function measure(
	target: Target,
	scenario: Scenario,
	hash: string,
): Promise<ProbeReport | null> {
	const arrived = Promise.withResolvers<ProbeReport>();
	const site = await serveSite(0, { report: arrived.resolve });
	try {
		const close = await target.open(`${site.url}?measure=${scenario}${hash}`);
		if (!close) return null;
		try {
			return await arrived.promise;
		} finally {
			await close();
		}
	} finally {
		site.stop();
	}
}

describe.skipIf(!Bun.env.E2E)("frames in real browsers", () => {
	const wanted = TARGETS.filter(
		({ id }) => !Bun.env.ONLY || Bun.env.ONLY.split(",").includes(id),
	);
	for (const target of wanted) {
		for (const { scenario, hash } of SCENARIOS) {
			test(
				`${target.name} keeps up with the ${scenario}`,
				async () => {
					const report = await measure(target, scenario, hash);
					if (!report) {
						console.warn(`${target.name}: not run on this machine`);
						return;
					}
					const { agent: _, view, errors, ...frames } = report;
					console.log(target.name, view, JSON.stringify(frames));
					expect(errors).toEqual([]);
					expect(report.median).toBeLessThanOrEqual(FRAME_LIMITS.median);
					expect(report.p95).toBeLessThanOrEqual(FRAME_LIMITS.p95);
					expect(report.stalls).toBe(0);
				},
				TEST_MS,
			);
		}
	}
});
