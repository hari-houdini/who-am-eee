import { SPACE_FAMILIES, SPACE_IDS, SPACES } from "../const/space.const";
import type { SpaceFamily, SpaceId, SpaceSpec } from "../types/space.types";

/**
 * Turns a URL hash into a space id.
 *
 * @param hash - Raw `location.hash`, with or without the `#`.
 * @returns The matching id, or `null` when the hash names none.
 */
function parseSpaceHash(hash: string): SpaceId | null {
	const name = hash.replace(/^#/, "").toLowerCase();
	return SPACE_IDS.find((id) => id === name) ?? null;
}

/**
 * Looks a space up by id.
 *
 * @param id - Space identifier.
 * @returns Its spec.
 * @throws Error when the id is unknown, which the type system already forbids.
 */
function getSpace(id: SpaceId): SpaceSpec {
	const found = SPACES.find((space) => space.id === id);
	if (!found) throw new Error(`Unknown space: ${id}`);
	return found;
}

/**
 * Lists a space's variations in order.
 *
 * @param family - The space.
 * @returns Its specs.
 */
function variantsOf(family: SpaceFamily): readonly SpaceSpec[] {
	return SPACES.filter((space) => space.family === family);
}

/**
 * Maps a letter key to the first variation of a space.
 *
 * @param key - `KeyboardEvent.key`.
 * @returns The id it jumps to, or `null` for any other key.
 */
function familyForKey(key: string): SpaceId | null {
	const found = SPACE_FAMILIES.find(
		(family) => family.key === key.toLowerCase(),
	);
	return found ? (variantsOf(found.id)[0]?.id ?? null) : null;
}

/**
 * Smoothly chases a target, independent of frame rate.
 *
 * @param current - Value now.
 * @param target - Value to reach.
 * @param rate - Chase speed per second; higher is snappier.
 * @param dt - Frame time in seconds.
 * @returns The new value.
 */
function damp(
	current: number,
	target: number,
	rate: number,
	dt: number,
): number {
	return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export { damp, familyForKey, getSpace, parseSpaceHash, variantsOf };
