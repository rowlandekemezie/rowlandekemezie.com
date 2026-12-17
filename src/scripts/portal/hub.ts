// The crossing on / (DESIGN-2.md F1) and the hub's read flags (F2). A lazy chunk of the engine,
// loaded only on /: a plain click on a realm link flies the camera to the realm's hero pose in
// 420 ms, stores the view as the realm page's first frame, then navigates. Esc flies back; Back
// (or a page restored from the back/forward cache) flies out frame-paced.
import type { Camera, RealmId, Rect } from './types';
import type { Core, Ext } from './engine';

const FLIGHT_MS = 420;
const FALLBACK_MS = 900;
const HANDOFF_MAX = 160_000;

export function attach(c: Core): Ext {
  const { world, st } = c;
  const { COLUMN_W, REALM_COLUMN, easeCross, heroAt, lerp, mix3 } = c.lib;
  /** The view rect of a realm in a W×H frame: the column, the band under the header, or the whole frame (F1 step 6). */
  const viewRect = (id: RealmId, W: number, H: number, column: boolean, headerH: number): Rect =>
    id === 'about' || id === 'contact' ? [0, 0, W, H] : column ? [W - COLUMN_W, 0, COLUMN_W, H] : [0, headerH, W, Math.min(0.52 * H, 480)];
  const mixCamera = (a: Camera, b: Camera, t: number): Camera => ({
    pos: mix3(a.pos, b.pos, t),
    target: mix3(a.target, b.target, t),
    shift: [lerp(a.shift[0], b.shift[0], t), lerp(a.shift[1], b.shift[1], t)],
  });
  const ac = new AbortController();
  const on = { signal: ac.signal };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = new URLSearchParams(location.search).getAll('gl');
  let flying = 0; // 1: out to the hero pose; -1: back
  let first = false;
  let t0 = 0;
  let last = 0;
  let timer = 0;
  let href = '';
  let hero: Camera | null = null;
  let rect: Rect = [0, 0, 0, 0];
  let mode: 'column' | 'band' = 'column';

  const pose = (id: RealmId): void => {
    const [W, H] = c.size();
    const column = matchMedia(REALM_COLUMN).matches;
    mode = column ? 'column' : 'band';
    rect = viewRect(id, W, H, column, document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0);
    hero = heroAt(id, c.layout(), W, H, rect);
    st.departId = id;
  };

  // Under ?gl=force the realm URL carries the same gl, so tests reach a live realm engine.
  const target = (): string => {
    const url = new URL(href, location.href);
    if (gl.join().split(',').includes('force')) for (const value of gl) url.searchParams.append('gl', value);
    return url.href;
  };

  const back = (): void => {
    flying = -1;
    first = true;
    st.trace = [];
    c.wake();
  };

  /** The frame where the flight reached its hero pose has just been presented: same task. */
  const arrive = (): void => {
    flying = 0;
    clearTimeout(timer);
    const id = st.departId as RealmId;
    world.dataset.portalFlight = `${id}@${Math.round(rect[0] + rect[2] / 2)},${Math.round(rect[1] + rect[3] / 2)}`;
    // The navigation is asked for in a microtask: after the readback below, which must run in this
    // task (the drawing buffer is not preserved), and after the attribute's observers.
    if (c.hold) world.dataset.portalHeld = '';
    else queueMicrotask(() => location.assign(target()));
    if (id !== 'writing' && id !== 'projects') return;
    try {
      const k = c.canvas.width / c.size()[0];
      const out = document.createElement('canvas');
      out.width = Math.round(rect[2] * k);
      out.height = Math.round(rect[3] * k);
      out.getContext('2d')?.drawImage(c.canvas, rect[0] * k, rect[1] * k, out.width, out.height, 0, 0, out.width, out.height);
      const src = out.toDataURL('image/jpeg', 0.86);
      const stored = src.length <= HANDOFF_MAX;
      if (stored)
        sessionStorage.setItem(
          'portal:handoff',
          JSON.stringify({
            v: 1,
            path: new URL(href, location.href).pathname,
            t: Date.now(),
            rect: { x: rect[0], y: rect[1], w: rect[2], h: rect[3] },
            dpr: devicePixelRatio,
            src,
          }),
        );
      st.handoff = { stored, chars: src.length, mode, rect: [...rect] };
    } catch {
      // The realm shows its poster until its engine is live.
    }
  };

  // Capture, so the engine's own click handler (today's push) sees the default prevented.
  world.addEventListener(
    'click',
    (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-realm-link]');
      if (
        !link ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.defaultPrevented ||
        !c.live() ||
        c.phase() !== 'hub' ||
        reduce.matches ||
        flying
      )
        return;
      event.preventDefault();
      href = link.href;
      pose(link.dataset.realmLink as RealmId);
      world.dataset.portalDeparting = st.departId as RealmId;
      timer = window.setTimeout(() => {
        st.fallback = true;
        location.assign(target());
      }, FALLBACK_MS);
      flying = 1;
      t0 = last = performance.now();
      st.trace = [];
      st.maxFrameMs = 0;
      st.flightMs = undefined;
      st.departP = 0;
      c.wake();
    },
    { capture: true, signal: ac.signal },
  );

  addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || flying !== 1) return;
      clearTimeout(timer);
      delete world.dataset.portalDeparting;
      back();
    },
    on,
  );

  addEventListener(
    'pageshow',
    (event) => {
      if (!event.persisted) return;
      clearTimeout(timer);
      delete world.dataset.portalDeparting;
      delete world.dataset.portalFlight;
      delete world.dataset.portalHeld;
      if (st.departP === 1 && hero) back();
    },
    on,
  );

  // Back from a realm page: start at its hero pose and fly out.
  const activation = (
    window as {
      navigation?: {
        activation?: {
          navigationType?: string;
          from?: { url?: string } | null;
        };
      };
    }
  ).navigation?.activation;
  const from = activation?.navigationType === 'traverse' && activation.from?.url;
  if (from && c.progress() >= 0.65) {
    const path = new URL(from).pathname;
    const link = c.links.find((el) => el instanceof HTMLAnchorElement && el.pathname === path);
    if (link) {
      href = (link as HTMLAnchorElement).href;
      pose(link.dataset.realmLink as RealmId);
      st.departP = 1;
      back();
    }
  }

  // Read flags on the hub: one request, only when this device has a reading history (F2).
  // The first frame waits for it, at most 3 s.
  const ready =
    document.documentElement.dataset.readingHistory === 'true'
      ? Promise.race([
          new Promise((done) => setTimeout(done, 3000)),
          fetch('/post-search.json')
            .then((response) => response.json())
            .then(({ posts }: { posts: { href: string }[] }) => {
              if (posts.length === c.plates) st.read = posts.flatMap((post, k) => (c.isRead(post.href) ? [c.plates - 1 - k] : []));
            })
            .catch(() => {}),
        ])
      : undefined;

  return {
    ready,
    tick(dt) {
      if (flying === 1) {
        const now = performance.now();
        st.maxFrameMs = Math.max(st.maxFrameMs ?? 0, now - last);
        last = now;
        st.departP = Math.min(1, (now - t0) / FLIGHT_MS);
        if (st.departP === 1) st.flightMs = now - t0;
      } else if (flying === -1) {
        // Frame-paced, so a slow first frame cannot skip the return.
        if (!first) st.departP = Math.max(0, st.departP - Math.min(dt * 1000, 50) / FLIGHT_MS);
        first = false;
        if (!st.departP) flying = 0;
      } else return false;
      if (st.trace && st.trace.length < 64) st.trace.push(st.departP);
      return true;
    },
    camera: (cam) => (hero && st.departP ? mixCamera(cam, hero, easeCross(st.departP)) : cam),
    presented() {
      if (flying === 1 && st.departP === 1) arrive();
    },
    destroy() {
      ac.abort();
      clearTimeout(timer);
    },
  };
}
