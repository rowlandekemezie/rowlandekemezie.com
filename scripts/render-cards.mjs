// Engine-rendered share cards (DESIGN-2.md F12). Dev time only: CI checks the committed files
// with scripts/verify-cards.mjs and never needs WebGL.
//
// Renders, in Chromium at 1200x630 and the dark theme, from the built site:
//   home.jpg      the gateway ring            ?gl=force,t2,fixed
//   writing.jpg   the hub, the plate stack    ?gl=force,t2,fixed#realms
//   projects.jpg  the hub, the monolith
//   about.jpg     the hub, the pendulum
//   post-<slug>.jpg for every post without its own image (the hub, the plate stack)
// Each card is the converged scene with a caption of existing strings (site.ts keys, realm
// labels, post titles) placed where the scene is empty. public/social/cards.json records every
// drawn string with its source, the 32 px pick map of the crop, the caption box and each caption
// layer's worst contrast. A card is refused, never written, if its caption cannot be placed
// clear of the objects with enough contrast, or its subject is not whole in the crop.
//
// Usage:
//   pnpm build && node scripts/render-cards.mjs [--out public/social] [--only home,about]
//   node scripts/render-cards.mjs --check      re-render home and compare with the committed one
//
// Render from the final engine (after WORLD and RENDER land): the realm cards need its `fixed`
// token, so the camera does not follow the pointer while the pick map is sampled.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const distDir = resolve(root, 'dist');
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};
const check = args.includes('--check');
const outDir = resolve(root, check ? mkdtempSync(join(tmpdir(), 'cards-')) : option('--out', 'public/social'));
const only = option('--only', check ? 'home' : '')?.split(',').filter(Boolean) ?? [];

const WIDTH = 1200;
const HEIGHT = 630;
const CELL = 32;
const QUALITY = 84;
const MAX_BYTES = 61_440;
const PICK_CODES = { '': '.', portal: 'p', writing: 'w', projects: 'j', about: 'a', contact: 'c' };

// Playwright is installed globally on dev machines (DESIGN-2.md F17); it is not a dependency.
const loadPlaywright = async () => {
  try {
    return await import('playwright');
  } catch {
    const globalRoot = process.env.PLAYWRIGHT_GLOBAL_ROOT ?? '/opt/node22/lib/node_modules/';
    return createRequire(globalRoot)('playwright');
  }
};

// ---------------------------------------------------------------------------------------------
// Strings, each with its source.

const siteSource = readFileSync(resolve(root, 'src/lib/site.ts'), 'utf8');
const siteString = (key) => {
  const match = siteSource.match(new RegExp(`\\b${key}:\\s*'((?:[^'\\\\]|\\\\.)*)'`));
  if (!match) throw new Error(`render-cards: site.ts has no string ${key}`);
  return { text: match[1].replace(/\\'/g, "'"), source: `site.${key}` };
};

const homeHtml = readFileSync(resolve(distDir, 'index.html'), 'utf8');
const realmLabel = (id) => {
  const match = homeHtml.match(new RegExp(`data-realm-link="${id}"[^>]*>([^<]+)<`));
  if (!match) throw new Error(`render-cards: no realm link for ${id} on /`);
  return { text: match[1].trim(), source: `realm:${id}` };
};

const postsWithoutImage = () =>
  readdirSync(resolve(distDir, 'posts'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(resolve(distDir, 'posts', entry.name, 'index.html')))
    .map((entry) => {
      const html = readFileSync(resolve(distDir, 'posts', entry.name, 'index.html'), 'utf8');
      const article = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .flatMap(([, json]) => [JSON.parse(json)].flat())
        .find((node) => node?.['@type'] === 'BlogPosting');
      return { slug: entry.name, title: article?.headline, hasImage: Boolean(article?.image) };
    })
    .filter((post) => post.title && !post.hasImage)
    .sort((a, b) => (a.slug < b.slug ? -1 : 1));

const title = siteString('title');
const HUB = '/?gl=force,t2,fixed#realms';
const cards = [
  { name: 'home', path: '/', file: 'home.jpg', scene: '/?gl=force,t2,fixed', subject: 'portal', strings: [title, siteString('positioning')] },
  { name: 'writing', path: '/writing/', file: 'writing.jpg', scene: HUB, subject: 'writing', strings: [realmLabel('writing'), title] },
  { name: 'projects', path: '/projects/', file: 'projects.jpg', scene: HUB, subject: 'projects', strings: [realmLabel('projects'), title] },
  { name: 'about', path: '/about/', file: 'about.jpg', scene: HUB, subject: 'about', strings: [realmLabel('about'), title] },
  ...postsWithoutImage().map((post) => ({
    name: `post-${post.slug}`,
    path: `/posts/${post.slug}/`,
    file: `post-${post.slug}.jpg`,
    scene: HUB,
    subject: 'writing',
    strings: [{ text: post.title, source: `post:${post.slug}` }, title],
  })),
].filter((card) => only.length === 0 || only.includes(card.name));

// ---------------------------------------------------------------------------------------------
// A local server for dist/, and the browser.

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer((request, response) => {
  let file = join(distDir, decodeURIComponent(new URL(request.url, 'http://local').pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) {
    response.writeHead(404);
    response.end();
    return;
  }
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  response.end(readFileSync(file));
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const base = `http://127.0.0.1:${server.address().port}`;

const { chromium } = await loadPlaywright();
const browser = await chromium.launch();

const settleScript = () => {
  window.__raf = 0;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => raf((time) => {
    window.__raf += 1;
    callback(time);
  });
  window.__converged = false;
  addEventListener('portal:converged', () => (window.__converged = true), true);
  try {
    localStorage.setItem('rowland.theme', 'dark');
  } catch {}
};

// Converged, then no animation frame for 2 s (DESIGN-2.md H4).
async function settle(page) {
  await page.waitForFunction(() => window.__converged, null, { timeout: 120_000 });
  for (;;) {
    const before = await page.evaluate(() => window.__raf);
    await page.waitForTimeout(2000);
    if ((await page.evaluate(() => window.__raf)) === before) return;
  }
}

async function openScene(scene) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1, colorScheme: 'dark' });
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'static.cloudflareinsights.com') return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    return route.abort();
  });
  await context.addInitScript(settleScript);
  const page = await context.newPage();
  await page.goto(`${base}${scene}`);
  await settle(page);
  // Only the scene is drawn: every DOM layer over it is hidden (visibility keeps the layout).
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} [data-world] canvas{visibility:visible!important}' });
  await page.mouse.move(0, 0);
  return { context, page };
}

// The pick map: what the engine reports under the centre of each 32 px cell.
async function pickMap(page) {
  const columns = Math.ceil(WIDTH / CELL);
  const rows = Math.ceil(HEIGHT / CELL);
  const map = [];
  for (let row = 0; row < rows; row += 1) {
    let line = '';
    for (let column = 0; column < columns; column += 1) {
      const x = Math.min(WIDTH - 1, column * CELL + CELL / 2);
      const y = Math.min(HEIGHT - 1, row * CELL + CELL / 2);
      await page.mouse.move(x, y);
      const hit = await page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done(document.querySelector('[data-world]')?.dataset.portalHover ?? '')))
          )
      );
      line += PICK_CODES[hit] ?? '?';
    }
    map.push(line);
  }
  return map;
}

// ---------------------------------------------------------------------------------------------
// Caption placement.

const luminance = ([r, g, b]) => {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const cellsTouching = (box, pad) => {
  const cells = [];
  const x0 = Math.floor((box.x - pad) / CELL);
  const x1 = Math.floor((box.x + box.width + pad - 1) / CELL);
  const y0 = Math.floor((box.y - pad) / CELL);
  const y1 = Math.floor((box.y + box.height + pad - 1) / CELL);
  for (let row = y0; row <= y1; row += 1) for (let column = x0; column <= x1; column += 1) cells.push([row, column]);
  return cells;
};

const MARGIN = 56;
// A long post title can fill the free space at 46 px; the title steps down before any position is given
// up. Every step stays at 24 px or more, so the contrast floor for the title stays 3.
const TITLE_SIZES = [46, 40, 34];
const ANCHORS = [
  ['left', 'bottom'], ['left', 'top'], ['right', 'bottom'], ['right', 'top'], ['center', 'bottom'], ['center', 'top'],
];

async function placeCaption(page, strings, map, scene) {
  const { data: pixels, info } = await sharp(scene).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixel = (x, y) => {
    const offset = (Math.min(info.height - 1, Math.max(0, y)) * info.width + Math.min(info.width - 1, Math.max(0, x))) * 3;
    return [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
  };
  const rejected = [];

  for (const titlePx of TITLE_SIZES) for (const [horizontal, vertical] of ANCHORS) {
    const layout = await page.evaluate(
      ({ strings, horizontal, vertical, margin, titlePx }) => {
        document.getElementById('card-caption')?.remove();
        const styles = getComputedStyle(document.documentElement);
        const caption = document.createElement('div');
        caption.id = 'card-caption';
        caption.style.cssText = `position:fixed;z-index:2147483647;visibility:visible!important;max-width:560px;display:flex;flex-direction:column;gap:10px;${horizontal === 'center' ? 'left:50%;transform:translateX(-50%);text-align:center' : `${horizontal}:${margin}px;text-align:${horizontal}`};${vertical}:${margin}px`;
        strings.forEach((string, index) => {
          const layer = document.createElement('p');
          layer.textContent = string.text;
          layer.style.cssText = `margin:0;visibility:visible!important;color:${styles.getPropertyValue(index === 0 ? '--heading' : '--text').trim()};font:${index === 0 ? `600 ${titlePx}px/1.12 ${styles.getPropertyValue('--font-serif')}` : `400 24px/1.35 ${styles.getPropertyValue('--font-sans')}`}`;
          caption.append(layer);
        });
        document.body.append(caption);
        const rect = (element) => {
          const box = element.getBoundingClientRect();
          return { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) };
        };
        return {
          box: rect(caption),
          layers: [...caption.children].map((layer) => ({
            text: layer.textContent,
            box: rect(layer),
            fontPx: parseFloat(getComputedStyle(layer).fontSize),
            color: getComputedStyle(layer).color.match(/\d+/g).slice(0, 3).map(Number),
          })),
        };
      },
      { strings, horizontal, vertical, margin: MARGIN, titlePx }
    );

    const { box } = layout;
    const inside = (child) =>
      child.x >= box.x && child.y >= box.y && child.x + child.width <= box.x + box.width && child.y + child.height <= box.y + box.height;
    const escapes = layout.layers.filter((layer) => !inside(layer.box)).length;
    const blocked = cellsTouching(box, CELL).filter(([row, column]) => map[row]?.[column] && map[row][column] !== '.');
    const inFrame = box.x >= 0 && box.y >= 0 && box.x + box.width <= WIDTH && box.y + box.height <= HEIGHT;

    const layers = layout.layers.map((layer) => {
      let worst = Infinity;
      for (let y = layer.box.y; y < layer.box.y + layer.box.height; y += 2) {
        for (let x = layer.box.x; x < layer.box.x + layer.box.width; x += 2) worst = Math.min(worst, contrast(layer.color, pixel(x, y)));
      }
      return { text: layer.text, box: layer.box, fontPx: layer.fontPx, worstContrast: Number(worst.toFixed(2)) };
    });
    const lowContrast = layers.filter((layer) => layer.worstContrast < (layer.fontPx >= 24 ? 3 : 4.5));

    if (inFrame && escapes === 0 && blocked.length === 0 && lowContrast.length === 0) {
      return { anchor: `${horizontal}-${vertical}`, box, layers, escapes };
    }
    rejected.push(`${titlePx}px ${horizontal}-${vertical}: ${[!inFrame && 'outside the frame', escapes && `${escapes} escapes`, blocked.length && `${blocked.length} occupied cells`, lowContrast.length && 'low contrast'].filter(Boolean).join(', ')}`);
  }

  throw new Error(`no caption position works (${rejected.join('; ')})`);
}

// ---------------------------------------------------------------------------------------------

const subjectWhole = (map, subject) => {
  const code = PICK_CODES[subject];
  const rows = map.length;
  const columns = map[0].length;
  let present = false;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      if (map[row][column] !== code) continue;
      present = true;
      if (row === 0 || column === 0 || row === rows - 1 || column === columns - 1) return false;
    }
  }
  return present;
};

const maps = new Map();
const entries = [];
const failures = [];
// The JPEGs are written with the sidecar, and only when every card worked, so the two never disagree.
const jpegs = new Map();
const writeJpegs = () => {
  for (const [file, jpeg] of jpegs) writeFileSync(resolve(outDir, file), jpeg);
};
mkdirSync(outDir, { recursive: true });

try {
  for (const card of cards) {
    // Picking is geometry only, so the map comes from the cheapest tier at the same camera.
    if (!maps.has(card.scene)) {
      const picking = await openScene(card.scene.replace('t2', 't0'));
      try {
        maps.set(card.scene, await pickMap(picking.page));
      } finally {
        await picking.context.close();
      }
    }
    const { context, page } = await openScene(card.scene);
    try {
      const scene = await page.screenshot({ type: 'png' });
      const map = maps.get(card.scene);
      if (!subjectWhole(map, card.subject)) throw new Error(`subject ${card.subject} is not whole in the crop:\n${map.join('\n')}`);
      const caption = await placeCaption(page, card.strings, map, scene);
      const jpeg = await page.screenshot({ type: 'jpeg', quality: QUALITY });
      if (jpeg.length > MAX_BYTES) throw new Error(`${jpeg.length} B > ${MAX_BYTES} B`);
      jpegs.set(card.file, jpeg);
      entries.push({
        path: card.path,
        file: `/social/${card.file}`,
        scene: card.scene,
        subject: card.subject,
        strings: card.strings,
        crop: [0, 0, WIDTH, HEIGHT],
        cell: CELL,
        pick: map,
        caption,
        bytes: jpeg.length,
      });
      console.log(`card ${card.file}: ${jpeg.length} B, caption ${caption.anchor}`);
    } catch (error) {
      failures.push(`${card.file}: ${error.message}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

if (check) {
  writeJpegs();
  const committed = resolve(root, 'public/social/home.jpg');
  const fresh = resolve(outDir, 'home.jpg');
  if (!existsSync(committed) || !existsSync(fresh)) failures.push('--check needs public/social/home.jpg and a fresh render');
  else {
    const [a, b] = await Promise.all([committed, fresh].map((file) => sharp(file).removeAlpha().raw().toBuffer()));
    let sum = 0;
    for (let index = 0; index < a.length; index += 1) sum += Math.abs(a[index] - b[index]);
    const mean = sum / a.length;
    console.log(`home re-render mean difference ${mean.toFixed(2)} (≤ 3)`);
    if (!(a.length === b.length && mean <= 3)) failures.push(`home re-render differs: mean ${mean.toFixed(2)}`);
  }
} else if (failures.length === 0) {
  // With --only, the other cards already in the sidecar are kept.
  const previous = existsSync(resolve(outDir, 'cards.json')) ? JSON.parse(readFileSync(resolve(outDir, 'cards.json'), 'utf8')).cards : [];
  const rendered = new Set(entries.map((entry) => entry.path));
  const all = [...previous.filter((entry) => !rendered.has(entry.path)), ...entries].sort((a, b) => (a.file < b.file ? -1 : 1));
  const sidecar = {
    version: 1,
    generator: 'scripts/render-cards.mjs',
    size: [WIDTH, HEIGHT],
    theme: 'dark',
    quality: QUALITY,
    pickCodes: PICK_CODES,
    cards: all,
  };
  writeJpegs();
  writeFileSync(resolve(outDir, 'cards.json'), `${JSON.stringify(sidecar, null, 2)}\n`);
  console.log(`wrote ${entries.length} card(s); cards.json lists ${all.length}, in ${outDir}`);
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exit(1);
}
