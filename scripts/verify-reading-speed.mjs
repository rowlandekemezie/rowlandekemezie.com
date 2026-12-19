// AT-72 (DESIGN-2.md F13): reading pages load their lead image first and ship column-sized files.
//
// For every built post it checks the images inside the prose:
// - the first one is loading="eager" fetchpriority="high"; every later one is loading="lazy";
// - every image that Astro can serve smaller than its original has srcset and sizes, its smallest
//   candidate is at most 840w and has fewer bytes than its largest. An image no wider than the
//   smallest candidate width has one file only, and an SVG is the same file at every width, so a
//   srcset could not change what a reader downloads; those are listed as INFO, not failed;
// - the bytes a 412 px wide, DPR 1.75 phone downloads for each post's lead image (the smallest
//   candidate at least 721w, else the largest, else the src), summed over every post, stay within
//   500,000 B. One candidate per post: summed over every image the total is dominated by two
//   animated GIFs (2.6 MB) that Astro's image service passes through unresized at every width.
//
// Usage: node scripts/verify-reading-speed.mjs [--json]
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
const postsDir = resolve(distDir, 'posts');
const PHONE_NEEDS = Math.ceil(412 * 1.75); // 721 device px
const PHONE_BUDGET = 500_000;
const SMALLEST_MAX = 840;

const failures = [];
const info = [];
const fail = (post, message) => failures.push(`${post}: ${message}`);

const attr = (tag, name) => {
  const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'));
  return match ? match[1].replace(/&amp;/g, '&') : undefined;
};

const fileBytes = (url) => {
  const path = resolve(distDir, `.${decodeURI(url.split(/[?#]/)[0])}`);
  return existsSync(path) ? statSync(path).size : undefined;
};

const parseSrcset = (srcset) =>
  srcset
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [url, descriptor = ''] = entry.split(/\s+/);
      const width = /^\d+w$/.test(descriptor) ? Number(descriptor.slice(0, -1)) : NaN;
      return { url, width, bytes: fileBytes(url) };
    })
    .sort((a, b) => a.width - b.width);

// The prose is the element marked data-reading-prose; its end is the next sibling section.
const proseOf = (html) => {
  const start = html.indexOf('data-reading-prose');
  if (start < 0) return '';
  const end = html.indexOf('data-reading-completion', start);
  return html.slice(start, end > start ? end : undefined);
};

const posts = readdirSync(postsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(resolve(postsDir, entry.name, 'index.html')))
  .map((entry) => entry.name)
  .sort();

let phoneBytes = 0;
let images = 0;

for (const post of posts) {
  const html = readFileSync(resolve(postsDir, post, 'index.html'), 'utf8');
  const tags = proseOf(html).match(/<img\b[^>]*>/gi) ?? [];

  tags.forEach((tag, index) => {
    images += 1;
    const src = attr(tag, 'src') ?? '';
    const loading = attr(tag, 'loading');
    const priority = attr(tag, 'fetchpriority');
    const srcset = attr(tag, 'srcset');
    const sizes = attr(tag, 'sizes');
    const width = Number(attr(tag, 'width')) || 0;
    const label = `image ${index + 1} (${src.split('/').pop()})`;

    if (index === 0) {
      if (loading !== 'eager' || priority !== 'high') {
        fail(post, `${label} is the lead image but has loading="${loading}" fetchpriority="${priority}"`);
      }
    } else if (loading !== 'lazy' || priority) {
      fail(post, `${label} is not the lead image but has loading="${loading}" fetchpriority="${priority}"`);
    }

    const candidates = srcset ? parseSrcset(srcset) : [];
    const vector = /\.svg$/i.test(src.split(/[?#]/)[0]);

    if (candidates.some((candidate) => !Number.isFinite(candidate.width) || candidate.bytes === undefined)) {
      fail(post, `${label} has a srcset candidate without a w descriptor or a built file: ${srcset}`);
    }

    if (candidates.length >= 2 && !vector) {
      if (!sizes) fail(post, `${label} has a srcset but no sizes`);
      const [smallest] = candidates;
      const largest = candidates.at(-1);
      if (smallest.width > SMALLEST_MAX) fail(post, `${label} smallest candidate ${smallest.width}w > ${SMALLEST_MAX}w`);
      if (!(smallest.bytes < largest.bytes)) {
        // A flat diagram barely wider than the column (843 px) re-encodes larger when scaled down:
        // anti-aliased edges cost more than the pixels saved. Both candidates are column-sized then,
        // so that is information. Every other srcset whose small file is not smaller (an
        // unresized passthrough) still fails.
        if (largest.width <= smallest.width * 1.2) {
          info.push(`${post}: ${label} candidates ${smallest.width}w (${smallest.bytes} B) and ${largest.width}w (${largest.bytes} B) are both column-sized`);
        } else {
          fail(post, `${label} smallest candidate (${smallest.bytes} B) is not smaller than the largest (${largest.bytes} B)`);
        }
      }
    } else if (vector) {
      info.push(`${post}: ${label} is vector; one file serves every width`);
    } else if (width > SMALLEST_MAX) {
      fail(post, `${label} is ${width} px wide but has ${candidates.length} srcset candidate(s); it needs a column-sized one`);
    } else {
      info.push(`${post}: ${label} is ${width} px wide, one file is already column-sized`);
    }

    const pick = candidates.find((candidate) => candidate.width >= PHONE_NEEDS) ?? candidates.at(-1);
    const bytes = pick?.bytes ?? fileBytes(src);
    if (bytes === undefined) fail(post, `${label} src ${src} is not a built file`);
    else if (index === 0) phoneBytes += bytes;
  });
}

for (const line of info) console.log(`INFO ${line}`);
console.log(
  `Reading images: ${images} prose images in ${posts.length} posts; a 412 px DPR 1.75 phone downloads ${phoneBytes}/${PHONE_BUDGET} B of lead images.`
);

if (phoneBytes > PHONE_BUDGET) failures.push(`phone lead-image bytes ${phoneBytes} > ${PHONE_BUDGET}`);

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  console.error(`Reading speed verification failed: ${failures.length} problem(s).`);
  process.exit(1);
}

console.log('Reading speed verification passed.');
