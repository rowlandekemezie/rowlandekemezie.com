// The job explorer and the exposure-vs-postings chart at the top of /ai-jobs/.
// Rebuild explorer.json with: node scripts/ai-jobs/build-explorer-data.mjs
// The page gets a small summary inline; the monthly series and task lists ship as
// /ai-jobs/explorer.json and load when the explorer needs them.
import raw from './explorer.json';
import { layoffEvents } from './ledger';

export interface ChangeSet {
  /** Change vs the same four weeks of the base year, keyed by year. 0.1 = +10%. */
  byYear: Record<string, number>;
  /** Change vs Feb 1, 2020 (index = 100). */
  vsFeb2020: number;
  latestIndex: number;
  baseIndex: number;
}

export interface SeriesChange extends ChangeSet {
  /** Monthly means of the daily index, aligned with ExplorerData.months. */
  series: (number | null)[];
}

export interface ExplorerCountry {
  code: string;
  name: string;
  market: SeriesChange;
}

export interface ExplorerOccupation {
  code: string;
  title: string;
  exposure: number;
}

export interface ExplorerCategory {
  id: string;
  name: string;
  /** Unweighted mean GPT-4 β of the mapped occupations, 0–1. */
  exposure: number;
  exposureHuman: number;
  /** 1 = most exposed. */
  rank: number;
  occupations: ExplorerOccupation[];
  anchor: { code: string; title: string; tasks: { E1: string[]; E2: string[]; E0: string[] } };
  countries: Record<string, SeriesChange>;
}

export interface ExplorerData {
  vintage: string;
  lastDate: string;
  baseYear: number;
  windowDays: number;
  months: string[];
  note: string;
  sources: Record<string, string>;
  countries: ExplorerCountry[];
  categories: ExplorerCategory[];
}

export const explorer = raw as unknown as ExplorerData;

export const latestYear = explorer.lastDate.slice(0, 4);
export const frameYears = Object.keys(explorer.countries[0].market.byYear).sort();

/** What the page embeds: enough to draw the chart and the explorer's headline. */
export interface SummaryLayoff {
  company: string;
  dateLabel: string;
  said: string;
}
export interface ExplorerSummary {
  lastDate: string;
  baseYear: number;
  years: string[];
  countries: { code: string; name: string; byYear: Record<string, number>; vsFeb2020: number }[];
  categories: {
    id: string;
    name: string;
    exposure: number;
    rank: number;
    countries: Record<string, { byYear: Record<string, number>; vsFeb2020: number }>;
    layoffs: SummaryLayoff[];
  }[];
}

export const explorerSummary: ExplorerSummary = {
  lastDate: explorer.lastDate,
  baseYear: explorer.baseYear,
  years: frameYears,
  countries: explorer.countries.map((country) => ({
    code: country.code,
    name: country.name,
    byYear: country.market.byYear,
    vsFeb2020: country.market.vsFeb2020,
  })),
  categories: explorer.categories.map((category) => ({
    id: category.id,
    name: category.name,
    exposure: category.exposure,
    rank: category.rank,
    countries: Object.fromEntries(
      Object.entries(category.countries).map(([code, change]) => [code, { byYear: change.byYear, vsFeb2020: change.vsFeb2020 }])
    ),
    layoffs: layoffEvents
      .filter((event) => event.roles?.includes(category.name))
      .map((event) => ({ company: event.company, dateLabel: event.dateLabel, said: event.said })),
  })),
};

// ---------- Figures the copy quotes, computed so they follow the data ----------

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

function pearson(xs: number[], ys: number[]): number {
  const mx = xs.reduce((sum, x) => sum + x, 0) / xs.length;
  const my = ys.reduce((sum, y) => sum + y, 0) / ys.length;
  let num = 0;
  let dx = 0;
  let dy = 0;
  xs.forEach((x, index) => {
    num += (x - mx) * (ys[index] - my);
    dx += (x - mx) ** 2;
    dy += (ys[index] - my) ** 2;
  });
  return num / Math.sqrt(dx * dy);
}

const usCategories = explorer.categories.filter((category) => category.countries.US);
const usMarket = explorer.countries.find((country) => country.code === 'US')!.market;
const exposureMedian = median(usCategories.map((category) => category.exposure));
const moreExposed = usCategories.filter((category) => category.exposure >= exposureMedian);
const lessExposed = usCategories.filter((category) => category.exposure < exposureMedian);
const usChange = (category: ExplorerCategory) => category.countries.US.byYear[latestYear];

export const usFacts = {
  categories: usCategories.length,
  market: usMarket.byYear[latestYear],
  marketVsFeb2020: usMarket.vsFeb2020,
  exposureMedian,
  correlation: pearson(usCategories.map((c) => c.exposure), usCategories.map(usChange)),
  correlationFeb2020: pearson(usCategories.map((c) => c.exposure), usCategories.map((c) => c.countries.US.vsFeb2020)),
  medianMoreExposed: median(moreExposed.map(usChange)),
  medianLessExposed: median(lessExposed.map(usChange)),
  medianMoreExposedFeb2020: median(moreExposed.map((c) => c.countries.US.vsFeb2020)),
  medianLessExposedFeb2020: median(lessExposed.map((c) => c.countries.US.vsFeb2020)),
  // Where each half stood in the 2022 base window, against Feb 1, 2020 (index 100).
  medianMoreExposedBase: median(moreExposed.map((c) => c.countries.US.baseIndex / 100 - 1)),
  medianLessExposedBase: median(lessExposed.map((c) => c.countries.US.baseIndex / 100 - 1)),
  trailedMarket: usCategories.filter((c) => usChange(c) < usMarket.byYear[latestYear]).length,
  exposureHumanCorrelation: pearson(
    explorer.categories.map((c) => c.exposure),
    explorer.categories.map((c) => c.exposureHuman)
  ),
  // How many categories the study's human annotators scored below GPT-4.
  exposureHumanLower: explorer.categories.filter((c) => c.exposureHuman < c.exposure).length,
  allCategories: explorer.categories.length,
};

export function categoryByName(name: string): ExplorerCategory {
  const category = explorer.categories.find((entry) => entry.name === name);
  if (!category) throw new Error(`Unknown job category: ${name}`);
  return category;
}

/** Index level at the peak before ChatGPT and at the base-year window, for one US category. */
export function preChatGptPeak(name: string) {
  const category = categoryByName(name);
  const us = category.countries.US;
  let peak = 0;
  let peakMonth = '';
  explorer.months.forEach((month, index) => {
    const value = us.series[index];
    if (value !== null && month < `${explorer.baseYear}-12` && value > peak) {
      peak = value;
      peakMonth = month;
    }
  });
  return { peak, peakMonth, base: us.baseIndex, latest: us.latestIndex };
}
