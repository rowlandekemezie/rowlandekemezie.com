// WebGL2 plumbing (DESIGN.md 5.5, DESIGN-2.md F5): the context, the motion target, program builds
// that use KHR_parallel_shader_compile when present, the scene and present passes, and the targets
// the rest refiner (refine.ts) tiles into.
import { VERTEX, presentSource } from './shader';

const SOFTWARE = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i;
const COMPLETION_STATUS_KHR = 0x91b1;

export interface Program {
  program: WebGLProgram;
  readonly shaders: WebGLShader[];
  uniforms: Map<string, WebGLUniformLocation | null>;
  status: 'pending' | 'ready' | 'failed';
  /** Scene programs keep their fragment source, so a render pass (passes.ts) can derive its variant. */
  readonly source?: string;
  /** While a render pass is swapped in: the base program and its locations, which Combined restores. */
  base?: { program: WebGLProgram; uniforms: Map<string, WebGLUniformLocation | null> };
  /** The render pass this program currently draws (undefined: Combined). */
  pass?: string;
}

/** One texture and its framebuffer. */
export interface Target {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
  /** RGBA16F (accumulates samples) rather than RGBA8. */
  half: boolean;
}

/** The full virtual frame in present-target pixels: x, y (bottom-left origin), width, height. */
export type Frame = readonly [number, number, number, number];

export interface GLState {
  readonly gl: WebGL2RenderingContext;
  /** RGBA16F targets are renderable, so samples accumulate; otherwise one RGBA8 sample. */
  accumulate: boolean;
  parallel: boolean;
  vao: WebGLVertexArrayObject | null;
  present: Program | null;
  texture: WebGLTexture | null;
  framebuffer: WebGLFramebuffer | null;
  width: number;
  height: number;
  // The fields below are optional and filled in here, so a caller only builds the ones above.
  /** Bumped whenever initGL() builds a fresh set of GL objects (first use, after a context restore). */
  epoch?: number;
  /** The program and viewport (target px) of the last scenePass(): the refiner samples with them. */
  scene?: WebGLProgram | null;
  sceneSize?: readonly [number, number];
  /** The last presentPass()'s exposure, vignette and frame; the refiner presents with the same look. */
  look?: readonly [number, number, Frame | undefined];
  /** Every scene program built here, so a render pass can reach all of them. */
  programs?: Program[];
  /** The render pass in use (F6); undefined is Combined. */
  pass?: string;
  /** Set by passes.ts: brings a ready scene program to the current pass. poll() calls it. */
  adopt?: (s: GLState, p: Program) => void;
}

export interface ContextOptions {
  /** ?gl=force,read: keep the drawing buffer so tests can read the default framebuffer back. */
  read?: boolean;
}

/** ?gl=force,read (F16f): like every test token, honoured only together with force. */
const readToken = (): boolean => {
  const gl = new URLSearchParams(location.search).getAll('gl').join(',').split(',');
  return gl.includes('force') && gl.includes('read');
};

/**
 * The WebGL2 context. preserveDrawingBuffer costs a copy per frame (and Chromium's "GPU stall due to
 * ReadPixels" under tests), so it is on only with the read token. A bare boolean is the older call
 * site, which passes `force`: then the token is read from the URL here.
 */
export function createContext(canvas: HTMLCanvasElement, options: ContextOptions | boolean = {}): WebGL2RenderingContext | null {
  return canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: typeof options === 'boolean' ? options && readToken() : !!options.read,
    // Not 'high-performance': the scene converges and sleeps, and that would keep the discrete GPU
    // of a dual-GPU laptop powered for as long as the page is open. The tiers absorb slower GPUs.
    powerPreference: 'default',
  });
}

/**
 * Software rasterisers (F16e). RENDERER first: Firefox reports the real (sanitised) renderer there and
 * warns that WEBGL_debug_renderer_info is deprecated. Chromium and WebKit mask it as "WebKit WebGL", and
 * only then is the extension asked for the unmasked name.
 */
export function isSoftware(gl: WebGL2RenderingContext): boolean {
  let renderer = String(gl.getParameter(gl.RENDERER));
  if (renderer.startsWith('WebKit')) {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    if (info) renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  }
  return SOFTWARE.test(renderer);
}

/** Compile and link without waiting; poll() reports the result. Scene programs are registered. */
export function build(s: GLState, fragment: string, scene = true): Program {
  const { gl } = s;
  const program = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ].map(([type, source]) => {
    const shader = gl.createShader(type as number) as WebGLShader;
    gl.shaderSource(shader, source as string);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  const p: Program = { program, shaders, uniforms: new Map(), status: 'pending', source: scene ? fragment : undefined };
  if (scene) (s.programs ??= []).push(p);
  return p;
}

/** Non-blocking with KHR_parallel_shader_compile; otherwise the first call waits for the driver. */
export function poll(s: GLState, p: Program): Program['status'] {
  const { gl } = s;
  if (p.status === 'pending') {
    if (s.parallel && !gl.getProgramParameter(p.program, COMPLETION_STATUS_KHR)) return 'pending';
    p.status = gl.getProgramParameter(p.program, gl.LINK_STATUS) ? 'ready' : 'failed';
    if (p.status === 'failed' && !gl.isContextLost()) {
      console.warn('portal: shader build failed', gl.getShaderInfoLog(p.shaders[1]) || gl.getProgramInfoLog(p.program));
    }
    for (const shader of p.shaders) gl.deleteShader(shader);
  }
  if (p.status === 'ready' && p.source && p.pass !== s.pass) s.adopt?.(s, p);
  return p.status;
}

export function uniform(s: GLState, p: Program, name: string): WebGLUniformLocation | null {
  let loc = p.uniforms.get(name);
  if (loc === undefined) {
    loc = s.gl.getUniformLocation(p.program, name);
    p.uniforms.set(name, loc);
  }
  return loc;
}

/** A width×height target, RGBA16F or RGBA8; null (and nothing left behind) if it is incomplete. */
export function makeTarget(gl: WebGL2RenderingContext, width: number, height: number, half: boolean): Target | null {
  const texture = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, half ? gl.RGBA16F : gl.RGBA8, width, height);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const framebuffer = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const target = { texture, framebuffer, width, height, half };
  if (complete) return target;
  freeTarget(gl, target);
  return null;
}

export function freeTarget(gl: WebGL2RenderingContext, t: Target): void {
  gl.deleteTexture(t.texture);
  gl.deleteFramebuffer(t.framebuffer);
}

function allocate(s: GLState, width: number, height: number, half: boolean): boolean {
  const { gl } = s;
  if (s.texture) gl.deleteTexture(s.texture);
  if (s.framebuffer) gl.deleteFramebuffer(s.framebuffer);
  const t = makeTarget(gl, width, height, half);
  s.texture = t?.texture ?? null;
  s.framebuffer = t?.framebuffer ?? null;
  s.width = width;
  s.height = height;
  return !!t;
}

/**
 * Idempotent: creates whatever is missing (all of it on first use and after a context restore).
 * The target is allocated once at the largest size the canvas can reach; returns false if even
 * an RGBA8 target cannot be built.
 */
export function initGL(s: GLState, maxWidth: number, maxHeight: number): boolean {
  const { gl } = s;
  if (gl.isContextLost()) return false;
  if (!s.vao) {
    s.parallel = !!gl.getExtension('KHR_parallel_shader_compile');
    s.accumulate = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    s.vao = gl.createVertexArray();
    s.texture = null;
    s.framebuffer = null;
    s.present = null;
    s.programs = [];
    s.epoch = (s.epoch ?? 0) + 1;
  }
  if (!s.texture || s.width < maxWidth || s.height < maxHeight) {
    const w = Math.max(maxWidth, s.texture ? s.width : 1);
    const h = Math.max(maxHeight, s.texture ? s.height : 1);
    if (!(s.accumulate && allocate(s, w, h, true))) {
      s.accumulate = false;
      if (!allocate(s, w, h, false)) return false;
    }
  }
  s.present ??= build(s, presentSource(s.accumulate), false);
  return true;
}

/** Forget every GL object, e.g. after the context was lost; initGL() rebuilds them. */
export function dropGL(s: GLState): void {
  s.vao = null;
  s.present = null;
  s.texture = null;
  s.framebuffer = null;
  s.width = 0;
  s.height = 0;
  s.scene = null;
  s.programs = [];
}

/**
 * Draw sample k of the current program into the bottom-left width×height of `framebuffer`, blending
 * 1/(k+1); with a tile [x, y, w, h], only that rect (scissor).
 */
export function drawScene(
  s: GLState,
  framebuffer: WebGLFramebuffer | null,
  width: number,
  height: number,
  k: number,
  tile?: Frame,
): void {
  const { gl } = s;
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.viewport(0, 0, width, height);
  if (tile) {
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(tile[0], tile[1], tile[2], tile[3]);
  }
  gl.enable(gl.BLEND);
  gl.blendColor(0, 0, 0, 1 / (k + 1));
  gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
  gl.bindVertexArray(s.vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.BLEND);
  if (tile) gl.disable(gl.SCISSOR_TEST);
}

/**
 * Draw sample k of the scene (the program in use) into the motion target's bottom-left w×h, or
 * only the tile [x, y, w, h] of it. The program and size are kept for the refiner.
 */
export function scenePass(s: GLState, width: number, height: number, k: number, tile?: Frame): void {
  s.scene = s.gl.getParameter(s.gl.CURRENT_PROGRAM) as WebGLProgram | null;
  s.sceneSize = [width, height];
  drawScene(s, s.framebuffer, width, height, k, tile);
}

/**
 * Tone-map the width×height sub-rect of `texture` (texW×texH) to the canvas. `vf` places the canvas
 * in the full virtual frame for the vignette; omitted, the canvas is the whole frame.
 */
export function blit(
  s: GLState,
  texture: WebGLTexture | null,
  texW: number,
  texH: number,
  width: number,
  height: number,
  exposure: number,
  vignette: number,
  vf?: Frame,
): void {
  const { gl } = s;
  const p = s.present as Program;
  const canvas = gl.canvas as HTMLCanvasElement;
  const frame = vf ?? [0, 0, canvas.width, canvas.height];
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(p.program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(uniform(s, p, 'uTex'), 0);
  gl.uniform2f(uniform(s, p, 'uOut'), canvas.width, canvas.height);
  gl.uniform2f(uniform(s, p, 'uSub'), width / texW, height / texH);
  gl.uniform2f(uniform(s, p, 'uMax'), (width - 0.5) / texW, (height - 0.5) / texH);
  gl.uniform4f(uniform(s, p, 'uVf'), frame[0], frame[1], frame[2], frame[3]);
  gl.uniform1f(uniform(s, p, 'uExposure'), exposure);
  gl.uniform1f(uniform(s, p, 'uVig'), vignette);
  gl.bindVertexArray(s.vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/**
 * Tone-map the motion target's w×h sub-rect to the canvas. `vf`: the full virtual frame in canvas
 * pixels, (0, 0, canvas width, canvas height) unless the canvas shows only part of it (a realm view).
 */
export function presentPass(s: GLState, width: number, height: number, exposure: number, vignette: number, vf?: Frame): void {
  s.look = [exposure, vignette, vf];
  blit(s, s.texture, s.width, s.height, width, height, exposure, vignette, vf);
}
