// The exposure chart at the top of /ai-jobs/, its sortable table, and the job explorer.
// One state (country, year, job) drives all three. The page embeds a summary; the monthly
// series and task lists load from /ai-jobs/explorer.json when the explorer first needs them.
import { drawChart, niceTicks, svgEl, svgText, textWidth } from './charts';
import { formatPeriod, type LineChartSpec } from '../../lib/ai-jobs/format';
import type { ExplorerData, ExplorerSummary } from '../../data/ai-jobs/explorer';

type SummaryCategory = ExplorerSummary['categories'][number];

interface State {
  country: string;
  year: string;
  job: string;
}

const LABEL_FONT = '600 12px system-ui, -apple-system, "Segoe UI", sans-serif';
const CORNER_FONT = '400 12px system-ui, -apple-system, "Segoe UI", sans-serif';
const MINUS = '\u2212';

const pctChange = (value: number) => {
  const rounded = Math.round(value * 100);
  return `${rounded > 0 ? '+' : rounded < 0 ? MINUS : ''}${Math.abs(rounded)}%`;
};
const score = (value: number) => value.toFixed(2);
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function initExplorer(root: HTMLElement) {
  const summarySource = root.querySelector<HTMLScriptElement>('script[data-explorer-summary]');
  if (!summarySource?.textContent) return;
  const summary = JSON.parse(summarySource.textContent) as ExplorerSummary;
  const latestYear = summary.years[summary.years.length - 1];
  const countryName = (code: string) => summary.countries.find((c) => c.code === code)?.name ?? code;
  const byId = new Map(summary.categories.map((category) => [category.id, category]));

  // ---------- State, from the URL when it names a job ----------
  const state: State = { country: 'US', year: latestYear, job: 'software-development' };
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.has('job') && byId.has(hash.get('job')!)) state.job = hash.get('job')!;
  if (hash.has('country') && summary.countries.some((c) => c.code === hash.get('country'))) state.country = hash.get('country')!;
  const writeHash = () => {
    history.replaceState(null, '', `#job=${state.job}&country=${state.country}`);
  };

  const available = (category: SummaryCategory, country = state.country) => Boolean(category.countries[country]);
  const changeOf = (category: SummaryCategory, year = state.year, country = state.country) =>
    category.countries[country]?.byYear[year];
  const marketOf = (year = state.year, country = state.country) =>
    summary.countries.find((c) => c.code === country)!.byYear[year];

  // ---------- Controls ----------
  const countryInputs = [...root.querySelectorAll<HTMLInputElement>('[data-stage-country] input')];
  const yearInputs = [...root.querySelectorAll<HTMLInputElement>('[data-stage-year] input')];
  const playButton = root.querySelector<HTMLButtonElement>('[data-stage-play]');
  const jobSelect = root.querySelector<HTMLSelectElement>('[data-explorer-select]');
  const countrySelect = root.querySelector<HTMLSelectElement>('[data-explorer-country]');

  const syncControls = () => {
    for (const input of countryInputs) input.checked = input.value === state.country;
    for (const input of yearInputs) input.checked = input.value === state.year;
    if (jobSelect) jobSelect.value = state.job;
    if (countrySelect) countrySelect.value = state.country;
  };

  // ---------- The exposure chart ----------
  const plot = root.querySelector<HTMLElement>('[data-quadrant-plot]');
  const live = root.querySelector<HTMLElement>('[data-quadrant-live]');
  const selectedLink = root.querySelector<HTMLAnchorElement>('[data-quadrant-selected]');
  const tip = el('div', 'viz-tooltip');
  tip.setAttribute('aria-hidden', 'true');
  plot?.parentElement?.appendChild(tip);

  interface Dot {
    category: SummaryCategory;
    group: SVGGElement;
    label: SVGTextElement;
    x: number;
    y: number;
  }
  let dots: Dot[] = [];
  let scale: { x: (v: number) => number; y: (v: number) => number; left: number; right: number; top: number; bottom: number } | null =
    null;
  let marketLine: SVGLineElement | null = null;
  let marketLabel: SVGTextElement | null = null;
  let quadrantCounts: SVGTextElement[] = [];
  type Box = { x1: number; y1: number; x2: number; y2: number };
  let cornerBoxes: Box[] = [];
  let medianBox: Box | null = null;
  let medianExposure = 0;
  let builtFor = '';
  let focusIndex = -1;

  const showTip = (category: SummaryCategory, x: number, y: number) => {
    const change = changeOf(category);
    tip.replaceChildren();
    tip.appendChild(el('div', 'viz-tooltip-title', category.name));
    const rows: [string, string][] = [
      [`Postings vs ${summary.baseYear}`, change === undefined ? 'n/a' : pctChange(change)],
      ['All postings', pctChange(marketOf())],
      ['AI exposure', `${score(category.exposure)} · ${ordinal(category.rank)} of ${summary.categories.length}`],
    ];
    for (const [label, value] of rows) {
      const row = el('div', 'viz-tooltip-row');
      row.append(el('strong', undefined, value), el('span', undefined, label));
      tip.appendChild(row);
    }
    tip.dataset.visible = 'true';
    const bounds = plot!.clientWidth;
    const width = tip.offsetWidth;
    const left = x + 16 + width > bounds ? x - 16 - width : x + 16;
    tip.style.transform = `translate(${Math.max(0, left)}px, ${Math.max(0, y - 20)}px)`;
  };
  const hideTip = () => {
    tip.dataset.visible = 'false';
  };

  const buildQuadrant = () => {
    if (!plot) return;
    const width = Math.max(300, plot.clientWidth);
    const narrow = width < 640;
    const height = narrow ? 420 : 540;
    const margin = { top: 36, right: narrow ? 12 : 28, bottom: 50, left: 48 };
    const cats = summary.categories.filter((category) => available(category));
    const values = cats
      .flatMap((category) => Object.values(category.countries[state.country].byYear))
      .concat(Object.values(summary.countries.find((c) => c.code === state.country)!.byYear));
    const yTicks = niceTicks(Math.min(0, ...values), Math.max(0, ...values), narrow ? 5 : 6);
    const yMin = yTicks[0];
    const yMax = yTicks[yTicks.length - 1];
    const xMax = 0.9;
    const left = margin.left;
    const right = width - margin.right;
    const top = margin.top;
    const bottom = height - margin.bottom;
    const x = (value: number) => left + (value / xMax) * (right - left);
    const y = (value: number) => top + (1 - (value - yMin) / (yMax - yMin)) * (bottom - top);
    scale = { x, y, left, right, top, bottom };
    const sorted = [...cats].map((c) => c.exposure).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medianExposure = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

    const svg = svgEl('svg', {
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      class: 'viz-svg quadrant-svg',
      'aria-hidden': 'true',
    });

    const grid = svgEl('g', { class: 'viz-grid' }, svg);
    for (const tick of yTicks) {
      const ty = Math.round(y(tick)) + 0.5;
      svgEl('line', { x1: left, x2: right, y1: ty, y2: ty, class: tick === 0 ? 'viz-baseline' : 'viz-gridline' }, grid);
      svgText(tick === 0 ? '0' : pctChange(tick), { x: left - 8, y: ty, class: 'viz-tick', 'text-anchor': 'end', 'dominant-baseline': 'middle' }, grid);
    }
    for (const tick of [0, 0.2, 0.4, 0.6, 0.8]) {
      const tx = Math.round(x(tick)) + 0.5;
      svgEl('line', { x1: tx, x2: tx, y1: bottom, y2: bottom + 4, class: 'viz-axisline' }, grid);
      svgText(tick.toFixed(1), { x: tx, y: bottom + 18, class: 'viz-tick', 'text-anchor': 'middle' }, grid);
    }
    svgText('Less exposed to AI', { x: left, y: bottom + 40, class: 'quadrant-axis-label', 'text-anchor': 'start' }, grid);
    svgText('More exposed →', { x: right, y: bottom + 40, class: 'quadrant-axis-label', 'text-anchor': 'end' }, grid);
    svgText(`Postings vs same weeks of ${summary.baseYear}`, { x: left - 40, y: top - 20, class: 'quadrant-axis-label' }, grid);

    // Median exposure divides more from less exposed.
    const mx = x(medianExposure);
    svgEl('line', { x1: mx, x2: mx, y1: top, y2: bottom, class: 'quadrant-median' }, svg);
    svgText('Median exposure', { x: mx + 6, y: bottom - 8, class: 'quadrant-ref-label' }, svg);
    medianBox = { x1: mx + 2, y1: bottom - 22, x2: mx + 10 + textWidth('Median exposure', CORNER_FONT), y2: bottom - 2 };

    marketLine = svgEl('line', { x1: left, x2: right, y1: 0, y2: 0, class: 'quadrant-market' }, svg);
    marketLabel = svgText('', { x: right, y: 0, class: 'quadrant-ref-label quadrant-market-label', 'text-anchor': 'end' }, svg);

    // Corner labels name the four quadrants; counts update with the year.
    const corners: [string, number, number, string][] = [
      ['Less exposed, beat the market', left + 8, top + 14, 'start'],
      ['More exposed, beat the market', right - 4, top + 14, 'end'],
      ['Less exposed, trailed the market', left + 8, bottom - 26, 'start'],
      ['More exposed, trailed the market', right - 4, bottom - 26, 'end'],
    ];
    quadrantCounts = corners.map(([text, cx, cy, anchor]) => {
      const label = svgText('', { x: cx, y: cy, class: 'quadrant-corner', 'text-anchor': anchor }, svg);
      // On a phone the x-axis already says which side is more exposed, so the corners only say beat or trailed.
      label.dataset.text = narrow ? text.replace(/^.*, (beat|trailed) the market$/, (_, verb: string) => `${verb === 'beat' ? 'Beat' : 'Trailed'} the market`) : text;
      return label;
    });

    const layer = svgEl('g', { class: 'quadrant-dots' }, svg);
    dots = cats
      .sort((a, b) => a.exposure - b.exposure)
      .map((category) => {
        const group = svgEl('g', { class: 'quadrant-dot' }, layer);
        svgEl('circle', { r: 16, class: 'quadrant-hit' }, group);
        svgEl('circle', { r: 6, class: 'quadrant-mark' }, group);
        const label = svgEl('text', { class: 'quadrant-label' }, group);
        label.textContent = category.name;
        group.addEventListener('pointerenter', () => {
          const dot = dots.find((d) => d.category === category);
          if (dot) showTip(category, dot.x, dot.y);
        });
        group.addEventListener('pointerleave', hideTip);
        group.addEventListener('click', () => select(category.id, true));
        return { category, group, label, x: x(category.exposure), y: 0 };
      });

    plot.replaceChildren(svg);
    builtFor = `${state.country}:${width}`;
    updateQuadrant(false);
  };

  const ordinal = (n: number) => {
    const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
    return `${n}${suffix}`;
  };

  const placeLabels = (narrow: boolean) => {
    if (!scale) return;
    const byExposure = [...dots].sort((a, b) => b.category.exposure - a.category.exposure);
    const byChange = [...dots].sort((a, b) => (changeOf(b.category) ?? 0) - (changeOf(a.category) ?? 0));
    const wanted = [
      dots.find((d) => d.category.id === state.job),
      ...byExposure.slice(0, narrow ? 2 : 4),
      ...byChange.slice(0, narrow ? 1 : 2),
      ...byChange.slice(narrow ? -1 : -2),
    ].filter((d): d is Dot => Boolean(d));
    const unique = [...new Set(wanted)];
    const boxes: Box[] = [
      ...dots.map((d) => {
        const r = d.category.id === state.job ? 10 : 6;
        return { x1: d.x - r, y1: d.y - r, x2: d.x + r, y2: d.y + r };
      }),
      ...cornerBoxes,
      ...(medianBox ? [medianBox] : []),
    ];
    const overlaps = (box: Box) =>
      boxes.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1);
    for (const dot of dots) dot.label.setAttribute('visibility', 'hidden');
    for (const dot of unique) {
      const w = textWidth(dot.category.name, LABEL_FONT);
      const gap = dot.category.id === state.job ? 15 : 10;
      const candidates: [number, number, string][] = [
        [gap, 4, 'start'],
        [-gap, 4, 'end'],
        [0, -gap - 2, 'middle'],
        [0, gap + 10, 'middle'],
      ];
      for (const [dx, dy, anchor] of candidates) {
        const x1 = anchor === 'start' ? dot.x + dx : anchor === 'end' ? dot.x + dx - w : dot.x - w / 2;
        const box = { x1: x1 - 2, y1: dot.y + dy - 12, x2: x1 + w + 2, y2: dot.y + dy + 3 };
        if (box.x1 < scale.left - 40 || box.x2 > scale.right + 20 || box.y1 < scale.top - 6 || box.y2 > scale.bottom) continue;
        if (overlaps(box)) continue;
        boxes.push(box);
        dot.label.setAttribute('x', String(dx));
        dot.label.setAttribute('y', String(dy));
        dot.label.setAttribute('text-anchor', anchor);
        dot.label.setAttribute('visibility', 'visible');
        break;
      }
    }
  };

  const updateQuadrant = (animate = true) => {
    if (!scale || !plot) return;
    const { x, y } = scale;
    const market = marketOf();
    const narrow = plot.clientWidth < 640;
    plot.classList.toggle('is-animated', animate && !reduceMotion());
    const counts = [0, 0, 0, 0];
    for (const dot of dots) {
      const change = changeOf(dot.category) ?? 0;
      dot.y = y(change);
      dot.x = x(dot.category.exposure);
      dot.group.style.transform = `translate(${dot.x}px, ${dot.y}px)`;
      const beat = change >= market;
      dot.group.classList.toggle('is-pos', beat);
      dot.group.classList.toggle('is-neg', !beat);
      dot.group.classList.toggle('is-selected', dot.category.id === state.job);
      const more = dot.category.exposure >= medianExposure;
      counts[(beat ? 0 : 2) + (more ? 1 : 0)] += 1;
    }
    // Keep the selected dot on top.
    const selected = dots.find((d) => d.category.id === state.job);
    if (selected) selected.group.parentNode?.appendChild(selected.group);
    const my = y(market);
    marketLine?.setAttribute('y1', String(my));
    marketLine?.setAttribute('y2', String(my));
    if (marketLabel) {
      marketLabel.setAttribute('y', String(my - 7));
      marketLabel.textContent = `All postings ${pctChange(market)}`;
    }
    // Corner labels: try a few heights near their edge and take the first that clears every dot.
    const dotBoxes = dots.map((d) => ({ x1: d.x - 8, y1: d.y - 8, x2: d.x + 8, y2: d.y + 8 }));
    cornerBoxes = quadrantCounts.map((label, index) => {
      const text = `${label.dataset.text} · ${counts[index]}`;
      label.textContent = text;
      const w = textWidth(text, CORNER_FONT);
      const lx = Number(label.getAttribute('x'));
      const x1 = label.getAttribute('text-anchor') === 'end' ? lx - w : lx;
      const atTop = index < 2;
      const heights = atTop
        ? [scale!.top + 14, scale!.top + 30, scale!.top + 46]
        : [scale!.bottom - 26, scale!.bottom - 8, scale!.bottom - 42, scale!.bottom - 58];
      const boxAt = (ly: number) => ({ x1: x1 - 4, y1: ly - 12, x2: x1 + w + 4, y2: ly + 4 });
      const clashes = (box: Box) =>
        dotBoxes.filter((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1).length;
      const best = heights.reduce((pick, ly) => (clashes(boxAt(ly)) < clashes(boxAt(pick)) ? ly : pick), heights[0]);
      label.setAttribute('y', String(best));
      return boxAt(best);
    });
    placeLabels(narrow);
    if (selectedLink) {
      const category = byId.get(state.job);
      selectedLink.textContent = category ? `${category.name}: see its numbers below` : '';
    }
  };

  const describeFocus = () => {
    const dot = dots[focusIndex];
    if (!dot || !live) return;
    const change = changeOf(dot.category);
    live.textContent = `${dot.category.name}: AI exposure ${score(dot.category.exposure)}, ${ordinal(dot.category.rank)} most exposed. Postings ${
      change === undefined ? 'not available' : pctChange(change)
    } versus ${summary.baseYear}; all postings ${pctChange(marketOf())}. Press Enter to open it in the explorer.`;
    showTip(dot.category, dot.x, dot.y);
  };

  if (plot) {
    plot.addEventListener('keydown', (event) => {
      if (!dots.length) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') focusIndex = Math.min(dots.length - 1, focusIndex + 1);
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') focusIndex = Math.max(0, focusIndex - 1);
      else if (event.key === 'Home') focusIndex = 0;
      else if (event.key === 'End') focusIndex = dots.length - 1;
      else if ((event.key === 'Enter' || event.key === ' ') && dots[focusIndex]) {
        select(dots[focusIndex].category.id, true);
      } else if (event.key === 'Escape') hideTip();
      else return;
      event.preventDefault();
      describeFocus();
    });
    plot.addEventListener('focus', () => {
      if (focusIndex < 0) focusIndex = Math.max(0, dots.findIndex((d) => d.category.id === state.job));
      describeFocus();
    });
    plot.addEventListener('blur', hideTip);
    plot.addEventListener('pointerleave', hideTip);
    const widths = new ResizeObserver(() => {
      if (`${state.country}:${Math.max(300, plot.clientWidth)}` !== builtFor) buildQuadrant();
    });
    widths.observe(plot);
  }

  // ---------- Play through the years ----------
  let timer = 0;
  const stop = () => {
    window.clearInterval(timer);
    timer = 0;
    playButton?.setAttribute('aria-pressed', 'false');
    if (playButton) playButton.textContent = 'Play';
  };
  playButton?.addEventListener('click', () => {
    if (timer) return stop();
    const years = summary.years;
    let index = state.year === latestYear ? 0 : years.indexOf(state.year) + 1;
    const step = () => {
      state.year = years[index];
      syncControls();
      updateQuadrant();
      renderTable();
      index += 1;
      if (index >= years.length) stop();
    };
    playButton.setAttribute('aria-pressed', 'true');
    playButton.textContent = 'Pause';
    step();
    if (timer === 0 && index < years.length) timer = window.setInterval(step, 1500);
  });

  // ---------- Sortable table ----------
  const tableBody = root.querySelector<HTMLTableSectionElement>('[data-quadrant-table] tbody');
  const tableCaption = root.querySelector<HTMLElement>('[data-quadrant-table-caption]');
  const sortButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-sort]')];
  let sortKey = 'exposure';
  let sortDir = -1;
  const sortValue = (category: SummaryCategory) => {
    if (sortKey === 'name') return category.name;
    if (sortKey === 'change') return changeOf(category) ?? -Infinity;
    if (sortKey === 'feb') return category.countries[state.country]?.vsFeb2020 ?? -Infinity;
    return category.exposure;
  };
  const renderTable = () => {
    if (!tableBody) return;
    const rows = summary.categories
      .filter((category) => available(category))
      .sort((a, b) => {
        const av = sortValue(a);
        const bv = sortValue(b);
        return (typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number)) * sortDir;
      });
    tableBody.replaceChildren(
      ...rows.map((category) => {
        const tr = el('tr');
        if (category.id === state.job) tr.classList.add('is-selected');
        const th = el('th');
        th.scope = 'row';
        const button = el('button', 'table-job', category.name);
        button.type = 'button';
        button.addEventListener('click', () => select(category.id, true));
        th.appendChild(button);
        const change = changeOf(category);
        tr.append(
          th,
          el('td', undefined, `${score(category.exposure)} (${category.rank})`),
          el('td', change !== undefined && change < marketOf() ? 'is-neg' : 'is-pos', change === undefined ? 'n/a' : pctChange(change)),
          el('td', undefined, pctChange(category.countries[state.country].vsFeb2020))
        );
        return tr;
      })
    );
    if (tableCaption) {
      tableCaption.textContent = `${countryName(state.country)}: ${rows.length} job categories. Change in postings in the four weeks to ${formatPeriod(
        `${state.year}${summary.lastDate.slice(4)}`
      )} vs the same weeks of ${summary.baseYear}; all postings ${pctChange(marketOf())}.`;
    }
    for (const button of sortButtons) {
      const th = button.closest('th');
      const active = button.dataset.sort === sortKey;
      th?.setAttribute('aria-sort', active ? (sortDir > 0 ? 'ascending' : 'descending') : 'none');
    }
  };
  for (const button of sortButtons) {
    button.addEventListener('click', () => {
      const key = button.dataset.sort ?? 'exposure';
      sortDir = key === sortKey ? -sortDir : key === 'name' ? 1 : -1;
      sortKey = key;
      renderTable();
    });
  }

  // ---------- Explorer ----------
  const explorer = root.querySelector<HTMLElement>('[data-explorer]');
  const field = (name: string) => explorer?.querySelector<HTMLElement>(`[data-x="${name}"]`) ?? null;
  const lineFigure = explorer?.querySelector<HTMLElement>('[data-x-chart]');
  const lineSpec = lineFigure?.querySelector<HTMLScriptElement>('script[type="application/json"]');
  let detail: ExplorerData | null = null;
  let detailPromise: Promise<ExplorerData | null> | null = null;
  const loadDetail = () => {
    if (!detailPromise && explorer?.dataset.detailUrl) {
      detailPromise = fetch(explorer.dataset.detailUrl)
        .then((response) => (response.ok ? (response.json() as Promise<ExplorerData>) : null))
        .catch(() => null)
        .then((data) => {
          detail = data;
          explorer.dataset.detail = data ? 'ready' : 'failed';
          const loading = lineFigure?.querySelector('.x-loading');
          if (!data && loading) loading.textContent = 'The monthly series did not load. Reload the page to try again.';
          renderExplorer();
          return data;
        });
    }
    return detailPromise;
  };

  const setText = (name: string, text: string) => {
    const node = field(name);
    if (node) node.textContent = text;
  };

  const renderTaskList = (name: string, tasks: string[]) => {
    const list = field(name);
    if (!list) return;
    list.replaceChildren(...tasks.map((task) => el('li', undefined, task)));
    const count = field(`${name}-count`);
    if (count) count.textContent = String(tasks.length);
    list.closest('[data-task-group]')?.toggleAttribute('data-empty', tasks.length === 0);
  };

  const renderExplorer = () => {
    if (!explorer) return;
    const category = byId.get(state.job);
    if (!category) return;
    const here = category.countries[state.country];
    const market = marketOf(latestYear);
    explorer.toggleAttribute('data-unavailable', !here);
    // Task lists and occupations are server-rendered for the default job; dim them until the full data arrives.
    explorer.toggleAttribute('data-stale', !detail && state.job !== explorer.dataset.initialJob);
    setText('name', category.name);
    setText('country', countryName(state.country));
    setText('rank', `${ordinal(category.rank)} most exposed of ${summary.categories.length}`);
    setText('exposure', score(category.exposure));
    if (here) {
      const change = here.byYear[latestYear];
      setText('change', pctChange(change));
      field('change')?.classList.toggle('is-neg', change < market);
      field('change')?.classList.toggle('is-pos', change >= market);
      setText('market', pctChange(market));
      setText('feb2020', pctChange(here.vsFeb2020));
      setText(
        'verdict',
        change >= market
          ? `Postings held up better than the market by ${Math.round((change - market) * 100)} points.`
          : `Postings fell ${Math.round((market - change) * 100)} points more than the market.`
      );
    } else {
      setText('change', 'n/a');
      setText('verdict', `Indeed doesn't publish this category for ${countryName(state.country)}.`);
      setText('market', pctChange(market));
      setText('feb2020', 'n/a');
    }

    // Exposure strip: every category as a tick, this one marked.
    const strip = field('strip');
    if (strip) {
      strip.replaceChildren(
        ...summary.categories.map((c) => {
          const tick = el('span', c.id === category.id ? 'strip-tick is-this' : 'strip-tick');
          tick.style.left = `${(c.exposure / 0.9) * 100}%`;
          return tick;
        })
      );
    }

    // Other countries.
    const countries = field('countries');
    if (countries) {
      const values = summary.countries.map((c) => category.countries[c.code]?.byYear[latestYear]);
      const extent = Math.max(0.01, ...values.filter((v): v is number => v !== undefined).map(Math.abs));
      countries.replaceChildren(
        ...summary.countries.map((country, index) => {
          const value = values[index];
          const row = el('li', 'xc-row');
          if (country.code === state.country) row.classList.add('is-this');
          row.appendChild(el('span', 'xc-name', country.name));
          const track = el('span', 'xc-track');
          if (value !== undefined) {
            const bar = el('span', value < country.byYear[latestYear] ? 'xc-bar is-neg' : 'xc-bar is-pos');
            bar.style.setProperty('--share', `${(Math.abs(value) / extent) * 50}%`);
            bar.classList.toggle('is-down', value < 0);
            track.appendChild(bar);
          }
          row.appendChild(track);
          row.appendChild(
            el('span', 'xc-value', value === undefined ? 'not tracked' : `${pctChange(value)} (market ${pctChange(country.byYear[latestYear])})`)
          );
          return row;
        })
      );
    }

    // Layoffs on this page whose own words name this work.
    const layoffs = field('layoffs');
    if (layoffs) {
      layoffs.closest('[data-x-layoffs]')?.toggleAttribute('hidden', category.layoffs.length === 0);
      layoffs.replaceChildren(
        ...category.layoffs.map((item) => {
          const li = el('li');
          li.append(el('strong', undefined, `${item.company}, ${item.dateLabel}. `), document.createTextNode(item.said));
          return li;
        })
      );
    }

    const full = detail?.categories.find((c) => c.id === category.id);
    if (full) {
      setText('anchor', full.anchor.title);
      renderTaskList('e1', full.anchor.tasks.E1);
      renderTaskList('e2', full.anchor.tasks.E2);
      renderTaskList('e0', full.anchor.tasks.E0);
      const occs = field('occupations');
      if (occs) {
        occs.textContent = full.occupations.map((o) => `${o.title} (${score(o.exposure)})`).join(' · ');
      }
      const country = detail!.countries.find((c) => c.code === state.country);
      const series = full.countries[state.country]?.series;
      if (lineFigure && lineSpec && country && series) {
        const points = (values: (number | null)[]) =>
          detail!.months.flatMap((month, index) => (values[index] === null ? [] : [{ t: month, v: values[index] as number }]));
        const spec: LineChartSpec = {
          kind: 'line',
          fmt: 'int',
          yMin: 0,
          series: [
            { id: 'job', label: category.name, tone: 's1', points: points(series) },
            { id: 'market', label: 'All postings', tone: 'context', points: points(country.market.series) },
          ],
          ref: { v: 100, label: 'Feb 2020' },
          marks: [{ t: `${summary.baseYear}-11`, label: 'ChatGPT' }],
          label: `${category.name} postings in ${country.name} and all postings, monthly index, February 2020 = 100.`,
        };
        lineSpec.textContent = JSON.stringify(spec);
        lineFigure.hidden = false;
        drawChart(lineFigure);
      } else if (lineFigure) {
        lineFigure.hidden = true;
      }
    }
  };

  const select = (id: string, fromUser = false) => {
    if (!byId.has(id)) return;
    state.job = id;
    syncControls();
    updateQuadrant(false);
    renderTable();
    renderExplorer();
    if (fromUser) {
      writeHash();
      loadDetail();
    }
  };

  jobSelect?.addEventListener('change', () => select(jobSelect.value, true));
  const setCountry = (code: string) => {
    state.country = code;
    syncControls();
    buildQuadrant();
    renderTable();
    renderExplorer();
    writeHash();
  };
  countrySelect?.addEventListener('change', () => setCountry(countrySelect.value));
  for (const input of countryInputs) input.addEventListener('change', () => setCountry(input.value));
  for (const input of yearInputs) {
    input.addEventListener('change', () => {
      stop();
      state.year = input.value;
      updateQuadrant();
      renderTable();
    });
  }

  root.querySelector<HTMLButtonElement>('[data-x-share]')?.addEventListener('click', async (event) => {
    writeHash();
    const button = event.currentTarget as HTMLButtonElement;
    try {
      await navigator.clipboard.writeText(location.href);
      button.textContent = 'Link copied';
    } catch {
      button.textContent = 'Copy the address bar';
    }
    window.setTimeout(() => {
      button.textContent = 'Copy link';
    }, 2400);
  });

  // Load the detail file once the explorer is near the screen.
  if (explorer) {
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadDetail();
          near.disconnect();
        }
      },
      { rootMargin: '600px 0px' }
    );
    near.observe(explorer);
  }

  root.classList.add('has-explorer');
  const loading = lineFigure?.querySelector('.x-loading');
  if (loading && !detail) loading.textContent = 'Loading the monthly series…';
  syncControls();
  buildQuadrant();
  renderTable();
  renderExplorer();
  if (hash.has('job')) loadDetail();
}
