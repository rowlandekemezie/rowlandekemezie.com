// Engine-rendered share cards (DESIGN-2.md F12).
//
// `scripts/render-cards.mjs` renders the cards once, at dev time, from the hub scene in Chromium
// and writes them with their sidecar, `public/social/cards.json`. Until that file exists every
// page keeps the branded fallback card (`site.socialCard`), so `cardFor` returns undefined.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface CardEntry {
  /** Route the card belongs to, with a trailing slash: '/', '/writing/', '/posts/<slug>/'. */
  path: string;
  /** Public URL of the JPEG, e.g. '/social/home.jpg'. */
  file: string;
}

let cards: Map<string, string> | undefined;

const load = (): Map<string, string> => {
  const sidecar = resolve(process.cwd(), 'public/social/cards.json');
  const entries: CardEntry[] = existsSync(sidecar) ? (JSON.parse(readFileSync(sidecar, 'utf8')).cards ?? []) : [];
  return new Map(entries.map((entry) => [entry.path, entry.file]));
};

/** The share card for a route, or undefined when none has been rendered for it. */
export function cardFor(path: string): string | undefined {
  cards ??= load();
  const route = path.endsWith('/') ? path : `${path}/`;
  return cards.get(route);
}
