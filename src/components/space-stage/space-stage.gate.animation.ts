import {
	BoxGeometry,
	Color,
	DynamicDrawUsage,
	Group,
	InstancedMesh,
	Object3D,
	PointLight,
} from "three";
import {
	CORRIDOR,
	DOOR_HEIGHT,
	DOOR_WIDTH,
	DOOR_Z,
	GATE_LOOKS,
} from "../../shared/const/gate.const";
import type { GateId } from "../../shared/types/space.types";
import { createDamascusMaterial } from "./space-stage.damascus.animation";
import { createDoor } from "./space-stage.gate.door.animation";
import { glowPlane, hdr } from "./space-stage.parts.animation";
import type { BuildContext, World } from "./space-stage.types";

/**
 * Builds Gate: a neon doorway at the end of a canyon of stacked blocks.
 *
 * @param context - Seeded random source.
 * @param id - Which gate to build.
 * @returns The world.
 */
function buildGate({ rand }: BuildContext, id: GateId): World {
	const look = GATE_LOOKS[id];
	const group = new Group();

	const cells: {
		x: number;
		y: number;
		z: number;
		w: number;
		h: number;
		d: number;
	}[] = [];
	for (const side of [-1, 1]) {
		for (let c = 0; c < 240; c++) {
			const z = 12 - rand() ** 0.85 * (12 - DOOR_Z + 6);
			const x = side * (CORRIDOR + rand() ** 1.6 * 22);
			const w = 1.3 + rand() * 3.2;
			const d = 1.3 + rand() * 3.4;
			const ceiling =
				6 + (Math.abs(x) - CORRIDOR) * 0.6 + rand() * 14 + (z < -10 ? 4 : 0);
			let y = -2;
			while (y < ceiling) {
				const h = 0.8 + rand() * 4.2;
				cells.push({
					x: x + (rand() - 0.5) * 0.5,
					y: y + h / 2,
					z,
					w: w * (0.8 + rand() * 0.4),
					h,
					d: d * (0.8 + rand() * 0.4),
				});
				y += h * (0.7 + rand() * 0.3);
			}
		}
		for (let c = 0; c < 30; c++) {
			const x = side * (3.2 + c * 0.95);
			const h = 9 + rand() * 7;
			cells.push({
				x,
				y: h / 2 - 2,
				z: DOOR_Z - 1 - rand() * 2.5,
				w: 1.4 + rand() * 1.4,
				h,
				d: 2 + rand() * 3,
			});
		}
	}

	const walls = new InstancedMesh(
		new BoxGeometry(1, 1, 1),
		createDamascusMaterial(look),
		cells.length,
	);
	walls.instanceMatrix.setUsage(DynamicDrawUsage);
	const dummy = new Object3D();
	const tint = new Color();
	cells.forEach((cell, i) => {
		dummy.position.set(cell.x, cell.y, cell.z);
		dummy.scale.set(cell.w, cell.h, cell.d);
		dummy.rotation.set(0, (rand() - 0.5) * 0.12, 0);
		dummy.updateMatrix();
		walls.setMatrixAt(i, dummy.matrix);
		const base = rand();
		tint.setHSL(0.6 + base * 0.06, 0.12, 0.8 + rand() * 0.2);
		walls.setColorAt(i, tint);
	});
	walls.instanceMatrix.needsUpdate = true;
	group.add(walls);

	const doorH = DOOR_HEIGHT;
	const doorW = DOOR_WIDTH;
	const door = createDoor(look);
	door.position.set(0, -0.5, DOOR_Z);
	group.add(door);

	const halo = glowPlane(hdr(look.portalLow, 1.2), 34, 0.1, 0);
	halo.position.set(0, doorH / 2, DOOR_Z - 0.5);
	group.add(halo);
	const lowGlow = glowPlane(hdr(look.rimLeft, 1), 14, 0.18, 0);
	lowGlow.position.set(-doorW / 2, 1, DOOR_Z + 0.4);
	group.add(lowGlow);

	const cyan = new PointLight(new Color(look.rimRight), 420, 0, 2);
	cyan.position.set(0, doorH * 0.6, DOOR_Z + 5);
	const magenta = new PointLight(new Color(look.rimLeft), 380, 0, 2);
	magenta.position.set(-doorW / 2 - 1, 1.5, DOOR_Z + 4);
	const fill = new PointLight(new Color("#4a6bff"), 260, 0, 2);
	fill.position.set(0, 6, 6);
	group.add(cyan, magenta, fill);

	return {
		group,
		update(time) {
			const flick =
				1 + Math.sin(time * 1.3) * 0.05 + Math.sin(time * 7.1) * 0.015;
			cyan.intensity = 420 * flick;
			magenta.intensity = 380 * (2 - flick);
		},
	};
}

export { buildGate };
