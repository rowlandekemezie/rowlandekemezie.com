import type { APIRoute } from 'astro';
import { sources } from '../../data/ai-jobs';
import { aiShareByCountry, indeedVintage, sectorChanges, sectorDate, techPostings, totalPostings } from '../../data/ai-jobs/demand';
import * as ledger from '../../data/ai-jobs/ledger';

// Every dataset on /ai-jobs/, with the ids of the sources it rests on.
export const GET: APIRoute = () => {
  const body = {
    title: 'The AI jobs ledger, 2025–2027',
    page: 'https://rowlandekemezie.com/ai-jobs/',
    updated: '2026-12-16',
    notes: [
      'Indeed series are monthly means of Indeed Hiring Lab daily data (CC BY 4.0), rebuilt by scripts/ai-jobs/build-indeed-data.mjs.',
      'Sources with verification "excerpt" were captured from search results and are pending a check against the live page.',
    ],
    indeed: {
      vintage: indeedVintage,
      aiShareByCountry,
      techPostings,
      totalPostings,
      occupations: { date: sectorDate, rows: sectorChanges },
    },
    ledger,
    sources,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
