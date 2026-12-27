// Field diagnostics for the portal world, loaded only with ?gl=why (BaseLayout): shows on the page
// why the world is or is not running on this device, so a phone can report it in one screenshot.
(() => {
  const lines = [];
  const out = document.createElement('pre');
  out.style.cssText =
    'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;margin:0;padding:10px;max-height:60vh;overflow:auto;' +
    'background:#111;color:#9f9;font:12px/1.4 ui-monospace,monospace;white-space:pre-wrap;word-break:break-all';
  const add = (key, value) => {
    lines.push(`${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`);
    out.textContent = lines.join('\n');
    if (!out.isConnected && document.body) document.body.append(out);
  };
  const run = () => {
    const query = (q) => matchMedia(q).matches;
    const net = navigator.connection;
    let stored = null;
    try {
      stored = localStorage.getItem('rowland.motion');
    } catch {}
    add('ua', navigator.userAgent);
    add('media', {
      reduceMotion: query('(prefers-reduced-motion: reduce)'),
      forcedColors: query('(forced-colors: active)'),
      coarse: query('(pointer: coarse)'),
      portrait: query('(orientation: portrait)'),
    });
    add('device', {
      cores: navigator.hardwareConcurrency ?? null,
      memory: navigator.deviceMemory ?? null,
      dpr: devicePixelRatio,
      screen: [screen.width, screen.height],
      saveData: net?.saveData ?? null,
      net: net?.effectiveType ?? null,
      storedMotion: stored,
    });
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) add('webgl2', 'unavailable');
      else {
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        add('webgl2', {
          renderer: gl.getParameter(gl.RENDERER),
          unmasked: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null,
          parallelCompile: Boolean(gl.getExtension('KHR_parallel_shader_compile')),
        });
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch (error) {
      add('webgl2', String(error));
    }
    // rAF cadence over 2 s: Low Power Mode caps it at 30 fps (33 ms).
    const deltas = [];
    let last = 0;
    const start = performance.now();
    const tick = (time) => {
      if (last) deltas.push(time - last);
      last = time;
      if (time - start < 2000) return requestAnimationFrame(tick);
      deltas.sort((a, b) => a - b);
      add('raf median ms', Number(deltas[deltas.length >> 1]?.toFixed(1)));
    };
    requestAnimationFrame(tick);
    const world = document.querySelector('[data-world]');
    if (!world) return add('world', 'none on this page');
    const state = () => ({ state: world.dataset.portalState, reason: world.dataset.portalReason ?? null, tier: world.dataset.portalTier ?? null });
    add('world now', state());
    for (const type of ['portal:state', 'portal:firstframe', 'portal:converged']) {
      world.addEventListener(type, (event) => add(`${Math.round(performance.now())} ms ${type}`, event.detail ?? null));
    }
    setTimeout(() => add('world at 8 s', state()), 8000);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
