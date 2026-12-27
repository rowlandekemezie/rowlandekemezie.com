// Verified Lines (DESIGN-2.md F8, AT-52 to AT-54, AT-12).
//
// Every line in src/lib/lines.data.json must be a whole sentence that the built essay renders
// exactly once, in a non-archived post, and its link must land on exactly that sentence.
// Every quote rendered on a built page (.realm-line, .realm-inscription, .project-proof) must be
// “ + a ledger line + ” with its link equal to that line's href.
//
// Usage:
//   node scripts/verify-lines.mjs                 verify the ledger against dist/
//   node scripts/verify-lines.mjs --negative      also require every fixture in
//                                                 scripts/fixtures/lines-negative.json to fail
//                                                 with its reason code
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const distDir = resolve(root, 'dist');
const ledgerPath = resolve(root, 'src/lib/lines.data.json');
const fixturesPath = resolve(root, 'scripts/fixtures/lines-negative.json');
const HUB_MAX = 72;
const BLOCK_MARK = '¶'; // a pilcrow: not whitespace, so trim() keeps it

// ---------------------------------------------------------------------------------------------
// A small HTML tree: enough for Astro's well-formed output.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const BLOCK = new Set([
  'address', 'article', 'aside', 'blockquote', 'br', 'caption', 'dd', 'details', 'dialog', 'div', 'dl', 'dt',
  'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hgroup',
  'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'summary', 'table', 'tbody', 'td', 'tfoot', 'th',
  'thead', 'tr', 'ul',
]);
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', copy: '©', middot: '·', times: '×', rarr: '→', larr: '←' };

export const decodeEntities = (text) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const value = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) ? String.fromCodePoint(value) : match;
    }
    return NAMED[code.toLowerCase()] ?? match;
  });

const parseAttributes = (source) => {
  const attributes = {};
  for (const [, name, , double, single, bare] of source.matchAll(/([^\s"'>/=]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    attributes[name.toLowerCase()] = decodeEntities(double ?? single ?? bare ?? '');
  }
  return attributes;
};

export function parseHtml(html) {
  const doc = { name: '#document', attributes: {}, children: [], parent: null };
  let current = doc;
  const token = /<!--[\s\S]*?-->|<![^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>|[^<]+|</g;
  let match;

  while ((match = token.exec(html))) {
    const [whole, closeName, openName, attributeSource, selfClosing] = match;

    if (openName) {
      const name = openName.toLowerCase();
      const node = { name, attributes: parseAttributes(attributeSource ?? ''), children: [], parent: current };
      current.children.push(node);

      if (RAW.has(name)) {
        const end = html.toLowerCase().indexOf(`</${name}`, token.lastIndex);
        const stop = end < 0 ? html.length : end;
        node.children.push({ text: html.slice(token.lastIndex, stop), parent: node });
        token.lastIndex = end < 0 ? html.length : html.indexOf('>', end) + 1;
      } else if (!VOID.has(name) && !selfClosing) {
        current = node;
      }
    } else if (closeName) {
      const name = closeName.toLowerCase();
      let open = current;
      while (open && open.name !== name) open = open.parent;
      if (open?.parent) current = open.parent;
    } else if (!whole.startsWith('<!')) {
      current.children.push({ text: decodeEntities(whole), parent: current });
    }
  }

  return doc;
}

export const findAll = (node, test, found = []) => {
  for (const child of node.children ?? []) {
    if (child.name && test(child)) found.push(child);
    if (child.children) findAll(child, test, found);
  }
  return found;
};

const hasClass = (node, name) => (node.attributes?.class ?? '').split(/\s+/).includes(name);

const rawText = (node) =>
  node.text ?? (node.children ?? []).map((child) => (child.name && RAW.has(child.name) ? '' : rawText(child))).join('');

const collapse = (text) => text.replace(/[ \t\n\r\f]+/g, ' ').trim();

/**
 * Text as a reader sees it. `skip` names elements to leave out; `dropCitations` drops links whose
 * whole text is a one- or two-digit number (footnote references). Block ends become BLOCK_MARK.
 */
export function textOf(node, { skip, dropCitations = false, skipHidden = true }) {
  const out = [];
  const walk = (current) => {
    for (const child of current.children ?? []) {
      if (child.text !== undefined) {
        out.push(child.text);
        continue;
      }
      if (skip.has(child.name)) continue;
      if (skipHidden && 'hidden' in child.attributes) continue;
      if (dropCitations && child.name === 'a' && /^\d{1,2}$/.test(collapse(rawText(child)))) continue;
      const block = BLOCK.has(child.name);
      if (block) out.push(` ${BLOCK_MARK} `);
      walk(child);
      if (block) out.push(` ${BLOCK_MARK} `);
    }
  };
  walk(node);
  return collapse(out.join('')).replace(new RegExp(`${BLOCK_MARK}( ${BLOCK_MARK})+`, 'g'), BLOCK_MARK);
}

const ARTICLE_SKIP = new Set(['script', 'style', 'svg', 'pre', 'figcaption', 'nav', 'template', 'noscript', 'textarea']);
const PAGE_SKIP = new Set(['head', 'script', 'style', 'svg', 'template', 'noscript', 'textarea']);

// ---------------------------------------------------------------------------------------------
// Fragments: the same rule as lineHref in src/lib/lines.ts, written independently so that the
// rendered-quote check below cross-checks the two.

const fragmentPart = (text) => encodeURIComponent(text).replace(/-/g, '%2D');

export function expectedHref(line) {
  const words = line.text.split(/\s+/).filter(Boolean);
  const directive =
    words.length <= 8
      ? fragmentPart(words.join(' '))
      : `${fragmentPart(words.slice(0, 4).join(' '))},${fragmentPart(words.slice(-4).join(' '))}`;
  return `/posts/${line.post}/#:~:text=${directive}`;
}

const isWordChar = (char) => char !== undefined && /[\p{L}\p{N}]/u.test(char);

// First case-insensitive occurrence of term at or after `from` that starts and ends on word boundaries.
const findTerm = (text, lower, term, from) => {
  const needle = term.toLowerCase();
  for (let index = lower.indexOf(needle, from); index >= 0; index = lower.indexOf(needle, index + 1)) {
    const end = index + needle.length;
    const startOk = !isWordChar(text[index - 1]) || !isWordChar(text[index]);
    const endOk = !isWordChar(text[end]) || !isWordChar(text[end - 1]);
    if (startOk && endOk) return index;
  }
  return -1;
};

/** The text a browser's text fragment selects in `pageText`, or null. */
export function resolveFragment(href, pageText) {
  const [, directive] = href.split('#:~:text=');
  if (!directive) return null;
  const [start, end] = directive.split(',').map((part) => decodeURIComponent(part));
  const lower = pageText.toLowerCase();
  const startAt = findTerm(pageText, lower, start, 0);
  if (startAt < 0) return null;
  if (end === undefined) return pageText.slice(startAt, startAt + start.length);
  const endAt = findTerm(pageText, lower, end, startAt + start.length);
  return endAt < 0 ? null : pageText.slice(startAt, endAt + end.length);
}

// ---------------------------------------------------------------------------------------------
// Pages

const pageCache = new Map();

function loadPost(post) {
  if (pageCache.has(post)) return pageCache.get(post);
  const file = resolve(distDir, 'posts', post, 'index.html');
  let page = null;
  if (existsSync(file)) {
    const html = readFileSync(file, 'utf8');
    const doc = parseHtml(html);
    const article = findAll(doc, (node) => node.name === 'article')[0];
    const body = findAll(doc, (node) => node.name === 'body')[0] ?? doc;
    page = {
      archived: Boolean(article && findAll(article, (node) => hasClass(node, 'archived-note')).length),
      article: article ? textOf(article, { skip: ARTICLE_SKIP, dropCitations: true }) : '',
      page: textOf(body, { skip: PAGE_SKIP }),
    };
  }
  pageCache.set(post, page);
  return page;
}

const builtPosts = () =>
  existsSync(resolve(distDir, 'posts'))
    ? readdirSync(resolve(distDir, 'posts'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(resolve(distDir, 'posts', entry.name, 'index.html')))
        .map((entry) => entry.name)
        .sort()
    : [];

const occurrences = (haystack, needle) => {
  const found = [];
  for (let index = haystack.indexOf(needle); index >= 0; index = haystack.indexOf(needle, index + 1)) found.push(index);
  return found;
};

// Same length in and out, so an index into the normalised text is an index into the original.
const typographyKey = (text) =>
  text.replace(/[‘’‚‛′`]/g, "'").replace(/[“”„‟″]/g, '"').replace(/[‐‑‒–—―]/g, '-').replace(/ /g, ' ');

/** Every reason code that applies to `line`, with details. Empty means verified. */
export function checkLine(line) {
  const problems = [];
  const add = (code, detail) => problems.push({ code, detail });
  const page = loadPost(line.post);

  if (line.uses?.includes('hub') && line.text.length > HUB_MAX) add('hub-too-long', `${line.text.length} > ${HUB_MAX} characters`);
  if (!/[.?!]”?$/.test(line.text)) add('not-sentence-end', 'does not end with . ? or ! (optionally followed by ”)');

  if (!page) {
    add('wrong-post', `no built route /posts/${line.post}/`);
    return problems;
  }

  const found = occurrences(page.article, line.text);

  if (found.length === 0) {
    const elsewhere = builtPosts().filter((post) => post !== line.post && loadPost(post)?.article.includes(line.text));
    if (elsewhere.length > 0) {
      add('wrong-post', `found in ${elsewhere.map((post) => `/posts/${post}/`).join(', ')}`);
      return problems;
    }
    const at = typographyKey(page.article).indexOf(typographyKey(line.text));
    if (at >= 0) {
      add('typography', `canonical form: ${page.article.slice(at, at + line.text.length)}`);
      return problems;
    }
    add('not-found', `not in the article text of /posts/${line.post}/`);
    return problems;
  }

  if (found.length > 1) add('not-unique', `${found.length} occurrences in /posts/${line.post}/`);
  if (page.archived) add('archived', `/posts/${line.post}/ is archived`);

  const before = page.article.slice(0, found[0]).trimEnd();
  const previous = before.at(-1);
  if (previous !== undefined && previous !== BLOCK_MARK && !/[.?!:”]/.test(previous)) {
    add('not-sentence-start', `preceded by “…${before.slice(-24)}”`);
  }

  const landed = resolveFragment(expectedHref(line), page.page);
  if (landed !== line.text) {
    const shown = landed === null ? 'nothing' : landed.length > 160 ? `${landed.slice(0, 80)} … ${landed.slice(-60)}` : landed;
    add('ambiguous-fragment', `the fragment selects: ${shown}`);
  }

  return problems;
}

// ---------------------------------------------------------------------------------------------
// Ledger-level checks (AT-52) and rendered quotes (AT-12)

function checkLedger(ledger) {
  const problems = [];
  const ids = new Set();
  for (const line of ledger) {
    if (!line || typeof line.id !== 'string' || typeof line.post !== 'string' || typeof line.text !== 'string' || !Array.isArray(line.uses)) {
      problems.push(`malformed entry: ${JSON.stringify(line)}`);
      continue;
    }
    if (ids.has(line.id)) problems.push(`duplicate id ${line.id}`);
    ids.add(line.id);
    for (const use of line.uses) {
      if (!['hub', 'about', 'projects', 'positioning'].includes(use)) problems.push(`${line.id}: unknown use ${use}`);
    }
  }
  for (const use of ['about', 'projects']) {
    const count = ledger.filter((line) => line.uses?.includes(use)).length;
    if (count !== 1) problems.push(`exactly one ${use} line expected, found ${count}`);
  }
  if (ids.has('turning-ambiguity-fragment')) problems.push('turning-ambiguity-fragment is not a sentence in any essay');
  return problems;
}

const QUOTE_CLASSES = ['realm-line', 'realm-inscription', 'project-proof'];

const htmlFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });

function checkRenderedQuotes(ledger) {
  const problems = [];
  let count = 0;
  for (const file of htmlFiles(distDir)) {
    const html = readFileSync(file, 'utf8');
    if (!QUOTE_CLASSES.some((name) => html.includes(name))) continue;
    const doc = parseHtml(html);
    const page = file.slice(distDir.length);
    for (const node of findAll(doc, (candidate) => QUOTE_CLASSES.some((name) => hasClass(candidate, name)))) {
      count += 1;
      const paragraph = findAll(node, (child) => child.name === 'p')[0];
      const link = findAll(node, (child) => child.name === 'a' && 'href' in child.attributes)[0];
      const quote = paragraph ? collapse(rawText(paragraph)) : '';
      const where = `${page} .${QUOTE_CLASSES.find((name) => hasClass(node, name))}`;
      const line = ledger.find((candidate) => quote === `“${candidate.text}”`);
      if (!line) {
        problems.push(`${where}: quote “${quote}” is not “ + a ledger line + ”`);
        continue;
      }
      if (!link) problems.push(`${where}: ${line.id} has no link`);
      else if (link.attributes.href !== expectedHref(line)) {
        problems.push(`${where}: ${line.id} links to ${link.attributes.href}, expected ${expectedHref(line)}`);
      }
    }
  }
  return { count, problems };
}

// ---------------------------------------------------------------------------------------------

function main() {
  if (!existsSync(distDir)) {
    console.error('verify-lines: dist/ is missing; run pnpm build first.');
    process.exit(1);
  }

  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
  const failures = checkLedger(ledger);
  let verified = 0;

  for (const line of ledger) {
    const problems = checkLine(line);
    if (problems.length === 0) verified += 1;
    for (const { code, detail } of problems) failures.push(`${line.id}: ${code}: ${detail}`);
  }

  const rendered = checkRenderedQuotes(ledger);
  failures.push(...rendered.problems);

  console.log(`${verified}/${ledger.length} verified`);
  console.log(`${rendered.count} rendered quote(s) checked against the ledger`);

  if (process.argv.includes('--negative')) {
    const fixtures = JSON.parse(readFileSync(fixturesPath, 'utf8'));
    for (const { expect, line } of fixtures) {
      const codes = checkLine(line);
      const hit = codes.find((problem) => problem.code === expect);
      if (hit) console.log(`negative ${line.id}: fails with ${expect} (${hit.detail})`);
      else failures.push(`negative fixture ${line.id} should fail with ${expect}, got ${codes.map((problem) => problem.code).join(', ') || 'no failure'}`);
    }
  }

  if (failures.length > 0) {
    for (const failure of failures) console.error(`FAIL ${failure}`);
    console.error(`Line verification failed: ${failures.length} problem(s).`);
    process.exit(1);
  }

  console.log('Line verification passed.');
}

main();
