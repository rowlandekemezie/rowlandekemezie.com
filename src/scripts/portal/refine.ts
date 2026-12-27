// Rest refinement (DESIGN-2.md F5). Once nothing moves, the engine calls step() once per frame: the
// scene is sampled again at the canvas's full backing resolution into an off-screen target, in
// 128 px tiles under a per-frame budget, and the canvas is presented only at samples 1, 2, 4 … N,
// each in a frame of its own once the GPU has finished that sample's tiles. Then the loop sleeps.
// Fences pace the work (additive increase, multiplicative decrease); nothing here waits on the GPU.
import type { Tier } from './types';
import { type GLState, type Target, blit, drawScene, freeTarget, makeTarget } from './gl';

/** Rest samples per tier: Workbench, Eevee, Cycles. */
export const REST_SAMPLES = [4, 8, 16] as const;

const TILE = 128;
const MAX_TILES = 64;
/** A frame slower than this halves the tiles per frame. */
const SLOW_MS = 25;
/** The first batch aims at this much frame time, from the last motion frame's cost per pixel. */
const BUDGET_MS = 8;
/** The rest target is dropped this long after the image is final. */
const RELEASE_MS = 10_000;

export interface RefineDetail {
  state: 'start' | 'sample' | 'done';
  samples: number;
  width: number;
  height: number;
  /** Tiles per sample. */
  tiles: number;
}

export interface Refiner {
  /** Once per rAF while at rest; true if it presented. A finished refiner draws nothing. */
  step(frame: { now: number; lastFrameMs: number }): boolean;
  /** Any change: the next frame is a motion frame, and refinement restarts from sample 1. */
  reset(): void;
  /** Drop the rest target (it also goes by itself 10 s after 'done'); call it on pagehide. */
  release(): void;
  readonly state: 'idle' | 'tiling' | 'done';
  /** Samples on screen, and the samples refinement ends at. */
  readonly samples: number;
  readonly target: number;
  readonly tilesPerFrame: number;
  readonly rest: { width: number; height: number; bytes: number } | null;
  /** The tier whose sample count the next refinement uses. */
  tier: Tier;
}

/** ?gl=force,spp=N: N rest samples (1 to 64); like every test token, honoured only with force. */
function sppToken(): number {
  const gl = new URLSearchParams(location.search).getAll('gl').join(',');
  const m = /(?:^|,)spp=(\d+)/.exec(gl);
  return m && /(?:^|,)force(?:,|$)/.test(gl) ? Math.min(64, Math.max(1, Number(m[1]))) : 0;
}

const pad = (x: number): number => Math.ceil(x / TILE) * TILE;

/**
 * The scene program, its uniforms and the motion frame's size come from the engine's last
 * scenePass(), and the exposure, vignette and frame from its last presentPass(), so the rest image
 * is the motion image at full resolution. uRes and uFrag0 are scaled for the rest target and put
 * back after each batch; uFrame and uJitter are left as the last tile set them (the engine sets
 * both on every draw).
 */
export function createRefiner(s: GLState, tier: Tier, emit: (d: RefineDetail) => void, spp = sppToken()): Refiner {
  const { gl } = s;
  let state: Refiner['state'] = 'idle';
  let n = 0; // tiles per frame
  let k = 0; // samples finished
  let shown = 0; // samples presented
  let next = 0; // next tile of sample k
  let due = 0; // a finished sample count waiting for its present
  let drew = false;
  let width = 0;
  let height = 0;
  let cols = 0;
  let total = 0;
  let N = 1;
  let rest: Target | null = null;
  let epoch = 0;
  let fences: WebGLSync[] = [];
  let timer = 0;
  let program: WebGLProgram | null = null;
  let loc: (WebGLUniformLocation | null)[] = [];
  let res: Float32Array | null = null;
  let frag: Float32Array | null = null;
  let sx = 1;
  let sy = 1;

  const samplesFor = (t: Tier): number => (!s.accumulate ? 1 : spp || REST_SAMPLES[t]);

  const dropFences = (): void => {
    if (epoch === s.epoch) for (const f of fences) gl.deleteSync(f);
    fences = [];
  };

  // Fences signal in order, so the oldest one decides.
  const drain = (): void => {
    while (fences.length && gl.getSyncParameter(fences[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(fences.shift() as WebGLSync);
  };

  const release = (): void => {
    clearTimeout(timer);
    timer = 0;
    if (rest && epoch === s.epoch && !gl.isContextLost()) freeTarget(gl, rest);
    rest = null;
  };

  /** Uniforms for sample k at rest scale, or (k < 0) the motion frame's back. */
  const frame = (sample: number): void => {
    const [uRes, uFrag0, uFrame, uJitter] = loc;
    const at = sample >= 0;
    if (res) gl.uniform2f(uRes, res[0] * (at ? sx : 1), res[1] * (at ? sy : 1));
    if (frag) gl.uniform2f(uFrag0, frag[0] * (at ? sx : 1), frag[1] * (at ? sy : 1));
    if (!at) return;
    gl.uniform1i(uFrame, sample);
    // R2 low-discrepancy subpixel jitter, as the engine's; sample 0 is deterministic.
    gl.uniform2f(uJitter, sample ? ((0.5 + sample * 0.7548776662) % 1) - 0.5 : 0, sample ? ((0.5 + sample * 0.569840291) % 1) - 0.5 : 0);
  };

  const begin = (lastFrameMs: number): boolean => {
    program = s.scene ?? null;
    const size = s.sceneSize;
    if (!program || !size || !s.vao || gl.isContextLost()) return false;
    if (epoch !== s.epoch) {
      rest = null;
      fences = [];
      epoch = s.epoch ?? 0;
    }
    const canvas = gl.canvas as HTMLCanvasElement;
    width = canvas.width;
    height = canvas.height;
    // Float when the scene accumulates; grown lazily, padded to whole tiles.
    if (rest && (rest.half !== s.accumulate || rest.width < width || rest.height < height)) {
      const grow = [Math.max(rest.width, pad(width)), Math.max(rest.height, pad(height))];
      release();
      rest = makeTarget(gl, grow[0], grow[1], s.accumulate);
    }
    rest ??= makeTarget(gl, pad(width), pad(height), s.accumulate) ?? (s.accumulate ? makeTarget(gl, pad(width), pad(height), false) : null);
    if (!rest) return false;
    N = rest.half ? samplesFor(refiner.tier) : 1;
    loc = ['uRes', 'uFrag0', 'uFrame', 'uJitter'].map((name) => gl.getUniformLocation(program as WebGLProgram, name));
    // One read of the motion frame's geometry per refinement, so a realm view's offset scales too.
    res = loc[0] ? (gl.getUniform(program, loc[0]) as Float32Array) : null;
    frag = loc[1] ? (gl.getUniform(program, loc[1]) as Float32Array) : null;
    sx = width / Math.max(1, size[0]);
    sy = height / Math.max(1, size[1]);
    cols = Math.ceil(width / TILE);
    total = cols * Math.ceil(height / TILE);
    if (!n) {
      const tileMs = (Math.max(lastFrameMs, 1) / Math.max(1, size[0] * size[1])) * TILE * TILE;
      n = Math.min(MAX_TILES, Math.max(1, Math.floor(BUDGET_MS / tileMs)));
    }
    k = shown = next = due = 0;
    drew = false;
    state = 'tiling';
    emit({ state: 'start', samples: 0, width, height, tiles: total });
    return true;
  };

  const tiles = (): void => {
    const target = rest as Target;
    gl.useProgram(program);
    frame(k);
    for (let i = 0; i < n && next < total; i++, next++) {
      drawScene(s, target.framebuffer, width, height, k, [(next % cols) * TILE, Math.floor(next / cols) * TILE, TILE, TILE]);
    }
    frame(-1);
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (fence) fences.push(fence);
    gl.flush();
    drew = true;
    if (next === total) {
      next = 0;
      k++;
      if (k === N || Number.isInteger(Math.log2(k))) due = k;
    }
  };

  const present = (): void => {
    const target = rest as Target;
    const [exposure, vignette, vf] = s.look ?? [1, 1, undefined];
    blit(s, target.texture, target.width, target.height, width, height, exposure, vignette, vf);
    shown = due;
    due = 0;
    emit({ state: 'sample', samples: shown, width, height, tiles: total });
    if (shown < N) return;
    state = 'done';
    emit({ state: 'done', samples: shown, width, height, tiles: total });
    timer = window.setTimeout(release, RELEASE_MS);
  };

  const refiner: Refiner = {
    tier,
    step({ lastFrameMs }) {
      if (state === 'done' || gl.isContextLost()) return false;
      if (state === 'idle' && !begin(lastFrameMs)) return false;
      if (epoch !== s.epoch || !rest) {
        // The context was restored under us: start again on the next frame.
        state = 'idle';
        fences = [];
        return false;
      }
      drain();
      if (due) {
        if (fences.length) return false;
        present();
        return true;
      }
      const queued = fences.length;
      if (drew) {
        if (lastFrameMs > SLOW_MS || queued >= 3) n = Math.max(1, n >> 1);
        else if (!queued) n = Math.min(MAX_TILES, n + Math.max(1, n >> 3));
      }
      drew = false;
      if (queued < 3) tiles();
      return false;
    },
    reset() {
      state = 'idle';
      k = shown = next = due = 0;
      drew = false;
      dropFences();
      clearTimeout(timer);
      timer = 0;
    },
    release,
    get state() {
      return state;
    },
    get samples() {
      return shown;
    },
    get target() {
      return state === 'idle' ? samplesFor(refiner.tier) : N;
    },
    get tilesPerFrame() {
      return n;
    },
    get rest() {
      return rest ? { width, height, bytes: rest.width * rest.height * (rest.half ? 8 : 4) } : null;
    },
  };
  return refiner;
}
