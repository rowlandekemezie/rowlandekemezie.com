// Dev-only headless check of the home page portal and the reading pages around it
// (docs/portal/DESIGN.md 9.3). Not part of verify:all. Run `pnpm build` first, then
// `pnpm check:portal`. It serves dist/ on a local port and drives Chromium through Playwright.
// Headless Chromium renders WebGL2 on SwiftShader, a software renderer, so the engine only runs
// on pages opened with ?gl=force; timings there are relative, never real-GPU numbers.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPlaywright, resolveAxe } from './lib/harness.mjs';
import { serveDist } from './lib/serve-dist.mjs';

const distDir = resolve(process.cwd(), 'dist');

// Playwright comes from the repo's devDependency (pinned to the CI version), else a global install.
const playwright = loadPlaywright();

if (!playwright) {
  console.log('SKIP check-portal: playwright not found');
  process.exit(0);
}

if (!existsSync(resolve(distDir, 'index.html'))) {
  console.error('check-portal: dist/index.html is missing. Run `pnpm build` first.');
  process.exit(1);
}

const { chromium } = playwright;

// --- Expected values -------------------------------------------------------------------------

// Projection oracle for 1440x900 at p = 1 (DESIGN.md 5.4), in CSS px from the stage's top-left.
const HUB_ORACLE_1440 = {
  writing: [280.3, 534.5],
  projects: [720.0, 232.6],
  about: [1190.7, 388.9],
  contact: [1221.4, 723.7],
};
// The gateway ring at 1440x900 (p = 0): centre and outer radius.
const RING_1440 = { x: 975.5, y: 418.1, r: 209.2 };
// document.scripts.length after load on the pre-redesign build (commit 89bcaa1). /writing/ is
// measured against the old home page, which it replaces, plus the two scripts Boundary II adds
// there: the realm boot module and the inline handoff script (DESIGN-2.md F17).
const SCRIPT_BASELINE = {
  '/writing/': 14,
  '/posts/improving-your-visual-review-with-percy/': 12,
};
// Pages that must create no WebGL context. /writing/ carries the realm world since Boundary II
// (DESIGN-2.md 2.3 amendment 2); every post stays zero-WebGL (check-world AT-4 covers all of them).
const ZERO_WEBGL = new Set(['/posts/improving-your-visual-review-with-percy/']);
const TRIPWIRE_MS = 25;
// SwiftShader timings are only relative (DESIGN.md 5.12): 25 ms was set on the reference machine
// (4 vCPU), where the fixed calibration shader below takes CALIBRATION_REF_MS. A slower machine,
// such as a CI runner, scales the budget by its measured ratio; a faster one keeps 25 ms.
const CALIBRATION_REF_MS = 6.7;
const PROJECTION_TOLERANCE_PX = 2;
const HUE_TOLERANCE_DEG = 12;

const newestEssay = JSON.parse(readFileSync(resolve(distDir, 'post-search.json'), 'utf8')).posts[0];

// --- Page instrumentation (runs in the page before any of its scripts) ------------------------

function instrument() {
  const probe = { contexts: 0, raf: 0, draws: 0, events: [], timing: false, frames: [] };
  window.__portalProbe = probe;

  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function countContexts(type, ...rest) {
    if (/webgl/i.test(String(type)) && !this.__portalCounted) {
      this.__portalCounted = true;
      probe.contexts += 1;
    }
    return getContext.call(this, type, ...rest);
  };

  for (const name of ['drawArrays', 'drawElements']) {
    const draw = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function countDraws(...args) {
      probe.draws += 1;
      return draw.apply(this, args);
    };
  }

  // Frame timing for the tripwire: a readPixels round trip before and after each rAF callback
  // that draws, so the time includes the GPU work (finish() alone reports 0 ms in Chromium).
  const sync = (gl) => {
    const bound = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.bindFramebuffer(gl.FRAMEBUFFER, bound);
  };
  const requestFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    requestFrame((time) => {
      probe.raf += 1;
      const canvas = probe.timing ? document.querySelector('canvas[data-engine]') : null;
      const gl = canvas ? canvas.getContext('webgl2') : null;
      if (!gl) return callback(time);
      sync(gl);
      const start = performance.now();
      const drawsBefore = probe.draws;
      const result = callback(time);
      if (probe.draws > drawsBefore) {
        sync(gl);
        // Motion frames only: a motion frame resets the refiner to idle, and rest refinement
        // (F5) runs in tiles under its own 8 ms budget, which this tripwire does not measure.
        if (document.querySelector('[data-world]')?.portalProbe?.refine === 'idle') probe.frames.push(performance.now() - start);
      }
      return result;
    });

  // Layout shifts without recent input (CLS), for the reload-inside-the-hub check.
  probe.cls = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) probe.cls += entry.value;
  }).observe({ type: 'layout-shift', buffered: true });

  // Portal events do not bubble; a capturing listener on window still sees them.
  for (const type of ['portal:state', 'portal:phase', 'portal:firstframe', 'portal:converged']) {
    window.addEventListener(type, (event) => probe.events.push({ type, detail: event.detail ?? null }), true);
  }
}

// --- Results ---------------------------------------------------------------------------------

const results = [];

function record(status, name, evidence) {
  results.push({ status, name, evidence });
  console.log(`${status} ${name}: ${evidence}`);
}

function check(name, passed, evidence) {
  record(passed ? 'PASS' : 'FAIL', name, evidence);
}

async function attempt(name, body) {
  try {
    await body();
  } catch (error) {
    record('FAIL', name, `error: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
  }
}

// --- Browser helpers -------------------------------------------------------------------------

// The shared server (scripts/lib/serve-dist.mjs): port 0, public/_headers applied, 404.html for
// unknown paths.
const server = await serveDist({ distDir });
const origin = server.origin;
const browser = await chromium.launch();

async function openPage({ width = 1440, height = 900, theme, javaScriptEnabled = true, reducedMotion } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    javaScriptEnabled,
    ...(reducedMotion ? { reducedMotion } : {}),
  });
  const outside = [];
  // Keep the run hermetic: nothing leaves this machine.
  await context.route('**/*', (route) => {
    if (route.request().url().startsWith(origin)) return route.continue();
    outside.push(route.request().url());
    return route.abort();
  });
  if (javaScriptEnabled) {
    await context.addInitScript(instrument);
    if (theme) await context.addInitScript((value) => localStorage.setItem('rowland.theme', value), theme);
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return { page, context, errors, outside };
}

const worldData = (page) =>
  page.evaluate(() => {
    const world = document.querySelector('[data-world]');
    return {
      ...world.dataset,
      canvases: document.querySelectorAll('canvas').length,
      stillHidden: document.querySelector('[data-portal-still]')?.hidden ?? null,
    };
  });

const probe = (page) => page.evaluate(() => window.__portalProbe);

const eventCount = (page) => page.evaluate(() => window.__portalProbe.events.length);

function waitForEvent(page, type, from = 0, timeout = 180_000) {
  return page.waitForFunction(
    ([eventType, start]) => window.__portalProbe.events.slice(start).some((event) => event.type === eventType),
    [type, from],
    { timeout, polling: 100 }
  );
}

function waitForState(page, states, timeout = 180_000) {
  return page.waitForFunction(
    (wanted) => wanted.includes(document.querySelector('[data-world]')?.dataset.portalState),
    states,
    { timeout, polling: 100 }
  );
}

// Canvas pixels at CSS coordinates, read from the default framebuffer (?gl=force,read keeps it).
function readCanvas(page, points) {
  return page.evaluate((cssPoints) => {
    const canvas = document.querySelector('canvas[data-engine]');
    const gl = canvas.getContext('webgl2');
    const bound = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const width = canvas.width;
    const height = canvas.height;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bound);
    const sx = width / canvas.clientWidth;
    const sy = height / canvas.clientHeight;
    return cssPoints.map(([x, y]) => {
      const px = Math.min(width - 1, Math.max(0, Math.round(x * sx)));
      const py = Math.min(height - 1, Math.max(0, Math.round(y * sy)));
      const index = ((height - 1 - py) * width + px) * 4;
      return [pixels[index], pixels[index + 1], pixels[index + 2]];
    });
  }, points);
}

function hueOf([r, g, b]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return Number.NaN;
  const sector = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return (sector * 60 + 360) % 360;
}

function parseColor(value) {
  const text = value.trim();
  const hex = text.match(/^#([0-9a-f]{3,8})$/i)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex;
    return [0, 2, 4].map((offset) => Number.parseInt(full.slice(offset, offset + 2), 16));
  }
  const rgb = text.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  return rgb ? rgb.slice(1, 4).map(Number) : null;
}

const hueDistance = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

// The most saturated pixel on each of 72 rays through the ring's lip band. The brightest pixel
// would catch the key light's white highlight on the steel instead of the emissive lip.
async function lipHue(page) {
  const points = [];
  for (let angle = 0; angle < 360; angle += 5) {
    for (let radius = 170; radius <= 212; radius += 1) {
      const radians = (angle * Math.PI) / 180;
      points.push([RING_1440.x + radius * Math.cos(radians), RING_1440.y + radius * Math.sin(radians)]);
    }
  }
  const pixels = await readCanvas(page, points);
  const perRay = pixels.length / 72;
  const lip = [];
  for (let ray = 0; ray < 72; ray += 1) {
    const samples = pixels.slice(ray * perRay, (ray + 1) * perRay);
    lip.push(samples.reduce((best, pixel) =>
      Math.max(...pixel) - Math.min(...pixel) > Math.max(...best) - Math.min(...best) ? pixel : best));
  }
  const token = await page.evaluate(() =>
    getComputedStyle(document.querySelector('[data-world]')).getPropertyValue('--world-emissive'));
  const target = hueOf(parseColor(token));
  const hues = lip.map(hueOf).filter((hue) => !Number.isNaN(hue)).sort((a, b) => a - b);
  const median = hues[hues.length >> 1];
  const within = hues.filter((hue) => hueDistance(hue, target) <= HUE_TOLERANCE_DEG).length;
  return { token: token.trim(), target, median, within, rays: lip.length };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
}

async function settleAfter(page, from) {
  await waitForEvent(page, 'portal:converged', from);
  const before = await probe(page);
  await page.waitForTimeout(2000);
  const after = await probe(page);
  return { raf: after.raf - before.raf, draws: after.draws - before.draws };
}

// --- 1. JavaScript disabled ------------------------------------------------------------------

await attempt('1 JS disabled: one H1, realm links and Enter present, links navigate', async () => {
  const { page, context } = await openPage({ javaScriptEnabled: false, width: 1280, height: 800 });
  await page.goto(`${origin}/`);
  const h1 = await page.locator('h1').count();
  const enter = await page.locator('a[data-portal-enter][href="#realms"]').count();
  const stillVisible = await page.locator('[data-portal-still]').isVisible();
  const state = await page.locator('[data-world]').getAttribute('data-portal-state');
  const links = await page.locator('a[data-realm-link]').evaluateAll((anchors) =>
    anchors.map((anchor) => [anchor.dataset.realmLink, anchor.getAttribute('href')]));
  const navigated = [];
  for (const [id, href] of links) {
    await page.goto(`${origin}/`);
    const [response] = await Promise.all([
      page.waitForResponse((candidate) => candidate.request().isNavigationRequest() && candidate.url() === `${origin}${href}`),
      page.locator(`a[data-realm-link="${id}"]`).click(),
    ]);
    await page.waitForURL(`${origin}${href}`);
    navigated.push(`${href} ${response.status()}`);
  }
  await page.goto(`${origin}/`);
  await page.locator('a[data-portal-enter]').click();
  const hash = new URL(page.url()).hash;
  const allNavigated = navigated.length === 4 && navigated.every((line) => line.endsWith(' 200'));
  check(
    '1 JS disabled: one H1, realm links and Enter present, links navigate',
    h1 === 1 && enter === 1 && links.length === 4 && allNavigated && hash === '#realms' && !stillVisible && state === 'poster',
    `h1=${h1}; Enter=${enter} (native jump gives ${hash}); state=${state}; Still visible=${stillVisible}; ` +
      `realm links: ${navigated.join(', ')}`
  );
  await context.close();
});

// --- 2. prefers-reduced-motion ---------------------------------------------------------------

// Reduced motion asks for less movement, not for no image: the engine loads and draws still
// frames (DESIGN.md 4.7). Before this change the scene never loaded and iPhones with Reduce
// Motion on saw an empty band where the world is.
await attempt('2 Reduced motion: the scene loads and draws still frames', async () => {
  const { page, context, errors } = await openPage({ reducedMotion: 'reduce' });
  await page.goto(`${origin}/?gl=force`, { waitUntil: 'load' });
  await page
    .waitForFunction(() => document.querySelector('[data-world]')?.dataset.portalState === 'live', null, { timeout: 20_000 })
    .catch(() => {});
  const data = await worldData(page);
  const { contexts } = await probe(page);
  check(
    '2 Reduced motion: the scene loads and draws still frames',
    data.portalState === 'live' && !data.portalReason && contexts === 1 && data.stillHidden === false && errors.length === 0,
    `state=${data.portalState} reason=${data.portalReason}; WebGL contexts=${contexts}; ` +
      `Still hidden=${data.stillHidden}; page errors=${errors.length}`
  );
  // The play button opts into the moving scene and remembers it; pause returns to still frames.
  const mode = () =>
    page.evaluate(() => ({
      still: document.querySelector('[data-world]').portalProbe?.still,
      pressed: document.querySelector('[data-portal-still]').getAttribute('aria-pressed'),
      stored: localStorage['rowland.motion'] ?? null,
    }));
  const toggle = async () => {
    await page.click('[data-portal-still]');
    await page.waitForFunction(() => document.querySelector('[data-world]')?.dataset.portalState === 'live', null, { timeout: 20_000 });
    await page.waitForTimeout(300);
    return mode();
  };
  const before = await mode();
  const played = await toggle();
  const paused = await toggle();
  check(
    '2 Reduced motion: play opts into motion, pause returns to still frames',
    before.still === true && before.pressed === 'true' &&
      played.still === false && played.pressed === 'false' && played.stored === 'motion' &&
      paused.still === true && paused.pressed === 'true' && !paused.stored && errors.length === 0,
    `before ${JSON.stringify(before)}; after play ${JSON.stringify(played)}; after pause ${JSON.stringify(paused)}`
  );
  await context.close();
});

// --- 3. Default load (software renderer, no force) -------------------------------------------

await attempt('3 Default load: static with software-renderer, page usable', async () => {
  const { page, context, errors, outside } = await openPage();
  await page.goto(`${origin}/`);
  await waitForState(page, ['static']);
  const data = await worldData(page);
  const usable = await page.evaluate(() => {
    const visible = (element) => {
      if (!element) return false;
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && Number(style.opacity) > 0;
    };
    return {
      heading: visible(document.querySelector('#gateway-heading')),
      enter: visible(document.querySelector('[data-portal-enter]')),
      realms: [...document.querySelectorAll('a[data-realm-link]')].filter(visible).length,
    };
  });
  check(
    '3 Default load: static with software-renderer, page usable',
    data.portalState === 'static' && data.portalReason === 'software-renderer' && data.canvases === 0 &&
      usable.heading && usable.enter && usable.realms === 4 && errors.length === 0,
    `state=${data.portalState} reason=${data.portalReason} labels=${data.portalLabels}; canvases left=${data.canvases}; ` +
      `H1 visible=${usable.heading}, Enter visible=${usable.enter}, visible realm links=${usable.realms}; ` +
      `page errors=${errors.length}; outside requests=${outside.length}`
  );
  // 4.5: the Still image button is visible only when the scene could run or a stored 'still' exists.
  check(
    '3 Default load: Still image button hidden when the scene cannot run (4.5)',
    data.stillHidden === true,
    `data-portal-reason=${data.portalReason}; [data-portal-still].hidden=${data.stillHidden}`
  );
  // 4.2: Latest writing and the footer are a reading surface on --bg. The sticky stage must let go
  // with .world, never overhang it, and the footer's links must be the topmost element.
  const bottom = await page.evaluate(() => {
    scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    const stage = document.querySelector('[data-world-stage]').getBoundingClientRect();
    const world = document.querySelector('[data-world]').getBoundingClientRect();
    const links = [...document.querySelectorAll('footer a')].filter((link) => {
      const box = link.getBoundingClientRect();
      return box.width > 0 && box.top >= 0 && box.bottom <= innerHeight;
    });
    const covered = links.filter((link) => {
      const box = link.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return !hit || !link.contains(hit);
    });
    return { stage: Math.round(stage.bottom), world: Math.round(world.bottom), links: links.length, covered: covered.length };
  });
  check(
    '3 The world stage ends with .world; the footer is not under the scene (4.2)',
    bottom.stage <= bottom.world && bottom.links > 0 && bottom.covered === 0,
    `at max scroll: stage bottom ${bottom.stage}px, .world bottom ${bottom.world}px; ` +
      `${bottom.links} footer links in view, ${bottom.covered} covered`
  );
  await context.close();
});

// --- 4 and 5. ?gl=force at 1440x900: live, ring, theme toggle, hub labels, sleep -------------

await attempt('4 Forced engine at 1440x900', async () => {
  const { page, context, errors } = await openPage({ theme: 'dark' });
  // `read` keeps the default framebuffer readable (DESIGN-2.md F16f): this check reads pixels.
  await page.goto(`${origin}/?gl=force,read`);
  await waitForEvent(page, 'portal:firstframe');
  await waitForState(page, ['live'], 10_000);
  const live = await worldData(page);
  const { contexts } = await probe(page);
  check('4 Forced engine reaches live', live.portalState === 'live' && contexts === 1,
    `portal:firstframe fired; state=${live.portalState}, tier=${live.portalTier}, phase=${live.portalPhase}; ` +
      `WebGL contexts=${contexts}`);

  const sleep0 = await settleAfter(page, 0);
  const converged = (await probe(page)).events.find((event) => event.type === 'portal:converged');
  const caption = await page.locator('[data-world-caption]').textContent();
  check('4 portal:converged fires', Boolean(converged),
    `detail ${JSON.stringify(converged?.detail)}; caption "${caption}"`);
  check('4 Zero rAF renders for 2 s after convergence (gateway)', sleep0.raf === 0 && sleep0.draws === 0,
    `rAF callbacks=${sleep0.raf}, draw calls=${sleep0.draws}`);

  const [centre] = await readCanvas(page, [[975, 418]]);
  check('4 Ring-centre pixel (975, 418) is not black', Math.max(...centre) > 8, `rgb(${centre.join(', ')})`);

  // 5. Theme toggle: the lip follows the tokens and the frame re-converges.
  const dark = await lipHue(page);
  const darkPassed = hueDistance(dark.median, dark.target) <= HUE_TOLERANCE_DEG && dark.within >= 0.9 * dark.rays;
  const beforeToggle = await eventCount(page);
  await page.locator('button[data-theme-toggle]').click();
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  const sleep1 = await settleAfter(page, beforeToggle);
  const light = await lipHue(page);
  const lightPassed = hueDistance(light.median, light.target) <= HUE_TOLERANCE_DEG && light.within >= 0.9 * light.rays;
  check(
    '5 Theme toggle: the lip hue follows the tokens and the frame re-converges',
    darkPassed && theme === 'light' && lightPassed && sleep1.raf === 0,
    `dark: --world-emissive ${dark.token} (${dark.target.toFixed(1)} deg), lip median ${dark.median.toFixed(1)} deg, ` +
      `${dark.within}/${dark.rays} rays within ${HUE_TOLERANCE_DEG} deg; after the toggle click theme=${theme}, re-converged, ` +
      `light: --world-emissive ${light.token} (${light.target.toFixed(1)} deg), lip median ${light.median.toFixed(1)} deg, ` +
      `${light.within}/${light.rays} rays within; rAF in the 2 s after=${sleep1.raf}`
  );

  // Back to the hub: scroll so p = 1 and compare the tracked labels with the oracle.
  const beforeScroll = await eventCount(page);
  await page.evaluate(() => {
    const realms = document.querySelector('#realms');
    window.scrollTo({ top: realms.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
  });
  await page.waitForFunction(() => document.querySelector('[data-world]').dataset.portalPhase === 'hub', null, { timeout: 30_000 });
  const sleep2 = await settleAfter(page, beforeScroll);
  const labels = await page.evaluate(() => ({
    mode: document.querySelector('[data-world]').dataset.portalLabels,
    plaques: [...document.querySelectorAll('[data-realm-plaque]')].map((plaque) => [plaque.dataset.realmPlaque, plaque.style.transform]),
  }));
  const offsets = labels.plaques.map(([id, transform]) => {
    const match = transform.match(/translate3d\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/);
    const [ox, oy] = HUB_ORACLE_1440[id] ?? [Number.NaN, Number.NaN];
    if (!match) return { id, error: Number.POSITIVE_INFINITY, text: `${id} "${transform}"` };
    const x = Number(match[1]);
    const y = Number(match[2]);
    const error = Math.max(Math.abs(x - ox), Math.abs(y - oy));
    return { id, error, text: `${id} (${x}, ${y}) vs (${ox}, ${oy})` };
  });
  check(
    `4 Hub labels match the projection oracle within ${PROJECTION_TOLERANCE_PX} px`,
    labels.mode === 'tracked' && offsets.length === 4 && offsets.every((offset) => offset.error <= PROJECTION_TOLERANCE_PX),
    `labels=${labels.mode}; ${offsets.map((offset) => offset.text).join('; ')}; ` +
      `worst ${Math.max(...offsets.map((offset) => offset.error)).toFixed(2)} px`
  );
  check('4 Zero rAF renders for 2 s after convergence (hub)', sleep2.raf === 0 && sleep2.draws === 0,
    `rAF callbacks=${sleep2.raf}, draw calls=${sleep2.draws}; page errors=${errors.length}`);

  // A load that lands inside the hub (a reload, or Back without bfcache) switches the plaques to
  // tracked in the same frame as it reaches the hub: they must not be seen to jump (9.3: CLS <= 0.02).
  await page.reload();
  await waitForEvent(page, 'portal:converged');
  const restored = await page.evaluate(() => ({
    cls: window.__portalProbe.cls,
    scrollY: Math.round(window.scrollY),
    ...document.querySelector('[data-world]').dataset,
  }));
  check('4 Reload inside the hub: CLS <= 0.02', restored.portalPhase === 'hub' && restored.portalLabels === 'tracked' && restored.cls <= 0.02,
    `scrollY=${restored.scrollY}, phase=${restored.portalPhase}, labels=${restored.portalLabels}; CLS ${restored.cls.toFixed(4)}`);

  // 4.5: the scene is pickable. Hovering the projects block lights it and shows the pointer, and a
  // click on it goes to /projects/. main#main carries tabindex="-1", which must not count as a
  // control that blocks picking.
  await page.mouse.move(700, 300);
  await page.mouse.move(720, 330, { steps: 4 });
  await page.waitForFunction(() => document.querySelector('[data-world]').dataset.portalHover === 'projects', null, { timeout: 15_000 })
    .catch(() => {});
  const hovered = await page.evaluate(() => {
    const world = document.querySelector('[data-world]');
    return { hover: world.dataset.portalHover ?? '', cursor: world.style.cursor };
  });
  await Promise.all([
    page.waitForURL(`${origin}/projects/`, { timeout: 15_000 }).catch(() => {}),
    page.mouse.click(720, 330),
  ]);
  const landed = new URL(page.url()).pathname;
  check(
    '4 Scene picking: hover over the projects block, then a click on it opens /projects/ (4.5)',
    hovered.hover === 'projects' && hovered.cursor === 'pointer' && landed === '/projects/',
    `at (720, 330) in the hub: data-portal-hover="${hovered.hover}", cursor "${hovered.cursor}"; after the click: ${landed}`
  );
  await context.close();
});

// --- 6. Keyboard -----------------------------------------------------------------------------

await attempt('6 Keyboard: skip link, Enter, newest essay; Enter jumps without a history entry', async () => {
  const { page, context } = await openPage();
  await page.goto(`${origin}/`);
  await waitForState(page, ['static', 'live']);
  const focused = () =>
    page.evaluate(() => {
      const element = document.activeElement;
      return {
        id: element?.id ?? '',
        className: element?.getAttribute('class') ?? '',
        enter: element?.hasAttribute('data-portal-enter') ?? false,
        latest: Boolean(element?.closest('.gateway-latest')),
        text: element?.textContent?.trim() ?? '',
      };
    });
  await page.keyboard.press('Tab');
  const skip = await focused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  const first = await focused();
  await page.keyboard.press('Tab');
  const second = await focused();
  await page.keyboard.press('Shift+Tab');
  const historyBefore = await page.evaluate(() => history.length);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  const after = await page.evaluate(() => ({
    history: history.length,
    hash: location.hash,
    active: document.activeElement?.id ?? '',
    realmsTop: Math.round(document.querySelector('#realms').getBoundingClientRect().top),
  }));
  check(
    '6 Keyboard: skip link, then Tab reaches Enter and the newest essay',
    skip.className.includes('skip-link') && first.enter && second.latest && second.text === newestEssay.title,
    `Tab 0: ${skip.className}; after the skip link, Tab 1: ${first.enter ? 'Enter' : first.text}; ` +
      `Tab 2: "${second.text}" (newest essay "${newestEssay.title}")`
  );
  check(
    '6 Keyboard: Enter keeps history.length, sets #realms, focuses #realms-heading',
    after.history === historyBefore && after.hash === '#realms' && after.active === 'realms-heading',
    `history.length ${historyBefore} -> ${after.history}; hash ${after.hash}; focus #${after.active}; ` +
      `#realms top at ${after.realmsTop}px`
  );
  await context.close();
});

// --- 7. Reading pages carry no WebGL and no extra scripts ------------------------------------

for (const [path, baseline] of Object.entries(SCRIPT_BASELINE)) {
  const zero = ZERO_WEBGL.has(path);
  await attempt(`7 ${path}: ${zero ? 'zero WebGL contexts, ' : ''}scripts <= ${baseline}`, async () => {
    const { page, context, errors } = await openPage();
    await page.goto(`${origin}${path}`, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const scripts = await page.evaluate(() => document.scripts.length);
    const { contexts } = await probe(page);
    check(
      `7 ${path}: ${zero ? 'zero WebGL contexts, ' : ''}scripts <= today's`,
      (!zero || contexts === 0) && scripts <= baseline && errors.length === 0,
      `WebGL contexts=${contexts}${zero ? '' : ' (not gated)'}; <script> elements=${scripts} (baseline ${baseline}); page errors=${errors.length}`
    );
    await context.close();
  });
}

// --- 8. Timing tripwire ----------------------------------------------------------------------

/** Median ms of a fixed SDF-loop shader at 320x180 (the tripwire's 640x360 at scale 0.5), each
 *  draw GPU-synced with readPixels, on a blank page of the same browser. */
async function calibrate(context) {
  const page = await context.newPage();
  await page.setContent('<canvas width="320" height="180"></canvas>');
  const ms = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'));
    gl.attachShader(
      program,
      compile(
        gl.FRAGMENT_SHADER,
        '#version 300 es\nprecision highp float;out vec4 o;uniform float u;' +
          'float m(vec3 p){vec3 q=abs(p)-.5;return min(length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.),length(p-vec3(sin(u),0,0))-.3);}' +
          'void main(){vec2 v=gl_FragCoord.xy/vec2(160,90)-1.;vec3 d=normalize(vec3(v,1.5));float t=0.;' +
          'for(int i=0;i<64;i++)t+=m(vec3(0,0,-3)+d*t);o=vec4(vec3(t*.05),1);}'
      )
    );
    gl.linkProgram(program);
    gl.useProgram(program);
    const location = gl.getUniformLocation(program, 'u');
    const pixel = new Uint8Array(4);
    const times = [];
    for (let i = 0; i < 45; i += 1) {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      const start = performance.now();
      gl.uniform1f(location, i * 0.1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      if (i >= 5) times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    return times[times.length >> 1];
  });
  await page.close();
  return ms;
}

await attempt(`8 Tripwire: T0 frame at 640x360, scale 0.5 <= ${TRIPWIRE_MS} ms (reference machine)`, async () => {
  const { page, context } = await openPage({ width: 640, height: 360, theme: 'dark' });
  await page.goto(`${origin}/?gl=force&gl=t0`);
  await waitForEvent(page, 'portal:converged');
  const tier = (await worldData(page)).portalTier;
  await page.evaluate(() => {
    window.__portalProbe.timing = true;
    window.__portalProbe.frames = [];
  });
  // The tripwire times frames at arbitrary points of the crossing, where the page never rests
  // (check 11): snapping would pull every step back to the gateway.
  await page.evaluate(() => document.documentElement.style.setProperty('scroll-snap-type', 'none'));
  for (let step = 1; step <= 12; step += 1) {
    const from = await eventCount(page);
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), step * 6);
    await waitForEvent(page, 'portal:converged', from, 60_000);
  }
  const { frames } = await probe(page);
  const caption = await page.locator('[data-world-caption]').textContent();
  const typical = median(frames);
  // Calibrated right after the frames, in the same browser, so the ratio sees the same load.
  const calibration = await calibrate(context);
  const budget = TRIPWIRE_MS * Math.max(1, calibration / CALIBRATION_REF_MS);
  check(
    `8 Tripwire: T0 frame at 640x360, scale 0.5 <= ${TRIPWIRE_MS} ms (reference machine)`,
    tier === '0' && frames.length >= 10 && typical <= budget,
    `tier=${tier}, caption "${caption}"; median ${typical?.toFixed(1)} ms over ${frames.length} frames ` +
      `(max ${Math.max(...frames).toFixed(1)} ms), GPU-synced with readPixels; calibration ${calibration.toFixed(1)} ms ` +
      `vs ${CALIBRATION_REF_MS} ms on the reference machine, so the budget here is ${budget.toFixed(1)} ms; ` +
      `ratio frame/calibration ${(typical / calibration).toFixed(2)}`
  );
  await context.close();
});

// --- 9. axe-core -----------------------------------------------------------------------------

const axePath = resolveAxe();

if (!axePath) {
  record('SKIP', '9 axe-core', 'axe-core is not resolvable globally or through lighthouse');
} else {
  const runs = [];
  for (const theme of ['dark', 'light']) {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      runs.push({ label: `/ poster (static) ${width}x${height} ${theme}`, path: '/', theme, width, height, wait: ['static'] });
      runs.push({ label: `/ live ${width}x${height} ${theme}`, path: '/?gl=force', theme, width, height, wait: ['live'] });
    }
    for (const path of ['/writing/', '/projects/', '/about/']) {
      runs.push({ label: `${path} 1440x900 ${theme}`, path, theme, width: 1440, height: 900 });
    }
  }
  const failures = [];
  const counts = [];
  for (const run of runs) {
    await attempt(`9 axe ${run.label}`, async () => {
      const { page, context } = await openPage({ theme: run.theme, width: run.width, height: run.height });
      await page.goto(`${origin}${run.path}`, { waitUntil: 'load' });
      if (run.wait) await waitForState(page, run.wait);
      else await page.waitForTimeout(500);
      await page.addScriptTag({ path: axePath });
      const violations = await page.evaluate(async () => {
        const report = await window.axe.run(document);
        return report.violations
          .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
          .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length}: ${violation.nodes.slice(0, 2).map((node) => node.target.join(' ')).join(', ')})`);
      });
      counts.push(violations.length);
      if (violations.length > 0) failures.push(`${run.label}: ${violations.join('; ')}`);
      await context.close();
    });
  }
  const version = JSON.parse(readFileSync(resolve(axePath, '..', 'package.json'), 'utf8')).version;
  check(
    '9 axe-core: 0 serious or critical issues',
    failures.length === 0 && counts.length === runs.length,
    failures.length > 0
      ? failures.join(' | ')
      : `axe-core ${version}, ${counts.length}/${runs.length} runs (/ poster and live at 1440x900 and 390x844; /writing/, /projects/, /about/), both themes, 0 serious or critical`
  );
}

// 10. Cross-page view transitions. Chromium decides a new page's opt-in before external
// stylesheets apply, so an opt-in that lives only in the shared CSS drops transitions at random
// and throws "ViewTransition opt-in disabled". Click through the header nav and require every
// arrival to carry its transition.
await attempt('10 Every cross-page navigation keeps its view transition', async () => {
  const { page, context, errors } = await openPage({ theme: 'dark' });
  await context.addInitScript(() => {
    addEventListener('pagereveal', (event) => {
      const seen = JSON.parse(sessionStorage.getItem('check.vt') || '[]');
      seen.push(location.pathname + ':' + Boolean(event.viewTransition));
      sessionStorage.setItem('check.vt', JSON.stringify(seen));
    });
  });
  await page.goto(`${origin}/writing/`, { waitUntil: 'load' });
  const route = ['/projects/', '/about/', '/writing/', '/about/', '/projects/', '/writing/', '/projects/', '/about/'];
  for (const path of route) {
    await page.locator(`header nav a[href="${path}"]`).first().click();
    await page.waitForURL((url) => new URL(url).pathname === path);
    await page.waitForLoadState('load');
    await page.waitForTimeout(400);
  }
  const seen = (await page.evaluate(() => JSON.parse(sessionStorage.getItem('check.vt') || '[]'))).slice(1);
  const kept = seen.filter((entry) => entry.endsWith(':true')).length;
  const aborted = errors.filter((message) => /view ?transition/i.test(message));
  check(
    '10 Every cross-page navigation keeps its view transition',
    seen.length === route.length && kept === route.length && aborted.length === 0,
    `${kept}/${route.length} arrivals had a viewTransition; ${aborted.length} transition errors${aborted[0] ? ` (${aborted[0]})` : ''}`
  );
  await context.close();
});

// 11. Rest positions. The crossing is a move, not a place: a scroll that stopped part-way left the
// camera in the membrane's even field with the gateway half gone and "Inside" alone over it. The
// page may come to rest only at the gateway or the hub, the engine is never in 'crossing' at rest,
// and below the hub the reading surface still scrolls freely down to the footer.
const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = -1;
        let still = 0;
        const started = performance.now();
        const poll = () => {
          still = Math.abs(scrollY - last) < 0.5 ? still + 1 : 0;
          last = scrollY;
          if (still >= 6 || performance.now() - started > 10_000) resolve(Math.round(scrollY));
          else setTimeout(poll, 100);
        };
        poll();
      })
  );

for (const { label, width, height, query, live } of [
  { label: '1440x900 live', width: 1440, height: 900, query: '?gl=force', live: true },
  { label: '390x844 poster', width: 390, height: 844, query: '', live: false },
]) {
  const name = `11 Rest positions (${label}): only the gateway or the hub; free below the hub`;
  await attempt(name, async () => {
    const { page, context, errors } = await openPage({ width, height, theme: 'dark' });
    await page.goto(`${origin}/${query}`);
    await page.waitForFunction((want) => document.querySelector('[data-world]').dataset.portalState === want, live ? 'live' : 'static', { timeout: 180_000 });
    const hub = await page.evaluate(() => Math.round(document.querySelector('#realms').getBoundingClientRect().top + scrollY));
    const top = async () => {
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      return settle(page);
    };
    await page.mouse.move(width / 2, height / 2);
    const rests = [];
    // In the live run the engine must agree with where the page rests: outside at the gateway,
    // hub at the hub, never crossing. It follows scroll on a spring, so give it time. Below the
    // hub the stage can be off-screen, where the engine sleeps (DESIGN.md 5.9) and does not update.
    const phases = [];
    const phaseAt = async (how, y) => {
      if (!live || y > hub + 1) return;
      const want = y <= 1 ? 'outside' : 'hub';
      await page
        .waitForFunction((expected) => document.querySelector('[data-world]').dataset.portalPhase === expected, want, { timeout: 30_000 })
        .catch(() => {});
      const got = await page.evaluate(() => document.querySelector('[data-world]').dataset.portalPhase);
      if (got !== want) phases.push(`${how}: ${got} at ${y}px`);
    };
    const rest = async (how) => {
      const y = await settle(page);
      rests.push([how, y]);
      await phaseAt(how, y);
      return y;
    };
    // Wheel gestures of every size through the crossing, from the gateway down and from the hub up.
    for (const delta of [60, 150, 0.3 * hub, 0.5 * hub, 0.7 * hub, hub - 40]) {
      await top();
      await page.mouse.wheel(0, Math.round(delta));
      await rest(`down ${Math.round(delta)}`);
    }
    for (const delta of [60, 0.5 * hub, hub - 40]) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), hub);
      await settle(page);
      await page.mouse.wheel(0, -Math.round(delta));
      await rest(`up ${Math.round(delta)}`);
    }
    await top();
    await page.keyboard.press('PageDown');
    await rest('PageDown');
    // One long gesture through the whole crossing, from above and from below, does not rest inside
    // it either. Where it rests beyond the crossing is reported, not required: the hub carries
    // scroll-snap-stop: always, but one synthetic wheel event is not a fling, and Chromium resolves
    // it as an end position, which that property does not govern.
    await top();
    await page.mouse.wheel(0, 2 * hub);
    const longDown = await settle(page);
    await phaseAt('long down', longDown);
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await settle(page);
    await page.mouse.wheel(0, -4 * hub);
    const longUp = await settle(page);
    await phaseAt('long up', longUp);
    const stray = rests.filter(([, y]) => Math.abs(y) > 1 && Math.abs(y - hub) > 1);
    // Below the hub: a short wheel stays where it stops, and the end of the page is reachable.
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), hub);
    await settle(page);
    await page.mouse.wheel(0, 260);
    const reading = await settle(page);
    await page.keyboard.press('End');
    const end = await settle(page);
    const max = await page.evaluate(() => Math.round(document.documentElement.scrollHeight - innerHeight));
    check(
      name,
      stray.length === 0 && phases.length === 0 && [longDown, longUp].every((y) => y <= 1 || y >= hub - 1) &&
        reading > hub + 100 && Math.abs(end - max) <= 1 && errors.length === 0,
      `hub at ${hub}px; rests ${rests.map(([how, y]) => `${how}->${y}`).join(', ')}; ` +
        `one ${2 * hub}px gesture down rests at ${longDown}, one ${4 * hub}px gesture up from the end at ${longUp}; ` +
        `${live ? `engine phase matched every rest${phases.length ? ` except ${phases.join(', ')}` : ''}` : 'poster, no engine phase'}; wheel 260 below the hub rests at ${reading} (free if > ${hub + 100}); ` +
        `End rests at ${end} of ${max}; page errors=${errors.length}`
    );
    await context.close();
  });
}

await browser.close();
await server.close();

const failed = results.filter((result) => result.status === 'FAIL');
const skipped = results.filter((result) => result.status === 'SKIP');
console.log(
  `\ncheck-portal: ${results.length - failed.length - skipped.length} passed, ${failed.length} failed, ${skipped.length} skipped.`
);
if (failed.length > 0) process.exit(1);
