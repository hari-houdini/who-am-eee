import {
	BoxGeometry,
	Color,
	DoubleSide,
	Group,
	InstancedMesh,
	Mesh,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	PlaneGeometry,
} from "three";
import type { GateLook } from "../../shared/types/space.types";
import { hdr } from "./space-stage.parts.animation";
import {
	AXIS_Y,
	createSpray,
	type Runner,
	streamer,
} from "./space-stage.streamer.animation";
import type { BuildContext, World } from "./space-stage.types";

/** The cold lights of Gate. */
const GATE_LIGHTS = ["#38c8ff", "#ffffff", "#2a8cff", "#9fe6ff", "#8d6bff"];

/** Slivers of mirror in the forest; a third as many again are pure light. */
const BLADES = 230;

/**
 * Panels of light about the place the surroundings are baked from, shown only
 * while baking, so that chrome has something to mirror.
 *
 * @returns The panels, hidden.
 */
function createSoftboxes(): Group {
	const group = new Group();
	const plane = new PlaneGeometry(1, 1);
	const panels = [
		[-30, 14, -14, 8, 44, "#38c8ff", 2.4],
		[30, 6, -26, 4, 50, "#ffffff", 3],
		[6, 36, -4, 34, 10, "#9fe6ff", 1.6],
		[-14, -22, -30, 40, 6, "#5a3bd6", 2],
		[22, 18, 20, 14, 14, "#2a8cff", 1.4],
	] as const;
	for (const [x, y, z, width, height, color, gain] of panels) {
		const panel = new Mesh(
			plane,
			new MeshBasicMaterial({ color: hdr(color, gain), side: DoubleSide }),
		);
		panel.position.set(x, y, z);
		panel.scale.set(width, height, 1);
		panel.lookAt(0, 2.5, -14);
		group.add(panel);
	}
	group.visible = false;
	return group;
}

/**
 * Makes the polished metal of the blades.
 *
 * @param color - Tint of the mirror.
 * @param rough - Roughness, 0 for a perfect mirror.
 * @returns The material.
 */
function chrome(color: string, rough: number): MeshPhysicalMaterial {
	return new MeshPhysicalMaterial({
		color: new Color(color),
		metalness: 1,
		roughness: rough,
		clearcoat: 1,
		clearcoatRoughness: 0.05,
		iridescence: 0.5,
		iridescenceIOR: 1.5,
		envMapIntensity: 1.5,
	});
}

/**
 * Blades: a forest of upright slivers, some mirror and some pure light, every
 * one a small copy of the door.
 *
 * @param context - Drive and seeded random source.
 * @param look - Colour of the mirrors.
 * @returns The scenery.
 */
function buildBlades(context: BuildContext, look: GateLook): World {
	const { rand, drive } = context;
	const group = new Group();
	const box = new BoxGeometry(1, 1, 1);
	const place = (count: number, wide: () => number): Runner[] =>
		Array.from({ length: count }, (_, i) => {
			const side = i % 2 === 0 ? -1 : 1;
			const x = side * (5.5 + rand() ** 1.3 * 21);
			return {
				x,
				y: AXIS_Y + (rand() - 0.5) * 30,
				phase: (i + rand()) / count,
				size: [wide(), 3 + rand() ** 2 * 17, 0.12 + rand() * 0.5],
				turn: [0, rand() * 3, (rand() - 0.5) * 0.06],
				spin: [0, (rand() - 0.5) * 0.6, 0],
			};
		});
	const mirrors = place(BLADES, () => 0.3 + rand() ** 2 * 2);
	const lights = place(Math.round(BLADES / 3), () => 0.06 + rand() ** 3 * 0.35);
	const steel = new InstancedMesh(
		box,
		chrome(look.frame, 0.09),
		mirrors.length,
	);
	const glow = new InstancedMesh(box, new MeshBasicMaterial(), lights.length);
	lights.forEach((_, i) => {
		glow.setColorAt(
			i,
			hdr(GATE_LIGHTS[i % GATE_LIGHTS.length] ?? "#ffffff", 1.35),
		);
	});
	const moveSteel = streamer(steel, mirrors, 0.55);
	const moveGlow = streamer(glow, lights, 0.55);
	const spray = createSpray(context, 200, 4, GATE_LIGHTS);
	group.add(steel, glow, spray.mesh);
	const update = (time: number): void => {
		moveSteel(drive.travel, time);
		moveGlow(drive.travel, time);
		spray.tick(time);
	};
	update(0);
	return { group, update };
}

export { buildBlades, createSoftboxes };
