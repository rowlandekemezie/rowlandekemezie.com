// Gateway boot (DESIGN.md 5.10): the gates, idle scheduling, the dynamic import of the engine
// and the world's state attributes. It ships in the page chunk, so every byte counts, and it
// imports only types, so the scene and the shaders stay in the engine chunk.
import type { FallbackReason, PortalState, RealmView, Tier } from './types';
import type { PortalHandle } from './engine';

export interface PortalBoot {
  readonly state: PortalState;
  /** Store the motion preference and apply it. 'still': still frames (the pause control).
   *  'motion': under reduced motion, opt into the moving scene. '': the system default, which is
   *  still frames under reduced motion. A mounted scene switches in place; otherwise the gates re-run. */
  resume(pref: '' | 'motion' | 'still'): void;
}

type Nav = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };

/** `view`: a realm page's column or band (DESIGN-2.md 3.6); the gates are the same as on /. */
export function bootPortal(world: HTMLElement, options: { view?: RealmView } = {}): PortalBoot {
  const data = world.dataset;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Forced colours (Windows high contrast) cannot recolour a rendered scene: the poster, which
  // the browser does recolour, stays.
  const forced = matchMedia('(forced-colors: active)');
  const button = world.querySelector<HTMLElement>('[data-portal-still]');
  // ?gl=force | off | t0 | t1 | t2, combinable as ?gl=force,t2 or ?gl=force&gl=t2. The test
  // tokens (hold, read; spp in refine.ts) count only together with force (DESIGN-2.md 3.1).
  const gl = new URLSearchParams(location.search).getAll('gl') + '';
  const tokens = gl.split(',');
  const force = tokens.includes('force');
  const pin = /t([012])/.exec(gl);
  let handle: PortalHandle | null | undefined;
  let run = 0;

  data.portalBoot = 'rowland-portal-boot';

  const set = (state: PortalState, reason?: FallbackReason): void => {
    data.portalState = state;
    if (reason) data.portalReason = reason;
    else delete data.portalReason;
    world.dispatchEvent(new CustomEvent('portal:state', { detail: { state, reason } }));
  };

  // A button that hides while it has focus would drop focus to <body>: hand it to Enter.
  const hide = (on: boolean): void => {
    if (!button) return;
    if (on && button.contains(document.activeElement)) world.querySelector<HTMLElement>('[data-portal-enter]')?.focus();
    button.hidden = on;
  };

  // Every stop bumps `run`, which cancels a scheduled or in-flight load. destroy() removes the
  // canvas, and the engine destroys itself before it reports a fallback. A stop means the scene
  // cannot run here, so the Still image button goes too (4.5).
  const stop = (reason?: FallbackReason): void => {
    run++;
    handle?.destroy();
    handle = null;
    hide(true);
    set('static', reason);
  };

  // Still frames: the pause control ('still'), or reduced motion without the opt-in ('motion').
  const still = (): boolean => {
    let pref: string | undefined;
    try {
      pref = localStorage['rowland.motion'];
    } catch {}
    return pref == 'still' || (reduce.matches && pref != 'motion');
  };

  const start = (): void => {
    const net = (navigator as Nav).connection;
    // Neither pause nor reduced motion is a gate: the scene draws as still frames
    // (MountOptions.still). Pause used to drop to the poster, which left the hub a blank screen.
    const reason: FallbackReason | '' = forced.matches
        ? 'forced-colors'
        : gl.includes('off')
        ? 'still'
        : !('WebGL2RenderingContext' in window)
          ? 'no-webgl2'
          : net?.saveData
            ? 'save-data'
            : /2g/.test(net?.effectiveType as string)
              ? 'slow-network'
              : !force && ((navigator as Nav).deviceMemory ?? 8) <= 2
                ? 'low-memory'
                : '';
    hide(!!reason);
    if (reason) return stop(reason);

    const id = ++run;
    const go = async (): Promise<void> => {
      if (id != run) return;
      performance.mark('portal:import');
      set('loading');
      try {
        const engine = await import('./engine');
        if (id == run)
          handle = engine.mount(world, {
            tier: pin ? (+pin[1] as Tier) : 'auto',
            force,
            read: force && tokens.includes('read'),
            hold: force && tokens.includes('hold'),
            view: options.view,
            still: still(),
            onFirstFrame: () => set('live'),
            onFallback: stop,
          });
      } catch {
        stop();
      }
    };
    // Idle after a painted frame: an engine import that starts before the first paint delays it
    // (and Lighthouse's LCP on /) on a slow device. Without requestIdleCallback, setTimeout reads
    // the options as a delay of 0.
    const idle = (): void => {
      requestAnimationFrame(() => (window.requestIdleCallback ?? setTimeout)(go, { timeout: 2000 } as never));
    };
    if (document.readyState == 'complete') idle();
    else addEventListener('load', idle, { once: true });
  };

  // A running scene switches mode in place.
  reduce.addEventListener('change', () => handle?.still(still()));
  forced.addEventListener('change', () => {
    if (forced.matches) stop('forced-colors');
  });

  start();

  return {
    get state() {
      return data.portalState as PortalState;
    },
    resume(pref) {
      try {
        localStorage['rowland.motion'] = pref;
      } catch {}
      if (handle) handle.still(still());
      else start();
    },
  };
}
