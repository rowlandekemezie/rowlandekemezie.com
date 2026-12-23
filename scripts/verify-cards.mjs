// Engine-rendered share cards (DESIGN-2.md F12, AT-66). Node only: it checks the committed files
// and their sidecar, so CI never needs WebGL.
//
// - Every card in public/social/cards.json is a 1200x630 JPEG of at most 61,440 B, built to dist/.
// - Every drawn string has a source that resolves to exactly that string: a site.ts key, a realm
//   label on /, a post title, or a ledger line.
// - Posts without their own image point og:image and twitter:image at their /social/post-<slug>.jpg;
//   posts with one keep it. /, /writing/, /projects/ and /about/ use their realm cards.
// - Sidecar geometry: no object in the pick map within one 32 px cell of the caption box; the
//   subject is in the map and never on its outer ring; each caption layer's worst contrast is at
//   least 3 (24 px text and larger) or 4.5; no caption layer escapes the caption box.
//
// Usage: node scripts/verify-cards.mjs [--social <dir>]   (after pnpm build; render with pnpm cards:render)
// --social reads the cards from another directory, for checking a render before it is committed.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const distDir = resolve(root, 'dist');
const socialFlag = process.argv.indexOf('--social');
const socialDir = resolve(root, socialFlag > 0 ? process.argv[socialFlag + 1] : 'public/social');
const sidecarPath = resolve(socialDir, 'cards.json');
const ORIGIN = 'https://rowlandekemezie.com';
const MAX_BYTES = 61_440;
const failures = [];
const fail = (message) => failures.push(message);

if (!existsSync(sidecarPath)) {
  console.error(`FAIL ${sidecarPath} is missing: the cards have not been rendered (pnpm build && pnpm cards:render).`);
  process.exit(1);
}

const sidecar = JSON.parse(readFileSync(sidecarPath, 'utf8'));
const cards = sidecar.cards ?? [];
const siteSource = readFileSync(resolve(root, 'src/lib/site.ts'), 'utf8');
const ledger = JSON.parse(readFileSync(resolve(root, 'src/lib/lines.data.json'), 'utf8'));
const homeHtml = readFileSync(resolve(distDir, 'index.html'), 'utf8');

const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, json]) => [JSON.parse(json)].flat());
const meta = (html, attribute, name) => html.match(new RegExp(`<meta ${attribute}="${name}" content="([^"]*)"`))?.[1];

const resolveSource = (source) => {
  const at = source.search(/[.:]/);
  const kind = at < 0 ? source : source.slice(0, at);
  const key = at < 0 ? '' : source.slice(at + 1);
  if (kind === 'site') {
    const match = siteSource.match(new RegExp(`\\b${key}:\\s*'((?:[^'\\\\]|\\\\.)*)'`));
    return match?.[1].replace(/\\'/g, "'");
  }
  if (kind === 'realm') return homeHtml.match(new RegExp(`data-realm-link="${key}"[^>]*>([^<]+)<`))?.[1].trim();
  if (kind === 'post') {
    const file = resolve(distDir, 'posts', key, 'index.html');
    return existsSync(file) ? jsonLd(readFileSync(file, 'utf8')).find((node) => node['@type'] === 'BlogPosting')?.headline : undefined;
  }
  if (kind === 'line') return ledger.find((line) => line.id === key)?.text;
  return undefined;
};

// Files and strings.
for (const card of cards) {
  const name = card.file?.replace(/^\/social\//, '');
  const file = resolve(socialDir, name ?? '');
  if (!name || !existsSync(file)) {
    fail(`${card.file}: not in ${socialDir}`);
    continue;
  }
  if (!existsSync(resolve(distDir, 'social', name))) fail(`${card.file}: not built to dist/social`);
  const metadata = await sharp(file).metadata();
  if (metadata.format !== 'jpeg' || metadata.width !== 1200 || metadata.height !== 630) {
    fail(`${card.file}: ${metadata.format} ${metadata.width}x${metadata.height}, expected a 1200x630 JPEG`);
  }
  const bytes = readFileSync(file).length;
  if (bytes > MAX_BYTES) fail(`${card.file}: ${bytes} B > ${MAX_BYTES} B`);

  for (const string of card.strings ?? []) {
    const resolved = resolveSource(string.source ?? '');
    if (resolved !== string.text) fail(`${card.file}: “${string.text}” has source ${string.source}, which resolves to ${resolved === undefined ? 'nothing' : `“${resolved}”`}`);
  }
  for (const layer of card.caption?.layers ?? []) {
    if (!(card.strings ?? []).some((string) => string.text === layer.text)) fail(`${card.file}: caption layer “${layer.text}” is not a listed string`);
  }

  // Geometry.
  const pick = card.pick ?? [];
  const cell = card.cell ?? 32;
  const box = card.caption?.box;
  const codes = sidecar.pickCodes ?? {};
  if (!box || pick.length === 0) {
    fail(`${card.file}: no caption box or pick map`);
    continue;
  }
  const x0 = Math.floor((box.x - cell) / cell);
  const x1 = Math.floor((box.x + box.width + cell - 1) / cell);
  const y0 = Math.floor((box.y - cell) / cell);
  const y1 = Math.floor((box.y + box.height + cell - 1) / cell);
  for (let row = Math.max(0, y0); row <= Math.min(pick.length - 1, y1); row += 1) {
    for (let column = Math.max(0, x0); column <= Math.min(pick[row].length - 1, x1); column += 1) {
      if (pick[row][column] !== '.') fail(`${card.file}: pick cell (${row}, ${column}) “${pick[row][column]}” is within one cell of the caption box`);
    }
  }
  const subject = codes[card.subject];
  let present = false;
  pick.forEach((line, row) =>
    [...line].forEach((code, column) => {
      if (code !== subject) return;
      present = true;
      if (row === 0 || column === 0 || row === pick.length - 1 || column === line.length - 1) fail(`${card.file}: subject on the outer ring at (${row}, ${column})`);
    })
  );
  if (!present) fail(`${card.file}: subject ${card.subject} is not in the pick map`);
  for (const layer of card.caption.layers ?? []) {
    const floor = layer.fontPx >= 24 ? 3 : 4.5;
    if (!(layer.worstContrast >= floor)) fail(`${card.file}: “${layer.text}” worst contrast ${layer.worstContrast} < ${floor}`);
  }
  if (card.caption.escapes !== 0) fail(`${card.file}: ${card.caption.escapes} caption layer(s) escape the caption box`);
}

// Wiring.
const cardFile = (path) => cards.find((card) => card.path === path)?.file;
for (const [path, file] of [['/', '/social/home.jpg'], ['/writing/', '/social/writing.jpg'], ['/projects/', '/social/projects.jpg'], ['/about/', '/social/about.jpg']]) {
  if (cardFile(path) !== file) fail(`cards.json has no ${file} for ${path}`);
  const html = readFileSync(resolve(distDir, `.${path}index.html`), 'utf8');
  for (const [attribute, name] of [['property', 'og:image'], ['name', 'twitter:image']]) {
    if (meta(html, attribute, name) !== `${ORIGIN}${file}`) fail(`${path}: ${name} is ${meta(html, attribute, name)}, expected ${ORIGIN}${file}`);
  }
}

for (const entry of readdirSync(resolve(distDir, 'posts'), { withFileTypes: true })) {
  const file = resolve(distDir, 'posts', entry.name, 'index.html');
  if (!entry.isDirectory() || !existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  const ownImage = jsonLd(html).find((node) => node['@type'] === 'BlogPosting')?.image;
  const expected = ownImage ? undefined : `${ORIGIN}/social/post-${entry.name}.jpg`;
  for (const [attribute, name] of [['property', 'og:image'], ['name', 'twitter:image']]) {
    const actual = meta(html, attribute, name);
    if (expected && actual !== expected) fail(`/posts/${entry.name}/: ${name} is ${actual}, expected ${expected}`);
    if (expected && !existsSync(resolve(distDir, `social/post-${entry.name}.jpg`))) fail(`/posts/${entry.name}/: ${expected} is not built`);
    if (!expected && !actual?.startsWith(`${ORIGIN}/_astro/`)) fail(`/posts/${entry.name}/: has its own image but ${name} is ${actual}`);
  }
}

console.log(`Cards: ${cards.length} in the sidecar.`);
if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  console.error(`Card verification failed: ${failures.length} problem(s).`);
  process.exit(1);
}
console.log('Card verification passed.');
