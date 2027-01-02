// Boundary II acceptance tests in real browsers (docs/portal/DESIGN-2.md §10, F17).
//
//   node scripts/check-world.mjs --browser chromium|webkit|firefox
//        [--only AT-14,AT-15] [--skip AT-1] [--phone | --desktop] [--base URL] [--json out.json]
//        [--allow-red] [--list]
//
// It serves dist/ on 127.0.0.1, port 0 (scripts/lib/serve-dist.mjs), or uses BASE=<url> /
// --base <url> against a deployed preview, and runs every acceptance test in §10 that the chosen
// engine's matrix names, P (phone) variants included. --phone runs only the P variants, --desktop
// only the others. Node-only (N) tests run in the chromium pass. Each test prints
// `PASS|FAIL|SKIP|INFO AT-n <name> <evidence>`; a table follows; the exit code is 1 on any FAIL
// unless --allow-red is given. Firefox runs headed under Xvfb (H8): without a DISPLAY this script
// re-executes itself under `xvfb-run`.
//
// The tests code against the contracts in §3 (the `?gl=` tokens, `portalProbe`, the events, the
// storage keys and the DOM attributes). A test whose feature is not built yet fails with the reason.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { chunksContaining, distFiles, fullClosure, pageJsGzip } from './dist-modules.mjs';
import {
  classifyConsole,
  compare,
  contrastRatio,
  ENGINE_LETTER,
  ENGINES,
  expectedHubLine,
  hueDistance,
  hueOf,
  instrument,
  launch,
  lineHref,
  loadPlaywright,
  luminance,
  median,
  parseColor,
  percentile,
  phoneOptions,
  pixel,
  PORTAL_EVENTS,
  readLedger,
  Report,
  resolveAxe,
  saturationOf,
  settleTimeout,
  shot,
  sleep,
} from './lib/harness.mjs';
import { serveDist } from './lib/serve-dist.mjs';

// --- Arguments ---------------------------------------------------------------------------------

function parseArgs(argv) {
  const options = { browser: 'chromium', only: null, skip: new Set(), phone: null, base: process.env.BASE || null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const value = () => argv[++i];
    if (arg === '--browser') options.browser = value();
    else if (arg.startsWith('--browser=')) options.browser = arg.slice(10);
    else if (arg === '--only') options.only = new Set(value().split(',').map((id) => id.trim().toUpperCase()));
    else if (arg === '--skip') options.skip = new Set(value().split(',').map((id) => id.trim().toUpperCase()));
    else if (arg === '--phone') options.phone = 'only';
    else if (arg === '--desktop') options.phone = 'none';
    else if (arg === '--base') options.base = value();
    else if (arg === '--json') options.json = value();
    else if (arg === '--allow-red') options.allowRed = true;
    else if (arg === '--list') options.list = true;
    else throw new Error(`check-world: unknown argument ${arg}`);
  }
  if (!ENGINES.includes(options.browser)) throw new Error(`check-world: --browser must be one of ${ENGINES.join(', ')}`);
  if (options.base) options.base = options.base.replace(/\/+$/, '');
  return options;
}

const options = parseArgs(process.argv.slice(2));
const engine = options.browser;

// H8: Firefox needs a display. Re-run under xvfb-run when there is none.
if (engine === 'firefox' && !options.list && !process.env.DISPLAY && !process.env.CHECK_WORLD_XVFB) {
  // Its own process group, so an interrupt reaches Xvfb, the inner run and its browser together.
  const child = spawn('xvfb-run', ['-a', '-s', '-screen 0 1920x1080x24', process.execPath, ...process.argv.slice(1)], {
    stdio: 'inherit',
    detached: true,
    env: { ...process.env, CHECK_WORLD_XVFB: '1' },
  });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => {
      try {
        process.kill(-child.pid, signal);
      } catch {
        // Already gone.
      }
    });
  }
  const status = await new Promise((done) => {
    child.on('error', (error) => {
      console.error(`check-world: Firefox needs a display and xvfb-run failed: ${error.message}`);
      done(1);
    });
    child.on('close', (code) => done(code ?? 1));
  });
  process.exit(status);
}

// --- Lean finish (DESIGN-2 §12) -------------------------------------------------------------------
// The owner cut scope: F4, F6, F9, F10, F12 and F14 are deferred, not built. Exactly these tests
// report SKIP with the reason below instead of running; nothing else is skipped. The tests stay in
// this file: remove an id from DEFERRED_ATS (and its feature from DEFERRED_FEATURES) to re-enable it.
const DEFERRED_REASON = 'deferred: lean finish (DESIGN-2 section 12)';
const DEFERRED_ATS = new Set([
  'AT-30', 'AT-31', 'AT-32',
  'AT-40', 'AT-41', 'AT-42', 'AT-43',
  'AT-55', 'AT-56', 'AT-57', 'AT-58', 'AT-59', 'AT-60',
  'AT-61', 'AT-62', 'AT-63', 'AT-64',
  'AT-66', 'AT-67', 'AT-75',
]);
// Sub-checks inside kept tests that belong to a deferred feature are noted with the same reason.
const DEFERRED_FEATURES = new Set(['F4', 'F6', 'F9', 'F10', 'F12', 'F14']);
const deferredCheck = (t, feature, passed, label, detail) => {
  if (DEFERRED_FEATURES.has(feature)) t.note(`${label}: ${DEFERRED_REASON} (${feature})`);
  else t.check(passed, label, detail);
};

// --- What the build contains (names read from dist, never hard-coded) -----------------------------

const distDir = resolve(process.cwd(), 'dist');
const root = process.cwd();
const hasDist = existsSync(resolve(distDir, 'index.html'));

function distFacts() {
  if (!hasDist) return null;
  const astro = (prefix) => distFiles(['.js'], resolve(distDir, '_astro')).filter((file) => basename(file).startsWith(prefix));
  const boot = chunksContaining('rowland-portal-boot');
  const engineChunks = chunksContaining('rowland-portal-engine');
  const home = readFileSync(resolve(distDir, 'index.html'), 'utf8');
  const homeFiles = pageJsGzip(home, 'index.html').files;
  const engineGraph = [...fullClosure(engineChunks)].filter((file) => !homeFiles.has(file));
  return {
    boot: boot.map((file) => basename(file)),
    engine: engineChunks.map((file) => basename(file)),
    engineGraph: engineGraph.map((file) => basename(file)),
    engineGraphFiles: engineGraph,
    portal: new Set([...boot, ...engineGraph].map((file) => basename(file))),
    passes: astro('passes.').map((file) => basename(file)),
    palette: astro('search-palette.').map((file) => basename(file)),
    mermaidCore: astro('mermaid.core.').map((file) => basename(file)),
    posts: JSON.parse(readFileSync(resolve(distDir, 'post-search.json'), 'utf8')).posts,
  };
}

const facts = distFacts();

// --- Fixed facts from the spec -------------------------------------------------------------------

const PERCY = '/posts/improving-your-visual-review-with-percy/';
const TOP30 = '/posts/top-30-things-i-learnt-at-gitstart/';
const CDN = '/posts/building-a-cdn-on-s3-compatible-object-storage/';
const ALIGNMENT = '/posts/the-alignment-tax/';
const SERIES_POST = '/posts/external-systems-lie/';
const MERMAID_POSTS = [
  CDN,
  '/posts/building-integration-systems-that-survive-reality/',
  '/posts/integrations-start-where-api-documentation-ends/',
];
// Gateway copy at commit fade80e (AT-12: byte-identical until the owner answers Q19), plus owner-approved changes.
// 2026-12-22: the owner chose new positioning (operator who now builds agent harnesses) and asked for the
// "Boring in production" style of headline to go, so the kicker, lede, motto and three intros below are the new words.
const FADE80E_COPY = {
  kicker: '<span>Engineering leader ·</span> <span>harness engineering</span>',
  lede: 'I ran engineering for a payments, payroll and accounting platform. Now I build the harnesses that let AI agents ship software you can prove works.',
  motto: '<span>Prove it works,</span> <span>then ship it.</span>',
  intros: [
    // The owner asked for this change on 2026-12-17: the hub showed only the second sentence of the About
    // intro, so "that work" had no antecedent. The new words all come from that intro (src/lib/about.ts).
    'Essays on agents, engineering tradeoffs and how teams learn.',
    'What I am building now, agent work first.',
    'VP of Engineering for four years. Before that, helped scale a YC company to 50+ developers across five continents.',
    'The best way to reach me is by email.',
  ],
};
const PASSES = ['combined', 'solid', 'normal', 'mist', 'ao', 'emission'];
const PASS_LABELS = ['Combined', 'Solid', 'Normal', 'Mist', 'AO', 'Emission'];
const PROBE_KEYS = [
  'state', 'phase', 'tier', 'view', 'samples', 'target', 'source', 'width', 'height', 'restBytes', 'tilesPerFrame',
  'drawCalls', 'departId', 'departP', 'flightMs', 'maxFrameMs', 'fallback', 'trace', 'handoff', 'plateSel', 'plateAmt',
  'plateMode', 'read', 'descent', 'swing', 'dragging', 'pass', 'lineFits', 'camera', 'still',
];
const TEXT_SPACING =
  '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';
const HIDE_OVERLAYS =
  'body *{visibility:hidden!important}[data-world-stage],[data-world-stage] *{visibility:visible!important}' +
  '[data-world-caption]{visibility:hidden!important}';
const HIDE_PLAQUES = '[data-realm-plaque]{visibility:hidden!important}';

const CWF = ['chromium', 'webkit', 'firefox'];
const CW = ['chromium', 'webkit'];
const C = ['chromium'];

// --- Per-test context ----------------------------------------------------------------------------

let browser;
let origin;
let renderer = '';
let glAvailable = null;

class Test {
  constructor(at, variant) {
    this.at = at;
    this.variant = variant;
    this.phone = variant === 'phone';
    this.contexts = [];
    this.failures = [];
    this.notes = [];
    this.console = [];
    this.allowHits = {};
    this.lastProbe = null;
  }

  url(path) {
    return `${origin}${path}`;
  }

  /** A fresh context (rule 9) with H2 routing, H3 console capture and H4 instrumentation. */
  async context({
    width = 1440,
    height = 900,
    phone = this.phone,
    dpr,
    theme,
    reducedMotion,
    forcedColors,
    js = true,
    platform,
    init = [],
    expect = [],
    route,
  } = {}) {
    const viewportOptions = phone ? phoneOptions(engine) : { viewport: { width, height }, deviceScaleFactor: dpr ?? 1 };
    if (phone && dpr) viewportOptions.deviceScaleFactor = dpr;
    const context = await browser.newContext({
      ...viewportOptions,
      javaScriptEnabled: js,
      serviceWorkers: 'block',
      colorScheme: theme ?? 'light',
      ...(reducedMotion ? { reducedMotion } : {}),
      ...(forcedColors ? { forcedColors } : {}),
    });
    this.contexts.push(context);
    const localOrigin = new URL(origin).origin;
    await context.route('**/*', async (routeHandle, request) => {
      const url = new URL(request.url());
      if (url.origin === localOrigin) {
        if (route && (await route(routeHandle, request))) return;
        return routeHandle.continue();
      }
      if (url.hostname === 'static.cloudflareinsights.com') {
        return routeHandle.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
      }
      return routeHandle.abort();
    });
    if (js) {
      await context.addInitScript(instrument, PORTAL_EVENTS);
      if (theme) {
        await context.addInitScript((value) => {
          try {
            localStorage.setItem('rowland.theme', value);
          } catch {
            // about:blank has no storage
          }
        }, theme);
      }
      if (platform) {
        await context.addInitScript((value) => {
          Object.defineProperty(Navigator.prototype, 'platform', { get: () => value, configurable: true });
          Object.defineProperty(Navigator.prototype, 'userAgentData', { get: () => undefined, configurable: true });
        }, platform);
      }
      // A test's own recorders run on the site's pages only: about:blank has no storage to write to.
      for (const [fn, arg] of init) {
        await context.addInitScript({ content: `if (location.protocol !== 'about:') (${fn})(${arg === undefined ? '' : JSON.stringify(arg)});` });
      }
    }
    const env = { engine, origin, renderer, expect };
    context.on('page', (page) => this.watch(page, env));
    return context;
  }

  watch(page, env) {
    page.on('console', (message) => {
      const text = message.text();
      const verdict = classifyConsole(message.type(), text, { ...env, location: message.location()?.url ?? '', page: page.url() });
      if (!verdict || verdict === 'expected') return;
      if (verdict === 'fail') this.console.push(`console.${message.type()} on ${safePath(page.url())}: ${text.slice(0, 200)}`);
      else this.allowHits[verdict] = (this.allowHits[verdict] ?? 0) + 1;
    });
    page.on('pageerror', (error) => {
      const text = error?.message ?? String(error);
      if (env.expect.some((pattern) => pattern.test(text))) return;
      this.console.push(`pageerror on ${safePath(page.url())}: ${text.split('\n')[0].slice(0, 200)}`);
    });
  }

  /** Open a path in a fresh context. */
  async open(path, contextOptions = {}, { waitUntil = 'load' } = {}) {
    const context = await this.context(contextOptions);
    const page = await context.newPage();
    const response = await page.goto(this.url(path), { waitUntil });
    return { page, context, response };
  }

  check(passed, label, detail = '') {
    const text = detail ? `${label}: ${detail}` : label;
    if (passed) this.notes.push(text);
    else this.failures.push(text);
    return passed;
  }

  note(text) {
    this.notes.push(text);
  }

  async close() {
    for (const context of this.contexts) await context.close().catch(() => {});
    this.contexts = [];
  }
}

const safePath = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.pathname + parsed.search;
  } catch {
    return url;
  }
};

// --- Page helpers ----------------------------------------------------------------------------

const world = (page) =>
  page.evaluate(() => {
    const element = document.querySelector('[data-world]');
    return element ? { ...element.dataset } : null;
  });

async function probe(page, test) {
  const snapshot = await page.evaluate((keys) => {
    const target = document.querySelector('[data-world]')?.portalProbe;
    if (!target) return null;
    const out = {};
    for (const key of keys) {
      try {
        out[key] = JSON.parse(JSON.stringify(target[key] ?? null));
      } catch {
        out[key] = null;
      }
    }
    return out;
  }, PROBE_KEYS);
  if (test && snapshot) test.lastProbe = snapshot;
  return snapshot;
}

async function requireProbe(page, test) {
  const snapshot = await probe(page, test);
  if (!snapshot) throw new Error('no portalProbe on [data-world] (WORLD §3.2 not built)');
  return snapshot;
}

const mark = (page) => page.evaluate(() => window.__h.events.length);
const counters = (page) => page.evaluate(() => ({ raf: window.__h.raf, draws: window.__h.draws, contexts: window.__h.contexts }));
const eventsOf = (page, type, from = 0) =>
  page.evaluate(([wanted, start]) => window.__h.events.slice(start).filter((event) => event.type === wanted), [type, from]);

function until(page, fn, arg, timeout, what) {
  return page.waitForFunction(fn, arg, { timeout, polling: 100 }).catch((error) => {
    throw new Error(`timeout after ${timeout} ms waiting for ${what}${error?.message?.includes('Timeout') ? '' : ` (${error.message.split('\n')[0]})`}`);
  });
}

/** Wait for an event after index `from`; fails fast when the world is missing or static. */
async function waitEvent(page, type, from = 0, timeout = settleTimeout(engine)) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const state = await page.evaluate(
      ([wanted, start]) => {
        const element = document.querySelector('[data-world]');
        return {
          seen: window.__h.events.slice(start).some((event) => event.type === wanted),
          world: Boolean(element),
          state: element?.dataset.portalState ?? null,
          reason: element?.dataset.portalReason ?? null,
        };
      },
      [type, from]
    );
    if (state.seen) return;
    if (!state.world) throw new Error(`no [data-world] on ${safePath(page.url())} while waiting for ${type}`);
    if (state.state === 'static') throw new Error(`engine static (${state.reason ?? 'no reason'}) on ${safePath(page.url())} while waiting for ${type}`);
    if (state.state === 'poster' && Date.now() - started > 20_000) throw new Error(`engine never started on ${safePath(page.url())} (still poster after 20 s)`);
    await sleep(100);
  }
  throw new Error(`timeout after ${timeout} ms waiting for ${type} on ${safePath(page.url())}`);
}

/** SETTLE (H4): portal:converged after `from`, then 0 rAF callbacks in the next 2,000 ms. */
async function settle(page, from = 0, label = '') {
  await waitEvent(page, 'portal:converged', from);
  const before = await counters(page);
  await sleep(2000);
  const after = await counters(page);
  if (after.raf !== before.raf) {
    throw new Error(`SETTLE${label ? ` (${label})` : ''}: ${after.raf - before.raf} rAF callbacks in the 2,000 ms after portal:converged`);
  }
}

async function waitLive(page) {
  await waitEvent(page, 'portal:firstframe', 0);
  await until(page, () => document.querySelector('[data-world]')?.dataset.portalState === 'live', null, 15_000, 'data-portal-state="live"');
}

/** Load a live page and SETTLE. For hub URLs (#realms) also wait for the hub phase. */
async function openLive(test, path, contextOptions = {}) {
  const opened = await test.open(path, contextOptions);
  await waitLive(opened.page);
  if (path.includes('#realms')) {
    await until(opened.page, () => document.querySelector('[data-world]')?.dataset.portalPhase === 'hub', null, 30_000, 'phase hub');
  }
  await settle(opened.page, 0, path);
  return opened;
}

const css = (page, content) => page.addStyleTag({ content });

const noHorizontalScroll = (page) =>
  page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth }));

const boxOf = (page, selector) =>
  page.evaluate((sel) => {
    const element = document.querySelector(sel);
    if (!element) return null;
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return { x: box.left, y: box.top, width: box.width, height: box.height, display: style.display, visibility: style.visibility, position: style.position };
  }, selector);

const visible = (box) => Boolean(box && box.width > 0 && box.height > 0 && box.display !== 'none' && box.visibility !== 'hidden');

/** H6: the element at the centre of the target is the target (or inside it). */
const topmostAtCentre = (page, selector) =>
  page.evaluate((sel) => {
    const element = document.querySelector(sel);
    if (!element) return false;
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return Boolean(hit && (hit === element || element.contains(hit)));
  }, selector);

const tabKey = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
const modKey = 'Control';

/** Plaques' tracked offsets, from their translate3d transforms. */
const plaqueOffsets = (page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-realm-plaque]')].map((plaque) => {
        const match = plaque.style.transform.match(/translate3d\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/);
        return [plaque.dataset.realmPlaque, match ? [Number(match[1]), Number(match[2])] : null];
      })
    )
  );

/** The poster ring (DESIGN.md 4.1: --rx, --ry, --rr on the poster), in viewport CSS px. */
const posterRing = (page) =>
  page.evaluate(() => {
    const poster = document.querySelector('[data-world-poster]');
    if (!poster) return null;
    const marker = document.createElement('div');
    marker.style.cssText = 'position:absolute;left:var(--rx);top:var(--ry);width:var(--rr);height:1px;padding:0;border:0;margin:0;visibility:hidden';
    poster.append(marker);
    const box = marker.getBoundingClientRect();
    marker.remove();
    return { x: box.left, y: box.top, r: box.width };
  });

async function clickRecorded(page, selector, { stay = false } = {}) {
  const recorded = page.evaluate(
    ([sel, keep]) =>
      new Promise((done) => {
        const worldElement = document.querySelector('[data-world]');
        const record = {};
        addEventListener(
          'click',
          (event) => {
            record.defaultPrevented = event.defaultPrevented;
            record.departing = worldElement?.dataset.portalDeparting ?? null;
            // A native navigation can replace the page before the frame below (WebKit commits a
            // local response that fast): the record survives it in sessionStorage.
            sessionStorage.setItem('h:click', JSON.stringify(record));
            if (keep && !event.defaultPrevented) event.preventDefault();
            requestAnimationFrame(() => {
              record.opacities = [...document.querySelectorAll('.realm')].map((element) => Number(getComputedStyle(element).opacity));
              done(record);
            });
            setTimeout(() => done(record), 1500);
          },
          { once: true }
        );
        document.querySelector(sel).click();
      }),
    [selector, stay]
  );
  return recorded.catch(async (error) => {
    if (!/context was destroyed|navigat/i.test(String(error))) throw error;
    await page.waitForLoadState('load').catch(() => {});
    return page.evaluate(() => JSON.parse(sessionStorage.getItem('h:click') || '{}'));
  });
}

const flightContext = (test, extra = {}) => ({
  ...extra,
  init: [
    ...(extra.init ?? []),
    [
      () => {
        new MutationObserver(() => {
          const element = document.querySelector('[data-world]');
          if (element?.dataset.portalFlight) sessionStorage.setItem('h:flight', element.dataset.portalFlight);
          if (element?.dataset.portalDeparting) sessionStorage.setItem('h:departing', element.dataset.portalDeparting);
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-portal-flight', 'data-portal-departing'] });
      },
    ],
  ],
});

/** Abort the engine chunk on realm pages only (AT-15, AT-22: the engine-blocked arrival). */
const blockRealmEngine = (routeHandle, request) => {
  const name = basename(new URL(request.url()).pathname);
  const frame = safePath(request.frame()?.url() ?? '');
  if (facts?.engine.includes(name) && !/^\/(\?|#|$)/.test(frame)) {
    routeHandle.abort();
    return true;
  }
  return false;
};
/** Wait until the handoff image is decoded and on screen. WebKit decodes its data URL off the
 *  main thread despite decoding="sync", so its first frame after load showed the bare void. */
const handoffPainted = (page) =>
  page.evaluate(async () => {
    await document.querySelector('[data-world-handoff]')?.decode().catch(() => {});
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });

/** Init script: refuse WebGL2 on the realm pages, so their engine can never paint. */
const denyRealmWebGL = () => {
  if (location.pathname === '/') return;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    return type === 'webgl2' ? null : getContext.call(this, type, ...rest);
  };
};
const ENGINE_BLOCK_ERRORS = [/Failed to load resource/i, /dynamically imported module/i, /error loading dynamically/i, /importing a module script failed/i, /ERR_FAILED/];

async function depart(test, path, contextOptions = {}) {
  const opened = await openLive(test, path, flightContext(test, contextOptions));
  await opened.page.evaluate(() => document.querySelector('a[data-realm-link="writing"]').click());
  return opened;
}

/** The hold run of AT-15/AT-22: depart, wait for data-portal-held, return the probe and a reference shot. */
async function holdRun(test, contextOptions) {
  // read: WebKit screenshots a canvas whose drawing buffer is not preserved as black once the
  // engine stops drawing, and a held flight stops; the reference was black there (mean 205).
  const { page } = await openLive(test, '/?gl=force,t0,hold,read#realms', contextOptions);
  await page.evaluate(() => document.querySelector('a[data-realm-link="writing"]').click());
  await until(page, () => document.querySelector('[data-world]')?.hasAttribute('data-portal-held'), null, 15_000, 'data-portal-held');
  const snapshot = await requireProbe(page, test);
  const rect = snapshot.handoff?.rect;
  const reference = rect ? await shot(page, { x: rect[0], y: rect[1], width: rect[2], height: rect[3] }) : null;
  return { page, snapshot, reference };
}

function axeRun(page, axePath) {
  return page.addScriptTag({ path: axePath }).then(() =>
    page.evaluate(async () => {
      const report = await window.axe.run(document);
      return report.violations
        .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
        .map((violation) => `${violation.id} (${violation.nodes.length}: ${violation.nodes.slice(0, 2).map((node) => node.target.join(' ')).join(', ')})`);
    })
  );
}

async function openSearch(page, { via = 'keys', mac = false } = {}) {
  if (via === 'button') await page.evaluate(() => document.querySelector('[data-search-open]')?.click());
  else await page.keyboard.press(`${mac ? 'Meta' : modKey}+k`);
  await until(page, () => Boolean(document.querySelector('dialog[open]')), null, 5_000, 'the Search dialog to open');
}

const searchState = (page) =>
  page.evaluate(() => {
    const dialog = document.querySelector('dialog[open]');
    const input = dialog?.querySelector('[role="combobox"]');
    const listbox = input ? document.getElementById(input.getAttribute('aria-controls') ?? '') : null;
    const options = dialog ? [...dialog.querySelectorAll('[role="option"]')] : [];
    const selected = options.filter((option) => option.getAttribute('aria-selected') === 'true');
    const live = dialog?.querySelector('[aria-live="polite"]');
    return {
      open: Boolean(dialog),
      modal: Boolean(dialog?.matches(':modal')),
      focusIsInput: Boolean(input && document.activeElement === input),
      expanded: input?.getAttribute('aria-expanded') ?? null,
      listbox: listbox?.getAttribute('role') ?? null,
      options: options.length,
      selected: selected.length,
      selectedText: selected[0]?.textContent?.trim() ?? '',
      selectedIndex: options.indexOf(selected[0]),
      firstText: options[0]?.textContent?.trim() ?? '',
      count: live?.textContent?.trim() ?? null,
      label: dialog?.getAttribute('aria-label') ?? null,
    };
  });

const scrollToEnd = (page, step = 600) =>
  page.evaluate(async (delta) => {
    for (let i = 0; i < 400; i += 1) {
      const before = scrollY;
      scrollBy({ top: delta, behavior: 'instant' });
      await new Promise((done) => setTimeout(done, 120));
      if (Math.abs(scrollY - before) < 1) break;
    }
    return scrollY;
  }, step);

/** Find a sentence in an article's text and return the rects of its first character and of its first line. */
const sentenceRects = (page, sentence) =>
  page.evaluate((text) => {
    const article = document.querySelector('article') ?? document.body;
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    const chars = [];
    let flat = '';
    let lastSpace = true;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('script,style,svg,pre,figcaption,nav')) continue;
      const data = node.data;
      for (let i = 0; i < data.length; i += 1) {
        const isSpace = /\s/.test(data[i]);
        if (isSpace && lastSpace) continue;
        flat += isSpace ? ' ' : data[i];
        chars.push([node, i]);
        lastSpace = isSpace;
      }
    }
    const at = flat.indexOf(text);
    if (at < 0) return null;
    const range = document.createRange();
    const [startNode, startOffset] = chars[at];
    range.setStart(startNode, startOffset);
    range.setEnd(startNode, startOffset + 1);
    const first = range.getBoundingClientRect();
    const [endNode, endOffset] = chars[at + text.length - 1];
    const whole = document.createRange();
    whole.setStart(startNode, startOffset);
    whole.setEnd(endNode, endOffset + 1);
    const lines = [...whole.getClientRects()].filter((rect) => rect.width > 0);
    const last = lines[lines.length - 1];
    return {
      first: { x: first.left, y: first.top, width: first.width, height: first.height },
      line: lines[0] ? { x: lines[0].left, y: lines[0].top, width: lines[0].width, height: lines[0].height } : null,
      bottom: last ? last.bottom : first.bottom,
    };
  }, sentence);

// --- Acceptance tests ------------------------------------------------------------------------

const node = (id, feature, name, run) => ({ id, feature, name, node: true, engines: C, variants: ['node'], run });

/** Child scripts run in their own process group, so a timeout or a signal also stops any browser they start. */
const children = new Set();

function killGroup(child, signal = 'SIGKILL') {
  try {
    process.kill(-child.pid, signal);
  } catch {
    // Already gone.
  }
}

// SIGINT first: Lighthouse closes the Chrome it launched (in a group of its own) only on SIGINT.
function stopGroup(child) {
  killGroup(child, 'SIGINT');
  setTimeout(() => killGroup(child), 5000).unref();
}

function runNode(args, { timeout = 600_000 } = {}) {
  return new Promise((done) => {
    const child = spawn(process.execPath, args, { cwd: root, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    children.add(child);
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    const timer = setTimeout(() => {
      output += `\n(killed after ${timeout / 1000} s)`;
      stopGroup(child);
    }, timeout);
    child.on('error', (error) => (output += `\n${error.message}`));
    child.on('close', (status) => {
      clearTimeout(timer);
      killGroup(child);
      children.delete(child);
      done({ status, output });
    });
  });
}

/** Run a sibling verify script; PASS on exit 0. */
async function runScript(test, script, args = [], { expectOut, timeout } = {}) {
  const file = resolve(root, script);
  if (!existsSync(file)) {
    test.check(false, `${script} exists`, 'missing (not built yet)');
    return null;
  }
  const { status, output } = await runNode([file, ...args], { timeout });
  const last = output.trim().split('\n').slice(-1)[0] ?? '';
  test.check(status === 0, `${script} ${args.join(' ')}`.trim(), `exit ${status}; ${last.slice(0, 200)}`);
  if (expectOut) test.check(expectOut.test(output), `${script} prints ${expectOut}`, last.slice(0, 120));
  return { status, output };
}

const ATS = [
  {
    id: 'AT-0',
    feature: 'F17',
    name: 'WebGL2 is creatable with ?gl=force',
    engines: CWF,
    async run(t) {
      const { page } = await t.open('/?gl=force', {}, { waitUntil: 'domcontentloaded' });
      const result = await page.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return { ok: false };
        const debug = gl.getParameter(gl.RENDERER);
        const ext = String(debug).startsWith('WebKit') ? gl.getExtension('WEBGL_debug_renderer_info') : null;
        return { ok: true, renderer: String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : debug) };
      });
      glAvailable = result.ok;
      renderer = result.renderer ?? '';
      t.check(result.ok, 'getContext("webgl2") on a fresh canvas', result.ok ? `renderer "${renderer}"` : 'null');
    },
  },
  {
    id: 'AT-1',
    feature: 'regression',
    name: 'check:portal stays green',
    engines: C,
    async run(t) {
      if (options.base) return t.check(false, 'check:portal needs dist/', 'not runnable with --base');
      const result = await runScript(t, 'scripts/check-portal.mjs');
      const summary = result?.output.match(/check-portal: (\d+) passed, (\d+) failed, (\d+) skipped/);
      if (summary) t.note(`${summary[1]} passed, ${summary[2]} failed, ${summary[3]} skipped`);
      t.check(Boolean(summary) && summary[2] === '0', 'no check:portal FAIL');
    },
  },
  {
    id: 'AT-2',
    feature: 'rest positions',
    name: 'the page rests only at the gateway or the hub',
    engines: CWF,
    variants: ['desktop', 'phone'],
    async run(t) {
      for (const path of ['/', '/?gl=force,t0']) {
        const { page } = await t.open(path);
        const live = path.includes('force');
        if (live) await waitLive(page);
        else await sleep(2500);
        const size = page.viewportSize();
        await page.mouse.move(size.width / 2, size.height / 2);
        const hub = await page.evaluate(() => Math.round(document.querySelector('#realms').getBoundingClientRect().top + scrollY));
        const max = () => page.evaluate(() => Math.round(document.documentElement.scrollHeight - innerHeight));
        const restAfter = async (from, input) => {
          await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), from);
          await sleep(400);
          await input();
          await sleep(1500);
          const y = await page.evaluate(() => Math.round(scrollY));
          let phase = null;
          if (live && y <= hub + 1) {
            await page
              .waitForFunction(() => document.querySelector('[data-world]')?.dataset.portalPhase !== 'crossing', null, { timeout: 30_000, polling: 100 })
              .catch(() => {});
            phase = (await world(page)).portalPhase;
          }
          return { y, phase };
        };
        // Mobile WebKit has no wheel; there a scripted scroll stands in and the snap still decides the rest.
        const wheel = (dy) => async () => {
          try {
            await page.mouse.wheel(0, dy);
          } catch (error) {
            if (!/not supported/i.test(String(error?.message))) throw error;
            await page.evaluate((delta) => scrollBy({ top: delta, behavior: 'instant' }), dy);
          }
        };
        const key = (name) => () => page.keyboard.press(name);
        const above = [
          ['wheel 60', 0, wheel(60)],
          ['wheel 300', 0, wheel(300)],
          ['wheel 900', 0, wheel(900)],
          ['PageDown', 0, key('PageDown')],
          ['wheel -300 from the hub', hub, wheel(-300)],
        ];
        const rests = [];
        for (const [label, from, input] of above) {
          const { y, phase } = await restAfter(from, input);
          rests.push(`${label}->${y}${phase ? `(${phase})` : ''}`);
          // Above the hub the page rests only at the gateway or the hub; past it, scrolling is free.
          t.check((y <= 1 || Math.abs(y - hub) <= 1 || y > hub + 1) && phase !== 'crossing', `${path} ${label} rests at the gateway, the hub or below it`, `scrollY ${y}, hub ${hub}${phase ? `, phase ${phase}` : ''}`);
        }
        const below = await restAfter(hub, wheel(300));
        t.check(below.y > hub + 100, `${path} wheel 300 from the hub scrolls freely`, `scrollY ${below.y}, hub ${hub}`);
        const end = await restAfter(hub, key('End'));
        const bottom = await max();
        t.check(Math.abs(end.y - bottom) <= 1, `${path} End from the hub reaches the footer`, `scrollY ${end.y} of ${bottom}`);
        t.note(`${path}: ${rests.join(', ')}`);
      }
    },
  },
  {
    id: 'AT-3',
    feature: 'console',
    name: 'console sweep (H3), both themes',
    engines: CWF,
    async run(t) {
      for (const theme of ['light', 'dark']) await sweep(t, theme);
    },
  },
  {
    id: 'AT-4',
    feature: 'F13, engine scope',
    name: 'posts and reading pages: 0 WebGL contexts, 0 engine requests',
    engines: CWF,
    async run(t) {
      const posts = engine === 'chromium'
        ? facts.posts.map((post) => post.href)
        : [PERCY, TOP30, CDN, ALIGNMENT, SERIES_POST];
      const pages = [];
      for (const path of posts) pages.push(path, `${path}?gl=force`);
      pages.push('/about/', '/contact/', '/tags/', '/series/', '/categories/', '/no-such-page/');
      const context = await t.context();
      const page = await context.newPage();
      const offenders = [];
      let requests = [];
      page.on('request', (request) => {
        const name = basename(new URL(request.url()).pathname);
        if (facts.portal.has(name)) requests.push(name);
      });
      for (const path of pages) {
        requests = [];
        await page.goto(t.url(path), { waitUntil: 'load' });
        await scrollToEnd(page, 900);
        await sleep(300);
        const { contexts } = await counters(page);
        if (contexts > 0 || requests.length > 0) offenders.push(`${path} contexts=${contexts} engine requests=${requests.join(',')}`);
      }
      t.check(offenders.length === 0, `${pages.length} pages`, offenders.length ? offenders.join('; ') : 'none with WebGL or engine chunks');
    },
  },
  {
    id: 'AT-5',
    feature: 'no JS',
    name: 'server-rendered pages without script',
    engines: CWF,
    async run(t) {
      const { page } = await t.open('/', { js: false });
      const home = await page.evaluate(() => {
        const shown = (element) => {
          if (!element) return false;
          const box = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        };
        const inscription = document.querySelector('.realm-inscription')?.getBoundingClientRect();
        return {
          poster: shown(document.querySelector('[data-world-poster]')),
          h1: document.querySelectorAll('h1').length,
          realms: document.querySelectorAll('a[data-realm-link]').length,
          lineHref: document.querySelector('.realm-line a')?.getAttribute('href') ?? null,
          inscription: inscription ? [Math.round(inscription.width), Math.round(inscription.height)] : null,
          still: shown(document.querySelector('[data-portal-still]')),
          pass: shown(document.querySelector('.gateway-pass')),
          search: shown(document.querySelector('[data-search-open]')),
          scroll: document.documentElement.scrollWidth <= innerWidth,
        };
      });
      t.check(home.poster && home.h1 === 1 && home.realms === 4, '/ poster, one H1, 4 realm links', JSON.stringify({ poster: home.poster, h1: home.h1, realms: home.realms }));
      deferredCheck(t, 'F9', /^\/posts\/[a-z0-9-]+\/#:~:text=/.test(home.lineHref ?? ''), '/ .realm-line a href', String(home.lineHref));
      deferredCheck(t, 'F10', Boolean(home.inscription) && home.inscription[0] >= 100 && home.inscription[1] >= 30, '/ .realm-inscription >= 100x30', String(home.inscription));
      t.check(!home.still && !home.pass && !home.search, '/ Still image, .gateway-pass, [data-search-open] not visible', `still ${home.still}, pass ${home.pass}, search ${home.search}`);
      t.check(home.scroll, '/ no horizontal scroll');
      await page.goto(t.url('/writing/'));
      const writing = await page.evaluate(() => {
        const poster = document.querySelector('[data-world-poster]');
        const box = poster?.getBoundingClientRect();
        const handoff = document.querySelector('[data-world-handoff]');
        return {
          poster: Boolean(box && box.width > 0 && box.height > 0 && getComputedStyle(poster).visibility !== 'hidden'),
          plates: document.querySelectorAll('a[data-plate]').length,
          handoffHidden: !handoff || handoff.hidden || getComputedStyle(handoff).display === 'none',
          scroll: document.documentElement.scrollWidth <= innerWidth,
        };
      });
      t.check(writing.poster && writing.plates === 21 && writing.handoffHidden && writing.scroll, '/writing/ poster, 21 a[data-plate], handoff hidden, no h-scroll', JSON.stringify(writing));
      await page.goto(t.url('/projects/'));
      const projects = await page.evaluate(() => ({
        // Derive joined on 2 Jan 2027 at the owner's request, so five projects.
        projects: ['derive', 'gatechange', 'object-edge', 'swfactory', 'proofworks'].filter((id) => document.getElementById(id)).length,
        proof: Boolean(document.querySelector('.project-proof')),
        scroll: document.documentElement.scrollWidth <= innerWidth,
      }));
      t.check(projects.projects === 5 && projects.scroll, '/projects/ 5 projects, no h-scroll', JSON.stringify(projects));
      deferredCheck(t, 'F10', projects.proof, '/projects/ .project-proof', JSON.stringify(projects));
      for (const path of ['/about/', '/no-such-page/']) {
        await page.goto(t.url(path));
        const scroll = await noHorizontalScroll(page);
        t.check(scroll.scrollWidth <= scroll.innerWidth, `${path} no horizontal scroll`, `${scroll.scrollWidth}/${scroll.innerWidth}`);
      }
    },
  },
  {
    id: 'AT-6',
    feature: 'reduced motion',
    name: 'still frames, native navigation, short transitions',
    engines: CWF,
    async run(t) {
      const recordAnimations = () => {
        addEventListener('pagereveal', (event) => {
          const collect = () => {
            const longest = Math.max(0, ...document.getAnimations().map((animation) => Number(animation.effect?.getTiming().duration) || 0));
            const seen = JSON.parse(sessionStorage.getItem('h:anim') || '[]');
            seen.push([location.pathname, longest]);
            sessionStorage.setItem('h:anim', JSON.stringify(seen));
          };
          if (event.viewTransition) event.viewTransition.ready.then(collect, collect);
          else collect();
        });
      };
      // Reduced motion draws the scene as still frames (DESIGN.md 4.7): the camera holds the
      // gateway pose through the first half of the crossing and cuts to the hub after it.
      const { page } = await t.open('/?gl=force', flightContext(t, { reducedMotion: 'reduce', init: [[recordAnimations]] }));
      await waitLive(page);
      await settle(page, 0, 'reduced gateway');
      const span = await page.evaluate(() => {
        const top = document.querySelector('[data-world]').getBoundingClientRect().top + scrollY;
        return document.querySelector('#realms').getBoundingClientRect().top + scrollY - top;
      });
      const pose = async (y) => {
        const from = await mark(page);
        await page.evaluate((to) => scrollTo(0, to), y);
        await sleep(400);
        await settle(page, from, `reduced at ${y}`).catch(() => {});
        const snapshot = await requireProbe(page, t);
        return { camera: snapshot.camera?.join(), phase: snapshot.phase, still: snapshot.still };
      };
      const start = await pose(0);
      const early = await pose(Math.round(span * 0.4));
      const late = await pose(Math.round(span * 0.8));
      t.check(start.still === true && start.phase === 'outside' && early.camera === start.camera && early.phase === 'outside', 'reduced motion: live, the gateway pose holds through 40% of the crossing', JSON.stringify({ start, early }));
      t.check(late.camera !== start.camera && late.phase === 'hub', 'reduced motion: a cut to the hub pose after the midpoint', JSON.stringify(late));
      await page.evaluate(() => scrollTo(0, 0));
      await page.evaluate(() => document.querySelector('[data-portal-enter]')?.click());
      await sleep(500);
      const [record] = await Promise.all([
        clickRecorded(page, 'a[data-realm-link="writing"]'),
        page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 }).catch(() => {}),
      ]);
      await page.waitForLoadState('load');
      const departing = await page.evaluate(() => sessionStorage.getItem('h:departing'));
      t.check(record.defaultPrevented === false && !departing && new URL(page.url()).pathname === '/writing/', 'Writing click is native', `defaultPrevented ${record.defaultPrevented}, departing ${departing}, at ${safePath(page.url())}`);
      if (engine !== 'firefox') {
        await sleep(400);
        const animations = await page.evaluate(() => JSON.parse(sessionStorage.getItem('h:anim') || '[]'));
        const longest = Math.max(0, ...animations.map(([, ms]) => ms));
        t.check(longest <= 150, 'no navigation animation longer than 150 ms', JSON.stringify(animations));
      }
      const second = await t.open('/writing/?gl=force', { reducedMotion: 'reduce' });
      await waitLive(second.page);
      await second.page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await sleep(600);
      const realm = await requireProbe(second.page, t);
      t.check(realm.still === true && realm.state === 'live' && realm.descent === 0, '/writing/?gl=force: live still frames, no scroll descent', JSON.stringify({ state: realm.state, still: realm.still, descent: realm.descent }));
      await openSearch(second.page);
      const animations = await second.page.evaluate(() => document.querySelector('dialog[open]').getAnimations({ subtree: true }).length);
      t.check(animations === 0, 'Search opens with no animations', `${animations} animations`);
    },
  },
  {
    id: 'AT-7',
    feature: 'keyboard',
    name: 'keyboard path through the gateway and the hub',
    engines: CWF,
    async run(t) {
      const { page } = await t.open('/?gl=force,t0', flightContext(t));
      await waitLive(page);
      await settle(page, 0, 'gateway');
      const focused = () =>
        page.evaluate(() => {
          const element = document.activeElement;
          const box = element?.getBoundingClientRect();
          return {
            tag: element?.tagName ?? '',
            cls: element?.getAttribute('class') ?? '',
            realm: element?.dataset?.realmLink ?? null,
            line: Boolean(element?.closest('.realm-line')),
            inscription: Boolean(element?.closest('.realm-inscription')),
            enter: element?.hasAttribute?.('data-portal-enter') ?? false,
            id: element?.id ?? '',
            width: box ? Math.round(box.width) : 0,
            height: box ? Math.round(box.height) : 0,
          };
        });
      await page.keyboard.press(tabKey);
      const skip = await focused();
      t.check(/skip-link/.test(skip.cls), 'first Tab is the skip link', skip.cls);
      await page.keyboard.press('Enter');
      let enter = null;
      for (let i = 0; i < 4 && !enter?.enter; i += 1) {
        await page.keyboard.press(tabKey);
        enter = await focused();
      }
      t.check(Boolean(enter?.enter), 'Tab reaches Enter');
      const from = await mark(page);
      await page.keyboard.press('Enter');
      await until(page, () => document.activeElement?.id === 'realms-heading', null, 10_000, 'focus on #realms-heading');
      await settle(page, from, 'hub');
      const order = [];
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press(tabKey);
        await sleep(150);
        order.push(await focused());
      }
      const labels = order.map((item) => item.realm ?? (item.line ? 'line' : item.inscription ? 'inscription' : `${item.tag}.${item.cls}`));
      // The line (F9) and the inscription (F10) are stops only when those features are built.
      const expectedOrder = ['writing', !DEFERRED_FEATURES.has('F9') && 'line', 'projects', 'about', !DEFERRED_FEATURES.has('F10') && 'inscription', 'contact'].filter(Boolean);
      t.check(labels.slice(0, expectedOrder.length).join() === expectedOrder.join(), 'hub focus order', labels.join(' → '));
      const inscription = order.find((item) => item.inscription);
      deferredCheck(t, 'F10', Boolean(inscription) && inscription.width > 100, 'inscription link > 100 wide while focused', String(inscription?.width));
      const zero = order.filter((item) => item.width === 0 || item.height === 0);
      t.check(zero.length === 0, 'no focused element has a zero-size box', zero.map((item) => item.realm ?? item.cls).join(', '));
      await page.evaluate(() => document.querySelector('a[data-realm-link="writing"]').focus());
      await page.keyboard.press('Enter');
      await page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 }).catch(() => {});
      const departing = await page.evaluate(() => sessionStorage.getItem('h:departing'));
      t.check(departing === 'writing' && new URL(page.url()).pathname === '/writing/', 'Enter on Writing departs then reaches /writing/', `departing ${departing}, at ${safePath(page.url())}`);
      await page.waitForLoadState('load');
      await page.keyboard.press(`${modKey}+k`);
      await sleep(800);
      const search = await searchState(page);
      t.check(search.open && search.focusIsInput, `${modKey}+K focuses the Search input`, JSON.stringify({ open: search.open, input: search.focusIsInput }));
    },
  },
  {
    id: 'AT-8',
    feature: 'forced colours',
    name: 'forced colours keep the poster and the lists',
    engines: C,
    async run(t) {
      const { page } = await t.open('/?gl=force', { forcedColors: 'active' });
      await sleep(3500);
      const data = await world(page);
      const { contexts } = await counters(page);
      t.check(data?.portalState === 'static' && data?.portalReason === 'forced-colors' && contexts === 0, '/ static, forced-colors, 0 contexts', `${data?.portalState} ${data?.portalReason} contexts ${contexts}`);
      await page.goto(t.url('/writing/?gl=force'));
      await sleep(2500);
      const realm = await page.evaluate(() => ({
        display: document.querySelector('.realm-world') ? getComputedStyle(document.querySelector('.realm-world')).display : 'missing',
        rows: [...document.querySelectorAll('a[data-plate]')].filter((link) => link.getBoundingClientRect().width > 0 && link.getBoundingClientRect().height > 0).length,
      }));
      t.check(realm.display === 'none' && realm.rows === 21, '/writing/: .realm-world display none, 21 row links', JSON.stringify(realm));
      await page.goto(t.url('/no-such-page/'));
      const voidDisplay = await page.evaluate(() => (document.querySelector('.void') ? getComputedStyle(document.querySelector('.void')).display : 'missing'));
      deferredCheck(t, 'F14', voidDisplay === 'none', '404 .void display none', voidDisplay);
      await page.goto(t.url('/writing/'));
      await openSearch(page);
      await page.keyboard.press('ArrowDown');
      const outline = await activeOptionOutline(page);
      t.check(outline.style === 'solid' && outline.width >= 2, 'active option outline solid >= 2 px', JSON.stringify(outline));
    },
  },
  {
    id: 'AT-9',
    feature: '400% zoom',
    name: '320x256: no horizontal scroll, band, dialog fits',
    engines: CWF,
    async run(t) {
      await zoomChecks(t, 320, 256);
      const { page } = await t.open('/writing/', { width: 320, height: 256 });
      const band = await page.evaluate(() => {
        const element = document.querySelector('.realm-world');
        if (!element) return null;
        const box = element.getBoundingClientRect();
        const rows = [...document.querySelectorAll('a[data-plate]')].map((link) => link.getBoundingClientRect());
        return {
          position: getComputedStyle(element).position,
          height: box.height,
          rows: rows.length,
          outside: rows.filter((rect) => rect.left < 0 || rect.right > 320).length,
        };
      });
      t.check(Boolean(band) && band.position !== 'fixed' && Math.abs(band.height - 133) <= 1 && band.rows === 21 && band.outside === 0, '/writing/ band in flow, 133 px, rows inside x 0-320', JSON.stringify(band));
      await openSearch(page);
      const dialog = await page.evaluate(() => {
        const element = document.querySelector('dialog[open]');
        const box = element.getBoundingClientRect();
        const list = element.querySelector('[role="listbox"]');
        const style = list ? getComputedStyle(list) : null;
        return {
          inside: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
          scrolls: Boolean(list && list.scrollHeight > list.clientHeight && /auto|scroll/.test(style.overflowY)),
        };
      });
      t.check(dialog.inside && dialog.scrolls, 'Search dialog inside the viewport, its listbox scrolls', JSON.stringify(dialog));
    },
  },
  {
    id: 'AT-10',
    feature: '320 px',
    name: '320x568 and 320x640, both themes',
    engines: CWF,
    async run(t) {
      for (const theme of ['light', 'dark']) {
        for (const [width, height] of [[320, 568], [320, 640]]) await zoomChecks(t, width, height, theme);
        await h1ClearsRing(t, { theme, path: '/?gl=off' });
        await textSpacing(t, theme, ['/']);
      }
    },
  },
  {
    id: 'AT-11',
    feature: 'both themes',
    name: 'lip hue follows the theme; axe in both themes',
    engines: CWF,
    async run(t) {
      const { page } = await t.open('/?gl=force,t1', { theme: 'dark' });
      await waitLive(page);
      await settle(page, 0, 'dark');
      for (let toggle = 0; toggle <= 2; toggle += 1) {
        if (toggle > 0) {
          const from = await mark(page);
          await page.evaluate(() => document.querySelector('button[data-theme-toggle]').click());
          await settle(page, from, `toggle ${toggle}`);
        }
        const theme = await page.evaluate(() => document.documentElement.dataset.theme);
        const result = await lipHue(page);
        t.check(result.ok, `${theme} lip hue within 12° of --world-emissive`, result.text);
      }
      const axePath = resolveAxe();
      if (!axePath) {
        t.note('axe-core not resolvable: axe part not run');
        return;
      }
      for (const theme of ['light', 'dark']) {
        for (const path of ['/', '/writing/', '/projects/', '/about/', PERCY, '/no-such-page/']) {
          const opened = await t.open(path, { theme });
          await sleep(500);
          const violations = await axeRun(opened.page, axePath);
          t.check(violations.length === 0, `axe ${theme} ${path}`, violations.join('; ') || '0 serious or critical');
          await opened.context.close();
        }
      }
    },
  },
  {
    ...node('AT-12', 'copy honesty', 'banned strings, quotes, card sources, fade80e copy', null),
    async run(t) {
      const files = [...distFiles(['.html', '.txt', '.md', '.xml', '.json', '.js']), resolve(root, 'public', 'social', 'cards.json')].filter(existsSync);
      const banned = /TODO\(owner\)|workers\.dev|instaxiv|marginalia|isomorphism\.xyz/i;
      const hits = files.filter((file) => banned.test(readFileSync(file, 'utf8'))).map((file) => file.replace(`${root}/`, ''));
      t.check(hits.length === 0, `no banned strings in ${files.length} files`, hits.join(', '));
      const home = readFileSync(resolve(distDir, 'index.html'), 'utf8');
      const inner = (cls) => home.match(new RegExp(`<p class="${cls}"[^>]*>([\\s\\S]*?)</p>`))?.[1] ?? null;
      const intros = [...home.matchAll(/<p class="realm-intro"[^>]*>([\s\S]*?)<\/p>/g)].map((match) => match[1]);
      t.check(inner('gateway-kicker') === FADE80E_COPY.kicker, 'kicker unchanged since fade80e', String(inner('gateway-kicker')));
      t.check(inner('gateway-lede') === FADE80E_COPY.lede, 'lede unchanged since fade80e', String(inner('gateway-lede')));
      t.check(inner('gateway-motto') === FADE80E_COPY.motto, 'motto unchanged since fade80e', String(inner('gateway-motto')));
      t.check(intros.join('|') === FADE80E_COPY.intros.join('|'), 'plaque intros unchanged since fade80e', intros.join(' | '));
      await runScript(t, 'scripts/verify-lines.mjs');
      const cardsFile = resolve(root, 'public', 'social', 'cards.json');
      if (DEFERRED_FEATURES.has('F12')) deferredCheck(t, 'F12', false, 'public/social/cards.json card sources');
      else if (!existsSync(cardsFile)) t.check(false, 'public/social/cards.json exists', 'missing (VOICE F12)');
      else {
        const cards = JSON.parse(readFileSync(cardsFile, 'utf8'));
        const strings = (Array.isArray(cards) ? cards : cards.cards ?? []).flatMap((card) => card.strings ?? []);
        const unsourced = strings.filter((entry) => !entry.source);
        t.check(strings.length > 0 && unsourced.length === 0, 'every card string has a source', `${strings.length} strings, ${unsourced.length} without a source`);
      }
    },
  },
  node('AT-13', 'budgets', 'verify:launch-gates against §11', async (t) => {
    await runScript(t, 'scripts/verify-launch-gates.mjs', [], { expectOut: /Launch gate verification passed/ });
  }),
  {
    id: 'AT-14',
    feature: 'F1',
    name: 'departure: held click, flight, then navigation',
    engines: CWF,
    variants: ['desktop', 'phone'],
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t0,hold#realms', { theme: 'light' });
      const record = await clickRecorded(page, 'a[data-realm-link="writing"]');
      t.check(record.defaultPrevented === true && record.departing === 'writing', 'A: click held in its own task', JSON.stringify({ defaultPrevented: record.defaultPrevented, departing: record.departing }));
      t.check(record.opacities?.length === 4 && record.opacities.every((value) => value === 0), 'A: next frame all four .realm at opacity 0', JSON.stringify(record.opacities));
      await until(page, () => document.querySelector('[data-world]')?.hasAttribute('data-portal-held'), null, 15_000, 'data-portal-held');
      const snapshot = await requireProbe(page, t);
      const trace = snapshot.trace ?? [];
      const below = trace.filter((value) => value < 1);
      const increasing = below.every((value, index) => index === 0 || value > below[index - 1]);
      t.check(below.length >= 2 && increasing, 'A: trace has >= 2 strictly increasing values < 1', JSON.stringify(trace.slice(0, 12)));
      t.check(snapshot.flightMs >= 420 && snapshot.flightMs <= 420 + snapshot.maxFrameMs + 1, 'A: 420 <= flightMs <= 420 + maxFrameMs + 1', `flightMs ${snapshot.flightMs}, maxFrameMs ${snapshot.maxFrameMs}`);
      t.check(new URL(page.url()).pathname === '/', 'A: stays on /', safePath(page.url()));

      let flightAt = null;
      let request = null;
      const context = await t.context({ theme: 'light' });
      await context.exposeBinding('__flightSet', (_source, at) => {
        flightAt ??= at;
      });
      await context.addInitScript(() => {
        if (location.protocol === 'about:') return;
        new MutationObserver(() => {
          if (document.querySelector('[data-world]')?.dataset.portalFlight) window.__flightSet(Date.now());
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-portal-flight'] });
      });
      const second = await context.newPage();
      second.on('request', (candidate) => {
        if (!request && candidate.isNavigationRequest() && new URL(candidate.url()).pathname === '/writing/') request = { at: Date.now(), url: candidate.url() };
      });
      await second.goto(t.url('/?gl=force,t0#realms'));
      await waitLive(second);
      await settle(second, 0, 'B');
      await second.evaluate(() => document.querySelector('a[data-realm-link="writing"]').click());
      await second.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 }).catch(() => {});
      const gl = request ? new URL(request.url).searchParams.getAll('gl').join(',') : null;
      t.check(flightAt !== null && request !== null && flightAt <= request.at, 'B: data-portal-flight set before the /writing/ request', `flight ${flightAt ?? 'never'}, request ${request?.at ?? 'never'}`);
      t.check(gl === 'force,t0', 'B: the realm URL carries the same gl', String(gl));
    },
  },
  {
    id: 'AT-15',
    feature: 'F1',
    name: 'handoff frame on the engine-blocked arrival',
    engines: CWF,
    async run(t) {
      for (const theme of ['light', 'dark']) {
        const held = await holdRun(t, { theme });
        const handoff = held.snapshot.handoff;
        t.check(handoff?.stored === true && handoff?.mode === 'column', `${theme} 1: handoff stored, column`, JSON.stringify(handoff));
        if (!handoff?.rect) continue;
        // WebKit serves the engine chunk to /writing/ from its memory cache, with no request for the
        // route to block, so there the engine also loses WebGL2 on /writing/: either way it never
        // paints a first frame, which is the case this test is about.
        const init = engine === 'webkit' ? [[denyRealmWebGL]] : [];
        const { page } = await depart(t, '/?gl=force,t0#realms', { theme, route: blockRealmEngine, expect: ENGINE_BLOCK_ERRORS, init });
        await page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 });
        await page.waitForLoadState('load');
        const image = await boxOf(page, '[data-world-handoff]');
        const rect = handoff.rect;
        const close = image && [image.x - rect[0], image.y - rect[1], image.width - rect[2], image.height - rect[3]].every((delta) => Math.abs(delta) <= 1);
        t.check(visible(image) && close, `${theme} 2: handoff image visible at the reference rect ± 1`, `image ${JSON.stringify(image)} vs ${JSON.stringify(rect)}`);
        await handoffPainted(page);
        const arrival = await shot(page, { x: rect[0], y: rect[1], width: rect[2], height: rect[3] });
        const blocked = await page.evaluate(() => document.querySelector('[data-world]')?.dataset.portalState);
        t.check(blocked !== 'live', `${theme} 2: the realm engine is blocked (state not live)`, `state ${blocked}`);
        const diff = compare(held.reference, arrival);
        t.check(diff.mean <= 4 && diff.p95 <= 16, `${theme} 2: arrival vs reference mean <= 4, p95 <= 16`, `mean ${diff.mean.toFixed(2)}, p95 ${diff.p95}`);
        await page.reload({ waitUntil: 'load' });
        const after = await page.evaluate(() => {
          const element = document.querySelector('[data-world-handoff]');
          return { hidden: !element || element.hidden || getComputedStyle(element).display === 'none', stored: sessionStorage.getItem('portal:handoff') };
        });
        t.check(after.hidden && after.stored === null, `${theme} 2: after a reload the image is hidden and portal:handoff is null`, JSON.stringify({ hidden: after.hidden, stored: after.stored === null ? null : 'present' }));
      }
    },
  },
  {
    id: 'AT-16',
    feature: 'F1',
    name: 'the live engine takes over at the same pose',
    engines: CWF,
    async run(t) {
      const held = await holdRun(t, { theme: 'light' });
      const rect = held.snapshot.handoff?.rect;
      if (!rect) return t.check(false, 'hold run gives a handoff rect', JSON.stringify(held.snapshot.handoff));
      // read, as in holdRun: the settled realm view is screenshotted from the canvas.
      const { page } = await depart(t, '/?gl=force,t0,read#realms', { theme: 'light' });
      await page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 });
      await waitEvent(page, 'portal:firstframe', 0);
      await sleep(100);
      const hidden = await page.evaluate(() => {
        const element = document.querySelector('[data-world-handoff]');
        return !element || element.hidden || getComputedStyle(element).display === 'none';
      });
      t.check(hidden, 'after portal:firstframe the handoff image is hidden');
      await settle(page, 0, '/writing/');
      const live = await shot(page, { x: rect[0], y: rect[1], width: rect[2], height: rect[3] });
      const diff = compare(held.reference, live);
      t.check(diff.mean <= 3 && diff.p95 <= 16, 'live view rect vs reference mean <= 3, p95 <= 16', `mean ${diff.mean.toFixed(2)}, p95 ${diff.p95}`);
    },
  },
  {
    id: 'AT-17',
    feature: 'F1',
    name: 'view transition types on arrival',
    engines: CWF,
    async run(t) {
      const supported = await (async () => {
        const { page, context } = await t.open('/about/');
        // Cross-document transitions need the @view-transition rule. Firefox fires pagereveal
        // without one, so 'onpagereveal' alone skipped nothing there and every arrival failed.
        const result = await page.evaluate(() => 'CSSViewTransitionRule' in window);
        await context.close();
        return result;
      })();
      if (!supported) return { status: 'SKIP', evidence: "'CSSViewTransitionRule' in window is false: no cross-document view transitions" };
      const recordTypes = () => {
        addEventListener('pagereveal', (event) => {
          if (!event.viewTransition) return;
          event.viewTransition.ready.then(
            () => {
              const animations = document.getAnimations().map((animation) => ({
                pseudo: animation.effect?.pseudoElement ?? '',
                name: animation.animationName ?? '',
              }));
              const style = getComputedStyle(document.documentElement);
              sessionStorage.setItem(
                'h:vt',
                JSON.stringify({
                  path: location.pathname,
                  types: [...event.viewTransition.types],
                  animations,
                  iris: [style.getPropertyValue('--iris-x').trim(), style.getPropertyValue('--iris-y').trim()],
                  size: [innerWidth, innerHeight],
                })
              );
            },
            () => {}
          );
        });
      };
      const arrival = async (page) => {
        await page.waitForLoadState('load');
        await sleep(600);
        return page.evaluate(() => JSON.parse(sessionStorage.getItem('h:vt') || 'null'));
      };
      for (const id of ['writing', 'about']) {
        const { page } = await openLive(t, '/?gl=force,t0#realms', flightContext(t, { init: [[recordTypes]] }));
        await page.evaluate((realm) => document.querySelector(`a[data-realm-link="${realm}"]`).click(), id);
        await page.waitForURL((url) => url.pathname === `/${id}/`, { timeout: 10_000 }).catch(() => {});
        const seen = await arrival(page);
        const types = seen?.types ?? [];
        if (id === 'writing') {
          t.check(types.includes('flight') && !types.includes('portal'), '/writing/: types ⊇ {flight}, not portal', JSON.stringify(types));
          t.check(Boolean(seen?.animations.some((item) => item.pseudo === '::view-transition-group(realm-writing)')), '/writing/: realm-writing group animates', JSON.stringify(seen?.animations.map((item) => item.pseudo).filter((pseudo) => /realm|root/.test(pseudo)) ?? null));
        } else {
          const flight = await page.evaluate(() => sessionStorage.getItem('h:flight'));
          const spot = flight?.match(/@(-?[\d.]+),(-?[\d.]+)/);
          const iris = seen?.iris.map((value, axis) => (Number.parseFloat(value) / 100) * seen.size[axis]);
          const near = spot && iris && Math.abs(iris[0] - Number(spot[1])) <= 2 && Math.abs(iris[1] - Number(spot[2])) <= 2;
          t.check(types.includes('iris-at'), '/about/: type iris-at', JSON.stringify(types));
          t.check(Boolean(near), '/about/: --iris-x/--iris-y equal the hero spot ± 2 px', `flight ${flight}, iris ${JSON.stringify(seen?.iris)}`);
          t.check(Boolean(seen?.animations.some((item) => item.pseudo === '::view-transition-new(root)' && item.name === 'portal-iris-at')), '/about/: ::view-transition-new(root) runs portal-iris-at', JSON.stringify(seen?.animations.slice(0, 6)));
        }
      }
      const header = await t.open('/', { init: [[recordTypes]] });
      await header.page.evaluate(() => document.querySelector('header a[href="/writing/"]').click());
      await header.page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 });
      const ring = await arrival(header.page);
      t.check((ring?.types ?? []).includes('ring'), 'header Writing from the gateway: type ring', JSON.stringify(ring?.types));
      const latest = await t.open('/', { init: [[recordTypes]] });
      await latest.page.evaluate(() => document.querySelector('.gateway-latest a').click());
      await latest.page.waitForURL((url) => url.pathname.startsWith('/posts/'), { timeout: 10_000 });
      const portal = await arrival(latest.page);
      t.check((portal?.types ?? []).includes('portal'), '"Latest" from the gateway: type portal', JSON.stringify(portal?.types));
    },
  },
  {
    id: 'AT-18',
    feature: 'F1',
    name: 'Esc cancels the flight',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t0#realms');
      const from = await mark(page);
      await page.evaluate(
        () =>
          new Promise((done) => {
            const link = document.querySelector('a[data-realm-link="writing"]');
            link.click();
            let frames = 0;
            const tick = () => {
              frames += 1;
              if (frames === 2) {
                link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
                done();
              } else requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          })
      );
      await sleep(2000);
      const snapshot = await requireProbe(page, t);
      const state = await page.evaluate(() => ({
        path: location.pathname,
        departing: document.querySelector('[data-world]').hasAttribute('data-portal-departing'),
        phase: document.querySelector('[data-world]')?.dataset.portalPhase,
        opacities: [...document.querySelectorAll('.realm')].map((element) => Number(getComputedStyle(element).opacity)),
      }));
      t.check(state.path === '/' && snapshot.departP === 0 && state.phase === 'hub' && !state.departing && state.opacities.every((value) => value === 1), 'after 2 s: on /, departP 0, hub, plaques back', JSON.stringify({ ...state, departP: snapshot.departP }));
      await settle(page, from, 'after Esc');
    },
  },
  {
    id: 'AT-19',
    feature: 'F1',
    name: 'Back flies out, frame-paced',
    engines: CWF,
    async run(t) {
      const traceOk = (trace) => {
        const inner = trace.filter((value) => value > 0 && value < 1);
        return trace[0] === 1 && trace.every((value, index) => index === 0 || value <= trace[index - 1]) && trace[trace.length - 1] === 0 && inner.length >= 8;
      };
      const { page } = await depart(t, '/?gl=force,t0#realms');
      await page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 });
      await waitLive(page);
      await settle(page, 0, '/writing/');
      await page.goBack({ waitUntil: 'load' });
      await waitLive(page);
      await settle(page, 0, 'back on /');
      const back = await requireProbe(page, t);
      t.check(traceOk(back.trace ?? []), 'history.back(): trace from 1 down to 0 with >= 8 inner values', JSON.stringify(back.trace));
      const held = await holdRun(t, {});
      const from = await mark(held.page);
      await held.page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      await settle(held.page, from, 'synthetic pageshow');
      const shown = await requireProbe(held.page, t);
      t.check(traceOk(shown.trace ?? []), 'synthetic pageshow: the same return', JSON.stringify(shown.trace));
    },
  },
  {
    id: 'AT-20',
    feature: 'F1',
    name: '900 ms fallback when frames stop',
    engines: C,
    async run(t) {
      const stopFrames = () => {
        new MutationObserver(() => {
          const element = document.querySelector('[data-world]');
          if (element?.hasAttribute('data-portal-departing')) window.__h.rafOff = true;
          if (element?.dataset.portalFlight) sessionStorage.setItem('h:flight', element.dataset.portalFlight);
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-portal-departing', 'data-portal-flight'] });
      };
      const { page } = await openLive(t, '/?gl=force,t0#realms', { init: [[stopFrames]] });
      await page.evaluate(() => document.querySelector('a[data-realm-link="writing"]').click());
      const reached = await page.waitForURL((url) => url.pathname === '/writing/', { timeout: 5_000 }).then(() => true, () => false);
      const flight = reached ? await page.evaluate(() => sessionStorage.getItem('h:flight')) : 'n/a';
      t.check(reached && flight === null, 'reaches /writing/ within 5 s and data-portal-flight was never set', `reached ${reached}, flight ${flight}`);
    },
  },
  {
    id: 'AT-21',
    feature: 'F1',
    name: 'modified, auxiliary and static clicks stay native; a tap flies',
    engines: CWF,
    variants: ['desktop', 'phone'],
    phoneEngines: CW,
    async run(t) {
      if (t.phone) {
        const { page } = await openLive(t, '/?gl=force,t0,hold#realms');
        await page.tap('a[data-realm-link="writing"]');
        const departing = await page
          .waitForFunction(() => document.querySelector('[data-world]')?.dataset.portalDeparting, null, { timeout: 5_000, polling: 50 })
          .then(() => true, () => false);
        t.check(departing, 'P: tap on Writing starts the flight');
        return;
      }
      const { page } = await openLive(t, '/?gl=force,t0#realms');
      for (const modifier of ['ctrlKey', 'metaKey', 'shiftKey', 'auxclick']) {
        const record = await page.evaluate((kind) => {
          const link = document.querySelector('a[data-realm-link="writing"]');
          const worldElement = document.querySelector('[data-world]');
          const result = {};
          const type = kind === 'auxclick' ? 'auxclick' : 'click';
          addEventListener(
            type,
            (event) => {
              result.defaultPrevented = event.defaultPrevented;
              result.departing = worldElement.hasAttribute('data-portal-departing');
              event.preventDefault();
            },
            { once: true }
          );
          link.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: kind === 'auxclick' ? 1 : 0, [kind]: kind !== 'auxclick' }));
          return result;
        }, modifier);
        t.check(record.defaultPrevented === false && !record.departing, `${modifier} click stays native`, JSON.stringify(record));
      }
      // §10 names the static case for C only: without force, Chromium's software renderer is
      // refused; WebKit and Firefox may run the engine live here.
      if (engine !== 'chromium') return;
      const plain = await t.open('/#realms');
      await sleep(2500);
      const state = (await world(plain.page))?.portalState;
      await plain.page.evaluate(() => document.querySelector('a[data-realm-link="writing"]').click());
      const navigated = await plain.page.waitForURL((url) => url.pathname === '/writing/', { timeout: 5_000 }).then(() => true, () => false);
      t.check(state === 'static' && navigated, 'static engine: native navigation', `state ${state}, navigated ${navigated}`);
    },
  },
  {
    id: 'AT-22',
    feature: 'F1',
    name: 'band handoff on a phone',
    engines: CWF,
    variants: ['phone'],
    async run(t) {
      const held = await holdRun(t, {});
      const handoff = held.snapshot.handoff;
      t.check(handoff?.mode === 'band', 'handoff.mode band', JSON.stringify(handoff));
      if (!handoff?.rect) return;
      // As in AT-15: WebKit's memory cache serves the engine with no request to block.
      const init = engine === 'webkit' ? [[denyRealmWebGL]] : [];
      const { page } = await depart(t, '/?gl=force,t0#realms', { route: blockRealmEngine, expect: ENGINE_BLOCK_ERRORS, init });
      await page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 });
      await page.waitForLoadState('load');
      const band = await page.evaluate(() => {
        const element = document.querySelector('.realm-world');
        const box = element?.getBoundingClientRect();
        return element ? { position: getComputedStyle(element).position, top: box.top + scrollY, height: box.height, inner: innerHeight } : null;
      });
      const expected = band ? Math.min(0.52 * band.inner, 480) : 0;
      t.check(Boolean(band) && band.position !== 'fixed' && Math.abs(band.top - handoff.rect[1]) <= 1 && Math.abs(band.height - expected) <= 1, 'band in flow, top = rect[1] ± 1, height min(0.52·H, 480) ± 1', `${JSON.stringify(band)} vs rect ${JSON.stringify(handoff.rect)}`);
      const rect = handoff.rect;
      await handoffPainted(page);
      const arrival = await shot(page, { x: rect[0], y: rect[1], width: rect[2], height: rect[3] });
      const state = await page.evaluate(() => document.querySelector('[data-world]')?.dataset.portalState);
      t.check(state !== 'live', 'the realm engine is blocked (state not live)', `state ${state}`);
      const diff = compare(held.reference, arrival);
      t.check(diff.mean <= 4 && diff.p95 <= 16, 'band vs reference mean <= 4, p95 <= 16', `mean ${diff.mean.toFixed(2)}, p95 ${diff.p95}`);
    },
  },
  {
    id: 'AT-23',
    feature: 'F2',
    name: 'rows and plate data (dist and DOM)',
    engines: C,
    async run(t) {
      const writing = readFileSync(resolve(distDir, 'writing', 'index.html'), 'utf8');
      const home = readFileSync(resolve(distDir, 'index.html'), 'utf8');
      const plates = [...writing.matchAll(/<a\b[^>]*\bdata-plate="(\d+)"[^>]*\bhref="([^"]+)"|<a\b[^>]*\bhref="([^"]+)"[^>]*\bdata-plate="(\d+)"/g)].map((match) => ({
        index: Number(match[1] ?? match[4]),
        href: match[2] ?? match[3],
      }));
      const indices = plates.map((plate) => plate.index).sort((a, b) => a - b);
      t.check(indices.length === 21 && indices.every((value, index) => value === index), 'dist: 21 a[data-plate], 0 to 20', indices.join(','));
      t.check(plates.find((plate) => plate.index === 20)?.href === facts.posts[0].href, 'the newest post is plate 20', `${plates.find((plate) => plate.index === 20)?.href} vs ${facts.posts[0].href}`);
      for (const [label, html] of [['/', home], ['/writing/', writing]]) {
        const count = html.match(/data-realm-plates="(\d+)"/)?.[1];
        const codes = (html.match(/data-plate-data="([^"]*)"/)?.[1] ?? '').split(',').filter(Boolean).map(Number);
        t.check(count === '21' && codes.length === 21 && codes.filter((code) => code >= 4).length === 3, `${label}: data-realm-plates 21, 21 codes, 3 archived`, `plates ${count}, codes ${codes.join(',')}`);
      }
      const { page } = await t.open('/writing/');
      const dom = await page.evaluate(() => [...document.querySelectorAll('a[data-plate]')].map((link) => Number(link.dataset.plate)));
      t.check(new Set(dom).size === 21, 'DOM: 21 unique plate indices', dom.join(','));
    },
  },
  {
    id: 'AT-24',
    feature: 'F2',
    name: 'a row selects its plate',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/writing/?gl=force,t0');
      const column = await boxOf(page, '.realm-world');
      const before = await shot(page);
      const row = await boxOf(page, 'a[data-plate="20"]');
      let from = await mark(page);
      await page.mouse.move(row.x + Math.min(40, row.width / 2), row.y + row.height / 2);
      await settle(page, from, 'hover row 20');
      const hovered = await requireProbe(page, t);
      t.check(hovered.plateSel === 20 && hovered.plateAmt === 1, 'hover row 20: plateSel 20, plateAmt 1', `${hovered.plateSel}, ${hovered.plateAmt}`);
      const after = await shot(page);
      const region = { x: Math.round(column.x), y: Math.round(column.y), width: Math.round(column.width), height: Math.round(column.height) };
      const diff = compare(before, after, { threshold: 24, region });
      // §10: the mean is the column screenshot's. The hovered row is excluded with its own hover
      // footprint: a row that is a post card's title draws the card's rules across the card.
      const columnMean = compare(cropImage(before, region, 0), cropImage(after, region, 0), { threshold: 24 }).mean;
      const rowArea = await page.evaluate(() => {
        const link = document.querySelector('a[data-plate="20"]');
        const box = (link.closest('.post-card, li') ?? link).getBoundingClientRect();
        return { x: box.left, y: box.top, width: box.width, height: box.height };
      });
      const rowChanged = compare(cropImage(before, rowArea, 8), cropImage(after, rowArea, 8), { threshold: 24 }).changed;
      const share = diff.inside / Math.max(1, diff.changed - rowChanged);
      t.check(columnMean > 0.5 && share >= 0.97, 'column changes: column mean > 0.5, >= 97% of changed pixels inside the column (the hovered row excluded)', `column mean ${columnMean.toFixed(2)}, ${diff.inside}/${diff.changed - rowChanged} inside`);
      from = await mark(page);
      await page.mouse.move(5, 5);
      await page.evaluate(() => document.querySelector('a[data-plate="18"]').focus());
      await settle(page, from, 'focus row 18');
      const focusedRow = await requireProbe(page, t);
      t.check(focusedRow.plateSel === 18, 'focus row 18: plateSel 18', `plateSel ${focusedRow.plateSel}, plateAmt ${focusedRow.plateAmt}, active ${await page.evaluate(() => document.activeElement?.dataset?.plate ?? document.activeElement?.tagName)}`);
    },
  },
  {
    id: 'AT-25',
    feature: 'F2',
    name: 'a plate lights its row and opens it',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/writing/?gl=force,t0');
      const point = await page.evaluate(() => document.querySelector('[data-world]').portalProbe?.plateScreen?.(17) ?? null);
      if (!point) return t.check(false, 'plateScreen(17)', 'null or missing');
      await page.mouse.move(point.x - 20, point.y);
      await page.mouse.move(point.x, point.y, { steps: 4 });
      await until(page, () => document.querySelector('a[data-plate="17"][data-lit]'), null, 10_000, 'data-lit on row 17').catch(() => {});
      const lit = await page.evaluate(() => ({
        lit: [...document.querySelectorAll('[data-lit]')].map((element) => element.dataset.plate ?? element.tagName),
        caption: document.querySelector('[data-world-caption]')?.textContent?.trim() ?? '',
        row: document.querySelector('a[data-plate="17"]')?.textContent?.trim() ?? '',
        href: document.querySelector('a[data-plate="17"]')?.getAttribute('href') ?? '',
      }));
      t.check(lit.lit.join() === '17', 'only row 17 has data-lit', lit.lit.join(','));
      t.check(lit.caption === lit.row, 'caption equals the row text', `"${lit.caption}" vs "${lit.row}"`);
      await page.mouse.click(point.x, point.y);
      const went = await page.waitForURL((url) => url.pathname === lit.href, { timeout: 10_000 }).then(() => true, () => false);
      t.check(went, 'the click opens the row href', lit.href);
    },
  },
  {
    id: 'AT-26',
    feature: 'F2',
    name: 'scrolling the archive walks down the stack',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/writing/?gl=force,t0');
      const values = [(await requireProbe(page, t)).descent];
      const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      for (let step = 1; step <= 5; step += 1) {
        const from = await mark(page);
        await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), (max * step) / 5);
        await settle(page, from, `step ${step}`);
        values.push((await requireProbe(page, t)).descent);
      }
      const monotonic = values.every((value, index) => index === 0 || value >= values[index - 1]);
      t.check(monotonic && Math.abs(values[values.length - 1] - 0.44) <= 0.002, 'descent rises monotonically to 0.440 ± 0.002', values.map((value) => value?.toFixed?.(3)).join(' → '));
    },
  },
  {
    id: 'AT-27',
    feature: 'F2',
    name: 'read plates from local reading state',
    engines: CWF,
    async run(t) {
      const seed = (path) => {
        try {
          localStorage.setItem(`rowland.reading.v1:article:${path}`, JSON.stringify({ kind: 'read', source: 'manual', updatedAt: Date.now() }));
        } catch {
          // about:blank has no storage
        }
      };
      for (const theme of ['light', 'dark']) {
        const watch = (page) => {
          const seen = [];
          page.on('request', (request) => {
            if (new URL(request.url()).pathname === '/post-search.json') seen.push(request.url());
          });
          return seen;
        };
        const a = await t.context({ theme });
        const pageA = await a.newPage();
        const requestsA = watch(pageA);
        await pageA.goto(t.url('/?gl=force,t1#realms'));
        await waitLive(pageA);
        await settle(pageA, 0, 'A');
        const probeA = await requireProbe(pageA, t);
        t.check(requestsA.length === 0 && (probeA.read ?? []).length === 0, `${theme} A: no /post-search.json, read empty`, `${requestsA.length} requests, read ${JSON.stringify(probeA.read)}`);
        const region = await stackRegion(pageA);
        await css(pageA, HIDE_PLAQUES);
        const shotA = await shot(pageA, region);
        const b = await t.context({ theme, init: [[seed, ALIGNMENT]] });
        const pageB = await b.newPage();
        const requestsB = watch(pageB);
        await pageB.goto(t.url('/?gl=force,t1#realms'));
        await waitLive(pageB);
        await settle(pageB, 0, 'B');
        const probeB = await requireProbe(pageB, t);
        t.check(requestsB.length === 1 && (probeB.read ?? []).includes(20), `${theme} B: exactly 1 /post-search.json, read contains 20`, `${requestsB.length} requests, read ${JSON.stringify(probeB.read)}`);
        await css(pageB, HIDE_PLAQUES);
        const shotB = await shot(pageB, region);
        const diff = compare(shotA, shotB, { threshold: 8 });
        t.check(diff.changed > 20, `${theme} B: > 20 px with Δ > 8 in the stack region`, `${diff.changed} px`);
        const realm = await b.newPage();
        const requestsRealm = watch(realm);
        await realm.goto(t.url('/writing/?gl=force,t1'));
        await waitLive(realm);
        await settle(realm, 0, '/writing/ B');
        const probeRealm = await requireProbe(realm, t);
        t.check(requestsRealm.length === 0 && (probeRealm.read ?? []).includes(20), `${theme} /writing/ B: 0 requests, read contains 20`, `${requestsRealm.length}, ${JSON.stringify(probeRealm.read)}`);
      }
    },
  },
  node('AT-28', 'F2', 'GLSL in the engine graph uses float maths only', (t) => {
    const files = facts.engineGraphFiles;
    const sources = files.map((file) => readFileSync(file, 'utf8'));
    const literals = sources.flatMap((source) => [...source.matchAll(/`(?:[^`\\]|\\[\s\S])*`|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g)].map((match) => match[0]));
    const glsl = literals
      .map((literal) => literal.replace(/\$\{[^}]*\}/g, ' '))
      .filter((literal) => /\b(vec[234]|uniform|gl_FragCoord|gl_Position|precision\s+(high|medium)p|#define)\b/.test(literal));
    const banned = [/\buvec[234]?\b/, /\buint\b/, />>/, /<</, /\^/, /(^|[^&])&(?!&)/, /(^|[^|])\|(?!\|)/];
    const hits = glsl.flatMap((literal) => banned.filter((pattern) => pattern.test(literal)).map((pattern) => `${pattern} in "${literal.slice(0, 60)}…"`));
    t.check(glsl.length > 0, 'GLSL literals found in the engine graph', `${glsl.length} literals in ${files.length} files`);
    t.check(hits.length === 0, 'no uvec, uint, >>, <<, ^, single & or |', hits.slice(0, 3).join('; '));
  }),
  {
    id: 'AT-29',
    feature: 'F3',
    name: 'the ring travels into the header glyph and back',
    engines: CWF,
    async run(t) {
      const recordRing = () => {
        addEventListener('pagereveal', (event) => {
          if (!event.viewTransition) return;
          event.viewTransition.ready.then(
            () => {
              const ring = document
                .getAnimations()
                .filter((animation) => animation.effect?.pseudoElement === '::view-transition-group(portal-ring)')
                .map((animation) => animation.effect.getKeyframes().map((frame) => frame.width ?? ''));
              const names = [...new Set(document.getAnimations().map((animation) => animation.effect?.pseudoElement).filter(Boolean))];
              sessionStorage.setItem('h:ring', JSON.stringify({ path: location.pathname, ring, types: [...event.viewTransition.types], names }));
            },
            (error) => sessionStorage.setItem('h:ring', JSON.stringify({ path: location.pathname, ring: [], skipped: String(error?.name ?? error) }))
          );
        });
      };
      if (engine === 'firefox') {
        const { page } = await t.open('/');
        await page.evaluate(() => document.querySelector('header a[href="/writing/"]').click());
        await page.waitForURL((url) => url.pathname === '/writing/');
        const glyph = await page.evaluate(() => Boolean(document.querySelector('.site-brand .brand-ring')));
        t.check(glyph, 'Firefox: the header glyph is present, no error');
        return;
      }
      const { page } = await t.open('/', { init: [[recordRing]] });
      // Click what has been painted: on a slow CI runner the click came before the gateway's first
      // frame, and a document that never rendered starts no view transition (h:ring stayed null).
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const ringSize = await page.evaluate(() => {
        const anchor = document.querySelector('.ring-anchor');
        return anchor ? anchor.getBoundingClientRect().width : null;
      });
      await page.evaluate(() => document.querySelector('header a[href="/writing/"]').click());
      await page.waitForURL((url) => url.pathname === '/writing/');
      await page.waitForLoadState('load');
      await sleep(500);
      const out = await page.evaluate(() => JSON.parse(sessionStorage.getItem('h:ring') || 'null'));
      const widths = (out?.ring?.[0] ?? []).map((value) => Number.parseFloat(value));
      t.check(ringSize !== null && widths.length >= 2 && Math.abs(widths[0] - ringSize) <= 2 && widths[widths.length - 1] < 20, 'gateway → /writ/: portal-ring group from 2×--rr to < 20 px', `anchor ${ringSize}, keyframe widths ${JSON.stringify(widths)}${widths.length ? '' : `; ${JSON.stringify({ types: out?.types, skipped: out?.skipped, names: out?.names })}`}`);
      await page.evaluate(() => sessionStorage.removeItem('h:ring'));
      await page.evaluate(() => document.querySelector('.site-brand').click());
      await page.waitForURL((url) => url.pathname === '/');
      await page.waitForLoadState('load');
      await sleep(500);
      const back = await page.evaluate(() => JSON.parse(sessionStorage.getItem('h:ring') || 'null'));
      const reverse = (back?.ring?.[0] ?? []).map((value) => Number.parseFloat(value));
      t.check(reverse.length >= 2 && reverse[0] < 20 && Math.abs(reverse[reverse.length - 1] - (ringSize ?? Number.NaN)) <= 2, 'brand from /writing/ → /: the reverse', JSON.stringify(reverse));
      const reduced = await t.open('/', { reducedMotion: 'reduce', init: [[recordRing]] });
      await reduced.page.evaluate(() => document.querySelector('header a[href="/writing/"]').click());
      await reduced.page.waitForURL((url) => url.pathname === '/writing/');
      await sleep(500);
      const still = await reduced.page.evaluate(() => JSON.parse(sessionStorage.getItem('h:ring') || 'null'));
      t.check(!still?.ring?.length, 'reduced motion: no group animation', JSON.stringify(still));
      const flown = await openLive(t, '/?gl=force,t0#realms', { init: [[recordRing]] });
      await flown.page.evaluate(() => document.querySelector('a[data-realm-link="writing"]').click());
      await flown.page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 });
      await sleep(600);
      const flight = await flown.page.evaluate(() => JSON.parse(sessionStorage.getItem('h:ring') || 'null'));
      t.check(!flight?.ring?.length, 'after a flight: no portal-ring group', JSON.stringify(flight));
    },
  },
  {
    id: 'AT-30',
    feature: 'F4',
    name: 'drag the pendulum; it rests within 5 s',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t0,fixed#realms');
      const bob = await page.evaluate(() => document.querySelector('[data-world]').portalProbe?.bobScreen?.() ?? null);
      if (!bob) return t.check(false, 'bobScreen()', 'null or missing');
      await page.mouse.move(bob.x, bob.y);
      await page.mouse.down();
      for (let i = 1; i <= 6; i += 1) await page.mouse.move(bob.x + 10 * i, bob.y);
      const dragging = await page.evaluate(() => {
        const element = document.querySelector('[data-world]');
        const p = element.portalProbe;
        return { dragging: p.dragging, swing: p.swing, cursor: element.style.cursor || getComputedStyle(element).cursor };
      });
      t.check(dragging.dragging && Math.abs(dragging.swing) > 0.02 && Math.abs(dragging.swing) <= 0.2 && dragging.cursor === 'grabbing', 'while dragging: dragging, 0.02 < |swing| <= 0.2, cursor grabbing', JSON.stringify(dragging));
      await page.evaluate(() => {
        window.__h.swings = [];
        const sample = () => {
          window.__h.swings.push(document.querySelector('[data-world]').portalProbe.swing);
          if (window.__h.swings.length < 2000) window.__h.after.push(sample);
        };
        window.__h.after.push(sample);
      });
      const from = await mark(page);
      await page.mouse.up();
      await sleep(5000);
      const result = await page.evaluate(() => ({ swings: window.__h.swings, swing: document.querySelector('[data-world]').portalProbe.swing, path: location.pathname }));
      const peak = Math.max(0, ...result.swings.map(Math.abs));
      t.check(peak <= 0.3, 'after release max |swing| <= 0.3', peak.toFixed(3));
      t.check(result.swing === 0 && result.path === '/', 'at release + 5,000 ms swing === 0, still on /', JSON.stringify({ swing: result.swing, path: result.path }));
      await settle(page, from, 'after the swing');
    },
  },
  {
    id: 'AT-31',
    feature: 'F4',
    name: 'a press without movement is still a click on About',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t0,fixed,hold#realms');
      const bob = await page.evaluate(() => document.querySelector('[data-world]').portalProbe?.bobScreen?.() ?? null);
      if (!bob) return t.check(false, 'bobScreen()', 'null or missing');
      await page.mouse.move(bob.x, bob.y);
      await page.mouse.down();
      await page.mouse.move(bob.x + 2, bob.y + 1);
      await page.mouse.up();
      const departing = await page
        .waitForFunction(() => document.querySelector('[data-world]')?.dataset.portalDeparting, null, { timeout: 5_000, polling: 50 })
        .then((handle) => handle.jsonValue(), () => null);
      t.check(departing === 'about', 'data-portal-departing === about', String(departing));
    },
  },
  {
    id: 'AT-32',
    feature: 'F4',
    name: 'touch never drags the bob',
    engines: CWF,
    variants: ['phone'],
    phoneEngines: CW,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t0,fixed#realms');
      const bob = await page.evaluate(() => document.querySelector('[data-world]').portalProbe?.bobScreen?.() ?? null);
      if (!bob) return t.check(false, 'bobScreen()', 'null or missing');
      await page.evaluate(async ({ x, y }) => {
        const target = document.elementFromPoint(x, y) ?? document.body;
        const fire = (type, dx) =>
          target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 7, isPrimary: true, clientX: x + dx, clientY: y, buttons: type === 'pointerup' ? 0 : 1 }));
        fire('pointerdown', 0);
        for (let i = 1; i <= 6; i += 1) {
          fire('pointermove', i * 12);
          await new Promise((done) => setTimeout(done, 16));
        }
        fire('pointerup', 72);
      }, bob);
      await sleep(300);
      const result = await page.evaluate(() => ({ swing: document.querySelector('[data-world]').portalProbe.swing, dragging: document.querySelector('[data-world]').portalProbe.dragging, path: location.pathname }));
      t.check(result.swing === 0 && result.dragging === false && result.path === '/', 'swing 0, not dragging, still on /', JSON.stringify(result));
    },
  },
  {
    id: 'AT-33',
    feature: 'F5',
    name: 'refined ring edge on a phone',
    engines: CWF,
    variants: ['phone'],
    async run(t) {
      for (const theme of ['light', 'dark']) {
        const { page } = await openLive(t, '/?gl=force,t1', { theme });
        const ring = await posterRing(page);
        await css(page, HIDE_OVERLAYS);
        await sleep(100);
        const image = await shot(page);
        const dpr = image.width / page.viewportSize().width;
        const widths = [];
        for (let ray = 0; ray < 12; ray += 1) {
          const angle = (ray / 12) * 2 * Math.PI + 0.13;
          const profile = [];
          for (let d = -12 * dpr; d <= 12 * dpr; d += 1) {
            const radius = ring.r * dpr + d;
            profile.push(luminance(pixel(image, ring.x * dpr + radius * Math.cos(angle), ring.y * dpr + radius * Math.sin(angle))));
          }
          widths.push(edgeWidth(profile));
        }
        const typical = median(widths.filter(Number.isFinite));
        t.check(typical <= 3, `${theme}: median 10–90% edge width <= 3.0 device px`, `${typical?.toFixed?.(2)} (rays ${widths.map((w) => (Number.isFinite(w) ? w.toFixed(1) : '-')).join(' ')})`);
      }
    },
  },
  {
    id: 'AT-34',
    feature: 'F5',
    name: 'canvas backing at rest',
    engines: CWF,
    async run(t) {
      for (const [label, contextOptions, expected] of [
        ['390x844@3', { phone: true }, [780, 1688]],
        ['1280x800@2', { width: 1280, height: 800, dpr: 2 }, [2560, 1600]],
      ]) {
        const { page } = await openLive(t, '/?gl=force,t1', contextOptions);
        const size = await page.evaluate(() => {
          const canvas = document.querySelector('canvas[data-engine]');
          return canvas ? [canvas.width, canvas.height] : null;
        });
        t.check(size?.[0] === expected[0] && size?.[1] === expected[1], `${label}: canvas ${expected.join('×')}`, JSON.stringify(size));
      }
    },
  },
  {
    id: 'AT-35',
    feature: 'F5',
    name: 'presents at 1, 2, 4 … N, then done',
    engines: CWF,
    async run(t) {
      for (const [tier, expected] of [['t1', [1, 2, 4, 8]], ['t2', [1, 2, 4, 8, 16]]]) {
        const { page } = await openLive(t, `/?gl=force,${tier}`);
        const refine = (await eventsOf(page, 'portal:refine')).map((event) => event.detail ?? {});
        const lastStart = refine.map((detail) => detail.state).lastIndexOf('start');
        const cycle = refine.slice(lastStart + 1);
        const samples = cycle.filter((detail) => detail.state === 'sample').map((detail) => detail.samples);
        const done = cycle.filter((detail) => detail.state === 'done').length;
        t.check(lastStart >= 0 && samples.join() === expected.join() && done === 1 && cycle[cycle.length - 1]?.state === 'done', `${tier}: samples [${expected}] then one done`, `samples [${samples}], done ${done}`);
        const caption = await page.evaluate(() => document.querySelector('[data-world-caption]')?.textContent?.trim() ?? '');
        // The caption is the render size only since 19 Dec 2026 (the tier name and sample count read as jargon).
        t.check(/^\d+×\d+$/.test(caption), `${tier}: caption format`, `"${caption}"`);
      }
    },
  },
  {
    id: 'AT-36',
    feature: 'F5',
    name: 'any change goes back to the motion image',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t1#realms');
      if (!(await eventsOf(page, 'portal:refine')).length) return t.check(false, 'portal:refine events on load', 'none (RENDER/WORLD F5 not built)');
      await page.mouse.move(700, 450);
      const from = await mark(page);
      await page.mouse.move(720, 460);
      await until(
        page,
        (start) => window.__h.events.slice(start).some((event) => event.type === 'portal:refine' && event.detail?.state === 'sample'),
        from,
        settleTimeout(engine),
        'the first portal:refine sample'
      );
      // The sampler starts at the change itself (the pointermove), so a tile frame of the refinement
      // still running before it cannot be taken for the first frame after the change.
      await page.evaluate(() => {
        window.__h.sources = [];
        addEventListener(
          'pointermove',
          () => {
            const draws = window.__h.draws;
            const sample = () => {
              if (window.__h.draws > draws) window.__h.sources.push(document.querySelector('[data-world]').portalProbe.source);
              if (window.__h.sources.length < 1 && window.__h.raf < 1e9) window.__h.after.push(sample);
            };
            window.__h.after.push(sample);
          },
          { once: true, capture: true }
        );
      });
      const fromMove = await mark(page);
      await page.mouse.move(760, 460);
      await sleep(500);
      const sources = await page.evaluate(() => window.__h.sources);
      t.check(sources[0] === 'motion', 'the next drawn frame is a motion frame', JSON.stringify(sources));
      await waitEvent(page, 'portal:converged', fromMove);
      const states = (await eventsOf(page, 'portal:refine', fromMove)).map((event) => event.detail?.state);
      t.check(states.includes('start') && states[states.length - 1] === 'done', 'a new start, then done', states.join(','));
      await settle(page, fromMove, 'after the move');
    },
  },
  {
    id: 'AT-37',
    feature: 'F5',
    name: 'a converged wake draws nothing',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t1');
      const before = await page.evaluate(() => ({ draws: document.querySelector('[data-world]').portalProbe?.drawCalls, caption: document.querySelector('[data-world-caption]')?.textContent }));
      await page.evaluate(() => {
        for (let i = 0; i < 5; i += 1) dispatchEvent(new Event('scroll'));
      });
      await sleep(1000);
      const after = await page.evaluate(() => ({ draws: document.querySelector('[data-world]').portalProbe?.drawCalls, caption: document.querySelector('[data-world-caption]')?.textContent }));
      t.check(before.draws !== undefined && after.draws === before.draws && after.caption === before.caption, 'drawCalls and caption unchanged', `${JSON.stringify(before)} → ${JSON.stringify(after)}`);
    },
  },
  {
    id: 'AT-38',
    feature: 'F5',
    name: 'the rest target is released, then rebuilt',
    engines: CWF,
    async run(t) {
      const atDone = () => {
        window.addEventListener(
          'portal:refine',
          (event) => {
            if (event.detail?.state === 'done') {
              const value = document.querySelector('[data-world]')?.portalProbe?.restBytes;
              window.__h.restAtDone = value;
              window.__h.doneAt ??= performance.now();
              (window.__h.dones ??= []).push(Math.round(performance.now()));
            }
          },
          true
        );
      };
      const { page } = await openLive(t, '/?gl=force,t1', { init: [[atDone]] });
      const done = await page.evaluate(() => window.__h.restAtDone ?? null);
      t.check(done > 0, 'restBytes > 0 at done', String(done));
      // done + 10,500 ms measured from the done event itself, not from when openLive returned.
      const since = await page.evaluate(() => (window.__h.doneAt === undefined ? 0 : performance.now() - window.__h.doneAt));
      // Firefox lets an idle page's long timer fire late to batch wake-ups: the engine's 10 s
      // release timer fired 0.85 s late in three runs on an idle page, on time with any other
      // timer running, and a 10 s timer on a blank page fired 1 ms late. So Firefox gets 1.5 s of
      // slack (10% of the delay plus the same 0.5 s); Chromium and WebKit keep 0.5 s.
      const deadline = engine === 'firefox' ? 11_500 : 10_500;
      await sleep(Math.max(0, deadline - since));
      const later = (await requireProbe(page, t)).restBytes;
      t.check(later === 0, `restBytes === 0 at done + ${deadline.toLocaleString('en-US')} ms`, `${later}; done at ${JSON.stringify(await page.evaluate(() => window.__h.dones))}, now ${await page.evaluate(() => Math.round(performance.now()))}`);
      const from = await mark(page);
      await page.evaluate(() => {
        dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
        dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      });
      await settle(page, from, 'after pageshow');
      const states = (await eventsOf(page, 'portal:refine', from)).map((event) => event.detail?.state);
      t.check(states[states.length - 1] === 'done', 'after pageshow it refines to done again', states.join(','));
    },
  },
  {
    id: 'AT-39',
    feature: 'F5',
    name: 'refinement pacing (INFO only)',
    engines: CWF,
    variants: ['desktop', 'phone'],
    async run(t) {
      const { page } = await t.open('/?gl=force,t1', { init: [[() => (window.__h.timeFrames = true)]] });
      await waitLive(page);
      await settle(page, 0);
      const data = await page.evaluate(() => ({ frames: window.__h.frames, events: window.__h.events.filter((event) => event.type === 'portal:refine' || event.type === 'portal:firstframe') }));
      const start = data.events.find((event) => event.detail?.state === 'start')?.at;
      const done = data.events.find((event) => event.detail?.state === 'done')?.at;
      const frames = data.frames.filter((frame) => start !== undefined && frame.at >= start && (done === undefined || frame.at <= done));
      const intervals = frames.slice(1).map((frame, index) => frame.at - frames[index].at);
      const ms = frames.map((frame) => frame.ms);
      return {
        status: 'INFO',
        evidence: start === undefined
          ? 'no portal:refine start event'
          : `rAF interval median ${median(intervals).toFixed(1)} ms; frame p95 ${percentile(ms, 0.95).toFixed(1)} ms, max ${Math.max(...ms).toFixed(1)} ms; ${frames.length} frames; start→done ${done !== undefined ? (done - start).toFixed(0) : '?'} ms`,
      };
    },
  },
  {
    id: 'AT-40',
    feature: 'F6',
    name: 'the Render pass control shows only when live at 48rem+',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t1');
      const wide = await page.evaluate(() => {
        const label = document.querySelector('.gateway-pass');
        const select = label?.querySelector('select[data-portal-pass]');
        const box = label?.getBoundingClientRect();
        return {
          visible: Boolean(label && !label.hidden && box.width > 0 && box.height > 0),
          values: select ? [...select.options].map((option) => option.value) : [],
          labels: select ? [...select.options].map((option) => option.textContent.trim()) : [],
        };
      });
      t.check(wide.visible && wide.values.join() === PASSES.join() && wide.labels.join() === PASS_LABELS.join(), '1440: label visible, 6 options in order', JSON.stringify(wide));
      const hiddenCases = [
        ['390x844', '/?gl=force,t1', { phone: true }, true],
        ['reduced motion', '/?gl=force,t1', { reducedMotion: 'reduce' }, false],
        ['?gl=off', '/?gl=off', {}, false],
        ['no JS', '/', { js: false }, false],
      ];
      for (const [label, path, contextOptions, live] of hiddenCases) {
        const opened = live ? await openLive(t, path, contextOptions) : await t.open(path, contextOptions);
        if (!live) await sleep(contextOptions.js === false ? 200 : 3000);
        const state = await opened.page.evaluate(() => {
          const element = document.querySelector('.gateway-pass');
          if (!element) return { present: false, visible: false };
          const box = element.getBoundingClientRect();
          return { present: true, visible: !element.hidden && box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden' };
        });
        const snapshot = await opened.page.locator('body').ariaSnapshot();
        t.check(!state.visible && !/Render pass/.test(snapshot), `${label}: hidden and absent from the ARIA snapshot`, JSON.stringify(state));
        await opened.context.close();
      }
    },
  },
  {
    id: 'AT-41',
    feature: 'F6',
    name: 'render pass pixels',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t1,spp=2,fixed', { theme: 'dark' });
      await css(page, HIDE_OVERLAYS);
      const emissive = await page.evaluate(() => getComputedStyle(document.querySelector('[data-world]')).getPropertyValue('--world-emissive'));
      const ring = await posterRing(page);
      const grab = async (pass) => {
        const from = await mark(page);
        await page.evaluate((value) => {
          const select = document.querySelector('select[data-portal-pass]');
          select.value = value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }, pass);
        await settle(page, from, pass);
        const caption = await page.evaluate(() => document.querySelector('[data-world-caption]')?.textContent?.trim() ?? '');
        return { image: await shot(page), caption };
      };
      const exists = await page.evaluate(() => Boolean(document.querySelector('select[data-portal-pass]')));
      if (!exists) return t.check(false, 'select[data-portal-pass] exists', 'missing (PAGES F6)');
      const combined = await shot(page);
      const regions = passRegions(combined, ring);
      for (const [index, pass] of PASSES.entries()) {
        if (pass === 'combined') continue;
        const { image, caption } = await grab(pass);
        t.check(caption.endsWith(` · ${PASS_LABELS[index]}`), `${pass}: caption suffix`, `"${caption}"`);
        const floor = meanColour(image, regions.floor);
        const backdrop = meanColour(image, regions.backdrop);
        if (pass === 'normal') {
          t.check(floor.every((value, channel) => Math.abs(value - [128, 255, 128][channel]) <= 3) && Math.max(...backdrop) <= 3, 'normal: floor (128,255,128) ± 3, backdrop <= 3', `floor ${fmt(floor)}, backdrop ${fmt(backdrop)}`);
        } else if (pass === 'mist') {
          const near = luminance(meanColour(image, regions.nearFloor));
          const far = luminance(meanColour(image, regions.farFloor));
          t.check(Math.min(...backdrop) >= 252 && near < far && isGrey(image, regions.all, 2), 'mist: backdrop >= 252, near floor darker than far, grey', `backdrop ${fmt(backdrop)}, near ${near.toFixed(3)} far ${far.toFixed(3)}`);
        } else if (pass === 'ao') {
          const dark = fractionBelow(image, regions.all, 200);
          t.check(isGrey(image, regions.all, 2) && Math.min(...floor) >= 230 && dark >= 0.002, 'ao: grey, open floor >= 230, >= 0.2% below 200', `floor ${fmt(floor)}, dark ${(dark * 100).toFixed(2)}%`);
        } else if (pass === 'emission') {
          const lip = brightestHue(image, ring);
          const target = hueOf(parseColor(emissive));
          t.check(Math.max(...floor) <= 12 && Math.max(...backdrop) <= 12 && hueDistance(lip, target) <= 15, 'emission: floor and backdrop <= 12, lip hue within 15°', `floor ${fmt(floor)}, backdrop ${fmt(backdrop)}, lip ${lip.toFixed(1)}° vs ${target.toFixed(1)}°`);
        }
      }
      const back = await grab('combined');
      const diff = compare(combined, back.image, { threshold: 1 });
      t.check(diff.changed === 0, 'combined after the round trip is identical (max channel diff <= 1)', `${diff.changed} px differ by more than 1`);
    },
  },
  {
    id: 'AT-42',
    feature: 'F6',
    name: 'the pass select works from the keyboard',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t1');
      const from = await mark(page);
      const focused = await page.evaluate(() => {
        const select = document.querySelector('select[data-portal-pass]');
        select?.focus();
        return document.activeElement === select;
      });
      if (!focused) return t.check(false, 'select[data-portal-pass] focusable', 'missing or hidden');
      await page.keyboard.press('ArrowDown');
      await settle(page, from, 'Solid');
      const result = await page.evaluate(() => ({ value: document.querySelector('select[data-portal-pass]').value, caption: document.querySelector('[data-world-caption]')?.textContent?.trim() }));
      t.check(result.value === 'solid' && result.caption?.endsWith(' · Solid'), 'ArrowDown: solid, caption ends " · Solid"', JSON.stringify(result));
    },
  },
  {
    id: 'AT-43',
    feature: 'F6',
    name: 'the passes chunk loads on the first change only',
    engines: CWF,
    async run(t) {
      if (!facts.passes.length) return t.check(false, 'a passes chunk in dist/_astro', 'none (RENDER F6)');
      const context = await t.context();
      const page = await context.newPage();
      const seen = [];
      page.on('request', (request) => {
        if (facts.passes.includes(basename(new URL(request.url()).pathname))) seen.push(request.url());
      });
      await page.goto(t.url('/?gl=force,t1'));
      await waitLive(page);
      await settle(page, 0);
      const before = seen.length;
      const change = (value) =>
        page.evaluate((pass) => {
          const select = document.querySelector('select[data-portal-pass]');
          select.value = pass;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }, value);
      let from = await mark(page);
      await change('normal');
      await settle(page, from, 'normal');
      from = await mark(page);
      await change('mist');
      await settle(page, from, 'mist');
      t.check(before === 0 && seen.length === 1, 'passes chunk: 0 requests before, exactly 1 after', `${before} before, ${seen.length} after`);
    },
  },
  {
    id: 'AT-44',
    feature: 'F7',
    name: 'Ctrl+K opens Search (Meta+K on a Mac)',
    engines: CWF,
    async run(t) {
      const { page } = await t.open('/writing/');
      await openSearch(page);
      const state = await searchState(page);
      t.check(state.open && state.modal && state.focusIsInput && state.expanded === 'true' && state.listbox === 'listbox' && state.selected === 1, 'dialog modal, combobox focused and expanded, one selected option', JSON.stringify(state));
      const mac = await t.open('/writing/', { platform: 'MacIntel' });
      await mac.page.keyboard.press('Control+k');
      await sleep(800);
      const ctrl = await searchState(mac.page);
      t.check(!ctrl.open, 'Mac: Ctrl+K does nothing', JSON.stringify({ open: ctrl.open }));
      await mac.page.keyboard.press('Meta+k');
      const opened = await mac.page.waitForFunction(() => document.querySelector('dialog[open]'), null, { timeout: 5_000, polling: 100 }).then(() => true, () => false);
      t.check(opened, 'Mac: Meta+K opens');
    },
  },
  {
    id: 'AT-45',
    feature: 'F7',
    name: 'type, Enter, Ctrl+Enter',
    engines: CWF,
    async run(t) {
      const { page, context } = await t.open('/writing/');
      await openSearch(page);
      await page.keyboard.type('aligntax');
      await sleep(500);
      const state = await searchState(page);
      t.check(state.firstText.startsWith('The Alignment Tax'), 'first option is "The Alignment Tax"', `"${state.firstText}"`);
      const [popup] = await Promise.all([
        context.waitForEvent('page', { timeout: 5_000 }).catch(() => null),
        page.keyboard.press(`${modKey}+Enter`),
      ]);
      if (popup) await popup.waitForLoadState('domcontentloaded').catch(() => {});
      t.check(Boolean(popup) && new URL(popup.url()).pathname === ALIGNMENT && new URL(page.url()).pathname === '/writing/', `${modKey}+Enter opens a new page, the first stays`, `${popup ? safePath(popup.url()) : 'no page'}; first at ${safePath(page.url())}`);
      if (!(await searchState(page)).open) {
        await openSearch(page);
        await page.keyboard.type('aligntax');
        await sleep(500);
      }
      await page.keyboard.press('Enter');
      const went = await page.waitForURL((url) => url.pathname === ALIGNMENT, { timeout: 10_000 }).then(() => true, () => false);
      t.check(went, `Enter goes to ${ALIGNMENT}`, safePath(page.url()));
    },
  },
  {
    id: 'AT-46',
    feature: 'F7',
    name: 'arrows wrap, the count is live, Esc returns focus',
    engines: CWF,
    async run(t) {
      const { page } = await t.open('/writing/');
      await openSearch(page, { via: 'button' });
      const first = await searchState(page);
      await page.keyboard.press('ArrowUp');
      const up = await searchState(page);
      await page.keyboard.press('ArrowDown');
      const down = await searchState(page);
      t.check(up.selected === 1 && up.selectedIndex === Math.min(first.options, 50) - 1 && down.selectedIndex === 0, 'ArrowUp from the first wraps to the last, ArrowDown back to the first', JSON.stringify({ options: first.options, up: up.selectedIndex, down: down.selectedIndex }));
      await page.keyboard.type('percy');
      await sleep(400);
      const filtered = await searchState(page);
      t.check(first.count !== null && filtered.count !== first.count, 'the aria-live count inside the dialog changes', `"${first.count}" → "${filtered.count}"`);
      await page.keyboard.press('Escape');
      await sleep(300);
      const after = await page.evaluate(() => ({ open: Boolean(document.querySelector('dialog[open]')), opener: document.activeElement?.hasAttribute('data-search-open') ?? false }));
      t.check(!after.open && after.opener, 'Esc closes and focus returns to the opener', JSON.stringify(after));
    },
  },
  {
    id: 'AT-47',
    feature: 'F7',
    name: 'axe with Search open',
    engines: CWF,
    async run(t) {
      const axePath = resolveAxe();
      if (!axePath) return { status: 'SKIP', evidence: 'axe-core does not resolve (global or through lighthouse)' };
      for (const theme of ['light', 'dark']) {
        const { page } = await t.open('/writing/', { theme });
        await openSearch(page);
        const violations = await axeRun(page, axePath);
        t.check(violations.length === 0, `${theme}: 0 serious or critical`, violations.join('; '));
      }
    },
  },
  {
    id: 'AT-48',
    feature: 'F7',
    name: '"On this page" lands on the heading',
    engines: CWF,
    async run(t) {
      const { page } = await t.open(PERCY);
      await openSearch(page);
      await page.keyboard.type('run percy');
      await sleep(400);
      await page.keyboard.press('Enter');
      await sleep(2000);
      const state = await page.evaluate(() => {
        const heading = document.getElementById('run-percy-locally');
        return { hash: location.hash, focused: document.activeElement === heading, top: heading ? heading.getBoundingClientRect().top : null };
      });
      t.check(state.hash === '#run-percy-locally' && state.focused && state.top >= 0 && state.top < 120, 'hash, focus and top in [0, 120)', JSON.stringify(state));
    },
  },
  {
    id: 'AT-49',
    feature: 'F7',
    name: 'no JS hides Search; reduced motion opens it still',
    engines: CWF,
    async run(t) {
      const plain = await t.open('/writing/', { js: false });
      const shown = await plain.page.evaluate(() => {
        const button = document.querySelector('[data-search-open]');
        const box = button?.getBoundingClientRect();
        return Boolean(button && !button.hidden && box.width > 0 && box.height > 0);
      });
      t.check(!shown, 'no JS: the button is not visible');
      const { page } = await t.open('/writing/', { reducedMotion: 'reduce' });
      await openSearch(page);
      const animations = await page.evaluate(() => document.querySelector('dialog[open]').getAnimations({ subtree: true }).length);
      t.check(animations === 0, 'reduced motion: 0 animations', String(animations));
    },
  },
  {
    id: 'AT-50',
    feature: 'F7',
    name: 'Search loads on intent only',
    engines: C,
    async run(t) {
      if (!facts.palette.length) return t.check(false, 'a search-palette chunk in dist/_astro', 'none (SHELL F7)');
      const context = await t.context();
      const page = await context.newPage();
      const chunk = [];
      const index = [];
      page.on('request', (request) => {
        const path = new URL(request.url()).pathname;
        if (facts.palette.includes(basename(path))) chunk.push(path);
        if (path === '/search.json') index.push(path);
      });
      await page.goto(t.url('/'));
      await sleep(3000);
      t.check(chunk.length === 0 && index.length === 0, 'before input: 0 chunk and 0 index requests', `${chunk.length}, ${index.length}`);
      await page.keyboard.down('Control');
      await page.keyboard.up('Control');
      await sleep(800);
      t.check(chunk.length === 1 && index.length === 0, 'Control: the chunk only', `${chunk.length}, ${index.length}`);
      await openSearch(page);
      await sleep(500);
      t.check(index.length === 1, 'first open: /search.json once', String(index.length));
      await page.keyboard.press('Escape');
      await openSearch(page);
      await sleep(500);
      t.check(index.length === 1 && chunk.length === 1, 'second open: no new request', `${chunk.length}, ${index.length}`);
    },
  },
  {
    id: 'AT-51',
    feature: 'F7',
    name: 'forced colours: the active option has a solid outline',
    engines: C,
    async run(t) {
      const { page } = await t.open('/writing/', { forcedColors: 'active' });
      await openSearch(page);
      await page.keyboard.press('ArrowDown');
      const outline = await activeOptionOutline(page);
      t.check(outline.style === 'solid' && outline.width >= 2, 'outline-style solid, width >= 2 px', JSON.stringify(outline));
    },
  },
  node('AT-52', 'F8', 'the ledger', (t) => {
    const ledger = readLedger(root);
    if (!ledger) return t.check(false, 'src/lib/lines.data.json exists', 'missing (VOICE F8)');
    const ids = ledger.map((line) => line.id);
    const routes = new Set(facts.posts.map((post) => post.href));
    t.check(new Set(ids).size === ids.length, 'ids unique');
    t.check(ledger.filter((line) => line.uses.includes('about')).length === 1 && ledger.filter((line) => line.uses.includes('projects')).length === 1, 'exactly one about and one projects line');
    const long = ledger.filter((line) => line.uses.includes('hub') && line.text.length > 72);
    t.check(long.length === 0, 'every hub line <= 72 characters', long.map((line) => line.id).join(', '));
    t.check(!ids.includes('turning-ambiguity-fragment'), 'no turning-ambiguity-fragment');
    const missing = ledger.filter((line) => !routes.has(`/posts/${line.post}/`));
    t.check(missing.length === 0, 'every post is a built route', missing.map((line) => line.post).join(', '));
  }),
  node('AT-53', 'F8', 'verify:lines and its negative fixtures', async (t) => {
    const ledger = readLedger(root);
    await runScript(t, 'scripts/verify-lines.mjs', [], { expectOut: ledger ? new RegExp(`\\b${ledger.length}/${ledger.length} verified`) : /verified/ });
    const fixtures = resolve(root, 'scripts', 'fixtures', 'lines-negative.json');
    if (!existsSync(fixtures)) return t.check(false, 'scripts/fixtures/lines-negative.json exists', 'missing (VOICE F8)');
    const codes = ['not-found', 'archived', 'not-sentence-start', 'not-sentence-end', 'not-unique', 'wrong-post', 'typography', 'ambiguous-fragment', 'hub-too-long'];
    // --negative runs every fixture in scripts/fixtures/lines-negative.json and exits non-zero unless
    // each one fails with its own reason code, so exit 0 plus every code printed is the pass.
    const { status, output } = await runNode([resolve(root, 'scripts', 'verify-lines.mjs'), '--negative']);
    const absent = codes.filter((code) => !output.includes(`fails with ${code}`));
    const canonical = /fails with typography \(canonical form: /.test(output);
    t.check(status === 0 && absent.length === 0 && canonical, 'every fixture fails with its code; typography prints the canonical form', absent.length ? `codes not printed: ${absent.join(', ')}` : `exit ${status}${canonical ? '' : '; no canonical form'}`);
  }),
  node('AT-54', 'F8', 'fragments land on the sentence (part of verify:lines)', async (t) => {
    await runScript(t, 'scripts/verify-lines.mjs');
  }),
  {
    id: 'AT-55',
    feature: 'F9',
    name: 'the hub line: quote, link, reserved height',
    engines: CWF,
    async run(t) {
      const ledger = readLedger(root);
      if (!ledger) return t.check(false, 'the ledger exists', 'src/lib/lines.data.json missing (VOICE F8)');
      const expected = expectedHubLine(ledger, facts.posts);
      const read = (page) =>
        page.evaluate(() => {
          const figure = document.querySelector('.realm-line');
          if (!figure) return null;
          const link = figure.querySelector('a');
          return { quote: figure.querySelector('p')?.textContent ?? '', text: link?.textContent?.trim() ?? '', href: link?.getAttribute('href') ?? '', height: figure.getBoundingClientRect().height };
        });
      for (const js of [true, false]) {
        const { page } = await t.open('/', { js });
        const line = await read(page);
        t.check(line?.quote === `“${expected.line.text}”` && line?.text === expected.title && line?.href === expected.href, `${js ? 'JS' : 'no JS'}: quote, title and href`, `${JSON.stringify(line)} vs ${expected.line.id}`);
      }
      const heights = [];
      for (const js of [true, false]) {
        const { page } = await t.open('/#realms', { js, phone: true });
        await sleep(js ? 2500 : 200);
        heights.push((await read(page))?.height ?? Number.NaN);
      }
      t.check(Math.abs(heights[0] - heights[1]) <= 0.5, '390x844: figure height with and without JS equal ± 0.5', heights.join(' vs '));
    },
  },
  {
    id: 'AT-56',
    feature: 'F9',
    name: 'the fit gate keeps the hub line clear at every aim',
    engines: CWF,
    async run(t) {
      const sizes = [[960, 800], [1024, 768], [1024, 640], [1152, 648], [1280, 600], [1280, 720], [1280, 800], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]];
      const aims = ['0:0', '1:1', '1:-1', '-1:1', '-1:-1'];
      const showing = [];
      for (const [width, height] of sizes) {
        const context = await t.context({ width, height });
        const page = await context.newPage();
        let fitsEverywhere = true;
        for (const aim of aims) {
          await page.goto(t.url(`/?gl=force,t0,aim=${aim}#realms`));
          await waitLive(page);
          await until(page, () => document.querySelector('[data-world]')?.dataset.portalPhase === 'hub', null, 30_000, 'phase hub');
          await settle(page, 0, `${width}x${height} aim ${aim}`);
          const result = await page.evaluate(async () => {
            const transforms = () => [...document.querySelectorAll('[data-realm-plaque]')].map((plaque) => plaque.style.transform).join('|');
            const first = transforms();
            for (let i = 0; i < 3; i += 1) await new Promise((done) => setTimeout(done, 50));
            const element = document.querySelector('[data-world]');
            const figure = document.querySelector('.realm-line');
            const fits = element.hasAttribute('data-line-fits');
            if (!figure) return { fits, missing: true };
            const box = figure.getBoundingClientRect();
            const display = getComputedStyle(figure).display;
            if (!fits) return { fits, display, moved: first !== transforms() };
            const stage = document.querySelector('[data-world-stage]').getBoundingClientRect();
            const heading = document.querySelector('#realms-heading').getBoundingClientRect();
            const meets = (a, b, pad = 0) => a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
            const others = [...document.querySelectorAll('[data-realm-plaque]')].filter((plaque) => !plaque.contains(figure)).map((plaque) => plaque.getBoundingClientRect());
            const link = figure.querySelector('a');
            const linkBox = link.getBoundingClientRect();
            const hit = document.elementFromPoint(linkBox.left + linkBox.width / 2, linkBox.top + linkBox.height / 2);
            return {
              fits,
              display,
              moved: first !== transforms(),
              hitsPlaque: others.some((other) => meets(box, other, 21)),
              hitsHeading: meets(box, heading),
              inset: Math.min(box.left - stage.left, box.top - stage.top, stage.right - box.right, stage.bottom - box.bottom),
              linkTop: Boolean(hit && (hit === link || link.contains(hit))),
            };
          });
          if (result.missing) {
            t.check(false, `${width}x${height}`, '.realm-line missing (PAGES F9)');
            break;
          }
          if (result.fits) {
            t.check(!result.moved && !result.hitsPlaque && !result.hitsHeading && result.inset >= 11 && result.linkTop, `${width}x${height} aim ${aim}: clear of plaques and heading, >= 11 px inside, link topmost`, JSON.stringify(result));
          } else {
            fitsEverywhere = false;
            t.check(result.display === 'none', `${width}x${height} aim ${aim}: hidden when it does not fit`, result.display);
          }
        }
        if (fitsEverywhere) showing.push(`${width}x${height}`);
        await context.close();
      }
      t.note(`INFO sizes showing the line at every aim: ${showing.join(', ') || 'none'}`);
    },
  },
  {
    id: 'AT-57',
    feature: 'F9',
    name: 'the hub line pulls its plate',
    engines: CWF,
    async run(t) {
      for (const theme of ['light', 'dark']) {
        const take = async (extra) => {
          const { page } = await openLive(t, `/?gl=force,t2,fixed${extra}#realms`, { theme });
          const pin = await page.evaluate(() => {
            const stage = document.querySelector('[data-world-stage]').getBoundingClientRect();
            const match = document.querySelector('[data-realm-plaque="writing"]').style.transform.match(/translate3d\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/);
            return match ? { x: stage.left + Number(match[1]), y: stage.top + Number(match[2]) } : null;
          });
          await css(page, HIDE_PLAQUES);
          await sleep(100);
          return { image: await shot(page), pin };
        };
        const pulled = await take('');
        const plain = await take(',nopull');
        if (!pulled.pin) return t.check(false, 'Writing pin from the tracked transform', 'not tracked');
        const region = { x: Math.round(pulled.pin.x - 340), y: Math.round(pulled.pin.y - 60), width: 680, height: 100_000 };
        const diff = compare(pulled.image, plain.image, { threshold: 24, region });
        t.check(diff.changed >= 1500 && diff.inside / Math.max(1, diff.changed) >= 0.97, `${theme}: >= 1,500 px changed, >= 97% near and below the Writing pin`, `${diff.changed} changed, ${diff.inside} inside`);
      }
    },
  },
  {
    id: 'AT-58',
    feature: 'F9',
    name: 'the pulled plate is pickable',
    engines: CWF,
    async run(t) {
      const map = async (extra) => {
        const { page } = await openLive(t, `/?gl=force,t0,fixed${extra}#realms`, { theme: 'light' });
        await css(page, HIDE_PLAQUES);
        const image = await shot(page);
        const picks = {};
        for (let x = 100; x <= 640; x += 10) {
          for (let y = 470; y <= 770; y += 10) {
            await page.mouse.move(x, y);
            picks[`${x},${y}`] = await page.evaluate(() => document.querySelector('[data-world]')?.dataset.portalHover ?? '');
          }
        }
        return { image, picks };
      };
      const before = await map(',nopull');
      const after = await map('');
      let tips = 0;
      let writing = 0;
      for (const key of Object.keys(before.picks)) {
        const [x, y] = key.split(',').map(Number);
        const a = pixel(before.image, x, y);
        const b = pixel(after.image, x, y);
        if (Math.max(...a.map((value, channel) => Math.abs(value - b[channel]))) > 24 && before.picks[key] !== 'writing') {
          tips += 1;
          if (after.picks[key] === 'writing') writing += 1;
        }
      }
      t.check(tips >= 300 && writing / Math.max(1, tips) >= 0.95, '>= 300 tip pixels, >= 95% pick writing after', `${tips} tips, ${writing} pick writing`);
    },
  },
  {
    id: 'AT-59',
    feature: 'F9',
    name: 'the hub line in flow',
    engines: CWF,
    variants: ['desktop', 'phone'],
    async run(t) {
      const sizes = t.phone ? [[0, 0]] : [[768, 1024], [320, 256]];
      for (const [width, height] of sizes) {
        const { page } = await t.open('/#realms', t.phone ? {} : { width, height });
        await sleep(2500);
        const result = await page.evaluate(() => {
          const figure = document.querySelector('.realm-line');
          const link = figure?.querySelector('a');
          if (!link) return null;
          link.scrollIntoView({ block: 'center' });
          const box = link.getBoundingClientRect();
          const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          const plaque = document.querySelector('[data-realm-plaque="writing"]').getBoundingClientRect();
          const fig = figure.getBoundingClientRect();
          return {
            scroll: document.documentElement.scrollWidth <= innerWidth,
            height: box.height,
            top: Boolean(hit && (hit === link || link.contains(hit))),
            inside: fig.left >= plaque.left - 0.5 && fig.right <= plaque.right + 0.5 && fig.top >= plaque.top - 0.5 && fig.bottom <= plaque.bottom + 0.5,
          };
        });
        const label = t.phone ? 'P' : `${width}x${height}`;
        t.check(Boolean(result) && result.scroll && result.height >= 44 && result.top && result.inside, `${label}: no h-scroll, link >= 44 px and topmost, figure inside the Writing plaque`, JSON.stringify(result));
      }
    },
  },
  {
    id: 'AT-60',
    feature: 'F9',
    name: 'hub line contrast',
    engines: CWF,
    async run(t) {
      for (const theme of ['light', 'dark']) {
        for (const path of ['/?gl=force,t1#realms', '/?gl=off#realms']) {
          const opened = path.includes('force') ? await openLive(t, path, { theme }) : await t.open(path, { theme });
          const { page } = opened;
          if (!path.includes('force')) await sleep(1500);
          const colour = await page.evaluate(() => {
            const quote = document.querySelector('.realm-line p');
            if (!quote || getComputedStyle(document.querySelector('.realm-line')).display === 'none') return null;
            const value = getComputedStyle(quote).color;
            quote.style.setProperty('color', 'transparent', 'important');
            return value;
          });
          if (!colour) {
            t.check(false, `${theme} ${path}: hub line shown`, 'missing or display none');
            continue;
          }
          const box = await boxOf(page, '.realm-line blockquote');
          const image = await shot(page, box);
          const quote = parseColor(colour);
          let worst = Infinity;
          for (let i = 0; i < image.data.length; i += 4) worst = Math.min(worst, contrastRatio(quote, [image.data[i], image.data[i + 1], image.data[i + 2]]));
          t.check(worst >= 4.5, `${theme} ${path}: every pixel >= 4.5:1`, worst.toFixed(2));
        }
      }
    },
  },
  {
    id: 'AT-61',
    feature: 'F10',
    name: 'the About inscription: hidden at idle, shown when hot or focused',
    engines: CWF,
    async run(t) {
      const ledger = readLedger(root);
      const center = ledger?.find((line) => line.uses.includes('about'));
      for (const [width, height] of [[1440, 900], [1024, 768]]) {
        const { page } = await openLive(t, '/?gl=force,t0#realms', { width, height });
        const idle = await boxOf(page, '.realm-inscription');
        const snapshot = await page.locator('body').ariaSnapshot();
        t.check(Boolean(idle) && idle.width <= 1 && idle.height <= 1 && Boolean(center) && snapshot.includes(center.text.slice(0, 30)), `${width}x${height} idle: box <= 1x1, in the ARIA snapshot`, `${JSON.stringify(idle)}; line ${center ? 'found' : 'missing'}`);
        const link = await boxOf(page, 'a[data-realm-link="about"]');
        if (!link) continue;
        await page.mouse.move(link.x + link.width / 2, link.y + link.height / 2);
        await sleep(400);
        const hot = await boxOf(page, '.realm-inscription');
        const linkTop = await topmostAtCentre(page, '.realm-inscription a');
        t.check(Boolean(hot) && hot.width > 100 && hot.height > 30 && linkTop, `${width}x${height} hot: > 100x30, link topmost`, JSON.stringify(hot));
        await page.mouse.move(5, 5);
        await page.evaluate(() => document.querySelector('a[data-realm-link="about"]').focus());
        await page.keyboard.press(tabKey);
        await sleep(300);
        const focused = await page.evaluate(() => {
          const element = document.activeElement;
          return { inInscription: Boolean(element?.closest('.realm-inscription')), width: element?.getBoundingClientRect().width ?? 0 };
        });
        t.check(focused.inInscription && focused.width > 100, `${width}x${height}: Tab from About focuses the inscription link, > 100 wide`, JSON.stringify(focused));
      }
    },
  },
  {
    id: 'AT-62',
    feature: 'F10',
    name: 'About hot keeps its pin and its neighbours clear',
    engines: CWF,
    async run(t) {
      for (const [width, height] of [[1024, 768], [1280, 800], [1440, 900], [1920, 1080]]) {
        const { page } = await openLive(t, '/?gl=force,t0,fixed#realms', { width, height });
        const bottom = () =>
          page.evaluate(() => {
            const box = document.querySelector('[data-realm-plaque="about"]').getBoundingClientRect();
            return [box.left + box.width / 2, box.bottom];
          });
        const before = await bottom();
        const link = await boxOf(page, 'a[data-realm-link="about"]');
        await page.mouse.move(link.x + link.width / 2, link.y + link.height / 2);
        await sleep(400);
        const after = await bottom();
        const layout = await page.evaluate(() => {
          const stage = document.querySelector('[data-world-stage]').getBoundingClientRect();
          const boxes = [...document.querySelectorAll('[data-realm-plaque]')].map((plaque) => plaque.getBoundingClientRect());
          let overlaps = 0;
          for (let i = 0; i < boxes.length; i += 1) {
            for (let j = i + 1; j < boxes.length; j += 1) {
              const a = boxes[i];
              const b = boxes[j];
              if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) overlaps += 1;
            }
          }
          const inset = Math.min(...boxes.map((box) => Math.min(box.left - stage.left, box.top - stage.top, stage.right - box.right, stage.bottom - box.bottom)));
          return { overlaps, inset };
        });
        const moved = Math.hypot(after[0] - before[0], after[1] - before[1]);
        t.check(moved <= 2 && layout.overlaps === 0 && layout.inset >= 11, `${width}x${height}: pin moves <= 2 px, no overlaps, >= 11 px inside`, `moved ${moved.toFixed(1)}, ${JSON.stringify(layout)}`);
      }
    },
  },
  {
    id: 'AT-63',
    feature: 'F10',
    name: 'the inscription in flow',
    engines: CWF,
    variants: ['desktop', 'phone'],
    async run(t) {
      const sizes = t.phone ? [null] : [[320, 256]];
      for (const size of sizes) {
        for (const path of ['/?gl=off#realms', '/?gl=force,t0#realms']) {
          const { page } = await t.open(path, size ? { width: size[0], height: size[1] } : {});
          await sleep(path.includes('force') ? 4000 : 1000);
          const result = await page.evaluate(async () => {
            const link = document.querySelector('.realm-inscription a');
            if (!link) return null;
            link.focus();
            await new Promise((done) => setTimeout(done, 1200));
            const box = link.getBoundingClientRect();
            const inscription = document.querySelector('.realm-inscription').getBoundingClientRect();
            const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            return {
              labels: document.querySelector('[data-world]')?.dataset.portalLabels,
              inscription: [inscription.width, inscription.height],
              height: box.height,
              inView: box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth,
              top: Boolean(hit && (hit === link || link.contains(hit))),
              scroll: document.documentElement.scrollWidth <= innerWidth,
            };
          });
          const label = `${size ? size.join('x') : 'P'} ${path}`;
          t.check(Boolean(result) && result.labels !== 'tracked' && result.inscription[0] >= 100 && result.inscription[1] >= 30 && result.height >= 44 && result.inView && result.top && result.scroll, label, JSON.stringify(result));
        }
      }
    },
  },
  {
    id: 'AT-64',
    feature: 'F10',
    name: 'the /projects/ proof line',
    engines: C,
    async run(t) {
      const ledger = readLedger(root);
      const line = ledger?.find((entry) => entry.id === 'twelve-one-read');
      if (!line) return t.check(false, 'ledger line twelve-one-read', 'missing (VOICE F8)');
      const html = readFileSync(resolve(distDir, 'projects', 'index.html'), 'utf8');
      t.check(html.includes('project-proof'), 'dist: .project-proof present');
      const { page } = await t.open('/projects/');
      const proof = await page.evaluate(() => {
        const element = document.querySelector('.project-proof');
        return element ? { quote: element.querySelector('p')?.textContent ?? '', href: element.querySelector('a')?.getAttribute('href') ?? '', inside: Boolean(element.closest('#object-edge')) } : null;
      });
      t.check(proof?.quote === `“${line.text}”` && proof?.href === lineHref(line) && proof?.inside, 'quote, link and place', JSON.stringify(proof));
    },
  },
  node('AT-65', 'F11', 'verify:positioning', async (t) => {
    await runScript(t, 'scripts/verify-positioning.mjs');
  }),
  node('AT-66', 'F12', 'verify:cards', async (t) => {
    await runScript(t, 'scripts/verify-cards.mjs');
  }),
  node('AT-67', 'F12', 'render-cards --check (dev only)', async (t) => {
    if (options.base) return t.check(false, 'needs the local repo', 'not runnable with --base');
    await runScript(t, 'scripts/render-cards.mjs', ['--check']);
  }),
  {
    id: 'AT-68',
    feature: 'F13',
    name: 'Mermaid renders on approach',
    engines: CWF,
    async run(t) {
      const context = await t.context({ width: 1280, height: 800 });
      const page = await context.newPage();
      const core = [];
      page.on('request', (request) => {
        if (facts.mermaidCore.includes(basename(new URL(request.url()).pathname))) core.push(request.url());
      });
      await page.goto(t.url(CDN), { waitUntil: 'load' });
      await sleep(2000);
      const top = await page.evaluate(() => {
        const diagrams = [...document.querySelectorAll('pre[data-language="mermaid"], [data-mermaid-source]')];
        return {
          count: diagrams.length,
          far: diagrams.every((diagram) => diagram.getBoundingClientRect().top > 1.25 * innerHeight),
          svgs: diagrams.filter((diagram) => diagram.querySelector('svg')).length,
          scrollY,
        };
      });
      if (top.far) t.check(top.svgs === 0 && core.length === 0, 'top visit at load + 2 s: no SVG, no mermaid.core', `${top.svgs} svgs, ${core.length} core requests`);
      else t.note('a diagram is within 1.25 screens of the top: the top-visit clause does not apply');
      t.check(top.scrollY === 0, 'top visit: scrollY unchanged by renders', String(top.scrollY));
      for (let index = 0; index < top.count; index += 1) {
        const label = await page.evaluate((i) => {
          const diagram = [...document.querySelectorAll('pre[data-language="mermaid"], [data-mermaid-source]')][i];
          diagram.scrollIntoView({ block: 'center', behavior: 'instant' });
          return diagram.getAttribute('aria-label');
        }, index);
        const rendered = await page
          .waitForFunction((i) => {
            const diagram = [...document.querySelectorAll('[data-mermaid-source]')][i];
            return diagram?.querySelector('svg') ? diagram.getAttribute('aria-label') : null;
          }, index, { timeout: 10_000, polling: 100 })
          .then((handle) => handle.jsonValue(), () => null);
        t.check(Boolean(rendered) && (label === null || rendered === label), `diagram ${index + 1}: SVG in view within 10 s, label kept`, `"${rendered ?? 'no svg'}"`);
      }
    },
  },
  {
    id: 'AT-69',
    feature: 'F13',
    name: 'one render per diagram, one more per theme change',
    engines: CWF,
    async run(t) {
      const renders = () => {
        window.__renders = [];
        new MutationObserver((records) => {
          for (const record of records) {
            for (const added of record.addedNodes) {
              const id = added.id ?? '';
              if (/^d?mermaid-\d{10,}-\d+$/.test(id)) window.__renders.push(id.replace(/^d/, ''));
            }
          }
        }).observe(document, { childList: true, subtree: true });
      };
      for (const path of MERMAID_POSTS) {
        const { page } = await t.open(path, { width: 1280, height: 800, init: [[renders]] });
        // Walk down with pauses longer than the renderer's 300 ms scroll-idle wait, so every diagram
        // is approached; a fast scroll to the end renders nothing and would compare 0 with 0.
        await page.evaluate(async () => {
          for (let i = 0; i < 400; i += 1) {
            const before = scrollY;
            scrollBy({ top: 600, behavior: 'instant' });
            await new Promise((done) => setTimeout(done, 700));
            if (Math.abs(scrollY - before) < 1) break;
          }
        });
        await sleep(3000);
        // Unrendered sources are pre[data-language="mermaid"]; a rendered diagram carries data-mermaid-source.
        const first = await page.evaluate(() => ({ ids: [...new Set(window.__renders)], diagrams: document.querySelectorAll('pre[data-language="mermaid"], [data-mermaid-source]').length }));
        t.check(first.diagrams > 0 && first.ids.length === first.diagrams, `${path}: distinct renders = diagrams (> 0)`, `${first.ids.length} renders, ${first.diagrams} diagrams`);
        await page.evaluate(() => document.querySelector('button[data-theme-toggle]').click());
        await sleep(3000);
        const total = await page.evaluate(() => new Set(window.__renders).size);
        t.check(total === 2 * first.ids.length, `${path}: one more render per diagram after the toggle`, `${total} vs ${2 * first.ids.length}`);
      }
    },
  },
  {
    id: 'AT-70',
    feature: 'F13',
    name: 'every ledger link lands on its sentence',
    engines: CWF,
    async run(t) {
      const ledger = readLedger(root);
      if (!ledger) return t.check(false, 'the ledger exists', 'src/lib/lines.data.json missing (VOICE F8)');
      const context = await t.context({ width: 1280, height: 800, theme: 'light' });
      const page = await context.newPage();
      const misses = [];
      const jumps = [];
      for (const line of ledger) {
        await page.goto(t.url('/writing/'), { waitUntil: 'load' });
        await page.evaluate((href) => {
          const anchor = document.createElement('a');
          anchor.href = href;
          anchor.textContent = 'ledger';
          document.body.append(anchor);
          anchor.click();
        }, lineHref(line));
        await page.waitForURL((url) => url.pathname === `/posts/${line.post}/`, { timeout: 10_000 });
        await page.waitForLoadState('load');
        await page.evaluate(
          () =>
            new Promise((done) => {
              let last = performance.now();
              addEventListener('scroll', () => (last = performance.now()), { passive: true });
              const poll = () => (performance.now() - last >= 500 ? done() : setTimeout(poll, 50));
              setTimeout(poll, 50);
            })
        );
        const rects = await sentenceRects(page, line.text.replace(/^“|”$/g, ''));
        if (!rects || rects.first.y < 240 || rects.first.y > 480 || rects.bottom > 800) misses.push(`${line.id} top ${rects?.first.y?.toFixed(0) ?? 'not found'} bottom ${rects?.bottom?.toFixed(0) ?? '-'}`);
        const shifts = await page.evaluate(async () => {
          const out = [];
          const firstVisible = () => [...document.querySelectorAll('article p, article li, article h2, article h3, article h4, article blockquote, article pre, article table')].find((element) => element.getBoundingClientRect().top >= 0);
          let rendered = 0;
          new MutationObserver((records) => {
            if (records.some((record) => [...record.addedNodes].some((added) => added.nodeName?.toLowerCase() === 'svg'))) rendered += 1;
          }).observe(document.querySelector('article') ?? document.body, { childList: true, subtree: true });
          while (scrollY > 0) {
            scrollBy({ top: -400, behavior: 'instant' });
            const element = firstVisible();
            const top = element?.getBoundingClientRect().top;
            const before = rendered;
            await new Promise((done) => setTimeout(done, 700));
            if (rendered > before && element) out.push(Math.abs(element.getBoundingClientRect().top - top));
          }
          return out;
        });
        jumps.push(...shifts.filter((shift) => shift > 2));
      }
      t.check(misses.length === 0, `${ledger.length} lines land with the first character's top in [240, 480], bottom <= 800`, misses.slice(0, 5).join('; '));
      t.check(jumps.length === 0, 'renders on the way up keep the first visible element within ± 2 px', jumps.map((shift) => shift.toFixed(1)).join(', '));
    },
  },
  {
    id: 'AT-71',
    feature: 'F13',
    name: 'the landed sentence is tinted',
    engines: CWF,
    async run(t) {
      const ledger = readLedger(root);
      const line = ledger?.find((entry) => entry.id === 'correction-impossible');
      if (!line) return t.check(false, 'ledger line correction-impossible', 'missing (VOICE F8)');
      const { page } = await t.open('/writing/', { width: 1280, height: 800 });
      await page.evaluate((href) => {
        const anchor = document.createElement('a');
        anchor.href = href;
        document.body.append(anchor);
        anchor.click();
      }, lineHref(line));
      await page.waitForURL((url) => url.pathname === `/posts/${line.post}/`);
      await page.waitForLoadState('load');
      await sleep(1000);
      const rects = await sentenceRects(page, line.text);
      if (!rects?.line) return t.check(false, 'the sentence is found', 'not in the article');
      const y = await page.evaluate(() => scrollY);
      const landed = await shot(page, rects.line);
      const plain = await t.open(`/posts/${line.post}/`, { width: 1280, height: 800 });
      await plain.page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
      await sleep(500);
      const reference = await shot(plain.page, rects.line);
      const a = meanColour(landed, { x: 0, y: 0, width: landed.width, height: landed.height });
      const b = meanColour(reference, { x: 0, y: 0, width: reference.width, height: reference.height });
      const delta = Math.max(...a.map((value, channel) => Math.abs(value - b[channel])));
      t.check(delta >= 8, 'mean RGB of the first line box differs by >= 8 in a channel', `${fmt(a)} vs ${fmt(b)} (Δ ${delta.toFixed(1)})`);
    },
  },
  node('AT-72', 'F13', 'verify:reading-speed', async (t) => {
    await runScript(t, 'scripts/verify-reading-speed.mjs');
  }),
  {
    id: 'AT-73',
    feature: 'F13',
    name: 'reading transfer before scroll',
    engines: C,
    async run(t) {
      for (const [path, budget] of [[CDN, 40_960], [PERCY, 61_440]]) {
        const context = await t.context({ width: 412, height: 823 });
        const page = await context.newPage();
        // A phone on 4G. Headless Chromium reports no connection type, and then loads lazy images
        // about 3,000 px below the fold (the Percy post's screenshots at 2,669 to 3,766 px); on 4G
        // its distance is 1,250 px. Unthrottled otherwise in effect: 20 ms, 4 MB/s.
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: 4_000_000, uploadThroughput: 1_000_000, connectionType: 'cellular4g' });
        const requests = [];
        page.on('requestfinished', (request) => requests.push(request));
        await page.goto(t.url(path), { waitUntil: 'load' });
        await sleep(2000);
        let bytes = 0;
        for (const request of requests) bytes += (await request.sizes().catch(() => ({ responseBodySize: 0 }))).responseBodySize;
        const core = requests.filter((request) => facts.mermaidCore.includes(basename(new URL(request.url()).pathname))).length;
        t.check(bytes <= budget && (path !== CDN || core === 0), `${path}: encoded bytes <= ${budget}${path === CDN ? ', no mermaid.core' : ''}`, `${bytes} B over ${requests.length} requests${path === CDN ? `, ${core} core` : ''}`);
        await context.close();
      }
    },
  },
  node('AT-74', 'F13, F17', 'Lighthouse in CI (stable Chrome)', async (t) => {
    if (!process.env.CHROME_PATH || !existsSync(process.env.CHROME_PATH)) return { status: 'SKIP', evidence: 'stable Chrome not found (CHROME_PATH unset); the CI job "lighthouse" runs it' };
    await runScript(t, 'scripts/run-lighthouse.mjs', ['--ci'], { timeout: 30 * 60_000 });
  }),
  {
    id: 'AT-75',
    feature: 'F14',
    name: 'the 404 void',
    engines: CWF,
    async run(t) {
      for (const theme of ['light', 'dark']) {
        for (const size of [[1440, 900], [390, 844]]) {
          const { page, response } = await t.open('/no-such-page/', { width: size[0], height: size[1], theme });
          const state = await page.evaluate(() => ({
            h1: document.querySelector('h1')?.textContent?.trim(),
            links: ['/writing/', '/sitemap.xml', '/llms.txt', '/developers/'].filter((href) => document.querySelector(`main a[href="${href}"]`)).length,
            contexts: window.__h.contexts,
            canvas: document.querySelectorAll('canvas').length,
            ring: (() => {
              const element = document.querySelector('.void');
              if (!element) return null;
              const boxes = [element, ...element.querySelectorAll('*')].map((node) => node.getBoundingClientRect()).filter((box) => box.width > 0 && box.height > 0);
              const box = boxes.sort((a, b) => a.width * a.height - b.width * b.height)[0];
              return box ? { x: Math.max(0, box.left), y: Math.max(0, box.top), width: Math.min(innerWidth, box.right) - Math.max(0, box.left), height: Math.min(innerHeight, box.bottom) - Math.max(0, box.top) } : null;
            })(),
          }));
          const label = `${theme} ${size.join('x')}`;
          t.check(response.status() === 404 && state.h1 === 'Page not found' && state.links === 4 && state.contexts === 0 && state.canvas === 0, `${label}: 404, H1, 4 links, no WebGL`, JSON.stringify({ status: response.status(), ...state, ring: undefined }));
          if (!state.ring) {
            t.check(false, `${label}: .void ring present`, 'missing (PAGES F14)');
            continue;
          }
          const withVoid = await shot(page, state.ring);
          await css(page, '.void{visibility:hidden!important}');
          const without = await shot(page, state.ring);
          const diff = compare(withVoid, without, { threshold: 8 });
          t.check(diff.changed > 2000, `${label}: hiding .void changes > 2,000 px by > 8`, `${diff.changed} px`);
        }
      }
      if (engine === 'chromium') {
        const { page } = await t.open('/no-such-page/', { forcedColors: 'active' });
        const display = await page.evaluate(() => (document.querySelector('.void') ? getComputedStyle(document.querySelector('.void')).display : 'missing'));
        t.check(display === 'none', 'forced colours: .void display none', display);
      }
    },
  },
  {
    id: 'AT-76',
    feature: 'F15',
    name: 'the subscribe script loads on intent',
    engines: CWF,
    async run(t) {
      const isScript = (url) => new URL(url).pathname === '/scripts/subscribe-form.js';
      for (const path of ['/', PERCY]) {
        const context = await t.context();
        const page = await context.newPage();
        const scripts = [];
        const posts = [];
        page.on('request', (request) => {
          if (isScript(request.url())) scripts.push(Date.now());
          if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/subscribe') posts.push(Date.now());
        });
        await page.goto(t.url(path), { waitUntil: 'load' });
        await sleep(1500);
        t.check(scripts.length === 0, `${path}: 0 script requests by load + 1.5 s`, String(scripts.length));
        await page.locator('#subscribe-email').focus();
        await sleep(800);
        t.check(scripts.length === 1, `${path}: one request after focus`, String(scripts.length));
        await page.locator('#subscribe-email').fill('reader@example.com');
        await page.keyboard.press('Enter');
        await sleep(1500);
        const after = await page.evaluate(() => ({ status: document.querySelector('.subscribe-status')?.textContent?.trim() ?? '', search: location.search }));
        t.check(posts.length === 1 && after.status !== '' && after.search === '', `${path}: one POST, status text, no query string`, JSON.stringify({ posts: posts.length, ...after }));
        await context.close();
      }
      const delayed = await t.context({
        route: async (routeHandle, request) => {
          if (!isScript(request.url())) return false;
          await sleep(1500);
          await routeHandle.continue().catch(() => {});
          return true;
        },
      });
      const page = await delayed.newPage();
      let scriptAt = null;
      const posts = [];
      page.on('requestfinished', (request) => {
        if (isScript(request.url())) scriptAt = Date.now();
      });
      page.on('request', (request) => {
        if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/subscribe') posts.push(Date.now());
      });
      await page.goto(t.url('/'), { waitUntil: 'load' });
      await page.locator('#subscribe-email').focus();
      await page.locator('#subscribe-email').fill('reader@example.com');
      await page.evaluate(() => document.querySelector('.subscribe-button').click());
      await sleep(3500);
      t.check(posts.length === 1 && scriptAt !== null && posts[0] >= scriptAt, 'delayed script: no POST before it, then exactly one', JSON.stringify({ posts: posts.length, scriptAt, firstPost: posts[0] ?? null }));
    },
  },
  {
    id: 'AT-77',
    feature: 'F16a',
    name: 'the CSP is enforced and nothing violates it',
    engines: CWF,
    async run(t) {
      const { response } = await t.open('/', {}, { waitUntil: 'domcontentloaded' });
      const headers = response.headers();
      t.check(Boolean(headers['content-security-policy']) && !headers['content-security-policy-report-only'], '/ sends content-security-policy, not report-only', Object.keys(headers).filter((name) => name.startsWith('content-security')).join(', ') || 'no CSP header');
      await sweep(t, 'dark');
      const { page } = await depart(t, '/?gl=force,t0#realms');
      await page.waitForURL((url) => url.pathname === '/writing/', { timeout: 10_000 }).catch(() => {});
      await page.waitForLoadState('load');
      await sleep(1000);
      t.note('flight with handoff swept');
    },
  },
  {
    id: 'AT-78',
    feature: 'F16b',
    name: 'the scene and the plaques move toward the pointer',
    engines: CWF,
    async run(t) {
      const { page } = await openLive(t, '/?gl=force,t0#realms');
      const at = async (fx, fy) => {
        const from = await mark(page);
        await page.mouse.move(1440 * fx, 900 * fy, { steps: 3 });
        await settle(page, from, `pointer ${fx},${fy}`);
        return plaqueOffsets(page);
      };
      const right = await at(0.85, 0.5);
      const left = await at(0.15, 0.5);
      const low = await at(0.5, 0.85);
      const high = await at(0.5, 0.15);
      const rows = Object.keys(right).map((id) => {
        const dx = right[id] && left[id] ? right[id][0] - left[id][0] : Number.NaN;
        const dy = low[id] && high[id] ? low[id][1] - high[id][1] : Number.NaN;
        return { id, dx, dy };
      });
      t.check(rows.length === 4 && rows.every((row) => row.dx >= 8 && row.dy >= 4), 'every plaque: x(right) − x(left) >= 8, y(low) − y(high) >= 4', rows.map((row) => `${row.id} ${row.dx.toFixed(1)}/${row.dy.toFixed(1)}`).join(', '));
    },
  },
  {
    id: 'AT-79',
    feature: 'F16c',
    name: 'the light lip reaches 3:1 on a phone',
    engines: CWF,
    variants: ['phone'],
    async run(t) {
      for (const path of ['/?gl=force,t1', '/?gl=off']) {
        const live = path.includes('force');
        const { page } = live ? await openLive(t, path, { theme: 'light' }) : await t.open(path, { theme: 'light' });
        if (!live) await sleep(1500);
        const ring = await posterRing(page);
        await css(page, HIDE_OVERLAYS);
        await sleep(200);
        const image = await shot(page);
        const dpr = image.width / page.viewportSize().width;
        const ratios = [];
        for (let ray = 0; ray < 72; ray += 1) {
          const angle = (ray / 72) * 2 * Math.PI;
          let lip = null;
          for (let radius = 0.81 * ring.r * dpr; radius <= 1.015 * ring.r * dpr; radius += 1) {
            const value = pixel(image, ring.x * dpr + radius * Math.cos(angle), ring.y * dpr + radius * Math.sin(angle));
            if (!lip || saturationOf(value) > saturationOf(lip)) lip = value;
          }
          const outside = ring.r * dpr + 12;
          const cyc = pixel(image, ring.x * dpr + outside * Math.cos(angle), ring.y * dpr + outside * Math.sin(angle));
          ratios.push(contrastRatio(lip, cyc));
        }
        const typical = median(ratios);
        t.check(typical >= 3, `${live ? 'live' : 'poster'}: median lip/cyc contrast >= 3.0`, typical.toFixed(2));
      }
    },
  },
  {
    id: 'AT-80',
    feature: 'F16d',
    name: 'solid stack on a phone, plates in the band',
    engines: CWF,
    variants: ['desktop', 'phone'],
    async run(t) {
      if (!t.phone) {
        const { page } = await openLive(t, '/?gl=force,t1#realms');
        return { status: 'INFO', evidence: `1440x900 hub plateMode ${(await requireProbe(page, t)).plateMode}` };
      }
      for (const theme of ['light', 'dark']) {
        const { page } = await openLive(t, '/?gl=force,t1#realms', { theme });
        const snapshot = await requireProbe(page, t);
        const points = await page.evaluate(() => {
          const p = document.querySelector('[data-world]').portalProbe;
          return [p.plateScreen?.(0), p.plateScreen?.(10), p.plateScreen?.(20)];
        });
        await css(page, `${HIDE_PLAQUES}.site-header{visibility:hidden!important}`);
        const image = await shot(page);
        const dpr = image.width / page.viewportSize().width;
        // A reversal counts once the profile has moved 8 levels back from its last extreme. Plate
        // stripes swing 100-130 levels every ~5 rows (24 reversals on the 1440x900 hub, all three
        // engines); the solid stack's shading drifts 2-10 levels, and WebKit adds 2-4 levels of
        // row-to-row jitter that a per-row sign test counted as stripes (9; 1-3 here).
        let changes = 0;
        if (points.every(Boolean)) {
          const top = Math.min(points[0].y, points[2].y) * dpr;
          const bottom = Math.max(points[0].y, points[2].y) * dpr;
          const level = (y) => luminance(pixel(image, points[1].x * dpr, y)) * 255;
          let direction = 0;
          let start = level(Math.floor(top));
          let extreme = start;
          for (let y = Math.floor(top) + 1; y <= bottom; y += 1) {
            const value = level(y);
            if (direction === 0) {
              if (Math.abs(value - start) >= 8) [direction, extreme] = [Math.sign(value - start), value];
            } else if ((value - extreme) * direction > 0) {
              extreme = value;
            } else if (Math.abs(value - extreme) >= 8) {
              changes += 1;
              [direction, extreme] = [-direction, value];
            }
          }
        }
        t.check(snapshot.plateMode === 'solid' && points.every(Boolean) && changes <= 6, `${theme} hub: solid, <= 6 reversals of >= 8 levels over the stack`, `mode ${snapshot.plateMode}, ${changes} reversals`);
        const band = await openLive(t, '/writing/?gl=force,t1', { theme });
        t.check((await requireProbe(band.page, t)).plateMode === 'plates', `${theme} /writing/ band: plates`);
      }
    },
  },
  {
    id: 'AT-81',
    feature: 'F16e',
    name: 'no debug_renderer_info warning; static on llvmpipe',
    engines: ['firefox'],
    async run(t) {
      const context = await t.context();
      const page = await context.newPage();
      const messages = [];
      page.on('console', (message) => messages.push(message.text()));
      await page.goto(t.url('/'));
      await until(page, () => document.querySelector('[data-world]')?.dataset.portalState === 'static', null, 20_000, 'static');
      await sleep(500);
      const data = await world(page);
      const warnings = messages.filter((text) => /debug_renderer_info/i.test(text));
      t.check(warnings.length === 0 && data.portalReason === 'software-renderer', '0 debug_renderer_info messages; software-renderer', `${warnings.length} messages; reason ${data.portalReason}`);
    },
  },
  {
    id: 'AT-82',
    feature: 'F16f',
    name: 'preserveDrawingBuffer only with the read token',
    engines: CWF,
    async run(t) {
      for (const [path, expected] of [['/?gl=force', false], ['/?gl=force,read', true]]) {
        const { page } = await t.open(path);
        await waitLive(page);
        const value = await page.evaluate(() => document.querySelector('canvas[data-engine]')?.getContext('webgl2')?.getContextAttributes()?.preserveDrawingBuffer ?? null);
        t.check(value === expected, `${path}: preserveDrawingBuffer ${expected}`, String(value));
      }
    },
  },
  {
    id: 'AT-83',
    feature: 'F16g',
    name: 'the 320x568 name clears the ring',
    engines: CWF,
    async run(t) {
      for (const theme of ['light', 'dark']) {
        for (const path of ['/?gl=off', '/?gl=force,t0']) await h1ClearsRing(t, { theme, path });
      }
    },
  },
  {
    id: 'AT-84',
    feature: 'F16h',
    name: 'the header survives text spacing at 320 px',
    engines: CWF,
    async run(t) {
      for (const theme of ['light', 'dark']) await textSpacing(t, theme, ['/', '/writing/', PERCY]);
    },
  },
  node('AT-85', 'F17', 'the CI workflow', (t) => {
    const file = resolve(root, '.github', 'workflows', 'astro-ci.yml');
    const yaml = readFileSync(file, 'utf8');
    const job = (name) => {
      const match = yaml.match(new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  [a-z][\\w-]*:\\n|$)`));
      return match ? match[1] : '';
    };
    const browsers = job('browsers');
    t.check(/\n\s*pull_request:/.test(`\n${yaml}`), 'pull_request trigger');
    t.check(/browser:\s*\[\s*chromium\s*,\s*webkit\s*,\s*firefox\s*\]/.test(browsers), 'job browsers with a chromium, webkit, firefox matrix');
    t.check(/playwright install --with-deps/.test(browsers), 'a playwright install --with-deps step');
    t.check(/check:world/.test(browsers), 'check:world runs');
    t.check(/xvfb-run[^\n]*check:world[^\n]*firefox|xvfb-run[^\n]*firefox/.test(browsers), 'Firefox under xvfb-run');
    t.check(Boolean(job('lighthouse')), 'job lighthouse');
  }),
  {
    id: 'AT-86',
    feature: 'F17',
    name: 'BASE mode against a preview',
    engines: C,
    async run(t) {
      if (!options.base) return { status: 'SKIP', evidence: 'needs BASE=<preview> (after deploy; not on every PR)' };
      const { page } = await t.open('/', {}, { waitUntil: 'domcontentloaded' });
      const outside = await page.evaluate(() => fetch('https://example.com/').then(() => 'reached', () => 'aborted'));
      t.check(!server && outside === 'aborted', 'no local server; other hosts aborted', `server ${server ? 'running' : 'none'}, example.com ${outside}`);
      const ran = report.rows.filter((row) => ['AT-3', 'AT-77'].includes(row.at)).map((row) => `${row.at} ${row.status}`);
      t.check(ran.length >= 2, 'AT-3 and AT-77 reported', ran.join(', ') || 'not selected');
    },
  },
];

// --- Shared AT bodies ---------------------------------------------------------------------------

async function sweep(t, theme) {
  const context = await t.context({ theme });
  const page = await context.newPage();
  const visit = async (path, live = false) => {
    await page.goto(t.url(path), { waitUntil: 'load' });
    if (live) {
      await waitLive(page);
      await settle(page, 0, path);
    } else await sleep(300);
  };
  const failures = [];
  const step = async (label, body) => {
    try {
      await body();
    } catch (error) {
      failures.push(`${label}: ${error.message.split('\n')[0]}`);
    }
  };
  await step('/', () => visit('/'));
  await step('/?gl=force,t1', () => visit('/?gl=force,t1', true));
  await step('/writing/', () => visit('/writing/'));
  await step('/writing/?gl=force,t1', () => visit('/writing/?gl=force,t1', true));
  await step('/projects/?gl=force,t1', () => visit('/projects/?gl=force,t1', true));
  for (const path of ['/about/', '/contact/', '/no-such-page/']) await step(path, () => visit(path));
  for (const path of MERMAID_POSTS) {
    await step(path, async () => {
      await visit(path);
      await scrollToEnd(page, 600);
      await sleep(1500);
    });
  }
  await step(PERCY, () => visit(PERCY));
  await step(TOP30, () => visit(TOP30));
  await step('Search on /writing/', async () => {
    await visit('/writing/');
    await openSearch(page);
    await page.keyboard.press('Escape');
  });
  t.check(failures.length === 0, `${theme} sweep steps`, failures.join('; '));
}

async function zoomChecks(t, width, height, theme) {
  const context = await t.context({ width, height, theme });
  const page = await context.newPage();
  for (const path of ['/', '/writing/', '/projects/', '/about/', PERCY]) {
    await page.goto(t.url(path), { waitUntil: 'load' });
    const scroll = await noHorizontalScroll(page);
    t.check(scroll.scrollWidth <= scroll.innerWidth, `${width}x${height}${theme ? ` ${theme}` : ''} ${path}: no horizontal scroll`, `${scroll.scrollWidth}/${scroll.innerWidth}`);
  }
  await context.close();
}

async function h1ClearsRing(t, { theme, path }) {
  const live = path.includes('force');
  const { page } = live ? await openLive(t, path, { width: 320, height: 568, theme }) : await t.open(path, { width: 320, height: 568, theme });
  if (!live) await sleep(500);
  const result = await page.evaluate(() => {
    const textBox = (selector) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const range = document.createRange();
      range.selectNodeContents(element);
      const box = range.getBoundingClientRect();
      return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    };
    return { h1: textBox('#gateway-heading'), lede: textBox('.gateway-lede'), motto: textBox('.gateway-motto') };
  });
  const ring = await posterRing(page);
  const meets = (box) => {
    const x = Math.max(box.left, Math.min(ring.x, box.right));
    const y = Math.max(box.top, Math.min(ring.y, box.bottom));
    return Math.hypot(x - ring.x, y - ring.y) < ring.r;
  };
  const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const boxes = [result.h1, result.lede, result.motto];
  t.check(Boolean(ring && result.h1) && !meets(result.h1), `${theme} ${path} 320x568: the H1 does not meet the ring`, `H1 ${JSON.stringify(result.h1)}, ring ${JSON.stringify(ring)}`);
  t.check(boxes.every(Boolean) && !overlap(boxes[0], boxes[1]) && !overlap(boxes[0], boxes[2]) && !overlap(boxes[1], boxes[2]), `${theme} ${path} 320x568: H1, lede and motto disjoint`);
}

async function textSpacing(t, theme, paths) {
  const context = await t.context({ width: 320, height: 640, theme });
  const page = await context.newPage();
  for (const path of paths) {
    await page.goto(t.url(path), { waitUntil: 'load' });
    const headerHeight = () => page.evaluate(() => document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0);
    const plain = await headerHeight();
    await css(page, TEXT_SPACING);
    await sleep(200);
    const result = await page.evaluate(() => {
      const controls = [...document.querySelectorAll('.site-header a, .site-header button')]
        .map((element) => element.getBoundingClientRect())
        .filter((box) => box.width > 0 && box.height > 0);
      let overlaps = 0;
      for (let i = 0; i < controls.length; i += 1) {
        for (let j = i + 1; j < controls.length; j += 1) {
          const a = controls[i];
          const b = controls[j];
          if (a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5) overlaps += 1;
        }
      }
      return {
        scroll: document.documentElement.scrollWidth <= innerWidth,
        overlaps,
        outside: controls.filter((box) => box.left < 0 || box.right > innerWidth).length,
        controls: controls.length,
      };
    });
    const spaced = await headerHeight();
    t.check(result.scroll && result.overlaps === 0 && result.outside === 0 && spaced <= 1.6 * plain, `${theme} ${path} 320x640 with text spacing`, `${JSON.stringify(result)}, header ${plain.toFixed(0)} → ${spaced.toFixed(0)}`);
  }
  await context.close();
}

async function activeOptionOutline(page) {
  return page.evaluate(() => {
    const option = document.querySelector('dialog[open] [role="option"][aria-selected="true"]');
    if (!option) return { style: 'none', width: 0 };
    const style = getComputedStyle(option);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
}

async function lipHue(page) {
  const ring = await posterRing(page);
  await page.evaluate((content) => {
    const tag = document.createElement('style');
    tag.id = 'h-hide';
    tag.textContent = content;
    document.head.append(tag);
  }, HIDE_OVERLAYS);
  await sleep(100);
  const image = await shot(page);
  await page.evaluate(() => document.getElementById('h-hide')?.remove());
  const token = await page.evaluate(() => getComputedStyle(document.querySelector('[data-world]')).getPropertyValue('--world-emissive'));
  const target = hueOf(parseColor(token));
  const hues = [];
  for (let ray = 0; ray < 72; ray += 1) {
    const angle = (ray / 72) * 2 * Math.PI;
    let best = null;
    for (let radius = 0.81 * ring.r; radius <= 1.015 * ring.r; radius += 1) {
      const value = pixel(image, ring.x + radius * Math.cos(angle), ring.y + radius * Math.sin(angle));
      if (!best || saturationOf(value) > saturationOf(best)) best = value;
    }
    const hue = hueOf(best);
    if (!Number.isNaN(hue)) hues.push(hue);
  }
  const middle = median(hues);
  const within = hues.filter((hue) => hueDistance(hue, target) <= 12).length;
  const ok = hueDistance(middle, target) <= 12 && within >= 0.9 * 72;
  return { ok, text: `token ${token.trim()} (${target.toFixed(1)}°), median ${middle?.toFixed?.(1)}°, ${within}/72 rays within 12°` };
}

/** Pixel regions for AT-41 at 1440x900 (device px at DPR 1), placed relative to the poster ring. */
function passRegions(image, ring) {
  const w = image.width;
  const h = image.height;
  const right = Math.min(w - 20, ring.x + ring.r + 60);
  return {
    backdrop: { x: right, y: Math.round(0.14 * h), width: Math.max(10, w - 20 - right), height: Math.round(0.06 * h) },
    floor: { x: Math.round(ring.x - 0.5 * ring.r), y: h - 40, width: Math.round(ring.r), height: 30 },
    nearFloor: { x: Math.round(ring.x - 0.5 * ring.r), y: h - 30, width: Math.round(ring.r), height: 20 },
    farFloor: { x: Math.round(ring.x - 0.5 * ring.r), y: Math.round(ring.y + 1.12 * ring.r), width: Math.round(ring.r), height: 12 },
    all: { x: 0, y: 0, width: w, height: h },
  };
}

function meanColour(image, region) {
  const sum = [0, 0, 0];
  let count = 0;
  for (let y = Math.max(0, region.y); y < Math.min(image.height, region.y + region.height); y += 1) {
    for (let x = Math.max(0, region.x); x < Math.min(image.width, region.x + region.width); x += 1) {
      const i = (y * image.width + x) * 4;
      sum[0] += image.data[i];
      sum[1] += image.data[i + 1];
      sum[2] += image.data[i + 2];
      count += 1;
    }
  }
  return sum.map((value) => value / Math.max(1, count));
}

function isGrey(image, region, tolerance) {
  for (let y = region.y; y < region.y + region.height; y += 3) {
    for (let x = region.x; x < region.x + region.width; x += 3) {
      const [r, g, b] = pixel(image, x, y);
      if (Math.max(r, g, b) - Math.min(r, g, b) > tolerance) return false;
    }
  }
  return true;
}

function fractionBelow(image, region, level) {
  let below = 0;
  let count = 0;
  for (let y = region.y; y < region.y + region.height; y += 1) {
    for (let x = region.x; x < region.x + region.width; x += 1) {
      const [r, g, b] = pixel(image, x, y);
      count += 1;
      if (Math.max(r, g, b) < level) below += 1;
    }
  }
  return below / Math.max(1, count);
}

function brightestHue(image, ring) {
  let best = [0, 0, 0];
  for (let angle = 0; angle < 360; angle += 2) {
    for (let radius = 0.81 * ring.r; radius <= 1.015 * ring.r; radius += 1) {
      const value = pixel(image, ring.x + radius * Math.cos((angle * Math.PI) / 180), ring.y + radius * Math.sin((angle * Math.PI) / 180));
      if (value[0] + value[1] + value[2] > best[0] + best[1] + best[2]) best = value;
    }
  }
  return hueOf(best);
}

/**
 * The 10%–90% width of the sharpest edge outside the profile's extreme (inside → outside): on a
 * phone, the outer edge of the lit lip. The edge runs while the profile keeps changing in the same
 * direction at a quarter of its steepest step or more, so its levels are the plateaus on either
 * side. Measured from the extreme to the far background (the first version), the 10% level lay
 * past the steel band that the portrait camera sees above the ring and past the emissive glow in
 * dark, so geometry read as blur: 6–11 device px on the upper rays of a refined frame whose edges
 * step in 2–3 px. Calibrated on a WebKit phone (light, dark): the refined frame measures 1.6, a
 * frame rendered at a quarter of device resolution and upscaled bilinearly (the motion scale of
 * t1) 3.7–4.1, a sixth 3.9–6.2.
 */
function edgeWidth(profile) {
  const n = profile.length;
  const outside = profile.slice(-4).reduce((a, b) => a + b, 0) / 4;
  let peak = 0;
  let peakAt = -1;
  for (let i = 0; i < n - 4; i += 1) {
    const delta = Math.abs(profile[i] - outside);
    if (delta > peak) {
      peak = delta;
      peakAt = i;
    }
  }
  if (peak < 0.02) return Number.NaN;
  let step = -1;
  let slope = 0;
  for (let i = peakAt; i < n - 1; i += 1) {
    const s = Math.abs(profile[i + 1] - profile[i]);
    if (s > slope) {
      slope = s;
      step = i;
    }
  }
  const dir = Math.sign(profile[step + 1] - profile[step]);
  const floor = 0.25 * slope;
  let a = step;
  while (a > peakAt && (profile[a] - profile[a - 1]) * dir >= floor) a -= 1;
  let b = step + 1;
  while (b < n - 1 && (profile[b + 1] - profile[b]) * dir >= floor) b += 1;
  const low = profile[a];
  const height = profile[b] - low;
  if (Math.abs(height) < 0.02) return Number.NaN;
  const crossing = (fraction) => {
    const level = low + fraction * height;
    for (let i = a; i < b; i += 1) {
      const p = (profile[i] - level) * dir;
      const q = (profile[i + 1] - level) * dir;
      if (p <= 0 && q > 0) return i - p / Math.max(1e-6, q - p);
    }
    return Number.NaN;
  };
  return crossing(0.9) - crossing(0.1);
}

function cropImage(image, box, pad) {
  const x0 = Math.max(0, Math.floor(box.x - pad));
  const y0 = Math.max(0, Math.floor(box.y - pad));
  const x1 = Math.min(image.width, Math.ceil(box.x + box.width + pad));
  const y1 = Math.min(image.height, Math.ceil(box.y + box.height + pad));
  const width = Math.max(1, x1 - x0);
  const height = Math.max(1, y1 - y0);
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) data.set(image.data.subarray(((y0 + y) * image.width + x0) * 4, ((y0 + y) * image.width + x0 + width) * 4), y * width * 4);
  return { width, height, data };
}

async function stackRegion(page) {
  const points = await page.evaluate(() => {
    const p = document.querySelector('[data-world]').portalProbe;
    return p?.plateScreen ? [0, 10, 20].map((i) => p.plateScreen(i)).filter(Boolean) : [];
  });
  if (!points.length) return { x: 0, y: 0, width: 1440, height: 900 };
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const x = Math.max(0, Math.min(...xs) - 80);
  const y = Math.max(0, Math.min(...ys) - 60);
  return { x, y, width: Math.max(...xs) + 80 - x, height: Math.max(...ys) + 60 - y };
}

const fmt = (colour) => `(${colour.map((value) => Math.round(value)).join(', ')})`;

// --- Runner ------------------------------------------------------------------------------------

const report = new Report({ engine: ENGINE_LETTER[engine] });
let server = null;

function selected(at) {
  if (options.only && !options.only.has(at.id)) return [];
  if (options.skip.has(at.id)) return [];
  if (at.node) return engine === 'chromium' && options.phone !== 'only' ? ['node'] : [];
  const variants = at.variants ?? ['desktop'];
  return variants.filter((variant) => {
    if (variant === 'phone') {
      if (options.phone === 'none') return false;
      return (at.phoneEngines ?? at.engines).includes(engine);
    }
    if (options.phone === 'only') return false;
    return at.engines.includes(engine);
  });
}

const plan = ATS.flatMap((at) => selected(at).map((variant) => ({ at, variant })));

if (options.list) {
  for (const { at, variant } of plan) console.log(`${at.id}\t${at.feature}\t${variant}\t${at.name}`);
  console.log(`${plan.length} runs for ${engine}`);
  process.exit(0);
}

if (!options.base && !hasDist) {
  console.error('check-world: dist/index.html is missing. Run `pnpm build` first.');
  process.exit(1);
}

const playwright = loadPlaywright();
if (!playwright) {
  console.error('check-world: playwright is not installed (pnpm install, or npm i -g playwright@1.63.0).');
  process.exit(1);
}

const needsNodeFacts = plan.some(({ at }) => at.node || ['AT-4', 'AT-23', 'AT-43', 'AT-50', 'AT-55', 'AT-68', 'AT-73'].includes(at.id));
if (needsNodeFacts && !facts) {
  console.error('check-world: these tests read names from dist/; build it first (or run them without --base).');
  process.exit(1);
}

if (options.base) origin = options.base;
else {
  server = await serveDist({ distDir });
  origin = server.origin;
}

browser = plan.some(({ at }) => !at.node) ? await launch(playwright, engine) : null;
console.log(`check-world: ${engine}${options.phone === 'only' ? ' (phone only)' : ''} against ${origin}; ${plan.length} runs`);

// AT-0 first: without WebGL2 every engine test is FAIL, never SKIP.
const engineIds = new Set(ATS.filter((at) => !at.node && !['AT-0', 'AT-1', 'AT-5', 'AT-9', 'AT-10', 'AT-12', 'AT-23', 'AT-44', 'AT-45', 'AT-46', 'AT-47', 'AT-48', 'AT-49', 'AT-50', 'AT-51', 'AT-64', 'AT-68', 'AT-69', 'AT-70', 'AT-71', 'AT-73', 'AT-75', 'AT-76', 'AT-81', 'AT-84', 'AT-86'].includes(at.id)).map((at) => at.id));
const ordered = [...plan].sort((a, b) => (a.at.id === 'AT-0' ? -1 : b.at.id === 'AT-0' ? 1 : 0));
if (browser && !ordered.some(({ at }) => at.id === 'AT-0') && ordered.some(({ at }) => engineIds.has(at.id))) {
  ordered.unshift({ at: ATS[0], variant: 'desktop' });
}

// Never leave a server, a browser or a child script behind, even when interrupted.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.once(signal, () => {
    for (const child of children) stopGroup(child);
    const forced = setTimeout(() => process.exit(signal === 'SIGINT' ? 130 : 143), 8000);
    forced.unref();
    const grace = children.size ? sleep(3000) : null;
    Promise.allSettled([browser?.close(), server?.close(), grace]).then(() => process.exit(signal === 'SIGINT' ? 130 : 143));
  });
}
process.on('exit', () => {
  for (const child of children) killGroup(child);
});

const PER_TEST_TIMEOUT = 20 * 60_000;

for (const { at, variant } of ordered) {
  const test = new Test(at, variant);
  const started = Date.now();
  let outcome;
  if (DEFERRED_ATS.has(at.id)) {
    outcome = { status: 'SKIP', evidence: DEFERRED_REASON };
  } else if (engineIds.has(at.id) && glAvailable === false) {
    outcome = { status: 'FAIL', evidence: 'AT-0: WebGL2 is not creatable in this browser, so every engine test fails' };
  } else {
    try {
      let timer;
      const result = await Promise.race([
        Promise.resolve(at.run(test, variant)),
        new Promise((_, fail) => {
          timer = setTimeout(() => fail(new Error(`test timeout after ${PER_TEST_TIMEOUT / 60_000} min`)), PER_TEST_TIMEOUT);
        }),
      ]).finally(() => clearTimeout(timer));
      if (result?.status) outcome = { status: result.status, evidence: result.evidence };
    } catch (error) {
      const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
      test.failures.push(`error: ${message}${test.lastProbe ? `; last probe ${JSON.stringify(test.lastProbe).slice(0, 300)}` : ''}`);
    }
    await test.close();
    if (test.console.length) test.failures.push(`H3: ${test.console.slice(0, 3).join(' | ')}${test.console.length > 3 ? ` (+${test.console.length - 3})` : ''}`);
    const hits = Object.entries(test.allowHits).map(([id, count]) => `${id}×${count}`);
    if (!outcome) {
      outcome = test.failures.length
        ? { status: 'FAIL', evidence: test.failures.join('; ') }
        : { status: 'PASS', evidence: test.notes.join('; ') };
    } else if (outcome.status !== 'FAIL' && test.failures.length) {
      outcome = { status: 'FAIL', evidence: test.failures.join('; ') };
    }
    if (hits.length) outcome.evidence = `${outcome.evidence ?? ''} [allowlist ${hits.join(', ')}]`.trim();
  }
  report.add({ at: at.id, feature: at.feature, name: at.name, variant: variant === 'desktop' ? '' : variant === 'phone' ? 'P' : 'N', status: outcome.status, evidence: `${outcome.evidence ?? ''} (${((Date.now() - started) / 1000).toFixed(1)} s)` });
}

await browser?.close();
await server?.close();

const counts = report.counts();
console.log(`\n${report.table()}\n`);
console.log(`check-world ${engine}: ${counts.PASS} passed, ${counts.FAIL} failed, ${counts.SKIP} skipped, ${counts.INFO} info.`);
if (options.json) writeFileSync(options.json, `${JSON.stringify({ engine, origin, counts, rows: report.rows }, null, 2)}\n`);
if (counts.FAIL > 0 && !options.allowRed) process.exit(1);
