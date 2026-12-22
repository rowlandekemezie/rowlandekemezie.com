#!/usr/bin/env node
// Rebuilds src/data/ai-jobs/early-career.json from the New York Fed's "Labor Market for
// Recent College Graduates" downloads.
//
//   node scripts/ai-jobs/build-early-career-data.mjs            # download the latest files
//   node scripts/ai-jobs/build-early-career-data.mjs --dir ./dl  # use files saved in a folder
//
// Unemployment rates are the Fed's own: seasonally adjusted, three-month moving averages.
// Recent graduates are 22–27 with a bachelor's degree or more; all workers are 16–65.

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outFile = join(root, 'src/data/ai-jobs/early-career.json');

const BASE = 'https://www.newyorkfed.org/medialibrary/research/interactives/data/college-labor-market';
export const SOURCES = {
  meta: `${BASE}/college-labor-chart-meta.json`,
  unemployment: `${BASE}/college-labor-unemployment-data.csv`,
  majors: `${BASE}/college-labor-outcomes-by-major-data.csv`,
};

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function load(key) {
  const dir = argValue('--dir');
  const url = SOURCES[key];
  if (dir) return readFile(join(resolve(dir), url.split('/').pop()), 'utf8');
  const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; data-rebuild)' } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

function parse(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  const split = (line) => line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
  const header = split(lines[0]);
  return lines.slice(1).map((line) => Object.fromEntries(split(line).map((cell, index) => [header[index], cell])));
}

const round = (value, digits = 2) => Number(value.toFixed(digits));

async function main() {
  const meta = JSON.parse(await load('meta'));
  const unemployment = parse(await load('unemployment')).map((row) => {
    const [month, , year] = row.Date.split('/').map(Number);
    return {
      t: `${year}-${String(month).padStart(2, '0')}`,
      recent: round(Number(row['Recent graduates'])),
      all: round(Number(row['All workers'])),
      college: round(Number(row['College graduates'])),
      young: round(Number(row['Young workers'])),
    };
  });

  // Yearly mean gap: recent graduates minus all workers, in percentage points.
  const years = new Map();
  for (const row of unemployment) {
    const year = row.t.slice(0, 4);
    const entry = years.get(year) ?? [];
    entry.push(row.recent - row.all);
    years.set(year, entry);
  }
  const yearlyGap = [...years].map(([year, gaps]) => ({
    year: Number(year),
    gap: round(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length),
    months: gaps.length,
  }));

  const majors = parse(await load('majors')).map((row) => ({
    major: row.Major,
    unemployment: round(Number(row['Unemployment Rate']), 1),
    underemployment: round(Number(row['Underemployment Rate']), 1),
    wageEarly: Number(row['Median Wage Early Career']),
    wageMid: Number(row['Median Wage Mid-Career']),
  }));

  const output = {
    vintage: new Date().toISOString().slice(0, 10),
    released: meta.date,
    releaseInfo: meta.releaseDateInfo,
    majorsReleaseInfo: meta.meta?.['--#explore#outcomes-by-major']?.releaseDateInfo,
    unemploymentNotes: meta.meta?.['--#explore#unemployment']?.notes,
    sources: SOURCES,
    unemployment,
    yearlyGap,
    majors,
  };
  await writeFile(outFile, `${JSON.stringify(output)}\n`);
  console.log(`Wrote ${outFile} (${unemployment.length} months to ${unemployment.at(-1).t}, ${majors.length} rows by major)`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
