// WebGL2 plumbing (DESIGN.md 5.5): the context, one max-size accumulation target, program
// builds that use KHR_parallel_shader_compile when present, and the scene and present passes.
import { VERTEX, presentSource } from './shader';

const SOFTWARE = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i;
const COMPLETION_STATUS_KHR = 0x91b1;

export interface Program {
  readonly program: WebGLProgram;
  readonly shaders: WebGLShader[];
  readonly uniforms: Map<string, WebGLUniformLocation | null>;
  status: 'pending' | 'ready' | 'failed';
}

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
}

export function createContext(canvas: HTMLCanvasElement, force: boolean): WebGL2RenderingContext | null {
  return canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: force,
    // Not 'high-performance': the scene converges and sleeps, and that would keep the discrete GPU
    // of a dual-GPU laptop powered for as long as the page is open. The tiers absorb slower GPUs.
    powerPreference: 'default',
  });
}

export function isSoftware(gl: WebGL2RenderingContext): boolean {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return SOFTWARE.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/** Compile and link without waiting; poll() reports the result. */
export function build(s: GLState, fragment: string): Program {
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
  return { program, shaders, uniforms: new Map(), status: 'pending' };
}

/** Non-blocking with KHR_parallel_shader_compile; otherwise the first call waits for the driver. */
export function poll(s: GLState, p: Program): Program['status'] {
  const { gl } = s;
  if (p.status !== 'pending') return p.status;
  if (s.parallel && !gl.getProgramParameter(p.program, COMPLETION_STATUS_KHR)) return 'pending';
  p.status = gl.getProgramParameter(p.program, gl.LINK_STATUS) ? 'ready' : 'failed';
  if (p.status === 'failed' && !gl.isContextLost()) {
    console.warn('portal: shader build failed', gl.getShaderInfoLog(p.shaders[1]) || gl.getProgramInfoLog(p.program));
  }
  for (const shader of p.shaders) gl.deleteShader(shader);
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

function allocate(s: GLState, width: number, height: number, half: boolean): boolean {
  const { gl } = s;
  if (s.texture) gl.deleteTexture(s.texture);
  if (s.framebuffer) gl.deleteFramebuffer(s.framebuffer);
  s.texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, s.texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, half ? gl.RGBA16F : gl.RGBA8, width, height);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  s.framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.texture, 0);
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  s.width = width;
  s.height = height;
  return complete;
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
  }
  if (!s.texture || s.width < maxWidth || s.height < maxHeight) {
    const w = Math.max(maxWidth, s.texture ? s.width : 1);
    const h = Math.max(maxHeight, s.texture ? s.height : 1);
    if (!(s.accumulate && allocate(s, w, h, true))) {
      s.accumulate = false;
      if (!allocate(s, w, h, false)) return false;
    }
  }
  s.present ??= build(s, presentSource(s.accumulate));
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
}

/** Draw sample k of the scene into the bottom-left w×h of the target, blending 1/(k+1). */
export function scenePass(s: GLState, width: number, height: number, k: number): void {
  const { gl } = s;
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.framebuffer);
  gl.viewport(0, 0, width, height);
  gl.enable(gl.BLEND);
  gl.blendColor(0, 0, 0, 1 / (k + 1));
  gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
  gl.bindVertexArray(s.vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.BLEND);
}

/** Tone-map the w×h sub-rect to the canvas. */
export function presentPass(s: GLState, width: number, height: number, exposure: number, vignette: number): void {
  const { gl } = s;
  const p = s.present as Program;
  const canvas = gl.canvas as HTMLCanvasElement;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(p.program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, s.texture);
  gl.uniform1i(uniform(s, p, 'uTex'), 0);
  gl.uniform2f(uniform(s, p, 'uOut'), canvas.width, canvas.height);
  gl.uniform2f(uniform(s, p, 'uSub'), width / s.width, height / s.height);
  gl.uniform2f(uniform(s, p, 'uMax'), (width - 0.5) / s.width, (height - 0.5) / s.height);
  gl.uniform1f(uniform(s, p, 'uExposure'), exposure);
  gl.uniform1f(uniform(s, p, 'uVig'), vignette);
  gl.bindVertexArray(s.vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
