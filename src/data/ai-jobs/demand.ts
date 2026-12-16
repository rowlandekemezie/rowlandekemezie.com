// Chapter 1 (demand) is built straight from Indeed Hiring Lab's public data.
// Rebuild indeed.json with: node scripts/ai-jobs/build-indeed-data.mjs
import type { LineChartSpec, LineSeriesSpec, SeriesPoint, Tone } from '../../lib/ai-jobs/format';
import indeed from './indeed.json';

interface MonthlyPoint extends SeriesPoint {
  days: number;
}

interface Sector {
  name: string;
  date: string;
  index: number;
  yearAgo: number | null;
  monthly: MonthlyPoint[];
}

const countryNames: Record<string, string> = {
  US: 'United States',
  CA: 'Canada',
  GB: 'United Kingdom',
  IE: 'Ireland',
  AU: 'Australia',
  DE: 'Germany',
  FR: 'France',
  NL: 'Netherlands',
  IT: 'Italy',
};

type CountryCode = keyof typeof indeed.aiShare;
const aiShare = indeed.aiShare as Record<CountryCode, { monthly: MonthlyPoint[]; latest: { date: string; v: number }; yearAgo?: { date: string; v: number } }>;
const sectors = indeed.postings.sectors as Sector[];

const strip = (points: MonthlyPoint[], from = '2023-01'): SeriesPoint[] =>
  points.filter((point) => point.t >= from).map(({ t, v }) => ({ t, v }));

export const indeedVintage = indeed.vintage;
export const usAiShare = aiShare.US;
export const usAiShareMonthly = strip(aiShare.US.monthly, '2022-01');

const shareTones: Partial<Record<CountryCode, Tone>> = { US: 's1', CA: 's2', GB: 's3' };
const shareOrder: CountryCode[] = ['US', 'CA', 'GB', 'IE', 'AU', 'DE', 'FR', 'IT', 'NL'];

export const aiShareByCountry: LineChartSpec = {
  kind: 'line',
  fmt: 'pct1',
  label: 'Share of Indeed job postings that mention AI, monthly, 2023 to 2026, by country',
  series: shareOrder.map<LineSeriesSpec>((code) => ({
    id: code,
    label: countryNames[code],
    tone: shareTones[code] ?? 'context',
    points: strip(aiShare[code].monthly),
  })),
};

export const contextCountries = shareOrder.filter((code) => !shareTones[code]).map((code) => countryNames[code]);

export const countryLatest = shareOrder
  .map((code) => ({
    code,
    name: countryNames[code],
    latest: aiShare[code].latest,
    yearAgo: aiShare[code].yearAgo,
  }))
  .sort((a, b) => b.latest.v - a.latest.v);

const sectorByName = (name: string) => {
  const sector = sectors.find((entry) => entry.name === name);
  if (!sector) throw new Error(`Indeed sector not found: ${name}`);
  return sector;
};

const total = indeed.postings.total as { monthly: MonthlyPoint[]; latest: { date: string; v: number }; yearAgo?: { date: string; v: number } };

export const techPostings: LineChartSpec = {
  kind: 'line',
  fmt: 'index',
  label: 'Indeed US job postings index, February 2020 equals 100, monthly, 2023 to 2026',
  ref: { v: 100, label: 'Feb 2020 level' },
  series: [
    { id: 'all', label: 'All US postings', tone: 'context', points: strip(total.monthly) },
    { id: 'software', label: 'Software development', tone: 's1', points: strip(sectorByName('Software Development').monthly) },
    { id: 'data', label: 'Data & analytics', tone: 's3', points: strip(sectorByName('Data & Analytics').monthly) },
  ],
};

export const totalPostings = total;
export const softwareDev = sectorByName('Software Development');

export interface SectorChange {
  name: string;
  index: number;
  yearAgo: number;
  change: number;
  group: 'tech' | 'other';
}

const techNames = new Set([
  'Software Development',
  'Data & Analytics',
  'IT Infrastructure, Operations & Support',
  'IT Systems & Solutions',
  'Scientific Research & Development',
]);

export const sectorChanges: SectorChange[] = sectors
  .filter((sector): sector is Sector & { yearAgo: number } => sector.yearAgo !== null)
  .map((sector) => ({
    name: sector.name,
    index: sector.index,
    yearAgo: sector.yearAgo,
    change: ((sector.index - sector.yearAgo) / sector.yearAgo) * 100,
    group: techNames.has(sector.name) ? ('tech' as const) : ('other' as const),
  }))
  .sort((a, b) => b.index - a.index);

export const sectorDate = softwareDev.date;
