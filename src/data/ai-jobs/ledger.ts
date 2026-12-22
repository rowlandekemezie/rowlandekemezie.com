// Curated figures for /ai-jobs/ that do not come from Indeed's open data.
// Each block names the source ids it rests on (see ./index.ts). Values are copied
// as published; nothing here is interpolated or back-calculated unless a comment says so.
// The one exception is the Indeed row in countingAiJobs, read from indeed.json so it
// matches the rest of the page after a data refresh.
import { formatPeriod, type BarRow, type ColumnChartSpec, type DumbbellRow, type LineChartSpec } from '../../lib/ai-jobs/format';
import { usAiShare } from './demand';

/* ---------- Hero figures ---------- */

export const kpis = [
  {
    label: 'Job cuts blamed on AI',
    value: '142,393',
    text: 'US cuts where employers named AI as the reason, Jan–Nov 2026. That is 21% of announced cuts, up from 5% in 2025.',
    sources: ['challenger-nov-2026', 'challenger-dec-2025'],
  },
  {
    label: 'Businesses paying for AI',
    value: '57.8%',
    text: 'of US businesses on Ramp paid for AI tools in November 2026, up 13.5 points in a year.',
    sources: ['ramp-ai-index'],
  },
  {
    label: 'Pay premium for AI skills',
    value: '62%',
    text: 'average wage premium for jobs that require AI skills over similar jobs that don’t (PwC, 2025 job ads).',
    sources: ['pwc-aijb-2026'],
  },
  {
    label: 'Workers using AI daily',
    value: '16%',
    text: 'of US employees used AI in their role every day in August 2026. In the technology industry it was 44%.',
    sources: ['gallup-ai-use'],
  },
];

/* ---------- 01 Demand: three ways to count ---------- */

export const countingAiJobs: BarRow[] = [
  {
    label: 'Ads that mention AI anywhere',
    sub: `Indeed, US, ${formatPeriod(usAiShare.latest.date.slice(0, 7))}`,
    v: usAiShare.latest.v,
    note: 'Keyword mentions in the posting text',
  },
  { label: 'Ads that mention an AI skill', sub: 'Lightcast, US, 2025', v: 2.5, note: 'Mentions at least one AI skill' },
  { label: 'Ads that are AI jobs', sub: 'UMD-LinkUp, US, 2025', v: 1.13, note: 'Postings UMD-LinkUp classifies as AI jobs' },
];

export const skillVsTitle = {
  aiSkillPostings: 344924,
  aiTitlePostings: 14851,
  ratio: 23,
  skillGrowth: 87,
  titleGrowth: 50,
};

/* ---------- 02 Roles and pay ---------- */

export interface RankedRole {
  rank: number;
  label: string;
  ai: boolean;
}

export const jobsOnTheRiseUS: RankedRole[] = [
  { rank: 1, label: 'Artificial intelligence engineers', ai: true },
  { rank: 2, label: 'AI consultants and strategists', ai: true },
  { rank: 3, label: 'New home sales specialists', ai: false },
  { rank: 4, label: 'Data annotators', ai: true },
  { rank: 5, label: 'AI/machine learning researchers', ai: true },
  { rank: 6, label: 'Healthcare reimbursement specialists', ai: false },
];

export const jobsOnTheRiseCanada: RankedRole[] = [
  { rank: 1, label: 'AI engineers', ai: true },
  { rank: 2, label: 'AI consultants and strategists', ai: true },
  { rank: 3, label: 'Power systems engineers', ai: false },
  { rank: 4, label: 'AI/ML researchers', ai: true },
  { rank: 5, label: 'Commissioning managers', ai: false },
  { rank: 6, label: 'Chief product officers', ai: false },
];

// WEF Future of Jobs 2027: employers' projected net change in headcount, 2027–2032.
export const wefOutlook2032: BarRow[] = [
  { label: 'Security management specialists', v: 44 },
  { label: 'Process automation specialists', v: 43 },
  { label: 'AI and machine learning specialists', v: 38 },
  { label: 'Internet of Things specialists', v: 35 },
  { label: 'Data warehousing specialists', v: 35 },
  { label: 'Nurses', v: 33 },
  { label: 'Big data specialists', v: 31 },
  { label: 'Data analysts and scientists', v: 25 },
  { label: 'Telemarketers', v: -14 },
  { label: 'Cashiers', v: -16 },
  { label: 'Software testers', v: -16 },
  { label: 'Web developers', v: -22 },
  { label: 'Stock-keeping clerks', v: -25, note: 'Material-recording and stock-keeping clerks' },
  { label: 'Data entry clerks', v: -26 },
  { label: 'Postal workers', v: -30 },
];

export const pwcPremium: ColumnChartSpec = {
  kind: 'columns',
  fmt: 'pct0',
  label: 'Average wage premium for jobs requiring AI skills, by PwC Barometer edition',
  rows: [
    { label: '2024 ed.', v: 25, tone: 'context', note: 'Job ads through 2023' },
    { label: '2025 ed.', v: 57, tone: 'context', note: 'Published as 56%, restated as 57% in 2026' },
    { label: '2026 ed.', v: 62, tone: 's1', note: '2025 job ads; 61.9% unrounded' },
  ],
};

// PwC gives only the sector range for 2025 job ads: 118% (consumer markets) to 16% (government).
export const premiumRange = { high: 118, highSector: 'consumer markets', low: 16, lowSector: 'government and public sector' };

export const levelsPremium: DumbbellRow[] = [
  { label: 'Entry level', from: 10.74, to: 6.2, tone: 's1' },
  { label: 'Engineer', from: 11.6, to: 11.9, tone: 's1' },
  { label: 'Senior engineer', from: 14.3, to: 14.2, tone: 's1' },
  { label: 'Staff engineer', from: 15.8, to: 18.7, tone: 's1' },
];

export const advertisedPay: BarRow[] = [
  { label: 'Agentic AI postings', sub: 'Median, Lightcast', v: 153000 },
  { label: 'All AI postings', sub: 'Median, Lightcast', v: 141000 },
  { label: 'IT postings', sub: 'Median, Lightcast', v: 125000, tone: 'context' },
];

/* ---------- 03 Industries and adoption ---------- */

// Ramp's monthly series, as embedded in its AI Index page (November 2026 edition).
export const rampSeries: LineChartSpec = {
  kind: 'line',
  fmt: 'pct1',
  label: 'Share of US businesses on Ramp paying for AI tools, July 2023 to November 2026',
  yMin: 0,
  yMax: 70,
  series: [
    {
      id: 'ramp',
      label: 'Paying for AI',
      tone: 's1',
      points: [
        { t: '2023-07', v: 24.5 },
        { t: '2023-08', v: 25.3 },
        { t: '2023-09', v: 26.4 },
        { t: '2023-10', v: 27.1 },
        { t: '2023-11', v: 28.0 },
        { t: '2023-12', v: 29.3 },
        { t: '2024-01', v: 30.2 },
        { t: '2024-02', v: 30.5 },
        { t: '2024-03', v: 31.0 },
        { t: '2024-04', v: 30.6 },
        { t: '2024-05', v: 31.0 },
        { t: '2024-06', v: 31.2 },
        { t: '2024-07', v: 31.7 },
        { t: '2024-08', v: 31.9 },
        { t: '2024-09', v: 32.8 },
        { t: '2024-10', v: 33.4 },
        { t: '2024-11', v: 34.0 },
        { t: '2024-12', v: 34.4 },
        { t: '2025-01', v: 35.4 },
        { t: '2025-02', v: 36.5 },
        { t: '2025-03', v: 37.4 },
        { t: '2025-04', v: 38.9 },
        { t: '2025-05', v: 40.2 },
        { t: '2025-06', v: 41.1 },
        { t: '2025-07', v: 42.4 },
        { t: '2025-08', v: 43.4 },
        { t: '2025-09', v: 43.7 },
        { t: '2025-10', v: 43.5 },
        { t: '2025-11', v: 44.3 },
        { t: '2025-12', v: 44.4 },
        { t: '2026-01', v: 45.4 },
        { t: '2026-02', v: 47.6 },
        { t: '2026-03', v: 50.0 },
        { t: '2026-04', v: 51.9 },
        { t: '2026-05', v: 53.1 },
        { t: '2026-06', v: 53.9 },
        { t: '2026-07', v: 54.7 },
        { t: '2026-08', v: 55.1 },
        { t: '2026-09', v: 55.8 },
        { t: '2026-10', v: 56.7 },
        { t: '2026-11', v: 57.8 },
      ],
    },
  ],
};

export const rampBySector: BarRow[] = [
  { label: 'Information', v: 80.9 },
  { label: 'Finance and insurance', v: 75.0 },
  { label: 'Professional, scientific and technical services', v: 71.1 },
  { label: 'Mining, quarrying, oil and gas', v: 61.5, note: 'Up 4.0 points from October' },
  { label: 'All Ramp businesses', v: 57.8, tone: 'context' },
  { label: 'Health care', v: 44.2 },
  { label: 'Public administration', v: 37.4 },
  { label: 'Accommodation and food services', v: 36.2 },
];


export const censusBySector: BarRow[] = [
  { label: 'Information', v: 39.7 },
  { label: 'Finance and insurance', v: 33.9 },
  { label: 'All US businesses', v: 19.8, tone: 'context' },
  { label: 'Retail trade', v: 14, sub: 'Reported as “around 14%”' },
];

export const adoptionLenses: BarRow[] = [
  { label: 'Labor force at firms that have adopted AI', sub: 'Survey of Business Uncertainty, Nov 2025', v: 78 },
  { label: 'Workers using generative AI for work', sub: 'Real-Time Population Survey', v: 41 },
  { label: 'Firms that have adopted AI', sub: 'Census BTOS, end of 2025', v: 18 },
];

export const pwcSectorShare: BarRow[] = [
  { label: 'Technology, media and telecoms', v: 11.4 },
  { label: 'Professional services', v: 5.6, sub: '3.7% in 2024' },
  { label: 'Financial services', v: 5.4, sub: '3.4% in 2024' },
  { label: 'Manufacturing', v: 3.7, sub: '2.3% in 2024' },
  { label: 'Government and public sector', v: 2.7, sub: '1.6% in 2024' },
  { label: 'Health', v: 0.9 },
];

export const nonTechAiTitles = [
  'Truck driver',
  'Retail sales associate',
  'Customer service representative',
  'Physical therapist',
  'Administrative assistant',
  'Account manager',
  'Outside sales representative',
  'Teacher',
  'Sales manager',
  'Real estate agent',
  'Insurance agent',
];

export const countryAiSkillShare: BarRow[] = [
  { label: 'Singapore', v: 4.7 },
  { label: 'Hong Kong', v: 3.5 },
  { label: 'Luxembourg', v: 3.4 },
  { label: 'Spain', v: 3.3 },
  { label: 'United States', v: 2.6, tone: 's1' },
  { label: 'Chile', v: 2.4 },
  { label: 'United Kingdom', v: 1.9 },
];

/* ---------- 04 Layoffs ---------- */

export const challengerAiAnnual: ColumnChartSpec = {
  kind: 'columns',
  fmt: 'int',
  label: 'Announced US job cuts where employers cited AI, by year',
  rows: [
    { label: '2023', v: 4247, tone: 'context', note: 'First year Challenger tracked AI as a reason' },
    { label: '2024', v: 12742, tone: 'context', note: 'Jan–Sep only: full year not found' },
    { label: '2025', v: 54836, tone: 'context', note: 'About 4.5% of all announced cuts' },
    { label: '2026', v: 142393, tone: 's1', note: 'Jan–Nov: about 21% of all announced cuts' },
  ],
};

export const challengerAiMonthly: ColumnChartSpec = {
  kind: 'columns',
  fmt: 'int',
  label: 'Announced US job cuts where employers cited AI, by month, 2026',
  rows: [
    { label: 'Jan', v: 7624, tone: 'context', note: '7% of the month’s cuts' },
    { label: 'Feb', v: 4680, tone: 'context', note: 'About 10% of the month’s cuts' },
    { label: 'Mar', v: 15341, tone: 'context', note: '25%: AI led all reasons this month' },
    { label: 'Apr', v: 21490, tone: 'context', note: '26% of the month’s cuts' },
    { label: 'May', v: 38579, tone: 's1', note: 'Highest month since tracking began in 2023' },
    { label: 'Jun', v: 14029, tone: 'context', note: 'About 31% of the month’s cuts' },
    { label: 'Jul', v: 10970, tone: 'context', note: 'AI led all reasons for a fifth straight month' },
    { label: 'Aug', v: 3462, tone: 'context' },
    { label: 'Sep', v: 3961, tone: 'context', note: 'About 9% of the month’s cuts' },
    { label: 'Oct', v: 1265, tone: 'context' },
    { label: 'Nov', v: 20992, tone: 'context', note: 'About 28% of the month’s cuts' },
  ],
};

export const challengerTotals = {
  ytd2026: 692510,
  ytdChange: -41,
  full2025: 1206374,
  government2025: 308167,
  economic2026: 155638,
  ai2026: 142393,
};

export const challengerTech: ColumnChartSpec = {
  kind: 'columns',
  fmt: 'int',
  label: 'Announced US job cuts in the technology sector, by year',
  rows: [
    { label: '2023', v: 168032, tone: 'context' },
    { label: '2024', v: 133988, tone: 'context' },
    { label: '2025', v: 154445, tone: 'context' },
    { label: '2026', v: 178450, tone: 's1', note: 'Jan–Nov: already above all of 2025' },
  ],
};

export const layoffsFyiAnnual: ColumnChartSpec = {
  kind: 'columns',
  fmt: 'int',
  label: 'Tech employees laid off per year, Layoffs.fyi',
  rows: [
    { label: '2022', v: 165269, tone: 'context' },
    { label: '2023', v: 265660, tone: 'context' },
    { label: '2024', v: 154422, tone: 'context' },
    { label: '2025', v: 122606, tone: 'context' },
    { label: '2026', v: 150717, tone: 's1', note: 'Jan 1–Nov 27' },
  ],
};

export type AiLink = 'cited' | 'reskill' | 'funding' | 'press' | 'denied';

export const aiLinkLabels: Record<AiLink, string> = {
  cited: 'Company said AI does the work',
  reskill: 'Swapped for AI skills',
  funding: 'Cut to fund AI',
  press: 'On press lists of AI-cited cuts',
  denied: 'Company said it wasn’t AI, or reversed',
};

export interface LayoffEvent {
  date: string;
  dateLabel: string;
  company: string;
  headcount: number | null;
  headcountLabel?: string;
  link: AiLink;
  said: string;
  source: string;
  /** Indeed job categories the company's own words name, for the job explorer. */
  roles?: string[];
}

export const layoffEvents: LayoffEvent[] = [
  {
    date: '2025-02',
    dateLabel: 'Feb 2025',
    company: 'Workday',
    headcount: 1750,
    link: 'funding',
    said: 'About 8.5% of staff, cut to prioritize investments such as AI.',
    source: 'press-workday',
  },
  {
    date: '2025-05',
    dateLabel: 'May 2025',
    company: 'IBM',
    headcount: null,
    headcountLabel: 'Hundreds',
    link: 'cited',
    said: 'CEO Arvind Krishna said AI took over the work of several hundred HR staff, and that “our total employment has actually gone up.”',
    source: 'press-ibm',
    roles: ['Human Resources'],
  },
  {
    date: '2025-05',
    dateLabel: 'May 2025',
    company: 'Klarna',
    headcount: null,
    headcountLabel: 'Reversal',
    link: 'denied',
    said: 'In 2024 Klarna said its AI assistant did the work of 700 agents. In 2025 the CEO said AI customer service had produced “lower quality” output, and Klarna began recruiting human agents again.',
    source: 'press-klarna',
    roles: ['Customer Service'],
  },
  {
    date: '2025-07',
    dateLabel: 'Jul 2025',
    company: 'Microsoft',
    headcount: 9000,
    link: 'press',
    said: 'Part of about 15,000 Microsoft cuts in 2025. CNBC lists Microsoft among the firms that cited AI in their 2025 layoffs and restructuring.',
    source: 'press-ai-cuts-2025',
  },
  {
    date: '2025-09',
    dateLabel: 'Sep 2025',
    company: 'Salesforce',
    headcount: 4000,
    link: 'cited',
    said: 'Marc Benioff on support: “I’ve reduced it from 9,000 heads to about 5,000, because I need less heads.” He also said AI does up to 50% of the work at Salesforce.',
    source: 'press-salesforce',
    roles: ['Customer Service'],
  },
  {
    date: '2025-09',
    dateLabel: 'Sep 2025',
    company: 'Accenture',
    headcount: null,
    headcountLabel: 'Not stated',
    link: 'reskill',
    said: 'CEO Julie Sweet said Accenture is “exiting on a compression timeline” staff for whom reskilling on AI isn’t a viable path, within an $865M restructuring.',
    source: 'press-accenture',
  },
  {
    date: '2025-09',
    dateLabel: 'Sep 2025',
    company: 'Lufthansa',
    headcount: 4000,
    link: 'cited',
    said: 'Said it would cut 4,000 jobs worldwide by 2030, prioritizing digitization, AI and automation.',
    source: 'press-lufthansa',
  },
  {
    date: '2025-10',
    dateLabel: 'Oct 2025',
    company: 'Amazon',
    headcount: 14000,
    link: 'denied',
    said: 'Andy Jassy said the cuts were “not even really AI-driven” and were about culture.',
    source: 'press-amazon-2025',
  },
  {
    date: '2026-01',
    dateLabel: 'Jan 2026',
    company: 'Amazon',
    headcount: 16000,
    link: 'press',
    said: 'Framed as removing layers and bureaucracy. AI was not cited in the note to staff; headlines tied it to Amazon’s AI push.',
    source: 'press-amazon-2026',
  },
  {
    date: '2026-03',
    dateLabel: 'Mar 2026',
    company: 'Atlassian',
    headcount: 1600,
    link: 'cited',
    said: 'About 10% of staff. TechCrunch reported the cuts as made “in the name of AI,” as Atlassian puts more money into AI.',
    source: 'press-atlassian',
  },
  {
    date: '2026-05',
    dateLabel: 'May 2026',
    company: 'Coinbase',
    headcount: 700,
    link: 'cited',
    said: 'About 700 staff. Brian Armstrong said the company would “leverage AI across every facet of our jobs.” On TechCrunch’s running list of 2026 layoffs where employers cited AI.',
    source: 'press-ai-cuts-2026',
  },
  {
    date: '2026-05',
    dateLabel: 'May 2026',
    company: 'GM',
    headcount: 600,
    link: 'reskill',
    said: 'About 600 salaried IT staff, more than 10% of the department. TechCrunch reported it as a swap for stronger AI skills; GM’s own statement did not mention AI.',
    source: 'press-gm',
    roles: ['IT Infrastructure, Operations & Support', 'IT Systems & Solutions'],
  },
  {
    date: '2026-05',
    dateLabel: 'May 2026',
    company: 'Meta',
    headcount: 8000,
    link: 'press',
    said: 'About 10% of staff. On TechCrunch’s running list of 2026 layoffs where employers cited AI.',
    source: 'press-ai-cuts-2026',
  },
  {
    date: '2026-05',
    dateLabel: 'May 2026',
    company: 'Cisco',
    headcount: 4000,
    link: 'press',
    said: 'Nearly 4,000 roles. On TechCrunch’s running list of 2026 layoffs where employers cited AI.',
    source: 'press-ai-cuts-2026',
  },
  {
    date: '2026-06',
    dateLabel: 'Jun 2026',
    company: 'Oracle',
    headcount: 21000,
    link: 'press',
    said: 'Disclosed 21,000 fewer employees over the past 12 months, a running total rather than one announcement. On TechCrunch’s AI-cited list.',
    source: 'press-ai-cuts-2026',
  },
  {
    date: '2026-07',
    dateLabel: 'Jul 2026',
    company: 'Microsoft',
    headcount: 4800,
    link: 'press',
    said: 'About 4,800 roles. On TechCrunch’s running list of 2026 layoffs where employers cited AI, though the entry says the roles are “not being replaced by AI.”',
    source: 'press-ai-cuts-2026',
  },
  {
    date: '2026-07',
    dateLabel: 'By Jul 2026',
    company: 'Intuit',
    headcount: 3000,
    link: 'funding',
    said: 'About 3,000 jobs, framed as reallocating resources toward AI.',
    source: 'press-ai-cuts-2026',
  },
  {
    date: '2026-07',
    dateLabel: 'Jul 2026',
    company: 'Monday.com',
    headcount: 630,
    link: 'cited',
    said: 'About 630 staff, 20% of the company, to support “a leaner, more focused operating model” around its AI Work Platform.',
    source: 'press-monday',
  },
];

/* ---------- 05 Skills and tools ---------- */

// Gallup's downloadable data: share of employees using AI daily, by industry.
export const gallupDailyByIndustry: LineChartSpec = {
  kind: 'line',
  fmt: 'pct0',
  label: 'Share of US employees using AI daily in their role, by industry, Q2 2023 to Q3 2026',
  yMin: 0,
  yMax: 50,
  series: [
    {
      id: 'mfg',
      label: 'Manufacturing',
      tone: 'context',
      points: [{ t: '2023-Q2', v: 5.6 }, { t: '2024-Q2', v: 3.3 }, { t: '2025-Q2', v: 6.6 }, { t: '2025-Q3', v: 8.3 }, { t: '2025-Q4', v: 8.8 }, { t: '2026-Q1', v: 8.1 }, { t: '2026-Q2', v: 11.3 }, { t: '2026-Q3', v: 12.0 }],
    },
    {
      id: 'retail',
      label: 'Retail',
      tone: 'context',
      points: [{ t: '2023-Q2', v: 8.0 }, { t: '2024-Q2', v: 5.0 }, { t: '2025-Q2', v: 6.0 }, { t: '2025-Q3', v: 9.0 }, { t: '2025-Q4', v: 10.0 }, { t: '2026-Q1', v: 10.0 }, { t: '2026-Q2', v: 12.0 }, { t: '2026-Q3', v: 13.0 }],
    },
    {
      id: 'college',
      label: 'Colleges and universities',
      tone: 'context',
      points: [{ t: '2023-Q2', v: 7.0 }, { t: '2024-Q2', v: 4.0 }, { t: '2025-Q2', v: 11.0 }, { t: '2025-Q3', v: 12.0 }, { t: '2025-Q4', v: 12.0 }, { t: '2026-Q1', v: 13.0 }, { t: '2026-Q2', v: 13.0 }, { t: '2026-Q3', v: 16.0 }],
    },
    {
      id: 'k12',
      label: 'K-12 education',
      tone: 'context',
      points: [{ t: '2023-Q2', v: 3.0 }, { t: '2024-Q2', v: 2.0 }, { t: '2025-Q2', v: 5.0 }, { t: '2025-Q3', v: 7.0 }, { t: '2025-Q4', v: 9.0 }, { t: '2026-Q1', v: 9.0 }, { t: '2026-Q2', v: 9.0 }, { t: '2026-Q3', v: 8.0 }],
    },
    {
      id: 'health',
      label: 'Health care',
      tone: 'context',
      points: [{ t: '2023-Q2', v: 6.0 }, { t: '2024-Q2', v: 4.0 }, { t: '2025-Q2', v: 7.0 }, { t: '2025-Q3', v: 9.0 }, { t: '2025-Q4', v: 13.0 }, { t: '2026-Q1', v: 13.0 }, { t: '2026-Q2', v: 15.0 }, { t: '2026-Q3', v: 17.0 }],
    },
    {
      id: 'social',
      label: 'Community and social services',
      tone: 'context',
      points: [{ t: '2023-Q2', v: 1.0 }, { t: '2024-Q2', v: 2.0 }, { t: '2025-Q2', v: 6.0 }, { t: '2025-Q3', v: 8.0 }, { t: '2025-Q4', v: 8.0 }, { t: '2026-Q1', v: 9.0 }, { t: '2026-Q2', v: 10.0 }, { t: '2026-Q3', v: 11.0 }],
    },
    {
      id: 'gov',
      label: 'Government and public policy',
      tone: 'context',
      points: [{ t: '2023-Q2', v: 2.0 }, { t: '2024-Q2', v: 4.0 }, { t: '2025-Q2', v: 4.0 }, { t: '2025-Q3', v: 6.0 }, { t: '2025-Q4', v: 8.0 }, { t: '2026-Q1', v: 9.0 }, { t: '2026-Q2', v: 11.0 }, { t: '2026-Q3', v: 11.0 }],
    },
    {
      id: 'prof',
      label: 'Professional services',
      tone: 's3',
      points: [{ t: '2023-Q2', v: 3.0 }, { t: '2024-Q2', v: 6.0 }, { t: '2025-Q2', v: 16.0 }, { t: '2025-Q3', v: 16.0 }, { t: '2025-Q4', v: 16.0 }, { t: '2026-Q1', v: 19.0 }, { t: '2026-Q2', v: 22.0 }, { t: '2026-Q3', v: 24.0 }],
    },
    {
      id: 'finance',
      label: 'Finance',
      tone: 's2',
      points: [{ t: '2023-Q2', v: 4.0 }, { t: '2024-Q2', v: 5.0 }, { t: '2025-Q2', v: 10.0 }, { t: '2025-Q3', v: 17.0 }, { t: '2025-Q4', v: 19.0 }, { t: '2026-Q1', v: 21.0 }, { t: '2026-Q2', v: 27.0 }, { t: '2026-Q3', v: 29.0 }],
    },
    {
      id: 'tech',
      label: 'Technology',
      tone: 's1',
      points: [{ t: '2023-Q2', v: 7.0 }, { t: '2024-Q2', v: 11.0 }, { t: '2025-Q2', v: 23.0 }, { t: '2025-Q3', v: 27.0 }, { t: '2025-Q4', v: 31.0 }, { t: '2026-Q1', v: 35.0 }, { t: '2026-Q2', v: 42.0 }, { t: '2026-Q3', v: 44.0 }],
    },
  ],
};

export const devToolUse2026: BarRow[] = [
  { label: 'AI coding assistants or coding agents', v: 65.9 },
  { label: 'General-purpose AI chat tools', v: 62.5 },
  { label: 'AI agents or automated workflows', v: 26.2 },
  { label: 'Internal AI tools built by their company', v: 17.8 },
  { label: 'Don’t use AI tools', v: 17.2, tone: 'context' },
];

export const employerPlans: BarRow[] = [
  { label: 'Upskill their workforce', v: 85 },
  { label: 'Reorient the business toward AI opportunities', v: 50 },
  { label: 'Reduce staff where AI can do the work', v: 40 },
];
