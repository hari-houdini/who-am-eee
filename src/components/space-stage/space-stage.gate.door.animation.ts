import {
	type BufferGeometry,
	CatmullRomCurve3,
	Color,
	ExtrudeGeometry,
	Float32BufferAttribute,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	Shape,
	ShapeGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
} from "three";
import { DOOR_HEIGHT, DOOR_WIDTH, FRAME } from "../../shared/const/gate.const";
import type { GateLook } from "../../shared/types/space.types";
import { hdr } from "./space-stage.parts.animation";

/** Depth of the polished frame. */
const FRAME_DEPTH = 1.1;

/** The opening and its frame, as outlines in the door's own plane. */
type Outline = {
	/** Outer edge of the frame, left foot up and over to right foot. */
	outer: Vector2[];
	/** Inner edge, left foot up and over to right foot. */
	inner: Vector2[];
};

/**
 * Works out the outlines of the slit: tall, narrow and square-topped.
 *
 * @returns Outer and inner edges of the frame.
 */
function doorOutline(): Outline {
	const w = DOOR_WIDTH * 0.42;
	const h = DOOR_HEIGHT * 1.45;
	const t = FRAME * 0.8;
	const edge = (half: number, lift: number): Vector2[] => [
		new Vector2(-half, 0),
		new Vector2(-half, h + lift),
		new Vector2(half, h + lift),
		new Vector2(half, 0),
	];
	return { outer: edge(w / 2 + t, t), inner: edge(w / 2, 0) };
}

/**
 * Builds the polished frame.
 *
 * @param outline - Outer and inner edges.
 * @param look - Frame colour.
 * @returns A chamfered, mirror-finished mesh.
 */
function frameMesh(outline: Outline, look: GateLook): Mesh {
	const shape = new Shape();
	shape.setFromPoints([...outline.outer, ...[...outline.inner].reverse()]);
	const geometry = new ExtrudeGeometry(shape, {
		depth: FRAME_DEPTH,
		bevelEnabled: true,
		bevelSize: 0.07,
		bevelThickness: 0.07,
		bevelSegments: 3,
		curveSegments: 1,
	});
	geometry.translate(0, 0, -FRAME_DEPTH / 2);
	const material = new MeshPhysicalMaterial({
		color: new Color(look.frame),
		metalness: 1,
		roughness: 0.1,
		clearcoat: 1,
		clearcoatRoughness: 0.04,
		envMapIntensity: 1.8,
	});
	return new Mesh(geometry, material);
}

/**
 * Builds the glowing opening: a plane shaded from the foot colour to the head.
 *
 * @param outline - Where the opening is.
 * @param look - Foot and head colours.
 * @returns A self-lit mesh.
 */
function portalMesh(outline: Outline, look: GateLook): Mesh {
	const geometry: BufferGeometry = new ShapeGeometry(new Shape(outline.inner));
	const position = geometry.getAttribute("position");
	let top = 0;
	for (let i = 0; i < position.count; i++)
		top = Math.max(top, position.getY(i));
	const low = hdr(look.portalLow, 0.55);
	const high = hdr(look.portalHigh, 0.6);
	const mixed = new Color();
	const colors: number[] = [];
	for (let i = 0; i < position.count; i++) {
		mixed
			.copy(low)
			.lerp(high, Math.min(Math.max(position.getY(i) / top, 0), 1));
		colors.push(mixed.r, mixed.g, mixed.b);
	}
	geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
	const mesh = new Mesh(
		geometry,
		new MeshBasicMaterial({ vertexColors: true }),
	);
	mesh.position.z = -FRAME_DEPTH * 0.3;
	return mesh;
}

/**
 * Builds the thin lit line along the inside of the frame, magenta-ish on the
 * left and cyan-ish on the right.
 *
 * @param outline - Where the opening is.
 * @param look - Edge colours.
 * @returns A tube with vertex colours.
 */
function rimMesh(outline: Outline, look: GateLook): Mesh {
	const points = outline.inner.map(
		(p) => new Vector3(p.x, p.y, FRAME_DEPTH / 2 + 0.05),
	);
	const curve = new CatmullRomCurve3(points, false, "catmullrom", 0);
	const geometry = new TubeGeometry(curve, 160, 0.055, 6, false);
	const position = geometry.getAttribute("position");
	const left = hdr(look.rimLeft, 3);
	const right = hdr(look.rimRight, 3.2);
	const mixed = new Color();
	const half = DOOR_WIDTH / 2;
	const colors: number[] = [];
	for (let i = 0; i < position.count; i++) {
		mixed
			.copy(left)
			.lerp(right, Math.min(Math.max(position.getX(i) / half / 2 + 0.5, 0), 1));
		colors.push(mixed.r, mixed.g, mixed.b);
	}
	geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
	return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
}

/**
 * Builds the polished slit doorway.
 *
 * @param look - Door colours.
 * @returns A group with its foot at y = 0, centred on x = 0.
 */
function createDoor(look: GateLook): Group {
	const outline = doorOutline();
	const door = new Group();
	door.add(
		frameMesh(outline, look),
		portalMesh(outline, look),
		rimMesh(outline, look),
	);
	return door;
}

export { createDoor, doorOutline };
