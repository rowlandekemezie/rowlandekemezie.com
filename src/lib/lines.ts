// Verified Lines (DESIGN-2.md F8): whole sentences copied verbatim from the essays. Every quote
// the site shows comes from here and links to the sentence it was copied from.
// `scripts/verify-lines.mjs` checks each line against the built article text on every build.
import { getPostPath, parsePostDate, type PostEntry } from './content';
import data from './lines.data.json';
import { plateIndex } from './plates';

export type LineUse = 'hub' | 'about' | 'projects' | 'positioning';

export interface Line {
  id: string;
  /** Route slug: the line's essay is `/posts/<post>/`. */
  post: string;
  /** The sentence exactly as the built page renders it (curly quotes and apostrophes included). */
  text: string;
  uses: readonly LineUse[];
}

export const lines: readonly Line[] = data as readonly Line[];

const byId = new Map(lines.map((line) => [line.id, line]));

export function lineById(id: string): Line {
  const line = byId.get(id);
  if (!line) throw new Error(`Unknown ledger line: ${id}`);
  return line;
}

// Text fragment part: encodeURIComponent plus '-' (and ',' and '&', which it already encodes),
// so a reader resolves it by splitting on ',' before decoding.
const fragmentPart = (text: string): string => encodeURIComponent(text).replace(/-/g, '%2D');

/** A link to the line's sentence: the whole text up to 8 words, else the first and last 4 words. */
export function lineHref(line: Line): string {
  const words = line.text.split(/\s+/).filter(Boolean);
  const directive =
    words.length <= 8
      ? fragmentPart(words.join(' '))
      : `${fragmentPart(words.slice(0, 4).join(' '))},${fragmentPart(words.slice(-4).join(' '))}`;

  return `/posts/${line.post}/#:~:text=${directive}`;
}

const postPathOf = (line: Line): string => `/posts/${line.post}/`;

/**
 * The hub's line: the newest non-archived post that has a `hub` line, then that post's shortest
 * `hub` line (ties: ledger order), and the plate of its essay.
 */
export function hubLine(posts: readonly PostEntry[]): { line: Line; title: string; href: string; plate: number } {
  const newestFirst = posts
    .filter((post) => !post.data.draft && !post.data.archived)
    .map((post) => ({ post, path: getPostPath(post), time: parsePostDate(post.data.date).getTime() }))
    .sort((a, b) => b.time - a.time || (a.path < b.path ? 1 : a.path > b.path ? -1 : 0));

  for (const { post, path } of newestFirst) {
    const candidates = lines.filter((line) => line.uses.includes('hub') && postPathOf(line) === path);
    if (candidates.length === 0) continue;

    const line = candidates.reduce((shortest, line) => (line.text.length < shortest.text.length ? line : shortest));
    return { line, title: post.data.title, href: lineHref(line), plate: plateIndex(posts, path) };
  }

  throw new Error('No published, non-archived post has a hub line in the ledger');
}
