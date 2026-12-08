import {
	Color,
	DirectionalLight,
	Group,
	type Mesh,
	type MeshBasicMaterial,
	PointLight,
} from "three";
import { DOOR_SCALE, DOOR_Z, GATE_LOOK } from "../../shared/const/gate.const";
import { buildBlades, createSoftboxes } from "./space-stage.blades.animation";
import { createDoor, doorOutline } from "./space-stage.gate.door.animation";
import { glowPlane, hdr } from "./space-stage.parts.animation";
import { AXIS_Y } from "./space-stage.streamer.animation";
import type { BuildContext, World } from "./space-stage.types";

/**
 * Builds Gate: an endless flight through a forest of upright blades toward a
 * slit door of light, which stays dead ahead and is never reached.
 *
 * @param context - Drive and seeded random source.
 * @returns The world.
 */
function buildGate(context: BuildContext): World {
	const { drive } = context;
	const group = new Group();
	const flight = buildBlades(context, GATE_LOOK);
	const studio = createSoftboxes();

	const door = createDoor(GATE_LOOK);
	// So far off, the fog would swallow it.
	door.traverse((node) => {
		const material = (node as Mesh).material;
		if (material && !Array.isArray(material)) {
			(material as MeshBasicMaterial).fog = false;
		}
	});
	const halo = glowPlane(
		hdr(GATE_LOOK.portalLow, 1.2),
		34 * DOOR_SCALE,
		0.16,
		0,
	);
	halo.position.set(0, AXIS_Y, DOOR_Z - 3);
	const stand = (scale: number): void => {
		const height = (doorOutline().inner[1]?.y ?? 0) * scale;
		door.scale.setScalar(scale);
		door.position.set(0, AXIS_Y - height / 2, DOOR_Z);
	};
	stand(DOOR_SCALE);
	group.add(flight.group, door, halo, studio);

	// Lit from far ahead, with the door's light brought within reach.
	const ahead = new PointLight(new Color(GATE_LOOK.rimLeft), 600, 0, 2);
	ahead.position.set(0, AXIS_Y, -60);
	const key = new DirectionalLight("#bfe4ff", 0.7);
	key.position.set(-6, 7, 12);
	const edge = new DirectionalLight("#7a4bff", 0.8);
	edge.position.set(10, -3, 2);
	group.add(ahead, key, edge);

	return {
		group,
		onBake(baking) {
			flight.group.visible = !baking;
			studio.visible = baking;
		},
		update(time, dt) {
			flight.update(time, dt);
			// A jump swells the door a little, and still never arrives.
			stand(DOOR_SCALE * (1 + drive.boost * 0.2));
		},
	};
}

export { buildGate };
