// Shared browser harness for scripts/check-world.mjs and scripts/check-portal.mjs
// (docs/portal/DESIGN-2.md F17, rules H1 to H9). It owns everything that must behave the same in
// every acceptance test: where Playwright comes from, how each engine is launched, the hermetic
// network, the console rules, the in-page counters, SETTLE, and the pixel maths.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';

const require = createRequire(import.meta.url);

export const ENGINES = ['chromium', 'webkit', 'firefox'];
export const ENGINE_LETTER = { chromium: 'C', webkit: 'W', firefox: 'F' };

/** P: 390x844 at DPR 3, plus isMobile and hasTouch where the engine supports them (not Firefox). */
export function phoneOptions(engine) {
  return {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    ...(engine === 'firefox' ? {} : { isMobile: true, hasTouch: true }),
  };
}

/** SETTLE's convergence timeout (H4): 90 s on Chromium's SwiftShader, 30 s elsewhere. */
export const settleTimeout = (engine) => (engine === 'chromium' ? 90_000 : 30_000);

/** Playwright: the repo's devDependency first, then a global install. Null when neither exists. */
export function loadPlaywright() {
  const candidates = [process.cwd()];
  try {
    candidates.push(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim());
  } catch {
    // no npm on PATH: the local install is the only candidate
  }
  for (const root of candidates) {
    try {
      return require(require.resolve('playwright', { paths: [root] }));
    } catch {
      // try the next root
    }
  }
  return null;
}

/** axe-core: a global install, else the copy Lighthouse (a devDependency) brings. Null otherwise. */
export function resolveAxe() {
  const roots = [];
  try {
    roots.push(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim());
  } catch {
    // no npm on PATH
  }
  for (const root of roots) {
    try {
      return require.resolve('axe-core/axe.min.js', { paths: [root] });
    } catch {
      // next
    }
  }
  const lighthouse = resolve(process.cwd(), 'node_modules', 'lighthouse');
  if (!existsSync(lighthouse)) return null;
  try {
    return createRequire(resolve(realpathSync(lighthouse), 'package.json')).resolve('axe-core/axe.min.js');
  } catch {
    return null;
  }
}

/**
 * Launch one engine. Firefox runs headed under Xvfb with software GL and WebGL forced on (H8);
 * the caller makes sure DISPLAY is set (check-world re-executes itself under xvfb-run).
 */
export function launch(playwright, engine) {
  if (engine === 'firefox') {
    return playwright.firefox.launch({
      headless: false,
      env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' },
      // The update check is the browser's own traffic, outside page routing (H2); keep it off.
      firefoxUserPrefs: { 'webgl.force-enabled': true, 'app.update.disabledForTesting': true, 'app.update.auto': false },
    });
  }
  return playwright[engine].launch();
}

// --- In-page instrumentation (H4): runs before any page script ------------------------------

export const PORTAL_EVENTS = [
  'portal:state',
  'portal:phase',
  'portal:firstframe',
  'portal:converged',
  'portal:refine',
  'portal:shading',
];

/** Init script. Everything it records lives on window.__h. */
export function instrument(events) {
  const h = {
    raf: 0,
    draws: 0,
    contexts: 0,
    events: [],
    frames: [],
    timeFrames: false,
    after: [],
    rafOff: false,
  };
  Object.defineProperty(window, '__h', { value: h, configurable: true });

  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function counted(type, ...rest) {
    if (/webgl/i.test(String(type)) && !this.__counted) {
      this.__counted = true;
      h.contexts += 1;
    }
    return getContext.call(this, type, ...rest);
  };
  if (typeof OffscreenCanvas === 'function') {
    const offscreen = OffscreenCanvas.prototype.getContext;
    OffscreenCanvas.prototype.getContext = function countedOffscreen(type, ...rest) {
      if (/webgl/i.test(String(type))) h.contexts += 1;
      return offscreen.call(this, type, ...rest);
    };
  }
  for (const proto of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!proto) continue;
    for (const name of ['drawArrays', 'drawElements']) {
      const draw = proto.prototype[name];
      proto.prototype[name] = function countedDraw(...args) {
        h.draws += 1;
        return draw.apply(this, args);
      };
    }
  }

  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    if (h.rafOff) return 0;
    return raf((time) => {
      h.raf += 1;
      const start = performance.now();
      try {
        return callback(time);
      } finally {
        if (h.timeFrames) h.frames.push({ at: start, ms: performance.now() - start });
        if (h.after.length) {
          const pending = h.after;
          h.after = [];
          for (const fn of pending) {
            try {
              fn();
            } catch {
              // a sampler must never break the page
            }
          }
        }
      }
    });
  };

  const safe = (value) => {
    try {
      return JSON.parse(JSON.stringify(value ?? null));
    } catch {
      return null;
    }
  };
  for (const type of events) {
    window.addEventListener(type, (event) => h.events.push({ type, at: performance.now(), detail: safe(event.detail) }), true);
  }
  // Every CSP violation becomes a console error, so H3 fails it on any page of any test.
  document.addEventListener(
    'securitypolicyviolation',
    (event) => console.error(`securitypolicyviolation ${event.violatedDirective} ${event.blockedURI}`),
    true
  );
}

// --- Console rules (H3) ----------------------------------------------------------------------

export const ALLOWLIST = [
  {
    id: 'webkit-prefetch-insecure',
    engine: 'webkit',
    test: (text, env) => /Prefetch request denied: URL must be secure/.test(text) && env.origin.startsWith('http://127.0.0.1'),
  },
  {
    // A deliberately missing page (AT-3, AT-4, AT-75 visit /no-such-page/) answers 404 by design
    // (H1). Chromium logs the document's own status as a console error; nothing failed. WebKit
    // reports it late, when the page has already moved on (or closed), so the failed URL decides:
    // the message's own location, or the page when the message has none.
    id: 'document-404',
    engine: '*',
    test: (text, env) => {
      const failed = env.location || env.page || '';
      return /status of 404/.test(text) && /^https?:/.test(failed) && new URL(failed).pathname.endsWith('/no-such-page/');
    },
  },
  {
    id: 'chromium-readpixels-stall',
    engine: 'chromium',
    test: (text, env) => /GPU stall due to ReadPixels/.test(text) && /SwiftShader/i.test(env.renderer ?? ''),
  },
];

/** Classify one console message: 'fail', an allowlist id, or null (ignored). */
export function classifyConsole(type, text, env) {
  const relevant = type === 'error' || /deprecat/i.test(text) || /GPU stall due to ReadPixels/.test(text);
  if (!relevant) return null;
  const allowed = ALLOWLIST.find((entry) => (entry.engine === '*' || entry.engine === env.engine) && entry.test(text, env));
  if (allowed) return allowed.id;
  if (type !== 'error' && !/deprecat/i.test(text)) return null;
  if (env.expect?.some((pattern) => pattern.test(text))) return 'expected';
  return 'fail';
}

// --- Pixels (H7) -----------------------------------------------------------------------------

/** Decode an 8-bit, non-interlaced PNG (what page.screenshot writes) to RGBA. */
export function decodePng(buffer) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('latin1', offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
      if (data[8] !== 8 || data[12] !== 0) throw new Error('decodePng: only 8-bit non-interlaced PNGs');
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    offset += 12 + length;
  }
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error(`decodePng: colour type ${colorType}`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = new Uint8Array(width * height * 4);
  const previous = new Uint8Array(stride);
  const line = new Uint8Array(stride);
  for (let y = 0; y < height; y += 1) {
    const base = y * (stride + 1);
    const filter = raw[base];
    for (let x = 0; x < stride; x += 1) {
      const value = raw[base + 1 + x];
      const left = x >= channels ? line[x - channels] : 0;
      const up = previous[x];
      const upLeft = x >= channels ? previous[x - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        predicted = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      line[x] = (value + predicted) & 255;
    }
    for (let x = 0; x < width; x += 1) {
      const target = (y * width + x) * 4;
      const source = x * channels;
      if (channels >= 3) {
        out[target] = line[source];
        out[target + 1] = line[source + 1];
        out[target + 2] = line[source + 2];
        out[target + 3] = channels === 4 ? line[source + 3] : 255;
      } else {
        out[target] = out[target + 1] = out[target + 2] = line[source];
        out[target + 3] = channels === 2 ? line[source + 1] : 255;
      }
    }
    previous.set(line);
  }
  return { width, height, data: out };
}

/** A screenshot of a CSS-px clip, decoded. Pixels are device pixels (clip × DPR). */
export async function shot(page, clip) {
  const rounded = clip
    ? { x: Math.max(0, clip.x), y: Math.max(0, clip.y), width: Math.max(1, clip.width), height: Math.max(1, clip.height) }
    : undefined;
  return decodePng(await page.screenshot({ clip: rounded, animations: 'disabled', caret: 'hide' }));
}

export function pixel(image, x, y) {
  const px = Math.min(image.width - 1, Math.max(0, Math.round(x)));
  const py = Math.min(image.height - 1, Math.max(0, Math.round(y)));
  const index = (py * image.width + px) * 4;
  return [image.data[index], image.data[index + 1], image.data[index + 2]];
}

/**
 * Compare two equally sized images: mean absolute RGB difference, p95 of the per-pixel maximum
 * channel difference, and how many pixels changed by more than `threshold` (inside `region`,
 * a device-px rect, and in total).
 */
export function compare(a, b, { threshold = 24, region } = {}) {
  const width = Math.min(a.width, b.width);
  const height = Math.min(a.height, b.height);
  const histogram = new Uint32Array(256);
  let sum = 0;
  let changed = 0;
  let inside = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * a.width + x) * 4;
      const j = (y * b.width + x) * 4;
      const dr = Math.abs(a.data[i] - b.data[j]);
      const dg = Math.abs(a.data[i + 1] - b.data[j + 1]);
      const db = Math.abs(a.data[i + 2] - b.data[j + 2]);
      sum += dr + dg + db;
      const max = Math.max(dr, dg, db);
      histogram[max] += 1;
      if (max > threshold) {
        changed += 1;
        if (region && x >= region.x && x < region.x + region.width && y >= region.y && y < region.y + region.height) inside += 1;
      }
    }
  }
  const count = width * height;
  let seen = 0;
  let p95 = 0;
  for (let value = 0; value < 256; value += 1) {
    seen += histogram[value];
    if (seen >= 0.95 * count) {
      p95 = value;
      break;
    }
  }
  return { mean: sum / (3 * count), p95, changed, inside, count, sameSize: a.width === b.width && a.height === b.height };
}

// --- Colour ----------------------------------------------------------------------------------

export function parseColor(value) {
  const text = String(value ?? '').trim();
  const hex = text.match(/^#([0-9a-f]{3,8})$/i)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex;
    return [0, 2, 4].map((offset) => Number.parseInt(full.slice(offset, offset + 2), 16));
  }
  const rgb = text.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (rgb) return rgb.slice(1, 4).map(Number);
  const srgb = text.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  return srgb ? srgb.slice(1, 4).map((channel) => Math.round(Number(channel) * 255)) : null;
}

export function hueOf([r, g, b]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return Number.NaN;
  const sector = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return (sector * 60 + 360) % 360;
}

export const hueDistance = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

export const saturationOf = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);

export function luminance([r, g, b]) {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function median(values) {
  if (!values.length) return Number.NaN;
  const sorted = [...values].sort((x, y) => x - y);
  return sorted[sorted.length >> 1];
}

export function percentile(values, p) {
  if (!values.length) return Number.NaN;
  const sorted = [...values].sort((x, y) => x - y);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

// --- The ledger's fragment rule (DESIGN-2.md F8), mirrored so tests can compute expected hrefs --

export function lineFragment(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const encode = (part) =>
    encodeURIComponent(part).replace(/-/g, '%2D').replace(/,/g, '%2C').replace(/&/g, '%26');
  if (words.length <= 8) return encode(words.join(' '));
  return `${encode(words.slice(0, 4).join(' '))},${encode(words.slice(-4).join(' '))}`;
}

export const lineHref = (line) => `/posts/${line.post}/#:~:text=${lineFragment(line.text)}`;

/** Read the ledger, or null when VOICE's data file does not exist yet. */
export function readLedger(root = process.cwd()) {
  const file = resolve(root, 'src', 'lib', 'lines.data.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

/** hubLine() from F8, over posts newest first: [{ href }] (post-search.json order). */
export function expectedHubLine(ledger, posts) {
  for (const post of posts) {
    const slug = post.href.replace(/^\/posts\/|\/$/g, '');
    const candidates = ledger.filter((line) => line.post === slug && line.uses.includes('hub'));
    if (!candidates.length) continue;
    const line = candidates.reduce((best, line) => (line.text.length < best.text.length ? line : best));
    return { line, title: post.title, href: lineHref(line) };
  }
  return null;
}

// --- Results ---------------------------------------------------------------------------------

export class Report {
  constructor({ engine, variant }) {
    this.engine = engine;
    this.variant = variant;
    this.rows = [];
  }

  add(row) {
    const full = { engine: this.engine, ...row };
    this.rows.push(full);
    const label = full.variant ? ` [${full.variant}]` : '';
    console.log(`${full.status} ${full.at} ${full.name}${label} ${full.evidence ?? ''}`.trimEnd());
    return full;
  }

  table() {
    const rows = this.rows.map((row) => [
      row.at,
      row.feature ?? '',
      `${row.engine}${row.variant ? ` ${row.variant}` : ''}`,
      row.status,
      (row.status === 'PASS' ? '' : row.evidence ?? '').replace(/\s+/g, ' ').slice(0, 140),
    ]);
    const header = ['AT', 'feature', 'engine', 'status', 'reason'];
    const widths = header.map((title, column) =>
      Math.min(column === 4 ? 140 : 40, Math.max(title.length, ...rows.map((row) => row[column].length)))
    );
    const line = (cells) => cells.map((cell, column) => cell.padEnd(widths[column])).join(' | ');
    return [line(header), widths.map((width) => '-'.repeat(width)).join('-|-'), ...rows.map(line)].join('\n');
  }

  counts() {
    const counts = { PASS: 0, FAIL: 0, SKIP: 0, INFO: 0 };
    for (const row of this.rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
    return counts;
  }
}

/** Reject after `ms` with a message, so every wait reports what it waited for (rule 9). */
export function withTimeout(promise, ms, what) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((_, fail) => {
      timer = setTimeout(() => fail(new Error(`timeout after ${ms} ms waiting for ${what}`)), ms);
    }),
  ]);
}

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
