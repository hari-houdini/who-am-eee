import {
	BufferGeometry,
	Color,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	Mesh,
	MeshPhysicalMaterial,
	type Texture,
} from "three";
import type { PrismLook } from "../../shared/types/space.types";

/** The built sculpture. */
type Sculpture = {
	/** Holds the tumbling glass, with the origin at the middle of the foot. */
	group: Group;
	/** Height of the highest point above the origin. */
	height: number;
	/** The glass, which tumbles through every axis. */
	tumbler: Mesh;
	/** Lifts the whole sculpture up to the line of flight. */
	hover: number;
};

/**
 * Makes every face flat, so each reflects its own slice of the room.
 *
 * @param geometry - Any geometry, indexed or not.
 * @returns Non-indexed geometry with one normal per face.
 */
function facet(geometry: BufferGeometry): BufferGeometry {
	const flat = geometry.index ? geometry.toNonIndexed() : geometry;
	flat.computeVertexNormals();
	return flat;
}

/**
 * Builds a prism twisted round its long axis, so each flat side becomes a
 * ribbon of skewed facets.
 *
 * @param sides - Sides of the cross-section.
 * @param radius - Circumradius of the cross-section.
 * @param height - Length of the prism.
 * @param twist - Total turn from one end to the other, in radians.
 * @param taper - `0` for straight sides, `1` for ends drawn to a point.
 * @param aspect - Narrowness of the cross-section; `1` is regular.
 * @returns Faceted geometry centred on the origin, long axis along y.
 */
function twistedGeometry(
	sides: number,
	radius: number,
	height: number,
	twist: number,
	taper: number,
	aspect: number,
): BufferGeometry {
	const rings = 10;
	const pos: number[] = [];
	const at = (ring: number, side: number): [number, number, number] => {
		const t = ring / rings;
		const base = (side / sides) * Math.PI * 2;
		const swell = 1 - taper * (1 - Math.sin(Math.PI * t) ** 0.7);
		const x = Math.cos(base) * radius * swell;
		const z = Math.sin(base) * radius * swell * aspect;
		const turn = (t - 0.5) * twist;
		return [
			x * Math.cos(turn) - z * Math.sin(turn),
			(t - 0.5) * height,
			x * Math.sin(turn) + z * Math.cos(turn),
		];
	};
	for (let r = 0; r < rings; r++) {
		for (let s = 0; s < sides; s++) {
			const a = at(r, s);
			const b = at(r, (s + 1) % sides);
			const c = at(r + 1, s);
			const d = at(r + 1, (s + 1) % sides);
			pos.push(...a, ...c, ...b, ...b, ...c, ...d);
		}
	}
	for (const [ring, flip] of [
		[0, true],
		[rings, false],
	] as const) {
		const mid: [number, number, number] = [0, (ring / rings - 0.5) * height, 0];
		for (let s = 0; s < sides; s++) {
			const a = at(ring, s);
			const b = at(ring, (s + 1) % sides);
			pos.push(...mid, ...(flip ? [...b, ...a] : [...a, ...b]));
		}
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(pos, 3));
	return facet(geometry);
}

/**
 * Builds the physical glass.
 *
 * @param look - Index, dispersion, tint and absorption.
 * @param thickness - Depth of glass the light crosses, in world units.
 * @param envMap - The studio the glass reflects.
 * @returns A fully transmissive material that splits colour, tints with depth
 * and wears a clear coat for the sheen.
 */
function glassMaterial(
	look: PrismLook,
	thickness: number,
	envMap: Texture,
): MeshPhysicalMaterial {
	const material = new MeshPhysicalMaterial({
		color: new Color("#ffffff"),
		roughness: 0.06,
		metalness: 0,
		transmission: 1,
		ior: look.ior,
		thickness,
		dispersion: look.dispersion,
		attenuationColor: new Color(look.tint),
		attenuationDistance: look.absorb,
		specularIntensity: 1,
		clearcoat: 0.5,
		clearcoatRoughness: 0.08,
		iridescence: 0.3,
		iridescenceIOR: 1.3,
		iridescenceThicknessRange: [140, 460],
		envMap,
		envMapIntensity: 1.6 * (1.5 / look.ior) ** 3,
		side: DoubleSide,
	});
	// Point lights hit a flat, mirror-smooth facet as one blown-out flash that
	// blooms across the screen. The glass takes its light from the baked studio
	// panels instead, which are placed to give each facet a clean line.
	material.onBeforeCompile = (shader) => {
		shader.fragmentShader = shader.fragmentShader.replace(
			"#include <lights_physical_pars_fragment>",
			"#include <lights_physical_pars_fragment>\n#undef RE_Direct\n#define RE_Direct( a, b, c, d, e, f, g ) {}",
		);
	};
	material.customProgramCacheKey = () => "glass-studio-lit";
	return material;
}

/**
 * Builds the glass sculpture: a ribbon of glass wrung through several turns.
 *
 * @param look - Proportions, size and how it refracts.
 * @param envMap - The studio the glass reflects.
 * @returns The glass group and the points it hovers at.
 */
function createSculpture(look: PrismLook, envMap: Texture): Sculpture {
	const s = look.scale;
	const { form } = look;
	const group = new Group();
	const hover = 6.2 * s;
	const tumbler = new Mesh(
		twistedGeometry(
			form.sides,
			form.width * s,
			form.length * s,
			form.twist,
			form.taper,
			form.aspect,
		),
		glassMaterial(look, 2.4 * s, envMap),
	);
	group.add(tumbler);
	return { group, height: hover + (form.length / 2) * s, tumbler, hover };
}

export type { Sculpture };
export { createSculpture };
