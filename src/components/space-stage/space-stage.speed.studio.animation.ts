import {
	Color,
	DoubleSide,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	PMREMGenerator,
	Scene,
	type Texture,
	type WebGLRenderer,
	type WebGLRenderTarget,
} from "three";
import { disposeTree, hdr } from "./space-stage.parts.animation";

/**
 * Bakes a studio of strip lights all round, which polished things flying past
 * reflect. It belongs to them alone, so it stays crisp whatever the scene does.
 *
 * @param renderer - Renderer to bake with.
 * @param colours - Hex colours cycled round the strips.
 * @returns The baked environment; the caller disposes it.
 */
function bakeStudio(
	renderer: WebGLRenderer,
	colours: readonly string[],
): WebGLRenderTarget<Texture> {
	const scene = new Scene();
	scene.background = new Color("#05061a");
	for (let i = 0; i < 18; i++) {
		const a = (i / 18) * Math.PI * 2;
		const strip = new Mesh(
			new PlaneGeometry(i % 3 === 0 ? 3.4 : 1, 30),
			new MeshBasicMaterial({
				color: hdr(colours[i % colours.length] ?? "#ffffff", i % 2 ? 3 : 7),
				side: DoubleSide,
			}),
		);
		strip.position.set(
			Math.cos(a) * 20,
			Math.sin(a) * 20,
			[-20, 2, 18][i % 3] ?? 0,
		);
		strip.lookAt(0, 0, 0);
		strip.rotateZ(0.6);
		scene.add(strip);
	}
	const pmrem = new PMREMGenerator(renderer);
	const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 256 });
	pmrem.dispose();
	disposeTree(scene);
	return target;
}

export { bakeStudio };
