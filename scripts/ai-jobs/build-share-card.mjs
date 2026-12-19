#!/usr/bin/env node
// Draws the /ai-jobs/ share card (public/social/ai-jobs-card.png, 1200x630) from
// src/data/ai-jobs/explorer.json: the opening chart of US job categories by AI exposure
// and change in postings, next to the page title. Run it after build-explorer-data.mjs.
//
//   node scripts/ai-jobs/build-share-card.mjs
//
// Colours follow the site card (public/social/card.png) and the page's light theme.
// Text is drawn by librsvg through sharp, so it uses the fonts installed where this runs:
// the serif list starts with the site's own font and falls back to Caladea.

import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dataFile = join(root, 'src/data/ai-jobs/explorer.json');
const logoFile = join(root, 'public/logos/logo-1024.png');
const outFile = join(root, 'public/social/ai-jobs-card.png');

const W = 1200;
const H = 630;
const C = {
  bg: '#f7f5ef',
  heading: '#171810',
  text: '#25261d',
  muted: '#626456',
  grid: '#e7e3d8',
  axis: '#bdb9aa',
  umber: '#9a5b24',
  bar: '#b5641d',
  pos: '#0f8a6c',
  neg: '#b4452f',
};
const SERIF = "'Iowan Old Style', Caladea, Georgia, serif";
const SANS = "Inter, 'Helvetica Neue', Arial, sans-serif";

const explorer = JSON.parse(await readFile(dataFile, 'utf8'));
const year = String(new Date(`${explorer.lastDate}T00:00:00Z`).getUTCFullYear());
const us = explorer.countries.find((c) => c.code === 'US');
const market = us.market.byYear[year];
const cats = explorer.categories
  .filter((c) => c.countries.US?.byYear?.[year] !== undefined)
  .map((c) => ({ name: c.name, exposure: c.exposure, change: c.countries.US.byYear[year] }));
if (market === undefined || cats.length < 20) throw new Error(`Not enough US data for ${year}`);

const pct = (v) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${Math.round(Math.abs(v) * 100)}%`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const monthYear = new Date(`${explorer.lastDate}T00:00:00Z`).toLocaleDateString('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const lastDate = new Date(`${explorer.lastDate}T00:00:00Z`).toLocaleDateString('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const beat = cats.filter((c) => c.change >= market).length;
const trailed = cats.length - beat;

// Plot area, right two thirds.
const plot = { left: 592, right: 1132, top: 116, bottom: 492 };
const xMax = 0.9;
const changes = cats.map((c) => c.change).concat(market, 0);
const step = 0.2;
const yMin = Math.floor(Math.min(...changes) / step) * step;
const yMax = Math.max(Math.ceil(Math.max(...changes) / step) * step, 0.2);
const x = (v) => plot.left + (v / xMax) * (plot.right - plot.left);
const y = (v) => plot.top + (1 - (v - yMin) / (yMax - yMin)) * (plot.bottom - plot.top);
const ticks = [];
for (let t = yMax; t >= yMin - 1e-9; t -= step) ticks.push(Math.round(t * 100) / 100);

const parts = [];
const text = (s, attrs) =>
  parts.push(
    `<text ${Object.entries(attrs)
      .map(([k, v]) => `${k}="${v}"`)
      .join(' ')}>${esc(s)}</text>`,
  );

// Background and the site card's umber bar.
parts.push(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);
parts.push(`<rect y="606" width="${W}" height="24" fill="${C.bar}"/>`);

// Left column: eyebrow, title, dek, address.
text(`DATA STORY · ${monthYear.toUpperCase()}`, {
  x: 64,
  y: 92,
  fill: C.umber,
  'font-family': SANS,
  'font-size': 17,
  'font-weight': 700,
  'letter-spacing': 1.6,
});
text('The AI jobs', { x: 62, y: 178, fill: C.heading, 'font-family': SERIF, 'font-size': 66, 'font-weight': 700 });
text('ledger', { x: 62, y: 250, fill: C.heading, 'font-family': SERIF, 'font-size': 66, 'font-weight': 700 });
// The dek's second sentence is a claim about the data: stop if a refresh makes it false.
const mostExposed = [...cats].sort((a, b) => b.exposure - a.exposure).slice(0, 2);
if (market >= 0 || mostExposed.some((c) => c.change >= market)) {
  throw new Error('The card says postings fell and the two most exposed categories fell further. Rewrite it.');
}
const dek = [
  `US job postings are ${pct(market).slice(1)} below`,
  `the same weeks of ${explorer.baseYear}. The jobs`,
  'most exposed to AI fell further.',
];
dek.forEach((line, i) =>
  text(line, { x: 64, y: 320 + i * 36, fill: C.text, 'font-family': SANS, 'font-size': 25, 'font-weight': 400 }),
);
text('rowlandekemezie.com/ai-jobs', {
  x: 120,
  y: plot.bottom + 30,
  fill: C.umber,
  'font-family': SANS,
  'font-size': 22,
  'font-weight': 600,
});

// Chart: gridlines and y ticks.
for (const t of ticks) {
  const ty = Math.round(y(t)) + 0.5;
  const isZero = Math.abs(t) < 1e-9;
  parts.push(
    `<line x1="${plot.left}" x2="${plot.right}" y1="${ty}" y2="${ty}" stroke="${isZero ? C.axis : C.grid}" stroke-width="${isZero ? 1.5 : 1}"/>`,
  );
  text(isZero ? '0' : pct(t), {
    x: plot.left - 10,
    y: ty + 5,
    fill: C.muted,
    'font-family': SANS,
    'font-size': 14,
    'text-anchor': 'end',
  });
}
text(`Job postings vs the same weeks of ${explorer.baseYear}, US job categories`, {
  x: plot.left - 46,
  y: plot.top - 34,
  fill: C.muted,
  'font-family': SANS,
  'font-size': 15,
  'font-weight': 600,
});
text('Less exposed to AI', {
  x: plot.left,
  y: plot.bottom + 30,
  fill: C.muted,
  'font-family': SANS,
  'font-size': 15,
  'font-weight': 600,
});
text('More exposed →', {
  x: plot.right,
  y: plot.bottom + 30,
  fill: C.muted,
  'font-family': SANS,
  'font-size': 15,
  'font-weight': 600,
  'text-anchor': 'end',
});

// Label placement: each label takes the first candidate spot that clears every dot,
// every label already placed and the plot's edges.
const DOT_R = 7.5;
const dots = cats.map((c) => ({ ...c, cx: x(c.exposure), cy: y(c.change) }));
const placed = [];
// Measure each label by rendering it alone and trimming the empty space around it.
const widths = new Map();
const measure = async (s, size, weight = 400) => {
  const key = `${size}/${weight}/${s}`;
  if (!widths.has(key)) {
    const probe = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${size * 2}"><rect width="900" height="${size * 2}" fill="#fff"/><text x="10" y="${size * 1.4}" font-family="${SANS}" font-size="${size}" font-weight="${weight}">${esc(s)}</text></svg>`;
    const { info } = await sharp(Buffer.from(probe)).trim().toBuffer({ resolveWithObject: true });
    widths.set(key, info.width);
  }
  return widths.get(key);
};
const widthOf = (s, size, weight = 400) => {
  const w = widths.get(`${size}/${weight}/${s}`);
  if (w === undefined) throw new Error(`Label not measured: ${s}`);
  return w;
};
const boxOf = ({ x: tx, y: ty, anchor, lines, size, weight }) => {
  const w = Math.max(...lines.map((l) => widthOf(l, size, weight)));
  const x1 = anchor === 'end' ? tx - w : anchor === 'middle' ? tx - w / 2 : tx;
  return { x1: x1 - 3, x2: x1 + w + 3, y1: ty - size - 1, y2: ty + (lines.length - 1) * (size + 3) + 4 };
};
const hits = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
const clear = (box, ignore = []) =>
  box.x1 >= plot.left - 50 &&
  box.x2 <= plot.right + 4 &&
  box.y1 >= plot.top - 4 &&
  box.y2 <= plot.bottom - 2 &&
  !dots.some(
    (d) => !ignore.includes(d) && hits(box, { x1: d.cx - DOT_R - 2, x2: d.cx + DOT_R + 2, y1: d.cy - DOT_R - 2, y2: d.cy + DOT_R + 2 }),
  ) &&
  !placed.some((p) => hits(box, p));
const place = async (candidates, style, ignore) => {
  for (const c of candidates) for (const line of c.lines) await measure(line, style.size, style.weight);
  const spot = candidates.find((c) => clear(boxOf({ ...c, ...style }), ignore));
  if (!spot) throw new Error(`No room for label "${candidates[0].lines.join(' ')}"`);
  placed.push(boxOf({ ...spot, ...style }));
  return spot;
};
const drawLabel = ({ x: tx, y: ty, anchor, lines }, { size, weight, fill }) =>
  lines.forEach((line, i) =>
    text(line, {
      x: tx.toFixed(1),
      y: (ty + i * (size + 3)).toFixed(1),
      fill,
      'font-family': SANS,
      'font-size': size,
      'font-weight': weight,
      'text-anchor': anchor,
    }),
  );

// The market line.
const my = Math.round(y(market)) + 0.5;
parts.push(
  `<line x1="${plot.left}" x2="${plot.right}" y1="${my}" y2="${my}" stroke="${C.heading}" stroke-opacity="0.7" stroke-width="1.5" stroke-dasharray="7 5"/>`,
);
const marketText = [`All postings ${pct(market)}`];
const marketStyle = { size: 14, weight: 650, fill: C.heading };
const marketSpot = await place(
  [
    { x: plot.right, y: my - 8, anchor: 'end', lines: marketText },
    { x: plot.left + 6, y: my - 8, anchor: 'start', lines: marketText },
    { x: plot.right, y: my + 19, anchor: 'end', lines: marketText },
    { x: plot.left + 6, y: my + 19, anchor: 'start', lines: marketText },
  ],
  marketStyle,
);

// Dots, more exposed drawn last.
for (const d of [...dots].sort((a, b) => a.exposure - b.exposure)) {
  const fill = d.change >= market ? C.pos : C.neg;
  parts.push(`<circle cx="${d.cx.toFixed(1)}" cy="${d.cy.toFixed(1)}" r="${DOT_R}" fill="${fill}" stroke="${C.bg}" stroke-width="2"/>`);
}
drawLabel(marketSpot, marketStyle);

// Direct labels for the two categories the page leads with.
const calloutStyle = { size: 15, weight: 650, fill: C.heading };
for (const [name, label] of [
  ['Software Development', 'Software development'],
  ['Data & Analytics', 'Data & analytics'],
]) {
  const d = dots.find((dot) => dot.name === name);
  if (!d) throw new Error(`No US data for ${name}`);
  const one = [`${label} ${pct(d.change)}`];
  const two = [label, pct(d.change)];
  const right = Math.min(d.cx + 10, plot.right);
  const spot = await place(
    [
      { x: d.cx - 16, y: d.cy + 5, anchor: 'end', lines: one },
      { x: right, y: d.cy - 40, anchor: 'end', lines: two },
      { x: plot.right, y: d.cy - 40, anchor: 'end', lines: two },
      { x: right, y: d.cy + 30, anchor: 'end', lines: two },
      { x: plot.right, y: d.cy + 30, anchor: 'end', lines: two },
      { x: d.cx - 16, y: d.cy - 4, anchor: 'end', lines: two },
      { x: d.cx + 16, y: d.cy + 5, anchor: 'start', lines: one },
    ],
    calloutStyle,
    [d],
  );
  parts.push(`<circle cx="${d.cx.toFixed(1)}" cy="${d.cy.toFixed(1)}" r="10.5" fill="none" stroke="${C.heading}" stroke-width="2"/>`);
  drawLabel(spot, calloutStyle);
}

// Legend, above the plot.
let lx = plot.left - 46;
for (const [fill, label] of [
  [C.pos, `Beat the market · ${beat}`],
  [C.neg, `Trailed the market · ${trailed}`],
]) {
  parts.push(`<circle cx="${lx + 7}" cy="${plot.top - 13}" r="6.5" fill="${fill}"/>`);
  text(label, { x: lx + 20, y: plot.top - 8, fill: C.text, 'font-family': SANS, 'font-size': 14 });
  lx += 20 + (await measure(label, 14)) + 24;
}

// Sources.
text(`Postings: Indeed Hiring Lab, through ${lastDate}. AI exposure: Eloundou et al. (2023).`, {
  x: plot.left - 46,
  y: 576,
  fill: C.muted,
  'font-family': SANS,
  'font-size': 13,
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;

const logo = await sharp(logoFile).resize(40, 40).png().toBuffer();
await sharp(Buffer.from(svg))
  .composite([{ input: logo, left: 64, top: plot.bottom + 2 }])
  .png({ compressionLevel: 9 })
  .toFile(outFile);

console.log(`Wrote ${outFile} (${cats.length} US categories, ${year}, market ${pct(market)})`);
