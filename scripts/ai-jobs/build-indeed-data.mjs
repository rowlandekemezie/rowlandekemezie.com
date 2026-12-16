#!/usr/bin/env node
// Rebuilds src/data/ai-jobs/indeed.json from Indeed Hiring Lab's public CSVs.
//
//   node scripts/ai-jobs/build-indeed-data.mjs            # download the latest files
//   node scripts/ai-jobs/build-indeed-data.mjs --dir ./dl  # use CSVs saved in a folder
//
// Indeed publishes daily values and revises recent history between releases, so the
// output records the vintage (download date) alongside monthly means.

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outFile = join(root, 'src/data/ai-jobs/indeed.json');

export const SOURCES = {
  aiShare: 'https://raw.githubusercontent.com/hiring-lab/ai-tracker/main/AI_posting.csv',
  aggregate: 'https://raw.githubusercontent.com/hiring-lab/job_postings_tracker/master/US/aggregate_job_postings_US.csv',
  sectors: 'https://raw.githubusercontent.com/hiring-lab/job_postings_tracker/master/US/job_postings_by_sector_US.csv',
};

const FILES = {
  aiShare: 'AI_posting.csv',
  aggregate: 'aggregate_job_postings_US.csv',
  sectors: 'job_postings_by_sector_US.csv',
};

const COUNTRIES = ['US', 'CA', 'GB', 'IE', 'AU', 'DE', 'FR', 'NL', 'IT'];
const SERIES_START = '2022-01';

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function load(key) {
  const dir = argValue('--dir');
  if (dir) return readFile(join(resolve(dir), FILES[key]), 'utf8');
  const response = await fetch(SOURCES[key]);
  if (!response.ok) throw new Error(`${SOURCES[key]} answered ${response.status}`);
  return response.text();
}

// Fields may be quoted and contain commas ("IT Infrastructure, Operations & Support").
function splitCsvLine(line) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      cells.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells;
}

function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const columns = splitCsvLine(header);
  return lines.map((line) => {
    const cells = splitCsvLine(line);
    return Object.fromEntries(columns.map((column, index) => [column, cells[index]]));
  });
}

const round = (value, digits = 2) => Number(value.toFixed(digits));

/** Mean of daily values per calendar month, ignoring months before `from`. */
function monthlyMeans(rows, valueOf, from = SERIES_START) {
  const buckets = new Map();
  for (const row of rows) {
    const month = row.date.slice(0, 7);
    if (month < from) continue;
    const value = Number(valueOf(row));
    if (!Number.isFinite(value)) continue;
    const bucket = buckets.get(month) ?? { sum: 0, n: 0 };
    bucket.sum += value;
    bucket.n += 1;
    buckets.set(month, bucket);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([t, { sum, n }]) => ({ t, v: round(sum / n), days: n }));
}

function latest(rows, valueOf) {
  const row = rows.reduce((best, current) => (current.date > best.date ? current : best));
  return { date: row.date, v: round(Number(valueOf(row))) };
}

function valueOn(rows, date, valueOf) {
  // The closest observation on or before `date`.
  const candidates = rows.filter((row) => row.date <= date);
  if (!candidates.length) return undefined;
  return latest(candidates, valueOf);
}

function shiftYear(date, years) {
  const [y, m, d] = date.split('-').map(Number);
  return `${y + years}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

async function main() {
  const [aiText, aggregateText, sectorText] = await Promise.all([load('aiShare'), load('aggregate'), load('sectors')]);
  const aiRows = parseCsv(aiText);
  const aggregateRows = parseCsv(aggregateText).filter((row) => row.variable === 'total postings');
  const sectorRows = parseCsv(sectorText).filter((row) => row.variable === 'total postings');

  const aiShare = {};
  for (const country of COUNTRIES) {
    const rows = aiRows.filter((row) => row.jobcountry === country);
    if (!rows.length) continue;
    aiShare[country] = {
      monthly: monthlyMeans(rows, (row) => row.AI_share_postings),
      latest: latest(rows, (row) => row.AI_share_postings),
      yearAgo: valueOn(rows, shiftYear(latest(rows, (row) => row.date).date, -1), (row) => row.AI_share_postings),
    };
  }

  const totalLatest = latest(aggregateRows, (row) => row.indeed_job_postings_index_SA);
  const total = {
    monthly: monthlyMeans(aggregateRows, (row) => row.indeed_job_postings_index_SA),
    latest: totalLatest,
    yearAgo: valueOn(aggregateRows, shiftYear(totalLatest.date, -1), (row) => row.indeed_job_postings_index_SA),
  };

  const sectorNames = [...new Set(sectorRows.map((row) => row.display_name))].sort();
  const sectors = sectorNames.map((name) => {
    const rows = sectorRows.filter((row) => row.display_name === name);
    const now = latest(rows, (row) => row.indeed_job_postings_index);
    const before = valueOn(rows, shiftYear(now.date, -1), (row) => row.indeed_job_postings_index);
    return {
      name,
      date: now.date,
      index: now.v,
      yearAgo: before?.v ?? null,
      monthly: monthlyMeans(rows, (row) => row.indeed_job_postings_index, '2023-01'),
    };
  });

  const output = {
    vintage: new Date().toISOString().slice(0, 10),
    note: 'Monthly values are means of Indeed’s daily series. Postings indexes are 100 on Feb 1, 2020 (seasonally adjusted for the total).',
    sources: SOURCES,
    aiShare,
    postings: { total, sectors },
  };
  await writeFile(outFile, `${JSON.stringify(output, null, 1)}\n`);
  console.log(`Wrote ${outFile}`);
  console.log(`US AI share ${aiShare.US.latest.v}% on ${aiShare.US.latest.date}; total postings index ${total.latest.v} on ${total.latest.date}`);
}

await main();
