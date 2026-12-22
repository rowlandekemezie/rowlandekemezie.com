import type { APIRoute } from 'astro';
import { explorer } from '../../data/ai-jobs/explorer';

// The job explorer's full data: monthly postings for every category and country,
// and GPT-4's task ratings. /ai-jobs/ fetches it when the explorer comes into view.
export const GET: APIRoute = () =>
  new Response(JSON.stringify(explorer), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
