// Search (DESIGN-2.md F7): one modal dialog for every page, loaded on intent by BaseLayout's script.
// An APG combobox over a grouped listbox. The index (/search.json) is fetched once, on the first
// open; if that fails, "On this page", pages and actions still work. Styles are one adopted sheet
// on the document, so the site tokens (and both themes) apply.

/** One row of /search.json (src/pages/search.json.ts): label, href, and for posts the date and tags. */
export interface SearchEntry {
  t: string;
  h: string;
  /** YYYY-MM-DD */
  d?: string;
  g?: string[];
}

export interface SearchIndex {
  pages: SearchEntry[];
  posts: SearchEntry[];
  series: SearchEntry[];
  projects: SearchEntry[];
  tags: SearchEntry[];
}

interface Item {
  label: string;
  group: number;
  href?: string;
  date?: string;
  tags?: string[];
  heading?: HTMLElement;
  run?: () => void;
}

const GROUPS = ['On this page', 'Pages', 'Writing', 'Series', 'Projects', 'Tags', 'Actions'];
const LIMIT = 50;

const CSS = `
.sp[open]{display:flex;flex-direction:column;width:min(36rem,calc(100vw - 2rem));max-height:min(34rem,calc(100dvh - 2rem));margin:min(10vh,6rem) auto auto;padding:0;border:1px solid var(--line);border-radius:var(--radius-2);background:var(--card);color:var(--text);font-family:var(--font-sans)}
.sp::backdrop{background:rgb(0 0 0/.45)}
.sp input{flex:none;margin:.75rem .75rem .4rem;padding:.6rem .75rem;border:1px solid var(--line);border-radius:var(--radius-1);background:var(--bg);color:inherit;font:inherit;font-size:var(--text-md)}
.sp input:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
.sp p{flex:none;margin:0 .75rem .4rem;color:var(--muted);font-size:var(--text-xs)}
.sp [role=listbox]{min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 .5rem .5rem}
.sp [role=presentation]{padding:.6rem .5rem .25rem;color:var(--muted);font-size:.75rem;font-weight:700;letter-spacing:var(--tracking-label);text-transform:uppercase}
.sp [role=option]{padding:.55rem .5rem;border-radius:var(--radius-1);line-height:var(--leading-ui);overflow-wrap:anywhere;cursor:pointer}
.sp [aria-selected=true]{background:var(--accent);color:var(--accent-contrast)}
@media (forced-colors:active){.sp [aria-selected=true]{outline:2px solid Highlight;outline-offset:-2px}}
`;

let dialog: HTMLDialogElement | undefined;
let input: HTMLInputElement;
let list: HTMLElement;
let count: HTMLElement;
let index: Promise<SearchIndex | null> | undefined;
let loaded: SearchIndex | null = null;
let items: Item[] = [];
let shown: Item[] = [];
let active = 0;
let opener: Element | null = null;
let restore = true;
let waiting = false;

function make<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string>, text = '') {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.textContent = text;
  return node;
}

function build(): HTMLDialogElement {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  const box = make('dialog', { class: 'sp', 'aria-label': 'Search' });
  input = make('input', {
    type: 'text',
    role: 'combobox',
    'aria-label': 'Search',
    'aria-expanded': 'true',
    'aria-controls': 'sp-list',
    'aria-autocomplete': 'list',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  count = make('p', { 'aria-live': 'polite' });
  list = make('div', { id: 'sp-list', role: 'listbox', 'aria-label': 'Search' });
  box.append(input, count, list);
  document.body.append(box);
  input.addEventListener('input', () => {
    active = 0;
    render();
  });
  input.addEventListener('keydown', (event) => {
    const n = shown.length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (n) select((active + (event.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      go(active, event.ctrlKey || event.metaKey);
    }
  });
  const optionAt = (event: Event) => (event.target as Element).closest('[role="option"]');
  list.addEventListener('pointermove', (event) => {
    const option = optionAt(event);
    if (option) select(Number(option.id.slice(5)), false);
  });
  list.addEventListener('click', (event) => {
    const option = optionAt(event);
    if (option) go(Number(option.id.slice(5)), event.ctrlKey || event.metaKey);
  });
  // A click on the backdrop lands on the dialog itself (its content fills it edge to edge).
  box.addEventListener('click', (event) => {
    if (event.target === box) box.close();
  });
  box.addEventListener('close', () => {
    if (restore && opener instanceof HTMLElement) opener.focus();
  });
  return box;
}

/** 0: contiguous, 1: every part starts a word, 2: subsequence, -1: no match. */
function rank(text: string, query: string): number {
  const label = text.toLowerCase();
  if (label.includes(query)) return 0;
  const q = query.replace(/\s+/g, '');
  const words = label.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const starts = (word: number, at: number): boolean => {
    if (at === q.length) return true;
    for (let w = word; w < words.length; w += 1) {
      let n = 0;
      while (n < words[w].length && words[w][n] === q[at + n]) n += 1;
      for (; n > 0; n -= 1) if (starts(w + 1, at + n)) return true;
    }
    return false;
  };
  if (starts(0, 0)) return 1;
  let at = 0;
  for (const char of label) if (char === q[at]) at += 1;
  return at === q.length ? 2 : -1;
}

function collect(source: SearchIndex | null): Item[] {
  const out: Item[] = [];
  for (const heading of document.querySelectorAll<HTMLElement>('#main :is(h2, h3)[id]')) {
    const label = heading.textContent?.trim();
    if (label && heading.getClientRects().length) out.push({ label, group: 0, heading });
  }
  // Without the index, the pages are the header and footer links.
  const pages: SearchEntry[] =
    source?.pages ??
    [...document.querySelectorAll<HTMLAnchorElement>('.site-nav a, .site-footer-links a')].map((link) => ({
      t: link.textContent?.trim() ?? '',
      h: link.getAttribute('href') ?? '',
    }));
  const seen = new Set<string>();
  const groups: [number, SearchEntry[] | undefined][] = [
    [1, pages],
    [2, source?.posts],
    [3, source?.series],
    [4, source?.projects],
    [5, source?.tags],
  ];
  for (const [group, entries] of groups) {
    for (const entry of entries ?? []) {
      if (!entry.t || seen.has(entry.h)) continue;
      seen.add(entry.h);
      out.push({ label: entry.t, group, href: entry.h, date: entry.d, tags: entry.g });
    }
  }
  const action = (label: string | null | undefined, run: () => void) => {
    if (label) out.push({ label, group: 6, run });
  };
  const theme = document.querySelector<HTMLElement>('[data-theme-toggle]');
  if (theme) action(theme.getAttribute('aria-label'), () => theme.click());
  const still = document.querySelector<HTMLElement>('[data-portal-still]');
  if (still?.getClientRects().length) action(still.textContent?.trim(), () => still.click());
  const pass = document.querySelector<HTMLSelectElement>('select[data-portal-pass]');
  if (pass?.getClientRects().length) {
    const name = pass.closest('label')?.firstChild?.textContent?.trim();
    for (const option of pass.options) {
      action(`${name} · ${option.text}`, () => {
        pass.value = option.value;
        pass.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
  }
  return out;
}

function render() {
  const query = input.value.trim().toLowerCase();
  const scored: [number, Item, number][] = [];
  items.forEach((item, order) => {
    let score = query ? rank(item.label, query) : 0;
    if (score < 0 && item.tags?.some((tag) => tag.toLowerCase().includes(query))) score = 2;
    if (score >= 0) scored.push([score, item, order]);
  });
  scored.sort(
    ([a, x, i], [b, y, j]) =>
      a - b || x.group - y.group || (y.date ?? '').localeCompare(x.date ?? '') || i - j
  );
  // Groups appear in the order of their best match; options keep their rank inside a group.
  const byGroup = new Map<number, Item[]>();
  for (const [, item] of scored.slice(0, LIMIT)) {
    byGroup.set(item.group, [...(byGroup.get(item.group) ?? []), item]);
  }
  shown = [...byGroup.values()].flat();
  const fragment = document.createDocumentFragment();
  let i = 0;
  for (const [group, members] of byGroup) {
    const box = make('div', { role: 'group', 'aria-labelledby': `sp-g${group}` });
    box.append(make('div', { role: 'presentation', id: `sp-g${group}` }, GROUPS[group]));
    for (const item of members) {
      box.append(make('div', { role: 'option', id: `sp-o-${i}`, 'aria-selected': 'false' }, item.label));
      i += 1;
    }
    fragment.append(box);
  }
  list.replaceChildren(fragment);
  count.textContent = `${scored.length} result${scored.length === 1 ? "" : "s"}`;
  select(Math.min(active, shown.length - 1));
}

function select(next: number, scroll = true) {
  list.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false');
  active = Math.max(0, next);
  const option = shown.length ? document.getElementById(`sp-o-${active}`) : null;
  if (!option) {
    input.removeAttribute('aria-activedescendant');
    return;
  }
  option.setAttribute('aria-selected', 'true');
  input.setAttribute('aria-activedescendant', option.id);
  if (scroll) option.scrollIntoView({ block: 'nearest' });
}

function go(i: number, newTab: boolean) {
  const item = shown[i];
  if (!item || !dialog) return;
  if (item.href && newTab) {
    window.open(item.href, '_blank', 'noopener');
    return;
  }
  restore = !(item.href || item.heading);
  dialog.close();
  if (item.run) item.run();
  else if (item.heading) land(item.heading);
  else if (item.href) location.assign(item.href);
}

/** "On this page": the heading becomes the hash target, takes focus and scrolls to the top. */
function land(heading: HTMLElement) {
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  if (location.hash !== `#${heading.id}`) location.hash = heading.id;
  // The page's own scroll-behavior applies: smooth, or instant under reduced motion.
  heading.scrollIntoView({ block: 'start' });
  heading.focus({ preventScroll: true });
}

export function openSearch(from: Element | null): void {
  dialog ??= build();
  if (dialog.open) {
    input.focus();
    return;
  }
  if (waiting) return;
  waiting = true;
  index ??= fetch('/search.json')
    .then((response) => (response.ok ? (response.json() as Promise<SearchIndex>) : null))
    .catch(() => null);
  void index.then((data) => {
    if (!data || loaded) return;
    loaded = data;
    if (dialog?.open) {
      items = collect(data);
      render();
    }
  });
  // The first open waits up to 400 ms for the index, so the list does not reshuffle under the
  // first keystroke; after that it opens with what it has and fills in when the index arrives.
  const wait = new Promise((resolve) => setTimeout(resolve, 400));
  void Promise.race([index, wait]).then(() => {
    waiting = false;
    if (!dialog || dialog.open) return;
    opener = from;
    restore = true;
    input.value = '';
    active = 0;
    items = collect(loaded);
    render();
    dialog.showModal();
    input.focus();
  });
}
