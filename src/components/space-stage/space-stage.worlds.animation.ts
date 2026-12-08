import {
	ShaderMaterial,
	Vector2,
	WebGLRenderer,
	WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { PASSAGE_SPACES } from "../../shared/const/passage.const";
import type { Worlds } from "../../shared/types/passage.types";
import { createPipeline } from "./space-stage.pipeline.animation";
import { createRealm, type Realm } from "./space-stage.realm.animation";
import { BILLBOARD_VERT } from "./space-stage.shader.const";

/** Copies the pipeline's finished frame into a face's own picture. */
const KEEP_FRAG = `
uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(tDiffuse, vUv); }`;

/**
 * Runs the four real spaces on a context that something else also draws with,
 * each into its own texture. The pictures are the spaces themselves, not
 * likenesses, which is what lets the cube hand the screen over to one without
 * the picture changing.
 *
 * @param canvas - Canvas the context belongs to; its size is left alone.
 * @param gl - Shared context.
 * @returns The spaces.
 */
function createWorlds(
	canvas: HTMLCanvasElement,
	gl: WebGL2RenderingContext,
): Worlds {
	const renderer = new WebGLRenderer({
		canvas,
		context: gl,
		antialias: false,
	});
	const pipeline = createPipeline(renderer, false);
	const keep = new ShaderMaterial({
		uniforms: { tDiffuse: { value: null } },
		vertexShader: BILLBOARD_VERT,
		fragmentShader: KEEP_FRAG,
	});
	const quad = new FullScreenQuad(keep);
	const realms: (Realm | null)[] = PASSAGE_SPACES.map(() => null);
	const drawn = PASSAGE_SPACES.map(() => false);
	const pictures = PASSAGE_SPACES.map(
		() => new WebGLRenderTarget(2, 2, { depthBuffer: false }),
	);
	const pointer = new Vector2();
	let width = 2;
	let height = 2;
	renderer.resetState();

	return {
		resize(w, h) {
			width = Math.max(2, Math.round(w));
			height = Math.max(2, Math.round(h));
			renderer.resetState();
			pipeline.resize(width, height, 1);
			for (const [face, picture] of pictures.entries()) {
				picture.setSize(width, height);
				drawn[face] = false;
				realms[face]?.resize(width, height);
			}
			renderer.resetState();
		},
		draw(face, dt, input) {
			const space = PASSAGE_SPACES[face];
			const picture = pictures[face];
			if (!space || !picture) return;
			renderer.resetState();
			let realm = realms[face];
			if (!realm) {
				realm = createRealm(renderer, space.id);
				realm.resize(width, height);
				realms[face] = realm;
			}
			const { active, held, frozen, view } = input;
			pointer.set(input.x, input.y);
			const time = realm.update(dt, {
				pointer,
				active,
				held,
				frozen,
				view,
			});
			pipeline.render(realm, time, dt, frozen);
			(keep.uniforms as { tDiffuse: { value: unknown } }).tDiffuse.value =
				pipeline.texture();
			renderer.setRenderTarget(picture);
			quad.render(renderer);
			renderer.setRenderTarget(null);
			renderer.resetState();
			drawn[face] = true;
		},
		texture(face) {
			const picture = pictures[face];
			if (!picture || !drawn[face]) return null;
			const held = renderer.properties.get(picture.texture) as {
				__webglTexture?: WebGLTexture;
			};
			return held.__webglTexture ?? null;
		},
		dispose() {
			for (const realm of realms) realm?.dispose();
			for (const picture of pictures) picture.dispose();
			quad.dispose();
			keep.dispose();
			pipeline.dispose();
			renderer.dispose();
		},
	};
}

export { createWorlds };
