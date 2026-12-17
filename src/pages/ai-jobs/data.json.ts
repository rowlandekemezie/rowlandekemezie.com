import type { APIRoute } from 'astro';
import { sources } from '../../data/ai-jobs';
import { aiShareByCountry, indeedVintage, sectorChanges, sectorDate, techPostings, totalPostings } from '../../data/ai-jobs/demand';
import * as ledger from '../../data/ai-jobs/ledger';
import { canaries, canariesLevels, nyfed } from '../../data/ai-jobs/early-career';
import { explorer, usFacts } from '../../data/ai-jobs/explorer';

// Every dataset on /ai-jobs/, with the ids of the sources it rests on.
export const GET: APIRoute = () => {
  const body = {
    title: 'The AI jobs ledger, 2025–2027',
    page: 'https://rowlandekemezie.com/ai-jobs/',
    updated: '2026-12-16',
    notes: [
      'Indeed series are monthly means of Indeed Hiring Lab daily data (CC BY 4.0), rebuilt by scripts/ai-jobs/build-indeed-data.mjs.',
      'Sources with verification "excerpt" were captured from search results and are pending a check against the live page.',
      'Job categories: Indeed postings by category for six countries, matched to Eloundou et al.’s exposure scores (their GPT-4 ratings) through scripts/ai-jobs/crosswalk.json. The full monthly series and task lists are in explorer.json.',
      'Early career: New York Fed college labor market data, rebuilt by scripts/ai-jobs/build-early-career-data.mjs; Stanford Digital Economy Lab figures as published.',
    ],
    indeed: {
      vintage: indeedVintage,
      aiShareByCountry,
      techPostings,
      totalPostings,
      occupations: { date: sectorDate, rows: sectorChanges },
    },
    exposure: {
      full: 'https://rowlandekemezie.com/ai-jobs/explorer.json',
      lastDate: explorer.lastDate,
      baseYear: explorer.baseYear,
      us: usFacts,
      categories: explorer.categories.map(({ id, name, exposure, exposureHuman, rank, occupations, countries }) => ({
        id,
        name,
        exposure,
        exposureHuman,
        rank,
        occupations,
        countries: Object.fromEntries(
          Object.entries(countries).map(([code, change]) => [code, { byYear: change.byYear, vsFeb2020: change.vsFeb2020 }])
        ),
      })),
      markets: explorer.countries.map(({ code, name, market }) => ({ code, name, byYear: market.byYear, vsFeb2020: market.vsFeb2020 })),
    },
    earlyCareer: {
      nyfed,
      stanford: { ...canaries, levels: canariesLevels },
    },
    ledger,
    sources,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
