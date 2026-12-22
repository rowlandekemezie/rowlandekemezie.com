// Early-career chapter. New York Fed figures come from its downloads
// (rebuild early-career.json with: node scripts/ai-jobs/build-early-career-data.mjs);
// Stanford's figures are typed in from its August 2026 summary of the revised paper.
import type { BarRow, LineChartSpec } from '../../lib/ai-jobs/format';
import raw from './early-career.json';

interface NyFedData {
  vintage: string;
  released: string;
  releaseInfo: string;
  majorsReleaseInfo: string;
  unemploymentNotes: string;
  unemployment: { t: string; recent: number; all: number; college: number; young: number }[];
  yearlyGap: { year: number; gap: number; months: number }[];
  majors: { major: string; unemployment: number; underemployment: number; wageEarly: number; wageMid: number }[];
}

export const nyfed = raw as NyFedData;

// The Fed's rates are three-month moving averages, so quarter-end months carry the series.
const quarterly = nyfed.unemployment.filter((row) => ['03', '06', '09', '12'].includes(row.t.slice(5)));
const latest = nyfed.unemployment[nyfed.unemployment.length - 1];

export const gradUnemployment: LineChartSpec = {
  kind: 'line',
  fmt: 'pct1',
  yMin: 0,
  series: [
    { id: 'recent', label: 'Recent graduates', tone: 's1', points: quarterly.map((row) => ({ t: row.t, v: row.recent })) },
    { id: 'all', label: 'All workers', tone: 'context', points: quarterly.map((row) => ({ t: row.t, v: row.all })) },
  ],
  marks: [{ t: '2022-11', label: 'ChatGPT' }],
  label: `US unemployment rate for recent college graduates and for all workers, quarterly, 1990 to ${latest.t.slice(0, 4)}. Recent graduates ${latest.recent.toFixed(1)}%, all workers ${latest.all.toFixed(1)}% in the latest month.`,
};

export const gradLatest = latest;
export const gapByYear = new Map(nyfed.yearlyGap.map((entry) => [entry.year, entry.gap]));
/** Last year in which recent graduates' unemployment averaged below all workers'. */
export const lastYearBelow = Math.max(...nyfed.yearlyGap.filter((entry) => entry.gap < 0).map((entry) => entry.year));
export const firstYear = nyfed.yearlyGap[0].year;

const highlighted = new Set(['Computer Engineering', 'Computer Science']);
const overall = nyfed.majors.find((row) => row.major === 'Overall')!;
const ranked = nyfed.majors.filter((row) => row.major !== 'Overall').sort((a, b) => b.unemployment - a.unemployment);
export const majorsCount = ranked.length;
const unemploymentOf = (major: string) => ranked.find((row) => row.major === major)!.unemployment;
/** Rank by unemployment, highest first; majors with the same rate share a rank. */
export const majorRank = (major: string) => 1 + ranked.filter((row) => row.unemployment > unemploymentOf(major)).length;
export const majorTied = (major: string) => ranked.filter((row) => row.unemployment === unemploymentOf(major)).length > 1;
export const major = (name: string) => nyfed.majors.find((row) => row.major === name)!;
const usd = (value: number) => `$${Math.round(value / 1000)}K`;

export const majorsUnemployment: BarRow[] = [
  ...ranked.slice(0, 10).map((row) => ({
    label: row.major,
    v: row.unemployment,
    tone: highlighted.has(row.major) ? ('s1' as const) : ('context' as const),
    sub: highlighted.has(row.major)
      ? `Underemployed ${Math.round(row.underemployment)}% · early-career pay ${usd(row.wageEarly)}`
      : undefined,
    note: `Underemployment ${row.underemployment.toFixed(1)}%; median early-career wage ${usd(row.wageEarly)}`,
  })),
  {
    label: 'All majors',
    v: overall.unemployment,
    tone: 's2',
    sub: `Underemployed ${Math.round(overall.underemployment)}% · early-career pay ${usd(overall.wageEarly)}`,
    note: `Underemployment ${overall.underemployment.toFixed(1)}%; median early-career wage ${usd(overall.wageEarly)}`,
  },
];

// Stanford Digital Economy Lab, revised "Canaries in the Coal Mine?" (summary of Aug 12, 2026).
export const canaries = {
  gapNow: 19,
  gapNowVintage: 'June 2026',
  gapBefore: 15,
  gapBeforeVintage: 'July 2025',
};

export const canariesLevels: BarRow[] = [
  {
    label: 'Two most AI-exposed fifths of occupations',
    v: -11,
    note: 'Workers ages 22–25, November 2022 to June 2026, ADP payroll data',
  },
  {
    label: 'Three least-exposed fifths',
    v: 10,
    note: 'Workers ages 22–25, November 2022 to June 2026, ADP payroll data',
  },
];
