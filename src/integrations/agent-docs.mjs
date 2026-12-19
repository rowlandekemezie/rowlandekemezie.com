// Agent docs that follow the content (DESIGN-2.md F11).
//
// `public/_agent/home.md` is the Markdown homepage the worker serves to agents. Its "Latest
// writing" list used to be edited by hand; after every build this integration rewrites
// `dist/_agent/home.md` with that list replaced by the five newest non-archived posts, read from
// the built post pages themselves (their BlogPosting JSON-LD and archived note).
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const LATEST_HEADING = '### Latest writing';
const LATEST_COUNT = 5;

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** Every built post as { title, url, published, archived }, newest first (ties by URL). */
export function builtPosts(distDir) {
  const postsDir = join(distDir, 'posts');
  if (!existsSync(postsDir)) return [];

  return readdirSync(postsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(postsDir, entry.name, 'index.html')))
    .map((entry) => {
      const html = readFileSync(join(postsDir, entry.name, 'index.html'), 'utf8');
      const article = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .flatMap(([, json]) => [JSON.parse(json)].flat())
        .find((node) => node?.['@type'] === 'BlogPosting');

      if (!article) throw new Error(`agent-docs: no BlogPosting JSON-LD in /posts/${entry.name}/`);

      return {
        title: article.headline,
        url: article.url,
        published: article.datePublished,
        archived: html.includes('class="archived-note"'),
      };
    })
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published) || (a.url < b.url ? -1 : 1));
}

/** `markdown` with the list under "### Latest writing" replaced by the newest non-archived posts. */
export function withLatest(markdown, posts) {
  const lines = markdown.split('\n');
  const heading = lines.indexOf(LATEST_HEADING);
  if (heading < 0) throw new Error(`agent-docs: "${LATEST_HEADING}" not found in _agent/home.md`);

  let start = heading + 1;
  while (lines[start] === '') start += 1;
  let end = start;
  while (lines[end]?.startsWith('- ')) end += 1;

  const latest = posts
    .filter((post) => !post.archived)
    .slice(0, LATEST_COUNT)
    .map((post) => `- [${post.title}](${post.url}), ${formatDate(post.published)}`);

  lines.splice(start, end - start, ...latest);
  return lines.join('\n');
}

export default function agentDocs() {
  return {
    name: 'rowland:agent-docs',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const distDir = fileURLToPath(dir);
        const file = join(distDir, '_agent', 'home.md');
        writeFileSync(file, withLatest(readFileSync(file, 'utf8'), builtPosts(distDir)));
        logger.info('wrote _agent/home.md with the latest writing');
      },
    },
  };
}
