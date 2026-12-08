import { Color, Group, PointLight } from "three";
import {
	HOLE_LOOK,
	HOLE_POSITION,
	HOLE_SCALE,
	HOLE_SIZE,
} from "../../shared/const/eclipse.const";
import { createBlackHole } from "./space-stage.blackhole.animation";
import { buildInfall } from "./space-stage.infall.animation";
import { glowPlane, hdr } from "./space-stage.parts.animation";
import type { BuildContext, World } from "./space-stage.types";

/** Seconds the picture takes to fade in once built. */
const REVEAL_SECONDS = 0.9;

/** Depth of the disk's light, brought near enough to reach what flies past. */
const LIGHT_Z = -60;

/**
 * Builds Eclipse: an endless flight through burning rock toward a ray-traced
 * black hole and its disk, which stay dead ahead and are never reached.
 *
 * @param context - Renderer, camera, seeded random source and drive.
 * @returns The world.
 */
function buildEclipse(context: BuildContext): World {
	const { renderer, camera, drive } = context;
	const group = new Group();
	const flight = buildInfall(context);
	const [hx, hy, hz] = HOLE_POSITION;

	const hole = createBlackHole(renderer, HOLE_LOOK);
	hole.mesh.renderOrder = 2;
	group.add(flight.group, hole.mesh);

	const wash = glowPlane(
		hdr(HOLE_LOOK.mid, 1),
		HOLE_SIZE * 1.6 * HOLE_SCALE,
		0.05,
		0,
	);
	wash.position.set(hx, hy, hz - 3);
	group.add(wash);

	const warm = new PointLight(new Color(HOLE_LOOK.mid), HOLE_LOOK.light, 0, 2);
	warm.position.set(hx, hy + 1, LIGHT_Z);
	group.add(warm);

	let age = 0;
	return {
		group,
		onBake(baking) {
			flight.group.visible = !baking;
		},
		update(time, dt) {
			age = dt === 0 ? REVEAL_SECONDS : age + dt;
			hole.mesh.quaternion.copy(camera.quaternion);
			hole.tick(time, Math.min(1, age / REVEAL_SECONDS));
			warm.intensity = HOLE_LOOK.light * (1 + Math.sin(time * 0.9) * 0.05);
			flight.update(time, dt);
			// A jump swells the hole a little, and still never arrives.
			hole.mesh.scale.setScalar(HOLE_SCALE * (1 + drive.boost * 0.2));
		},
		dispose() {
			hole.dispose();
		},
	};
}

export { buildEclipse };
