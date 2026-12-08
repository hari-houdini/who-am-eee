import { hdr } from "./space-stage.parts.animation";
import { createDebris } from "./space-stage.speed.debris.animation";
import { buildNebula } from "./space-stage.speed.nebula.animation";
import { LANE_PATH } from "./space-stage.speed.shader.const";
import { createStreaks } from "./space-stage.streaks.animation";
import type { BuildContext, World } from "./space-stage.types";

/** How close to the road the larger flying things may come. */
const CLEARANCE = 9;

/**
 * Adds what flies past the world: tumbling chrome, soft suns, and a
 * near spray of flecks, the strongest sign that the visitor is the one moving.
 *
 * @param context - Renderer, drive and seeded random source.
 * @param world - The world to add it to.
 * @param clearance - Clear radius round the road for the larger things.
 * @returns The world with its traffic.
 */
function withTraffic(
	context: BuildContext,
	world: World,
	clearance: number,
): World {
	const { rand, drive } = context;
	const debris = createDebris(context, clearance);
	const spray = createStreaks({
		count: 190,
		path: LANE_PATH,
		drive,
		segments: 8,
		stretch: 5,
		make: () => {
			const a = rand() * Math.PI * 2;
			const r = 3 + rand() * 15;
			return {
				a: Math.cos(a) * r,
				b: 5 + Math.sin(a) * r,
				phase: rand(),
				speed: 2.2 + rand() * 1.2,
				length: 1.2 + rand() * 3,
				width: 0.007 + rand() ** 3 * 0.018,
				dir: 1,
				color: hdr("#dfe8ff", 0.5 + rand() * 1.4),
			};
		},
	});
	world.group.add(debris.group, spray.mesh);
	return {
		...world,
		update(time, dt) {
			world.update(time, dt);
			debris.update(time);
			spray.tick(time);
		},
		onBake(baking) {
			world.onBake?.(baking);
			debris.group.visible = !baking;
		},
		dispose() {
			world.dispose?.();
			debris.dispose();
		},
	};
}

/**
 * Builds the light-speed space: Nebula, with things flying past.
 *
 * @param context - Renderer, camera, drive and seeded random source.
 * @returns The world.
 */
function buildSpeed(context: BuildContext): World {
	return withTraffic(context, buildNebula(context), CLEARANCE);
}

export { buildSpeed };
