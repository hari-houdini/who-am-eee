/** Either kind of WebGL context. */
type Context = WebGLRenderingContext | WebGL2RenderingContext;

/** A linked program with cached uniform lookup. */
type Program<C extends Context = Context> = {
	/** The context it belongs to. */
	gl: C;
	/** Makes the program current and returns it. */
	use(): Program<C>;
	/** Cached uniform location. */
	at(name: string): WebGLUniformLocation | null;
};

/** An offscreen colour buffer. */
type Target = {
	/** Framebuffer to draw into. */
	fbo: WebGLFramebuffer;
	/** Texture to sample from. */
	texture: WebGLTexture;
	/** Width in pixels. */
	width: number;
	/** Height in pixels. */
	height: number;
};

/** Vertex shader covering the viewport with one triangle and no buffers. */
const FULLSCREEN_VS = `#version 300 es
out vec2 vUv;
void main() {
	vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
	vUv = p;
	gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** GLSL value noise and fractal noise shared by the painterly shaders. */
const NOISE_GLSL = `
float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
	float v = 0.0, a = 0.5;
	for (int i = 0; i < 5; i++) {
		v += a * noise(p);
		p = mat2(1.6, 1.2, -1.2, 1.6) * p;
		a *= 0.5;
	}
	return v;
}`;

/** A program whose link the driver has not yet been asked about. */
type Linking = {
	/** Whether asking would answer at once rather than make the page wait. */
	done: () => boolean;
	/**
	 * Asks, waiting if need be.
	 *
	 * @throws Error with the driver log when compiling or linking failed.
	 */
	check: () => void;
};

/** Each context's programs still linking. */
const linking = new WeakMap<Context, Set<Linking>>();

/**
 * @param gl - Context.
 * @returns Whether every program made on it has linked. Never makes the page
 * wait where the browser can compile in the background.
 * @throws Error with the driver log when one of them failed.
 */
function programsReady(gl: Context): boolean {
	const pending = [...(linking.get(gl) ?? [])];
	if (!pending.every((program) => program.done())) return false;
	for (const program of pending) program.check();
	return true;
}

/**
 * Compiles and links a program without waiting for the result, so that several
 * can compile at once in the background. Using it before
 * {@link programsReady} says so waits for it.
 *
 * @param gl - Context.
 * @param vertex - Vertex shader source.
 * @param fragment - Fragment shader source.
 * @param attributes - Vertex inputs to put at locations 0, 1 and so on.
 * @returns The program.
 * @throws Error with the driver log, on first use, when it failed to link.
 */
function createProgram<C extends Context>(
	gl: C,
	vertex: string,
	fragment: string,
	attributes: readonly string[] = [],
): Program<C> {
	const handle = gl.createProgram();
	if (!handle) throw new Error("Could not create program");
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment],
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) throw new Error("Could not create shader");
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(handle, shader);
	}
	for (const [location, name] of attributes.entries()) {
		gl.bindAttribLocation(handle, location, name);
	}
	gl.linkProgram(handle);
	const parallel = gl.getExtension("KHR_parallel_shader_compile");
	let checked = false;
	const pending = linking.get(gl) ?? new Set<Linking>();
	linking.set(gl, pending);
	const entry: Linking = {
		done: () =>
			!parallel ||
			Boolean(gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR)),
		check() {
			if (checked) return;
			if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
				const logs = gl
					.getAttachedShaders(handle)
					?.map((shader) => gl.getShaderInfoLog(shader))
					.join("\n");
				throw new Error(`${gl.getProgramInfoLog(handle)}\n${logs}`);
			}
			checked = true;
			pending.delete(entry);
		},
	};
	pending.add(entry);
	const cache = new Map<string, WebGLUniformLocation | null>();
	const program: Program<C> = {
		gl,
		use() {
			entry.check();
			gl.useProgram(handle);
			return program;
		},
		at(name) {
			let location = cache.get(name);
			if (location === undefined) {
				entry.check();
				location = gl.getUniformLocation(handle, name);
				cache.set(name, location);
			}
			return location;
		},
	};
	return program;
}

/**
 * Creates a half-float render target.
 *
 * @param gl - Context with `EXT_color_buffer_float` enabled.
 * @param width - Width in pixels.
 * @param height - Height in pixels.
 * @returns The target, cleared to transparent black.
 */
function createTarget(
	gl: WebGL2RenderingContext,
	width: number,
	height: number,
): Target {
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.RGBA16F,
		width,
		height,
		0,
		gl.RGBA,
		gl.HALF_FLOAT,
		null,
	);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const fbo = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.COLOR_ATTACHMENT0,
		gl.TEXTURE_2D,
		texture,
		0,
	);
	gl.clearColor(0, 0, 0, 0);
	gl.clear(gl.COLOR_BUFFER_BIT);
	return { fbo, texture, width, height };
}

/**
 * Binds a target (or the canvas) and sets the viewport to match.
 *
 * @param gl - Context.
 * @param target - Offscreen target, or `null` for the canvas.
 */
function bindTarget(gl: WebGL2RenderingContext, target: Target | null): void {
	gl.bindFramebuffer(gl.FRAMEBUFFER, target?.fbo ?? null);
	gl.viewport(
		0,
		0,
		target?.width ?? gl.drawingBufferWidth,
		target?.height ?? gl.drawingBufferHeight,
	);
}

/**
 * Binds a texture to a unit and points a sampler uniform at it.
 *
 * @param gl - Context.
 * @param location - Sampler uniform of the current program.
 * @param unit - Texture unit.
 * @param texture - Texture to sample.
 */
function bindTexture(
	gl: WebGL2RenderingContext,
	location: WebGLUniformLocation | null,
	unit: number,
	texture: WebGLTexture,
): void {
	gl.activeTexture(gl.TEXTURE0 + unit);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.uniform1i(location, unit);
}

/**
 * Uploads a 2D canvas into a texture, creating it when needed.
 *
 * @param gl - Context.
 * @param source - Canvas to upload.
 * @param existing - Texture to overwrite.
 * @returns The texture, flipped so v = 0 is the bottom row.
 */
function uploadCanvas(
	gl: WebGL2RenderingContext,
	source: HTMLCanvasElement,
	existing?: WebGLTexture,
): WebGLTexture {
	const texture = existing ?? gl.createTexture();
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	return texture;
}

export type { Context, Program, Target };
export {
	bindTarget,
	bindTexture,
	createProgram,
	createTarget,
	FULLSCREEN_VS,
	NOISE_GLSL,
	programsReady,
	uploadCanvas,
};
