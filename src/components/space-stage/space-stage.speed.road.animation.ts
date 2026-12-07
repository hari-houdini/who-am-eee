import type { Object3D } from "three";
import { RUN_SPAN } from "../../shared/const/speed.const";
import { trackOffset } from "../../shared/utils/speed.utils";
import type { Drive } from "./space-stage.types";

/**
 * Puts a point of a straight road where it really is: bent by the track and
 * leaned by the cursor. The CPU twin of the shaders' `bend`.
 *
 * @param object - Thing to move.
 * @param x - Across, on a straight road.
 * @param y - Up, on a straight road.
 * @param z - Depth; negative is ahead.
 * @param drive - Where the road is.
 */
function onRoad(
	object: Object3D,
	x: number,
	y: number,
	z: number,
	drive: Drive,
): void {
	const k = Math.min(1, Math.max(0, -z / RUN_SPAN));
	const [bx, by] = trackOffset(z, drive.travel);
	object.position.set(
		x + bx + drive.steer.x * k * k * 40,
		y + by + drive.steer.y * k * k * 18,
		z,
	);
}

export { onRoad };
