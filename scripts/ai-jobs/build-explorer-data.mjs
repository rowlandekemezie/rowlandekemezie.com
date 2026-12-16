#!/usr/bin/env node
// Rebuilds src/data/ai-jobs/explorer.json: job postings by Indeed job category for six
// countries, joined to occupational AI-exposure scores from Eloundou et al. (2024).
//
//   node scripts/ai-jobs/build-explorer-data.mjs            # download the latest files
//   node scripts/ai-jobs/build-explorer-data.mjs --dir ./dl  # use files saved in a folder
//
// How the join works: scripts/ai-jobs/crosswalk.json lists, for each Indeed category, the
// O*NET-SOC occupations most of its postings are for. A category's exposure is the
// unweighted mean of those occupations' GPT-4 β scores (the measure Stanford's
// "Canaries" paper uses). The scores describe US occupations; we apply them to every country.
//
// Postings change compares the same four calendar weeks in each year with 2022, the weeks
// ChatGPT launched, so seasonal swings cancel out. Indeed's category indexes are not
// seasonally adjusted, so the market line uses the unadjusted total too.

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outFile = join(root, 'src/data/ai-jobs/explorer.json');
const crosswalkFile = join(root, 'scripts/ai-jobs/crosswalk.json');

const COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'AU', name: 'Australia' },
];
const BASE_YEAR = 2022;
const WINDOW_DAYS = 28;
const SERIES_START = '2020-02';

const INDEED = 'https://raw.githubusercontent.com/hiring-lab/job_postings_tracker/master';
const EXPOSURE = 'https://raw.githubusercontent.com/openai/GPTs-are-GPTs/main/data';
export const SOURCES = {
  occupations: `${EXPOSURE}/occ_level.csv`,
  tasks: `${EXPOSURE}/full_labelset.tsv`,
  ...Object.fromEntries(
    COUNTRIES.flatMap(({ code }) => [
      [`sectors_${code}`, `${INDEED}/${code}/job_postings_by_sector_${code}.csv`],
      [`aggregate_${code}`, `${INDEED}/${code}/aggregate_job_postings_${code}.csv`],
    ])
  ),
};

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function load(key) {
  const dir = argValue('--dir');
  const url = SOURCES[key];
  if (dir) return readFile(join(resolve(dir), url.split('/').pop()), 'utf8');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

// Handles quoted fields with commas or tabs ("IT Infrastructure, Operations & Support").
function splitLine(line, sep) {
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
    } else if (char === sep && !quoted) {
      cells.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells;
}

function parse(text, sep = ',') {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const header = splitLine(lines[0], sep);
  return lines.slice(1).map((line) => {
    const cells = splitLine(line, sep);
    return Object.fromEntries(header.map((name, index) => [name, cells[index]]));
  });
}

const round = (value, digits = 3) => Number(value.toFixed(digits));
const slug = (name) =>
  name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function isoDaysBack(end, days) {
  const date = new Date(`${end}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

/** Mean of the daily values in the WINDOW_DAYS days ending on `end`. */
function windowMean(series, end) {
  const values = [];
  for (let back = 0; back < WINDOW_DAYS; back += 1) {
    const value = series.get(isoDaysBack(end, back));
    if (value !== undefined) values.push(value);
  }
  if (values.length < WINDOW_DAYS / 2) return undefined;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Monthly means for complete months only, from SERIES_START. */
function monthly(series, months) {
  const sums = new Map();
  for (const [date, value] of series) {
    const month = date.slice(0, 7);
    const entry = sums.get(month) ?? [0, 0];
    entry[0] += value;
    entry[1] += 1;
    sums.set(month, entry);
  }
  return months.map((month) => {
    const entry = sums.get(month);
    return entry ? Math.round(entry[0] / entry[1]) : null;
  });
}

function completeMonths(lastDate) {
  const next = new Date(`${lastDate}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  // If the last date is not a month end, the last month is partial and left out.
  const lastFull = next.getUTCDate() === 1 ? lastDate.slice(0, 7) : prevMonth(lastDate.slice(0, 7));
  const months = [];
  for (let month = SERIES_START; month <= lastFull; month = nextMonth(month)) months.push(month);
  return months;
}
function nextMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}
function prevMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

function changes(series, lastDate) {
  const lastYear = Number(lastDate.slice(0, 4));
  const endFor = (year) => `${year}${lastDate.slice(4)}`;
  const base = windowMean(series, endFor(BASE_YEAR));
  const latest = windowMean(series, lastDate);
  if (base === undefined || latest === undefined) return undefined;
  const byYear = {};
  for (let year = BASE_YEAR + 1; year <= lastYear; year += 1) {
    const value = windowMean(series, endFor(year));
    if (value !== undefined) byYear[year] = round(value / base - 1);
  }
  return { byYear, vsFeb2020: round(latest / 100 - 1), latestIndex: round(latest, 1), baseIndex: round(base, 1) };
}

async function main() {
  const crosswalk = JSON.parse(await readFile(crosswalkFile, 'utf8'));
  const occupations = parse(await load('occupations'));
  const tasks = parse(await load('tasks'), '\t');

  const matchCode = (code) =>
    occupations.filter((o) =>
      code.includes('.') ? o['O*NET-SOC Code'] === code : o['O*NET-SOC Code'].startsWith(`${code}.`)
    );

  const lastDates = [];
  const countryData = {};
  for (const { code } of COUNTRIES) {
    const sectorRows = parse(await load(`sectors_${code}`)).filter((row) => row.variable === 'total postings');
    const aggregateRows = parse(await load(`aggregate_${code}`)).filter((row) => row.variable === 'total postings');
    const bySector = new Map();
    for (const row of sectorRows) {
      if (!bySector.has(row.display_name)) bySector.set(row.display_name, new Map());
      bySector.get(row.display_name).set(row.date, Number(row.indeed_job_postings_index));
    }
    const market = new Map(aggregateRows.map((row) => [row.date, Number(row.indeed_job_postings_index_NSA)]));
    const lastDate = [...market.keys()].sort().at(-1);
    lastDates.push(lastDate);
    countryData[code] = { bySector, market, lastDate };
  }
  const lastDate = lastDates.sort()[0];
  if (lastDates.some((date) => date !== lastDate)) {
    console.warn(`Countries end on different dates; using the earliest, ${lastDate}.`);
  }
  const months = completeMonths(lastDate);

  const countries = COUNTRIES.map(({ code, name }) => {
    const { market } = countryData[code];
    return { code, name, market: { ...changes(market, lastDate), series: monthly(market, months) } };
  });

  const unknown = new Set(
    COUNTRIES.flatMap(({ code }) => [...countryData[code].bySector.keys()]).filter((name) => !crosswalk.categories[name])
  );
  if (unknown.size) throw new Error(`No crosswalk entry for: ${[...unknown].join(', ')}`);

  const categories = Object.entries(crosswalk.categories).map(([name, codes]) => {
    const matched = codes.map((code) => ({ code, occs: matchCode(code) }));
    const missing = matched.filter((entry) => entry.occs.length === 0).map((entry) => entry.code);
    if (missing.length) throw new Error(`${name}: no O*NET occupation for ${missing.join(', ')}`);
    const occs = matched.flatMap((entry) => entry.occs);
    const mean = (field) => occs.reduce((sum, o) => sum + Number(o[field]), 0) / occs.length;

    // Tasks for the category's first-listed occupation, as GPT-4 rated them. O*NET marks
    // tasks Core or Supplemental; some occupations leave every task unmarked, and then all count.
    const anchor = occs[0];
    const ownTasks = tasks.filter((t) => t['O*NET-SOC Code'] === anchor['O*NET-SOC Code']);
    const hasCore = ownTasks.some((t) => t['Task Type'] === 'Core');
    const anchorTasks = hasCore ? ownTasks.filter((t) => t['Task Type'] === 'Core') : ownTasks;
    const byLabel = (label) => anchorTasks.filter((t) => t.gpt4_exposure === label).map((t) => t.Task.trim());

    const perCountry = {};
    for (const { code } of COUNTRIES) {
      const series = countryData[code].bySector.get(name);
      if (!series) continue;
      const change = changes(series, lastDate);
      if (!change) continue;
      perCountry[code] = { ...change, series: monthly(series, months) };
    }

    return {
      id: slug(name),
      name,
      exposure: round(mean('dv_rating_beta')),
      exposureHuman: round(mean('human_rating_beta')),
      occupations: occs.map((o) => ({ code: o['O*NET-SOC Code'], title: o.Title, exposure: round(Number(o.dv_rating_beta)) })),
      anchor: {
        code: anchor['O*NET-SOC Code'],
        title: anchor.Title,
        tasks: { E1: byLabel('E1'), E2: byLabel('E2'), E0: byLabel('E0') },
      },
      countries: perCountry,
    };
  });

  // Rank 1 = most exposed.
  [...categories]
    .sort((a, b) => b.exposure - a.exposure)
    .forEach((category, index) => {
      category.rank = index + 1;
    });

  const output = {
    vintage: new Date().toISOString().slice(0, 10),
    lastDate,
    baseYear: BASE_YEAR,
    windowDays: WINDOW_DAYS,
    months,
    note:
      'Change compares the mean of Indeed’s daily postings index over the four weeks ending on lastDate with the same four weeks of 2022. Category indexes are not seasonally adjusted; the market is Indeed’s unadjusted total. Exposure is the unweighted mean GPT-4 β score (Eloundou et al. 2024) of the occupations listed for each category.',
    sources: SOURCES,
    countries,
    categories,
  };
  await writeFile(outFile, `${JSON.stringify(output)}\n`);
  const size = (JSON.stringify(output).length / 1024).toFixed(0);
  console.log(`Wrote ${outFile} (${categories.length} categories, ${months.length} months, ${size} KB, data to ${lastDate})`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
