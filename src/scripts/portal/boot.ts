// Gateway boot (DESIGN.md 5.10): the gates, idle scheduling, the dynamic import of the engine
// and the world's state attributes. It ships in the page chunk, so every byte counts, and it
// imports only types, so the scene and the shaders stay in the engine chunk.
import type { FallbackReason, PortalState, Tier } from './types';
import type { PortalHandle } from './engine';

export interface PortalBoot {
  readonly state: PortalState;
  /** Stop now: destroy the engine if mounted, remove the canvas, set static/still. */
  still(): void;
  /** Clear 'still', re-run the gates and load if they pass. */
  resume(): void;
}

type Nav = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };

export function bootPortal(world: HTMLElement): PortalBoot {
  const data = world.dataset;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const button = world.querySelector<HTMLElement>('[data-portal-still]');
  // ?gl=force | off | t0 | t1 | t2, combinable as ?gl=force,t2 or ?gl=force&gl=t2.
  const gl = new URLSearchParams(location.search).getAll('gl') + '';
  const force = gl.includes('force');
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

  // Every stop bumps `run`, which cancels a scheduled or in-flight load. destroy() removes the
  // canvas, and the engine destroys itself before it reports a fallback. Any stop other than
  // 'still' means the scene cannot run here, so the Still image button goes too (4.5).
  const stop = (reason?: FallbackReason): void => {
    run++;
    handle?.destroy();
    handle = null;
    if (button && reason != 'still') button.hidden = true;
    set('static', reason);
  };

  const start = (): void => {
    const net = (navigator as Nav).connection;
    let stored = false;
    try {
      stored = localStorage['rowland.motion'] == 'still';
    } catch {}
    const reason: FallbackReason | '' = reduce.matches
      ? 'reduced-motion'
      : stored || gl.includes('off')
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
    // Still shows when the scene could run, or when a stored 'still' can be undone.
    if (button) button.hidden = reduce.matches || (!!reason && !stored);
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
            onFirstFrame: () => set('live'),
            onFallback: stop,
          });
      } catch {
        stop();
      }
    };
    const idle = (): void => {
      if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2000 });
      else setTimeout(go, 1);
    };
    if (document.readyState == 'complete') idle();
    else addEventListener('load', idle, { once: true });
  };

  reduce.addEventListener('change', () => {
    if (reduce.matches) stop('reduced-motion');
  });

  start();

  return {
    get state() {
      return data.portalState as PortalState;
    },
    still: () => stop('still'),
    resume() {
      try {
        localStorage.removeItem('rowland.motion');
      } catch {}
      start();
    },
  };
}
