// The gateway renderer (DESIGN.md 5). Imported only by boot.ts, dynamically, so reading pages
// never reference this chunk. mount() owns the canvas, the render loop (a motion frame on every
// change, then rest refinement to N samples, then sleep), the input wiring, the camera modifiers,
// the label sync and the test probe. The crossing (hub.ts, only on /) and the realm view (view.ts,
// only on a realm page) are lazy chunks that plug into the loop through Ext (DESIGN-2.md 3.6).
import type { Camera, FallbackReason, HitId, PortalPhase, RealmId, RealmView, Rect, SceneLayout, Tier, Vec3 } from './types';
import { COLUMN_W, REALM_COLUMN, TIERS, anchorOf, cameraAt, glslDefines, heroAt, layoutFor } from './scene';
import { add, clamp, easeCross, easeDepart, easeFocus, easeLight, hitBox, lerp, mix3, mul, pick, plateFrame, plateTop, project, ray, spring, sub } from './math';
import {
  type GLState,
  type Program,
  build,
  createContext,
  dropGL,
  initGL,
  isSoftware,
  poll,
  presentPass,
  scenePass,
  uniform,
} from './gl';
import { sceneSource } from './shader';
import { QualityController, initialTier, restScale } from './quality';
import { type Refiner, createRefiner } from './refine';
import { EXPOSURE, KEY_GAIN, PALETTE_UNIFORMS, PaletteEase, VIGNETTE, readPalette, themeDuration } from './palette';

export interface MountOptions {
  tier: Tier | 'auto'; // from ?gl=t0|t1|t2, else 'auto'
  force: boolean; // ?gl=force: allow a software renderer, skip the deviceMemory gate
  read?: boolean; // ?gl=force,read: preserveDrawingBuffer (F16f)
  hold?: boolean; // ?gl=force,hold: fly, store the handoff, do not navigate (F1)
  view?: RealmView; // a realm page's column or band (F1, F2)
  /** prefers-reduced-motion: still frames. The camera cuts between the gateway and the hub
   *  poses instead of moving with the scroll; no parallax, push, focus aim or eased highlights. */
  still?: boolean;
  onFirstFrame(): void; // boot sets data-portal-state="live"
  onFallback(reason: FallbackReason): void; // boot sets static + reason, removes the canvas
}

/** State the lazy chunks write and the probe reads (DESIGN-2.md 3.2). */
export interface Shared {
  departId?: RealmId;
  departP: number;
  flightMs?: number;
  maxFrameMs?: number;
  fallback?: boolean;
  trace?: number[];
  handoff?: { stored: boolean; chars: number; mode: 'column' | 'band'; rect: [number, number, number, number] };
  plateSel: number;
  plateAmt: number;
  read: number[];
  descent: number;
  /** The image on screen: a motion frame or the rest refinement. */
  source: 'motion' | 'rest';
  /** 1 while the stack is drawn as one solid (F16d). */
  solid: number;
}

// The scene and math that hub.ts and view.ts use, lent through Core: the lazy chunks then import
// nothing from the engine chunk, which keeps it a plain module (no namespace object, no runtime).
const lib = { COLUMN_W, REALM_COLUMN, easeCross, heroAt, hitBox, layoutFor, lerp, mix3, plateFrame, plateTop, project, ray, sub };
export type Lib = typeof lib;

/** What the engine lends hub.ts and view.ts. */
export interface Core {
  readonly world: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly st: Shared;
  readonly plates: number;
  readonly hold: boolean;
  readonly links: readonly (HTMLElement | null)[];
  readonly lib: Lib;
  readonly force: boolean;
  readonly refiner: Refiner;
  /** Reduced motion: still frames only (MountOptions.still). */
  readonly still: boolean;
  live(): boolean;
  phase(): PortalPhase | '';
  progress(): number;
  layout(): SceneLayout;
  /** The stage's CSS size. */
  size(): [number, number];
  /** The camera of the last frame. */
  camera(): Camera;
  /** The full virtual frame (CSS px) and the stage's rect in it. */
  frame(): [number, number, Rect];

  wake(): void;
  emit(type: string, detail?: object): boolean;
  /** Has this device marked the essay at `path` read? Local only, never sent (reading-state.ts). */
  isRead(path: string): boolean;
}

/** A lazy chunk's part of the loop. */
export interface Ext {
  /** Resolves (soon, and always) when the first frame may be drawn, e.g. once read flags are fetched. */
  ready?: Promise<unknown>;
  /** Advance by dt seconds; true while something it drives is moving. */
  tick(dt: number): boolean;
  camera(c: Camera): Camera;
  /** A realm view: the full virtual frame W×H and the stage's rect in it. */
  frame?(): [number, number, Rect];
  /** The stage moved or resized. */
  measure?(): void;
  /** Called in the task that presented a motion frame. */
  presented?(): void;
  destroy(): void;
}

export interface PortalHandle {
  still(on: boolean): void; // still frames on or off (MountOptions.still), without a remount
  focus(id: RealmId | null): void; // re-aim the camera and highlight; null clears
  depart(id: RealmId): void; // 350 ms push toward the object; never blocks navigation
  pause(): void;
  resume(): void;
  destroy(): void; // releases GL, removes listeners and the canvas
}

const REALMS: readonly RealmId[] = ['writing', 'projects', 'about', 'contact'];
const DEG = Math.PI / 180;
// Controls that keep their own pointer meaning; scene picking skips them. Only matches inside the
// world count: main#main carries tabindex="-1" (the skip link target) and wraps everything.
const INTERACTIVE = 'a, button, input, summary, [tabindex]';

/** Yaw (toward +x) and pitch of a direction. */
const angles = (d: Vec3): [number, number] => [Math.atan2(d[0], -d[2]), Math.atan2(d[1], Math.hypot(d[0], d[2]))];
const fromAngles = (yaw: number, pitch: number, len: number): Vec3 => [
  Math.sin(yaw) * Math.cos(pitch) * len,
  Math.sin(pitch) * len,
  -Math.cos(yaw) * Math.cos(pitch) * len,
];
/** Move `x` toward `target` by at most `step`. */
const approach = (x: number, target: number, step: number): number =>
  x < target ? Math.min(target, x + step) : Math.max(target, x - step);
const half = (x: number): number => Math.round(x * 2) / 2;
const parseList = (v?: string): number[] => (v ? v.split(',').map(Number) : []);

// Tracked plaques keep this far inside the stage edges, in CSS px.
const EDGE = 12;

export function mount(world: HTMLElement, options: MountOptions): PortalHandle | null {
  const stage = world.querySelector<HTMLElement>('[data-world-stage]');
  const canvas = document.createElement('canvas');
  const context = stage && createContext(canvas, { read: options.read });
  if (!stage || !context) {
    options.onFallback('no-webgl2');
    return null;
  }
  const gl: WebGL2RenderingContext = context;
  const loseContext = gl.getExtension('WEBGL_lose_context');
  const refuse = (reason: FallbackReason): null => {
    loseContext?.loseContext();
    options.onFallback(reason);
    return null;
  };
  if (!options.force && isSoftware(gl)) return refuse('software-renderer');

  const caption = world.querySelector<HTMLElement>('[data-world-caption]');
  const realms = world.querySelector<HTMLElement>('#realms');
  const enter = world.querySelector<HTMLElement>('[data-portal-enter]');
  const links = REALMS.map((id) => world.querySelector<HTMLElement>(`[data-realm-link="${id}"]`));
  const plaques = REALMS.map((id) => world.querySelector<HTMLElement>(`[data-realm-plaque="${id}"]`));
  const view = options.view;
  // The stack's plates and their codes: on the hub link, or on a realm page's world.
  const plateHost = view ? world : links[0];
  const plates = clamp(Math.round(Number(plateHost?.dataset.realmPlates) || 1), 1, 64);
  const plateData = parseList(plateHost?.dataset.plateData);
  const finePointer = matchMedia('(pointer: fine)');
  const trackedQuery = matchMedia('(min-width: 52rem) and (min-aspect-ratio: 1/1) and (pointer: fine)');

  let cssW = stage.clientWidth || innerWidth;
  let cssH = stage.clientHeight || innerHeight;
  let layout = layoutFor(cssW, cssH);

  const pinned = options.tier !== 'auto';
  const startTier: Tier = options.tier === 'auto' ? initialTier() : options.tier;
  const quality = new QualityController(startTier, {
    pinned,
    force: options.force,
    handheld: layout.mode === 'portrait' && !finePointer.matches,
  });

  // One target that only grows: the stage at the start tier's DPR cap, in 128 px steps so a window
  // dragged larger reallocates rarely. Sizing it to the screen held 63 MB on a 4K display.
  const s: GLState = {
    gl,
    accumulate: false,
    parallel: false,
    vao: null,
    present: null,
    texture: null,
    framebuffer: null,
    width: 0,
    height: 0,
  };
  // A tier's pixel budget is its count at 1440×900: a smaller stage (a phone) spends it on a
  // higher pixel ratio instead of stretching a coarse motion frame; larger stages are unchanged.
  const dprFor = (t: Tier): number => Math.min(devicePixelRatio, TIERS[t].dpr * Math.max(1, Math.sqrt(1296e3 / (cssW * cssH))));
  const maxDpr = dprFor(startTier);
  const bucket = (x: number): number => Math.ceil((x * maxDpr) / 128) * 128;
  const targetSize = (): [number, number] => [bucket(cssW), bucket(cssH)];
  if (!initGL(s, ...targetSize())) return refuse('no-webgl2');

  const programs: (Program | undefined)[] = [];
  const program = (tier: Tier): Program =>
    (programs[tier] ??= build(s, sceneSource(glslDefines(layout, tier, plates, s.accumulate, plateData))));
  const compile = (): void => {
    program(quality.tier);
    // With parallel compile, Workbench builds alongside as a stand-in until the target is ready.
    if (s.parallel && quality.tier) program(0);
  };
  compile();

  canvas.className = 'world-canvas';
  canvas.dataset.engine = 'rowland-portal-engine';
  stage.insertBefore(canvas, caption?.parentNode === stage ? caption : null);

  const palette = new PaletteEase(readPalette(world));
  const themeMs = themeDuration(world);

  // Scroll progress and the stage's sticky position, from cached document offsets.
  let worldTop = 0;
  let worldBottom = 0;
  let realmsTop = 1;
  let stageLeft = 0;
  const measure = (): void => {
    const y = scrollY;
    const r = world.getBoundingClientRect();
    worldTop = r.top + y;
    worldBottom = r.bottom + y;
    stageLeft = r.left;
    realmsTop = realms ? realms.getBoundingClientRect().top + y : worldTop + cssH;
  };
  const progress = (): number => clamp((scrollY - worldTop) / Math.max(realmsTop - worldTop, 1), 0, 1);
  const stageTop = (): number => (scrollY < worldTop ? worldTop - scrollY : Math.min(0, worldBottom - cssH - scrollY));
  measure();

  // Animated state. Angles in radians, progress values 0..1.
  let still = !!options.still;
  let pTarget = progress();
  let pS = pTarget;
  let pV = 0;
  let pointer: [number, number] | null = null;
  let pickPending = false;
  let pointerType = 'mouse';
  let picked: HitId | null = null;
  const parallax = [0, 0, 0, 0]; // yaw, yaw velocity, pitch, pitch velocity
  let aimYaw = 0;
  let aimPitch = 0;
  let aimMoving = false;
  let focusId: RealmId | null = null;
  let lastFocus: RealmId = 'writing';
  let focusP = 0;
  let hot: HitId | null = null;
  const hover = new Float32Array(4);
  let ringGain = 1;
  let cutP = 0;
  // Today's 350 ms push toward an object on a click that does not fly (DESIGN.md 5.9).
  let pushId: RealmId = 'writing';
  let pushP = 0;
  let pushing = false;
  let pushTimer = 0;
  let camera: Camera = cameraAt(pS, layout);
  let phase: PortalPhase | '' = '';
  const st: Shared = {
    departP: 0,
    plateSel: -1,
    plateAmt: 0,
    read: [],
    descent: 0,
    source: 'motion',
    solid: 1,
  };
  let ext: Ext | null = null;
  let gate = true; // the lazy chunk (if any) is not ready yet
  let dirty = false;

  // Loop state.
  let raf = 0;
  let converged = false;
  let firstFrame = true;
  let lastTick = 0;
  let lastRender = 0;
  let activeTier: Tier = quality.tier;
  let scale = 0.5;
  let previous: number[] = [];
  let lastMs = 16;
  let fade = 0;
  let everConverged = false;
  let destroyed = false;
  let lost = false;
  let paused = false;
  let pageHidden = false;
  let inView = true;
  let tracked = false;
  let live = false;
  let captionText = '';
  let captionAt = 0;
  let captionTimer = 0;
  const written: string[] = [];
  // Each tracked plaque's box at scale 1, relative to its anchor: [left, top, width, height]. CSS
  // places the box (translate in % of its own size and in lvh), so it is read back on resize,
  // from the box centre: the plaque-in scale leaves the centre in place but also scales the
  // translate3d written last, hence s.
  const boxes: number[][] = [];
  const at: number[][] = REALMS.map(() => [0, 0]);
  const measureBoxes = (): void => {
    const o = realms?.getBoundingClientRect();
    if (tracked && o)
      plaques.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const s = w && r.width / w;
        boxes[i] = [r.left + r.width / 2 - o.left - w / 2 - s * at[i][0], r.top + r.height / 2 - o.top - h / 2 - s * at[i][1], w, h];
      });
  };

  const emit = (type: string, detail?: object): boolean => world.dispatchEvent(new CustomEvent(type, { detail }));
  const interactive = (el: Element): boolean => {
    const hit = el.closest(INTERACTIVE);
    return !!hit && world.contains(hit);
  };
  const running = (): boolean =>
    !gate && !destroyed && !lost && !paused && !pageHidden && inView && document.visibilityState === 'visible';
  const wake = (): void => {
    if (!raf && running()) raf = requestAnimationFrame(frame);
  };

  const setHot = (id: HitId | null): void => {
    if (id === hot) return;
    hot = id;
    world.dataset.portalHover = id ?? '';
    wake();
  };

  const flushCaption = (): void => {
    captionTimer = 0;
    captionAt = performance.now();
    if (caption && caption.textContent !== captionText) caption.textContent = captionText;
  };
  // At most four writes a second; the last text always lands.
  const writeCaption = (text: string): void => {
    captionText = text;
    const wait = captionAt + 250 - performance.now();
    if (wait <= 0) flushCaption();
    else captionTimer ||= window.setTimeout(flushCaption, wait);
  };

  const setLabels = (): void => {
    tracked = live && trackedQuery.matches;
    world.dataset.portalLabels = tracked ? 'tracked' : 'flow';
    measureBoxes();
    if (!tracked)
      plaques.forEach((el, i) => {
        written[i] = '';
        at[i] = [0, 0];
        if (el) {
          el.style.transform = '';
          el.style.visibility = '';
        }
      });
  };

  // Plaques follow their objects (tracked mode), in .realms coordinates, without layout reads.
  const syncLabels = (): void => {
    if (!tracked) return;
    const offset = stageTop() - (realmsTop - scrollY);
    REALMS.forEach((id, i) => {
      const el = plaques[i];
      const P = project(anchorOf(id, layout), camera, cssW, cssH);
      const b = boxes[i];
      // The whole box stays on the stage: a focus re-aim can push an unfocused plaque past an
      // edge. Its pin then leaves the object by the overshoot, until the camera comes back.
      if (P && b) {
        P.x = clamp(P.x, EDGE - b[0], cssW - EDGE - b[2] - b[0]);
        P.y = clamp(P.y, EDGE - b[1], cssH - EDGE - b[3] - b[1]);
      }
      const value = P ? `translate3d(${half(P.x)}px, ${half(P.y + offset)}px, 0)` : 'hidden';
      if (!el || value === written[i]) return;
      written[i] = value;
      el.style.visibility = P ? '' : 'hidden';
      if (P) {
        el.style.transform = value;
        at[i] = [half(P.x), half(P.y + offset)];
      }
    });
  };

  // The canvas backing is the rest resolution (F5); a motion frame fills a smaller part of the
  // motion target and the present pass scales it up.
  const resizeCanvas = (): void => {
    const r = restScale(cssW, cssH);
    const w = Math.max(1, Math.round(cssW * r));
    const h = Math.max(1, Math.round(cssH * r));
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
  };
  /** The full virtual frame (CSS px) and the stage's rect in it: the stage itself except in a realm view. */
  const vframe = (): [number, number, Rect] => ext?.frame?.() ?? [cssW, cssH, [0, 0, cssW, cssH]];


  /** The path camera plus parallax, focus re-aim (rate-limited to 30°/s) and departure push. */
  const cameraFor = (base: Camera, dt: number): Camera => {
    const dir = sub(base.target, base.pos);
    const [yaw, pitch] = angles(dir);
    let fy = 0;
    let fp = 0;
    if (focusP > 0) {
      const [ay, ap] = angles(sub(anchorOf(focusId ?? lastFocus, layout), base.pos));
      fy = Math.atan2(Math.sin(ay - yaw), Math.cos(ay - yaw)) * 0.25;
      fp = (ap - pitch) * 0.25;
      const m = Math.hypot(fy, fp);
      const e = easeFocus(focusP) * (m > 10 * DEG ? (10 * DEG) / m : 1);
      fy *= e;
      fp *= e;
    }
    const dy = fy + parallax[0] - aimYaw;
    const dp = fp + parallax[2] - aimPitch;
    const m = Math.hypot(dy, dp);
    const f = m > 30 * DEG * dt ? (30 * DEG * dt) / m : 1;
    aimMoving = m > 1e-7;
    aimYaw += dy * f;
    aimPitch += dp * f;
    let pos = base.pos;
    let target = add(pos, fromAngles(yaw + aimYaw, pitch + aimPitch, Math.hypot(...dir)));
    if (pushP > 0) {
      const push = mul(sub(anchorOf(pushId, layout), pos), 0.35 * easeDepart(pushP));
      pos = add(pos, push);
      target = add(target, push);
    }
    return { pos, target, shift: base.shift };
  };

  /** The loop stops; the next wake starts a fresh burst with a nominal first frame. */
  const sleep = (): void => {
    lastRender = 0;
    lastTick = 0;
  };

  /** The image is final: stop drawing and say so (once per convergence). */
  const settle = (target: number): void => {
    sleep();
    if (converged) return;
    converged = true;
    // Without parallel compile, a tier drop would link the lower program synchronously in the
    // middle of a scroll, when the device is already struggling. Link it now, while the image rests.
    const lower = (activeTier - 1) as Tier;
    if (!s.parallel && !pinned && lower >= 0 && !programs[lower])
      (window.requestIdleCallback ?? setTimeout)(() => {
        if (!destroyed && !lost) poll(s, program(lower));
      });
    if (!everConverged) performance.mark('portal:converged');
    everConverged = true;
    emit('portal:converged', { samples: target, tier: activeTier });
  };

  const refiner = createRefiner(s, activeTier, (d) => {
    emit('portal:refine', d);
  });
  const caption1 = (w: number, h: number): void => {
    // A realm page's caption names the plate under the pointer instead (view.ts).
    if (!view) writeCaption(`${w}×${h}`);
  };

  const fallback = (reason: FallbackReason): void => {
    destroy();
    options.onFallback(reason);
  };

  function frame(now: number): void {
    raf = 0;
    if (!running()) return sleep();
    // Hold to the tier's frame cap (e.g. on 120 Hz displays) by skipping early ticks. At rest
    // lastRender is 0: refinement paces itself.
    if (lastRender && now - lastRender < 1000 / TIERS[activeTier].fps - 4) {
      raf = requestAnimationFrame(frame);
      return;
    }
    lastMs = lastTick ? now - lastTick : 16;
    const dt = Math.min(lastMs, 100) / 1000;
    lastTick = now;

    // Inputs and animation. Reduced motion cuts: the camera holds the gateway pose until the
    // crossing's midpoint, then the hub's, and every eased value jumps to its goal.
    const e = still ? 1e9 : dt;
    pTarget = still ? Math.round(progress()) : progress();
    [pS, pV] = spring(pS, pV, pTarget, 1 / 0.08, dt);
    if (still || (Math.abs(pS - pTarget) < 1e-4 && Math.abs(pV) < 1e-3)) [pS, pV] = [pTarget, 0];
    const top = stageTop();
    // F16b: the aim is negated, so the scene and the plaques move toward the pointer.
    const aim =
      pointer && finePointer.matches && !view && !still
        ? [-((pointer[0] - stageLeft) / cssW - 0.5) * 6 * DEG, ((pointer[1] - top) / cssH - 0.5) * 6 * DEG]
        : [0, 0];
    for (let i = 0; i < 2; i++) {
      const [x, v] = spring(parallax[i * 2], parallax[i * 2 + 1], clamp(aim[i], -3 * DEG, 3 * DEG), Math.sqrt(120), dt);
      const settled = Math.abs(x - aim[i]) < 1e-4 && Math.abs(v) < 1e-3;
      parallax[i * 2] = settled ? aim[i] : x;
      parallax[i * 2 + 1] = settled ? 0 : v;
    }
    focusP = approach(focusP, focusId && !still ? 1 : 0, dt / 0.6);
    pushP = approach(pushP, pushing && !still ? 1 : 0, dt / 0.35);
    for (let i = 0; i < 4; i++) hover[i] = approach(hover[i], hot === REALMS[i] ? 1 : 0, e / 0.15);
    const ringTo = hot === 'portal' ? 1.6 : 1;
    // The block opens on hover in the hub, and stays open on /projects/ (no hover there).
    const cutTo = (hot || view) === 'projects' ? 1 : 0;
    ringGain = approach(ringGain, ringTo, e / 0.25);
    cutP = approach(cutP, cutTo, e / 0.45);
    const paletteMoving = palette.step(now);
    const extMoving = ext?.tick(dt) ?? false;
    // A realm view lays the scene out for its full virtual frame, as the hub does.
    if (ext?.frame) layout = layoutFor(...(ext.frame().slice(0, 2) as [number, number]));

    // Still: no aim, focus or push, so cameraFor returns the pose as it is.
    camera = view ? cameraAt(1, layout) : cameraFor(cameraAt(pS, layout), dt);
    if (ext) camera = ext.camera(camera);
    const nextPhase: PortalPhase = pS < 0.45 ? 'outside' : pS < 0.65 ? 'crossing' : 'hub';
    if (!view && nextPhase !== phase) {
      phase = nextPhase;
      world.dataset.portalPhase = phase;
      emit('portal:phase', { phase });
    }

    if (pickPending && pointer && !view) {
      pickPending = false;
      let id = pick(pointer[0] - stageLeft, pointer[1] - top, cssW, cssH, camera, layout);
      if (id === 'portal' && phase !== 'outside') id = null;
      world.style.cursor = id ? 'pointer' : '';
      if (id !== picked) setHot((picked = id));
    }
    syncLabels();

    // Program: the desired tier when it is built, otherwise a built lower tier (parallel compile).
    const want = quality.tier;
    let use: Tier | -1 = -1;
    for (let t = want; t >= 0 && use < 0; t--) {
      const p = programs[t];
      const status = p ? poll(s, p) : 'pending';
      if (status === 'failed') return fallback('compile-failed');
      if (status === 'ready') use = t as Tier;
    }
    if (use < 0 || poll(s, s.present as Program) !== 'ready') {
      if (s.present?.status === 'failed') return fallback('compile-failed');
      raf = requestAnimationFrame(frame);
      return;
    }
    if (use !== activeTier) {
      activeTier = use as Tier;
      world.dataset.portalTier = String(use);
    }
    resizeCanvas();
    scale = firstFrame ? Math.min(0.5, quality.scale) : quality.scale;

    // F16d: at Eevee and Cycles the stack is one solid while its plates would be under 3 px apart
    // in the tier's motion image; Workbench always draws the solid.
    const [W, H, rect] = vframe();
    const dpr = dprFor(activeTier);
    const a = project(plateTop(0, layout), camera, W, H);
    const b = project(plateTop(plates - 1, layout), camera, W, H);
    const pitch = a && b ? (Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, plates - 1)) * dpr * TIERS[activeTier].scale[1] : 0;
    st.solid = !activeTier || pitch < 3 ? 1 : 0;
    const read = [0, 0, 0];
    for (const i of st.read) read[Math.floor(i / 24)] += 2 ** (i % 24);

    const p = palette.current;
    const signature = [
      ...camera.pos,
      ...camera.target,
      ...camera.shift,
      layout.spread,
      ...hover,
      ringGain,
      cutP,
      ...p,
      canvas.width,
      canvas.height,
      scale,
      activeTier,
      W,
      H,
      ...rect,
      st.plateSel,
      st.plateAmt,
      ...read,
      st.solid,
    ];
    const changed = dirty || signature.length !== previous.length || signature.some((v, i) => Math.abs(v - previous[i]) > 1e-6);
    previous = signature;
    dirty = false;
    const animating =
      pS !== pTarget ||
      parallax[1] !== 0 ||
      parallax[3] !== 0 ||
      aimMoving ||
      (focusP > 0 && focusP < 1) ||
      (pushP > 0 && pushP < 1) ||
      hover.some((v, i) => v !== (hot === REALMS[i] ? 1 : 0)) ||
      ringGain !== ringTo ||
      cutP !== cutTo ||
      paletteMoving ||
      extMoving;

    if (!changed) {
      lastRender = 0; // an idle or rest tick is not a motion frame time
      if (animating) {
        raf = requestAnimationFrame(frame);
        return;
      }
      // At rest: refine at the canvas's full resolution (F5). A converged wake draws nothing.
      if (refiner.state !== 'done') {
        // WebKit drops a frame presented while the canvas is at opacity 0 (it fades in once live) and
        // the buffer is not preserved: hold the rest presents until the fade has begun (at most 60 frames).
        if (!+getComputedStyle(canvas).opacity && fade++ < 60) {
          raf = requestAnimationFrame(frame);
          return;
        }
        refiner.tier = activeTier;
        if (refiner.step({ now, lastFrameMs: lastMs })) {
          st.source = 'rest';
          const r = refiner.rest;
          if (r) caption1(r.width, r.height);
        }
        if (refiner.state === 'tiling') {
          raf = requestAnimationFrame(frame);
          return;
        }
      }
      return settle(Math.max(1, refiner.samples));
    }

    // A motion frame: one sample at the tier's resolution, and refinement starts over.
    refiner.reset();
    converged = false;
    st.source = 'motion';
    const prog = programs[activeTier] as Program;
    const u = (name: string) => uniform(s, prog, name);
    const m = dpr * scale; // motion pixels per CSS px
    const w = Math.min(s.width, Math.max(1, Math.round(rect[2] * m)));
    const h = Math.min(s.height, Math.max(1, Math.round(rect[3] * m)));
    const below = H - rect[1] - rect[3]; // the stage's bottom edge, from the frame's bottom
    gl.useProgram(prog.program);
    gl.uniform2f(u('uRes'), W * m, H * m);
    gl.uniform2f(u('uFrag0'), rect[0] * m, below * m);
    gl.uniform3f(u('uCamPos'), ...camera.pos);
    gl.uniform3f(u('uCamTgt'), ...camera.target);
    gl.uniform2f(u('uShift'), ...camera.shift);
    gl.uniform1f(u('uSpread'), layout.spread);
    gl.uniform1i(u('uFrame'), 0);
    gl.uniform2f(u('uJitter'), 0, 0);
    gl.uniform4fv(u('uHover'), hover);
    gl.uniform1f(u('uRingGain'), ringGain);
    gl.uniform1f(u('uCut'), easeLight(cutP));
    gl.uniform1f(u('uExposure'), p[EXPOSURE]);
    gl.uniform1f(u('uKeyGain'), p[KEY_GAIN]);
    gl.uniform2f(u('uPlate'), st.plateSel, st.plateAmt);
    gl.uniform3f(u('uRead'), read[0], read[1], read[2]);
    gl.uniform1f(u('uSwing'), 0);
    gl.uniform1f(u('uSolid'), st.solid);
    PALETTE_UNIFORMS.forEach((name, i) => gl.uniform3fv(u(name), p.subarray(i * 3, i * 3 + 3)));
    scenePass(s, w, h, 0);
    const c = canvas.width / rect[2]; // canvas px per CSS px
    presentPass(s, w, h, p[EXPOSURE], p[VIGNETTE], [-rect[0] * c, -below * c, W * c, H * c]);

    if (lastRender) {
      const next = quality.sample(now - lastRender);
      if (next.fallback) return fallback(next.fallback);
    }
    lastRender = now;
    if (quality.tier !== want) compile();

    caption1(w, h);
    if (firstFrame) {
      firstFrame = false;
      live = true;
      setLabels();
      syncLabels();
      performance.mark('portal:first-frame');
      emit('portal:firstframe');
      options.onFirstFrame();
    }
    ext?.presented?.();
    // The next frame decides: still moving, or at rest and refining.
    raf = requestAnimationFrame(frame);
  }

  // Wiring. Everything hangs off one AbortController so destroy() is one call.
  const ac = new AbortController();
  const on = { signal: ac.signal };
  const passive = { signal: ac.signal, passive: true };

  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === stage) {
        cssW = entry.contentRect.width || cssW;
        cssH = entry.contentRect.height || cssH;
        layout = layoutFor(cssW, cssH);
        if (!lost) initGL(s, ...targetSize());
      }
    }
    measure();
    measureBoxes();
    ext?.measure?.();
    wake();
  });
  observer.observe(stage);
  observer.observe(world);
  plaques.forEach((el) => el && observer.observe(el));
  // Only the stage is observed; a batch can hold it twice, and the last entry is the current one.
  const visibility = new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    wake();
  });
  visibility.observe(stage);

  addEventListener('scroll', wake, passive);
  addEventListener(
    'load',
    () => {
      measure();
      wake();
    },
    on,
  );
  addEventListener(
    'pagehide',
    () => {
      pageHidden = true;
      // The rest target is GPU memory a page in the back/forward cache should not hold (F5).
      refiner.release();
    },
    on,
  );
  addEventListener('pageshow', (event) => {
    pageHidden = false;
    measure();
    if (event.persisted) {
      // Back from bfcache: snap to the scroll position, no easing, no leftover push; a motion
      // frame, then refinement again. hub.ts flies back out if the page left on a flight.
      pS = pTarget = progress();
      pV = 0;
      pushing = false;
      pushP = 0;
      dirty = true;
    }
    wake();
  }, on);
  document.addEventListener('visibilitychange', wake, on);
  addEventListener(
    'rowland:theme-change',
    () => {
      palette.retarget(readPalette(world), performance.now(), themeMs);
      wake();
    },
    on,
  );
  trackedQuery.addEventListener(
    'change',
    () => {
      setLabels();
      wake();
    },
    on,
  );

  world.addEventListener(
    'pointermove',
    (event) => {
      pointerType = event.pointerType;
      if (pointerType === 'touch' || !finePointer.matches) return;
      pointer = [event.clientX, event.clientY];
      pickPending = !interactive(event.target as Element);
      wake();
    },
    passive,
  );
  world.addEventListener(
    'pointerdown',
    (event) => {
      pointerType = event.pointerType;
    },
    passive,
  );
  world.addEventListener(
    'pointerleave',
    () => {
      pointer = null;
      world.style.cursor = '';
      if (picked && hot === picked) setHot(null);
      picked = null;
      wake();
    },
    on,
  );
  world.addEventListener(
    'pointerover',
    (event) => {
      const el = (event.target as Element).closest<HTMLElement>('[data-realm-link], [data-portal-enter]');
      if (el && event.pointerType !== 'touch') setHot((el.dataset.realmLink as RealmId | undefined) ?? 'portal');
    },
    on,
  );
  world.addEventListener(
    'pointerout',
    (event) => {
      const el = (event.target as Element).closest('[data-realm-link], [data-portal-enter]');
      if (el && !el.contains(event.relatedTarget as Node | null)) setHot(focusId);
    },
    on,
  );
  world.addEventListener(
    'focusin',
    (event) => {
      const el = event.target as Element;
      const id = el.closest<HTMLElement>('[data-realm-link]')?.dataset.realmLink as RealmId | undefined;
      if (id) {
        handle.focus(id);
        // Tracked plaques belong to the hub: tabbing into them from outside enters it, as Enter
        // does, rather than showing a plaque at its gateway projection over the copy.
        if (tracked && phase !== 'hub') realms?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else if (el.closest('[data-portal-enter]')) setHot('portal');
    },
    on,
  );
  world.addEventListener(
    'focusout',
    () => {
      if (focusId) handle.focus(null);
      else if (hot === 'portal') setHot(null);
    },
    on,
  );
  world.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') {
        handle.focus(null);
        setHot(null);
      }
    },
    on,
  );
  world.addEventListener(
    'click',
    (event) => {
      const target = event.target as Element;
      const plain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
      const link = target.closest<HTMLElement>('[data-realm-link]');
      if (link) {
        // A click hub.ts held for a flight has its default prevented.
        if (plain && !event.defaultPrevented) handle.depart(link.dataset.realmLink as RealmId);
        return;
      }
      if (!plain || !live || pointerType === 'touch' || interactive(target)) return;
      const id = pick(event.clientX - stageLeft, event.clientY - stageTop(), cssW, cssH, camera, layout);
      if (id === 'portal') {
        if (phase === 'outside') enter?.click();
      } else if (id) links[REALMS.indexOf(id)]?.click();
    },
    on,
  );

  // Context loss: show the poster and wait for the restore; a second loss within 60 s is final.
  let lostAt = -Infinity;
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      const now = performance.now();
      if (now - lostAt < 60000) return fallback('context-lost');
      lostAt = now;
      lost = true;
      live = false;
      cancelAnimationFrame(raf);
      raf = 0;
      programs.length = 0;
      dropGL(s);
      setLabels();
      delete world.dataset.portalPhase;
      phase = '';
      world.dataset.portalState = 'poster';
      emit('portal:state', { state: 'poster' });
    },
    on,
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      lost = false;
      if (!initGL(s, ...targetSize())) return fallback('context-lost');
      if (!s.parallel) {
        quality.tier = 0;
        quality.scale = TIERS[0].scale[1];
      }
      program(0);
      compile();
      firstFrame = true;
      previous = [];
      wake();
    },
    on,
  );

  function destroy(): void {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(raf);
    clearTimeout(captionTimer);
    clearTimeout(pushTimer);
    ac.abort();
    ext?.destroy();
    refiner.release();
    observer.disconnect();
    visibility.disconnect();
    if (!gl.isContextLost()) loseContext?.loseContext();
    canvas.remove();
    live = false;
    setLabels();
    delete world.dataset.portalPhase;
    delete world.dataset.portalHover;
    delete world.dataset.portalTier;
    world.style.cursor = '';
    if (caption) caption.textContent = '';
  }

  const handle: PortalHandle = {
    focus(id) {
      focusId = id;
      if (id) lastFocus = id;
      setHot(id);
      wake();
    },
    depart(id) {
      pushId = id;
      pushing = true;
      setHot(id);
      wake();
      // If the page is still here (a cancelled navigation), ease back.
      clearTimeout(pushTimer);
      pushTimer = window.setTimeout(() => {
        pushing = false;
        wake();
      }, 1200);
    },
    pause() {
      paused = true;
      cancelAnimationFrame(raf);
      raf = 0;
    },
    resume() {
      paused = false;
      wake();
    },
    still(on) {
      still = on;
      dirty = true;
      wake();
    },
    destroy,
  };

  world.dataset.portalTier = String(activeTier);
  setLabels();

  const core: Core = {
    world,
    canvas,
    st,
    plates,
    hold: !!options.hold,
    links,
    lib,
    force: options.force,
    refiner,
    get still() {
      return still;
    },
    live: () => live,
    phase: () => phase,
    progress,
    layout: () => layout,
    size: () => [cssW, cssH],
    camera: () => camera,
    frame: vframe,
    wake,
    emit,
    isRead(path) {
      try {
        return JSON.parse(localStorage['rowland.reading.v1:article:' + path] ?? 'null')?.kind === 'read';
      } catch {
        return false;
      }
    },
  };

  // The crossing on /, the realm view on a realm page; anything else has no lazy chunk. The first
  // frame waits for it (at most 3 s), so a return flight or the read flags start with the image.
  const chunk = view ? import('./view') : location.pathname === '/' ? import('./hub') : null;
  // The test probe (DESIGN-2.md 3.2) exists only with ?gl=force. It lives in view.ts so the core
  // every visitor downloads carries none of it: a forced test run on / fetches that chunk too.
  const probe = options.force ? import('./view').then((m) => m.probe(core)) : null;
  Promise.all([
    chunk?.then((m) => {
      if (destroyed) return;
      ext = m.attach(core, view);
      return ext.ready;
    }),
    probe,
  ])
    .catch(() => {})
    .then(() => {
      gate = false;
      wake();
    });
  return handle;
}
