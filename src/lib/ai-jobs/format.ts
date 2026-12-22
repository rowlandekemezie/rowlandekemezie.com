// Shared chart types and number/period formatting for the AI jobs ledger.
// Used at build time (tables, labels) and in the browser (chart drawing).

export type Fmt = 'pct0' | 'pct1' | 'int' | 'compact' | 'usd' | 'index' | 'num1';
export type Tone = 's1' | 's2' | 's3' | 'context';

export interface SeriesPoint {
  t: string;
  v: number;
}

export interface LineSeriesSpec {
  id: string;
  label: string;
  tone: Tone;
  points: SeriesPoint[];
}

export interface RefLine {
  v: number;
  label: string;
}

/** A labelled vertical rule at one period, e.g. a product launch. */
export interface PeriodMark {
  t: string;
  label: string;
}

export interface LineChartSpec {
  kind: 'line';
  fmt: Fmt;
  series: LineSeriesSpec[];
  yMin?: number;
  yMax?: number;
  ref?: RefLine;
  marks?: PeriodMark[];
  height?: number;
  label: string;
}

export interface ColumnRow {
  label: string;
  v: number;
  tone?: Tone;
  note?: string;
}

export interface ColumnChartSpec {
  kind: 'columns';
  fmt: Fmt;
  rows: ColumnRow[];
  ref?: RefLine;
  height?: number;
  label: string;
}

export type ChartSpec = LineChartSpec | ColumnChartSpec;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatValue(value: number, fmt: Fmt): string {
  switch (fmt) {
    case 'pct0':
      return `${Math.round(value)}%`;
    case 'pct1':
      return `${value.toFixed(1)}%`;
    case 'int':
      return Math.round(value).toLocaleString('en-US');
    case 'compact':
      return compact(value);
    case 'usd':
      return `$${compact(value)}`;
    case 'index':
      return value.toFixed(1);
    case 'num1':
      return value.toFixed(1);
  }
}

function compact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${trim(value / 1e12)}T`;
  if (abs >= 1e9) return `${trim(value / 1e9)}B`;
  if (abs >= 1e6) return `${trim(value / 1e6)}M`;
  if (abs >= 1e4) return `${trim(value / 1e3)}K`;
  return Math.round(value).toLocaleString('en-US');
}

export function trim(value: number): string {
  return value >= 100 ? Math.round(value).toString() : value.toFixed(1).replace(/\.0$/, '');
}

/** Converts 'YYYY', 'YYYY-MM', 'YYYY-MM-DD' or 'YYYY-Qn' into a decimal year. */
export function toDecimalYear(t: string): number {
  const quarter = /^(\d{4})-Q([1-4])$/.exec(t);
  if (quarter) return Number(quarter[1]) + (Number(quarter[2]) - 1) / 4 + 1 / 8;
  const [y, m, d] = t.split('-').map(Number);
  if (m === undefined) return y + 0.5;
  const day = d === undefined ? 0 : (d - 1) / 31;
  return y + (m - 1 + day) / 12;
}

export function formatPeriod(t: string): string {
  const quarter = /^(\d{4})-Q([1-4])$/.exec(t);
  if (quarter) return `Q${quarter[2]} ${quarter[1]}`;
  const [y, m, d] = t.split('-');
  if (!m) return y;
  const month = MONTHS[Number(m) - 1];
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}

export interface BarRow {
  label: string;
  v: number;
  tone?: Tone;
  /** Shown under the label, e.g. a rank change or a qualifier. */
  sub?: string;
  /** Shown in the tooltip and the table, never on the bar. */
  note?: string;
}

export interface DumbbellRow {
  label: string;
  from: number;
  to: number;
  tone: Tone;
}
