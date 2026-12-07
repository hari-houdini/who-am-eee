import {
	BoxGeometry,
	Color,
	DoubleSide,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	PlaneGeometry,
	PMREMGenerator,
	PointLight,
	Scene,
} from "three";
import { PRISM_LOOKS, PRISM_Z } from "../../shared/const/prism.const";
import type { PrismId } from "../../shared/types/space.types";
import { createRandom } from "../../shared/utils/math.utils";
import { createSculpture } from "./space-stage.glass.animation";
import { disposeTree, glowPlane, hdr } from "./space-stage.parts.animation";
import type { BuildContext, World } from "./space-stage.types";

/** Seed of the slab avenue. */
const SLAB_SEED = 5 * 9973 + 17;

/**
 * Builds the softboxes the glass reflects: emissive panels around the origin.
 * They live in a scene of their own, baked into an environment map that only
 * the glass uses, so every facet picks up a crisp slice of them while the
 * slabs and the water keep the light they had.
 *
 * @param rim - Hex colour of the rim panels.
 * @returns A group of panels all facing the origin.
 */
function createStudio(rim: string): Group {
	const studio = new Group();
	const panels: [number, number, number, number, number, Color][] = [
		[-17, 5, -6, 3.4, 17, hdr("#7af3ff", 6)],
		[17, 4, -8, 3.4, 15, hdr("#c6ff3a", 4.5)],
		[0, 22, -4, 26, 9, hdr("#ffffff", 5)],
		[0, 5, 16, 22, 11, hdr("#cfffff", 3)],
		[0, 6, -30, 40, 8, hdr("#6b4bff", 5)],
		[-9, 4, 8, 0.6, 16, hdr("#ffffff", 6)],
		[10, 4, 6, 0.6, 14, hdr(rim, 6)],
		[-4, 3, 14, 0.4, 12, hdr("#ffffff", 5)],
	];
	for (const [x, y, z, w, h, color] of panels) {
		const panel = new Mesh(
			new PlaneGeometry(w, h),
			new MeshBasicMaterial({ color, side: DoubleSide }),
		);
		panel.position.set(x, y, z);
		panel.lookAt(0, 0, 0);
		studio.add(panel);
	}
	return studio;
}

/**
 * Builds Prism: one glass sculpture at the end of an avenue of tall,
 * iridescent black slabs, in the cold cyan and lime light of the old triangles.
 *
 * @param context - Renderer, for baking the studio the glass reflects.
 * @param id - Which sculpture to build.
 * @returns The world.
 */
function buildPrism({ renderer }: BuildContext, id: PrismId): World {
	const look = PRISM_LOOKS[id];
	const group = new Group();
	const pmrem = new PMREMGenerator(renderer);
	const studioScene = new Scene();
	studioScene.background = new Color("#02141f");
	studioScene.add(createStudio(look.rim));
	const glassEnv = pmrem.fromScene(studioScene, 0.02, 0.1, 100, { size: 256 });
	pmrem.dispose();
	disposeTree(studioScene);
	const sculpture = createSculpture(look, glassEnv.texture);
	sculpture.group.position.set(0, sculpture.hover, PRISM_Z);
	group.add(sculpture.group);
	const centerY = 5.4;

	const behind = glowPlane(hdr("#35e8d0", 1), 34, 0.2, 1);
	behind.position.set(0, centerY, PRISM_Z - 7);
	const inner = glowPlane(hdr("#35e8d0", 1), 24, 0.14, 0);
	inner.position.set(0, centerY, -51);
	const far = glowPlane(hdr("#7aff6a", 1), 80, 0.06, 1);
	far.position.set(0, centerY, -62);
	group.add(behind, inner, far);

	const palette = [
		"#7af3ff",
		"#c6ff3a",
		"#ffffff",
		"#5ad8ff",
		"#e6ff70",
		"#7af3ff",
	];
	const bars = [-11, -6.5, -2.2, 2.6, 7, 11.5];
	bars.forEach((x, i) => {
		const bar = new Mesh(
			new BoxGeometry(0.12, 12 + (i % 3) * 3, 0.12),
			new MeshBasicMaterial({ color: hdr(palette[i] ?? "#ffffff", 1.15) }),
		);
		bar.position.set(x, 5.6 + (i % 3) * 1.5, PRISM_Z - 11 - (i % 2) * 5);
		group.add(bar);
	});

	const cyan = new PointLight(new Color("#41e6ff"), 1000, 0, 2);
	cyan.position.set(0, centerY, -10);
	const lime = new PointLight(new Color("#b8ff3c"), 800, 0, 2);
	lime.position.set(0, 2.5, -34);
	const violet = new PointLight(new Color("#6b4bff"), 320, 0, 2);
	violet.position.set(0, 9, 4);
	group.add(cyan, lime, violet);

	const rand = createRandom(SLAB_SEED);
	const slab = new MeshPhysicalMaterial({
		color: new Color("#04060c"),
		metalness: 1,
		roughness: 0.07,
		clearcoat: 1,
		clearcoatRoughness: 0.03,
		iridescence: 1,
		iridescenceIOR: 1.9,
		iridescenceThicknessRange: [180, 820],
		envMapIntensity: 2.6,
	});
	for (let i = 0; i < 30; i++) {
		const side = i % 2 === 0 ? -1 : 1;
		const height = 9 + rand() ** 1.2 * 22;
		const mesh = new Mesh(
			new BoxGeometry(1.4 + rand() * 2.4, height, 0.3 + rand() * 0.5),
			slab,
		);
		mesh.position.set(
			side * (6.6 + rand() ** 1.4 * 14),
			height / 2 - 1,
			8 - rand() * 52,
		);
		mesh.rotation.set(0, side * (0.1 + rand() * 0.9), -side * rand() * 0.1);
		group.add(mesh);
	}

	return {
		group,
		update(time) {
			const k = look.tumble;
			sculpture.tumbler.rotation.set(
				time * 0.31 * k + Math.sin(time * 0.17) * 0.9,
				time * 0.19 * k + Math.sin(time * 0.11 + 1.3) * 0.7,
				time * 0.23 * k + Math.cos(time * 0.13) * 0.8,
			);
			sculpture.group.position.y =
				sculpture.hover + Math.sin(time * 0.9) * 0.18;
			const pulse = 1 + Math.sin(time * 1.3) * 0.04;
			cyan.intensity = 1000 * pulse;
		},
		onBake(baking) {
			sculpture.group.visible = !baking;
		},
		dispose() {
			glassEnv.dispose();
		},
	};
}

export { buildPrism };
