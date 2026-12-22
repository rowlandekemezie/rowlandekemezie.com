// The realm view (DESIGN-2.md F1, F2). A lazy chunk of the engine, loaded only when a realm page
// boots with { view }: the canvas shows the realm's part of the full frame at the hero pose the
// crossing ended on. On /writing/ each essay row pulls its plate out, a plate under the pointer
// lights its row, and scrolling the archive walks the camera down the stack.
import type { Core, Ext } from './engine';
import type { Camera, RealmView, Rect, SceneLayout, Vec3 } from './types';

const PLATE_H: Vec3 = [0.3, 0.011, 0.42];

export function attach(c: Core, view: RealmView = 'writing'): Ext {
  const { world, st } = c;
  const { REALM_COLUMN, heroAt, hitBox, layoutFor, plateFrame, plateTop, project, ray, sub } = c.lib;
  /** GLSL `q.xz *= rot(a)` (mat2(c, s, -s, c), row vector on the left). */
  const twist = (p: Vec3, a: number): Vec3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], p[2] * Math.cos(a) - p[0] * Math.sin(a)];
  /**
   * Which plate is under frame pixel (px, py)? −1 for none. A ray that meets any plate (shader.ts
   * plate()) answers with the plate whose top-face centre projects nearest: the plates are a few
   * pixels thick, so the pointer's height on the stack chooses, as the rows do.
   */
  const pickPlate = (px: number, py: number, w: number, h: number, cam: Camera, layout: SceneLayout, plate: { sel: number; amt: number }): number => {
    const [ro, rd] = ray(px, py, w, h, cam);
    let near = Infinity;
    let hit = -1;
    for (let i = 0; i < c.plates; i++) {
      const [o, a] = plateFrame(i, i === plate.sel ? plate.amt : 0, layout.spread);
      if (hitBox(twist(sub(ro, o), a), twist(rd, a), [0, 0, 0], PLATE_H) < Infinity) hit = 0;
    }
    if (hit < 0) return -1;
    for (let i = 0; i < c.plates; i++) {
      const P = project(plateTop(i, layout, plate), cam, w, h);
      const d = P ? Math.hypot(P.x - px, P.y - py) : Infinity;
      if (d < near) {
        near = d;
        hit = i;
      }
    }
    return hit;
  };
  const ac = new AbortController();
  const on = { signal: ac.signal };
  const stage = world.querySelector<HTMLElement>('[data-world-stage]') ?? world;
  const caption = world.querySelector<HTMLElement>('[data-world-caption]');
  const rows = [...document.querySelectorAll<HTMLAnchorElement>('a[data-plate]')];
  const column = matchMedia(REALM_COLUMN);
  const fine = matchMedia('(pointer: fine)');
  let W = 1;
  let H = 1;
  let rect: Rect = [0, 0, 1, 1];
  let hero: Camera;
  let want = -1;
  let lit: HTMLAnchorElement | null = null;

  // The full frame is the viewport, as on /; the stage's rect in it is in document coordinates
  // when the band scrolls with the page.
  const measure = (): void => {
    W = document.documentElement.clientWidth || innerWidth;
    H = innerHeight;
    const r = stage.getBoundingClientRect();
    const fixed = getComputedStyle(world).position === 'fixed';
    rect = [r.left, r.top + (fixed ? 0 : scrollY), r.width, r.height];
    hero = heroAt(view, layoutFor(W, H), W, H, rect);
  };
  measure();

  st.read = rows.filter((row) => c.isRead(row.pathname)).map((row) => Number(row.dataset.plate));

  const select = (i: number): void => {
    want = i;
    c.wake();
  };
  for (const row of rows) {
    const i = Number(row.dataset.plate);
    const leave = (): void => {
      if (want === i) select(-1);
    };
    row.addEventListener('pointerenter', () => select(i), on);
    row.addEventListener('focus', () => select(i), on);
    row.addEventListener('pointerleave', leave, on);
    row.addEventListener('blur', leave, on);
  }

  const light = (row: HTMLAnchorElement | null): void => {
    if (row === lit) return;
    lit?.removeAttribute('data-lit');
    lit = row;
    row?.setAttribute('data-lit', '');
    world.style.cursor = row ? 'pointer' : '';
    if (caption) caption.textContent = row?.textContent?.trim() ?? '';
  };
  world.addEventListener(
    'pointermove',
    (event) => {
      if (!column.matches || !fine.matches || event.pointerType === 'touch') return;
      const r = stage.getBoundingClientRect();
      const plate = { sel: st.plateSel, amt: st.plateAmt };
      const i = pickPlate(event.clientX - r.left + rect[0], event.clientY - r.top + rect[1], W, H, c.camera(), layoutFor(W, H), plate);
      light(rows.find((row) => Number(row.dataset.plate) === i) ?? null);
    },
    on,
  );
  world.addEventListener('pointerleave', () => light(null), on);
  world.addEventListener('click', () => lit?.click(), on);
  // Chromium sometimes drops the WebGL layer from the view transition's picture of the page being
  // left, and the band flashed white. The canvas hides on pageswap, so the picture is of the poster
  // under it, and comes back on pageshow (a return from the back/forward cache).
  const flip = (e: Event): void => void c.canvas.toggleAttribute('hidden', e.type > 'pagesi');
  addEventListener('pageswap', flip, on);
  addEventListener('pageshow', flip, on);
  world.addEventListener(
    'portal:firstframe',
    () => {
      const image = world.querySelector<HTMLImageElement>('[data-world-handoff]');
      if (image) image.hidden = true;
    },
    on,
  );

  return {
    tick(dt) {
      let moving = true;
      if (st.plateSel !== want && st.plateAmt > 0) {
        // A plate already out retracts first: 90 ms when another replaces it, else 180 ms.
        st.plateAmt = c.still ? 0 : Math.max(0, st.plateAmt - dt / (want < 0 ? 0.18 : 0.09));
      } else {
        st.plateSel = want;
        const goal = want < 0 ? 0 : 1;
        moving = st.plateAmt !== goal;
        st.plateAmt = goal ? (c.still ? 1 : Math.min(1, st.plateAmt + dt / 0.18)) : 0;
      }
      // Column only: the camera walks down the stack as the archive scrolls.
      const f = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      st.descent = column.matches && !c.still ? Math.min(1, f) * 0.022 * (c.plates - 1) : 0;
      return moving;
    },
    camera() {
      const d = st.descent;
      return {
        pos: [hero.pos[0], hero.pos[1] - d, hero.pos[2]],
        target: [hero.target[0], hero.target[1] - d, hero.target[2]],
        shift: hero.shift,
      };
    },
    frame: () => [W, H, rect],
    measure,
    destroy() {
      ac.abort();
      light(null);
    },
  };
}

/**
 * The test probe (DESIGN-2.md 3.2): a read-only `portalProbe` on [data-world] whose fields are live
 * getters. The engine installs it only with ?gl=force; nothing reads it in production.
 */
export function probe(c: Core): void {
  const { world, st, canvas, refiner: r } = c;
  const { plateTop, project } = c.lib;
  const gl = canvas.getContext('webgl2') as WebGL2RenderingContext;
  const draw = gl.drawArrays.bind(gl);
  let draws = 0;
  gl.drawArrays = (mode, first, count) => {
    draws++;
    draw(mode, first, count);
  };
  const d = world.dataset;
  const fields: Record<string, () => unknown> = {
    state: () => d.portalState,
    phase: () => d.portalPhase ?? 'hub',
    tier: () => Number(d.portalTier),
    view: () => d.worldView ?? 'hub',
    samples: () => r.samples,
    target: () => r.target,
    width: () => canvas.width,
    height: () => canvas.height,
    restBytes: () => r.rest?.bytes ?? 0,
    tilesPerFrame: () => r.tilesPerFrame,
    refine: () => r.state,
    drawCalls: () => draws,
    plateMode: () => (st.solid ? 'solid' : 'plates'),
    camera: () => [...c.camera().pos, ...c.camera().target].map((v) => +v.toFixed(4)),
    still: () => c.still,
  };
  const out: Record<string, unknown> = {
    /** Viewport CSS px of the centre of plate i's top face. */
    plateScreen(i: number) {
      const [W, H, rect] = c.frame();
      const P = project(plateTop(i, c.layout(), { sel: st.plateSel, amt: st.plateAmt }), c.camera(), W, H);
      const o = (world.querySelector('[data-world-stage]') ?? world).getBoundingClientRect();
      return P && { x: P.x - rect[0] + o.left, y: P.y - rect[1] + o.top };
    },
  };
  // Every other field reads the shared state as it is now (undefined reads as absent).
  const value = new Proxy(out, {
    get: (target, key: string) => (key in fields ? fields[key]() : key in target ? target[key] : st[key as keyof typeof st]),
    set: () => false,
  });
  // Configurable: a remount (play/pause under reduced motion) replaces it with the new engine's.
  Object.defineProperty(world, 'portalProbe', { value, configurable: true });
}
