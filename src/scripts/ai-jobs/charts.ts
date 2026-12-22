// Dependency-free SVG charts for the AI jobs ledger.
// Specs are embedded as JSON next to each figure; this module draws them at the
// container's real pixel width so text stays legible on phones, and redraws on
// resize. Colors come from CSS custom properties, so the theme toggle restyles
// the charts without a redraw.

import {
  formatPeriod,
  formatValue,
  toDecimalYear,
  trim,
  type ChartSpec,
  type ColumnChartSpec,
  type Fmt,
  type LineChartSpec,
  type LineSeriesSpec,
  type Tone,
} from '../../lib/ai-jobs/format';

const SVG_NS = 'http://www.w3.org/2000/svg';
const FONT = '12px system-ui, -apple-system, "Segoe UI", sans-serif';

// Axis ticks use the same scale words as values, without decimals they don't need.
function formatTick(value: number, fmt: Fmt): string {
  if (fmt === 'pct1' || fmt === 'pct0') return `${trim(value)}%`;
  if (fmt === 'index' || fmt === 'num1') return trim(value);
  return formatValue(value, fmt);
}

export function niceTicks(min: number, max: number, count: number): number[] {
  const span = max - min || 1;
  const rough = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const step = (normalized >= 7.5 ? 10 : normalized >= 3.5 ? 5 : normalized >= 1.5 ? 2 : 1) * magnitude;
  const ticks: number[] = [];
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  for (let value = start; value <= end + step / 2; value += step) {
    ticks.push(Number(value.toFixed(10)));
  }
  return ticks;
}

let measureContext: CanvasRenderingContext2D | null = null;
export function textWidth(text: string, font = FONT): number {
  if (!measureContext) {
    measureContext = document.createElement('canvas').getContext('2d');
  }
  if (!measureContext) return text.length * 7;
  measureContext.font = font;
  return measureContext.measureText(text).width;
}

type Attrs = Record<string, string | number>;
export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs, parent?: Element): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  parent?.appendChild(node);
  return node;
}

export function svgText(text: string, attrs: Attrs, parent: Element): SVGTextElement {
  const node = svgEl('text', attrs, parent);
  node.textContent = text;
  return node;
}

/** Rounded data-end, square baseline: the bar grows from y0 up to y. */
function columnPath(x: number, y: number, w: number, y0: number): string {
  const h = y0 - y;
  const r = Math.min(4, w / 2, Math.abs(h));
  if (h <= 0) return '';
  return `M${x},${y0}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y0}Z`;
}

interface TooltipRow {
  tone: Tone;
  label: string;
  value: string;
}

class Tooltip {
  private node: HTMLDivElement;

  constructor(host: HTMLElement) {
    this.node = document.createElement('div');
    this.node.className = 'viz-tooltip';
    this.node.setAttribute('aria-hidden', 'true');
    host.appendChild(this.node);
  }

  show(title: string, rows: TooltipRow[], x: number, y: number, bounds: number) {
    this.node.replaceChildren();
    const heading = document.createElement('div');
    heading.className = 'viz-tooltip-title';
    heading.textContent = title;
    this.node.appendChild(heading);
    for (const row of rows) {
      const line = document.createElement('div');
      line.className = 'viz-tooltip-row';
      const key = document.createElement('span');
      key.className = `viz-key viz-key-line tone-${row.tone}`;
      const value = document.createElement('strong');
      value.textContent = row.value;
      const label = document.createElement('span');
      label.textContent = row.label;
      line.append(key, value, label);
      this.node.appendChild(line);
    }
    this.node.dataset.visible = 'true';
    const width = this.node.offsetWidth;
    const left = x + 14 + width > bounds ? x - 14 - width : x + 14;
    this.node.style.transform = `translate(${Math.max(0, left)}px, ${Math.max(0, y - 12)}px)`;
  }

  hide() {
    this.node.dataset.visible = 'false';
  }
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function animateOnce(figure: HTMLElement, svg: SVGSVGElement) {
  if (figure.dataset.drawn === 'true' || reduceMotion()) {
    figure.dataset.drawn = 'true';
    return;
  }
  svg.classList.add('viz-enter');
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        figure.dataset.drawn = 'true';
        svg.classList.add('viz-enter-active');
        observer.disconnect();
      }
    },
    { threshold: 0.35 }
  );
  observer.observe(figure);
}

function drawLine(figure: HTMLElement, plot: HTMLElement, spec: LineChartSpec) {
  const width = Math.max(280, plot.clientWidth);
  const narrow = width < 560;
  const height = spec.height ?? (narrow ? 250 : 320);
  const series = spec.series.filter((s) => s.points.length > 0);
  const values = series.flatMap((s) => s.points.map((p) => p.v));
  const xs = series.flatMap((s) => s.points.map((p) => toDecimalYear(p.t)));
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const rawMin = spec.yMin ?? Math.min(0, ...values);
  const rawMax = spec.yMax ?? Math.max(...values, spec.ref?.v ?? -Infinity);
  const ticks = niceTicks(rawMin, rawMax, narrow ? 4 : 5);
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];

  const tickLabels = ticks.map((tick) => formatTick(tick, spec.fmt));
  const left = Math.ceil(Math.max(...tickLabels.map((label) => textWidth(label)))) + 12;
  const labelled = series.filter((s) => s.tone !== 'context');
  const endLabels = !narrow;
  const endText = (s: LineSeriesSpec) => `${s.label} ${formatValue(s.points[s.points.length - 1].v, spec.fmt)}`;
  const right = endLabels
    ? Math.min(220, Math.ceil(Math.max(0, ...labelled.map((s) => textWidth(endText(s), `600 ${FONT}`)))) + 22)
    : 14;
  const top = 14;
  const bottom = 30;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const x = (value: number) => left + ((value - xMin) / (xMax - xMin || 1)) * plotW;
  const y = (value: number) => top + (1 - (value - yMin) / (yMax - yMin || 1)) * plotH;

  const svg = svgEl('svg', {
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': spec.label,
    class: 'viz-svg',
  });

  const grid = svgEl('g', { class: 'viz-grid' }, svg);
  ticks.forEach((tick, index) => {
    const ty = Math.round(y(tick)) + 0.5;
    svgEl('line', { x1: left, x2: left + plotW, y1: ty, y2: ty, class: tick === 0 ? 'viz-baseline' : 'viz-gridline' }, grid);
    svgText(tickLabels[index], { x: left - 8, y: ty, class: 'viz-tick', 'text-anchor': 'end', 'dominant-baseline': 'middle' }, grid);
  });

  const firstYear = Math.ceil(xMin - 1e-9);
  const lastYear = Math.floor(xMax + 1e-9);
  const years: number[] = [];
  for (let year = firstYear; year <= lastYear; year += 1) years.push(year);
  const showHalf = lastYear - firstYear < 2;
  // Long spans label every 2nd, 5th or 10th year so the labels never touch.
  const maxLabels = Math.max(2, Math.floor(plotW / 52));
  const step = [1, 2, 5, 10].find((size) => (lastYear - firstYear) / size < maxLabels) ?? 10;
  for (const year of years) {
    const tx = x(year);
    if (tx < left - 0.5 || tx > left + plotW + 0.5) continue;
    if (year % step !== 0) continue;
    svgEl('line', { x1: tx, x2: tx, y1: top + plotH, y2: top + plotH + 4, class: 'viz-axisline' }, grid);
    svgText(String(year), { x: tx, y: top + plotH + 18, class: 'viz-tick', 'text-anchor': 'middle' }, grid);
    const half = year + 0.5;
    if (showHalf && half <= xMax && !narrow) {
      svgText('Jul', { x: x(half), y: top + plotH + 18, class: 'viz-tick viz-tick-minor', 'text-anchor': 'middle' }, grid);
    }
  }

  for (const mark of spec.marks ?? []) {
    const mx = x(toDecimalYear(mark.t));
    if (mx < left || mx > left + plotW) continue;
    svgEl('line', { x1: mx, x2: mx, y1: top, y2: top + plotH, class: 'viz-mark' }, grid);
    const nearEnd = mx > left + plotW - 70;
    svgText(mark.label, { x: nearEnd ? mx - 5 : mx + 5, y: top + 10, class: 'viz-mark-label', 'text-anchor': nearEnd ? 'end' : 'start' }, grid);
  }

  if (spec.ref) {
    const ry = y(spec.ref.v);
    svgEl('line', { x1: left, x2: left + plotW, y1: ry, y2: ry, class: 'viz-ref' }, svg);
    // On a phone the latest values print above their end dots, at the same right edge as this label.
    // When one lands near the line, drop the label: the subtitle already names the base.
    const crowded = !endLabels && series.some((s) => Math.abs(y(s.points[s.points.length - 1].v) - ry) < 30);
    if (!crowded) {
      svgText(`${spec.ref.label} ${formatTick(spec.ref.v, spec.fmt)}`, { x: left + plotW, y: ry + 15, class: 'viz-ref-label', 'text-anchor': 'end' }, svg);
    }
  }

  // Context series first so the series the story is about sits on top.
  const ordered = [...series].sort((a, b) => Number(a.tone !== 'context') - Number(b.tone !== 'context'));
  const lines = svgEl('g', { class: 'viz-lines' }, svg);
  for (const s of ordered) {
    const d = s.points
      .map((p, index) => `${index === 0 ? 'M' : 'L'}${x(toDecimalYear(p.t)).toFixed(1)},${y(p.v).toFixed(1)}`)
      .join('');
    svgEl('path', { d, class: `viz-line tone-${s.tone}`, pathLength: 1 }, lines);
    const last = s.points[s.points.length - 1];
    if (s.points.length === 1 || s.tone !== 'context') {
      svgEl('circle', { cx: x(toDecimalYear(last.t)), cy: y(last.v), r: 4, class: `viz-dot tone-${s.tone}` }, lines);
    }
  }

  if (endLabels && labelled.length) {
    const placed = labelled
      .map((s) => ({ s, y: y(s.points[s.points.length - 1].v), cx: x(toDecimalYear(s.points[s.points.length - 1].t)) }))
      .sort((a, b) => a.y - b.y);
    for (let index = 1; index < placed.length; index += 1) {
      if (placed[index].y - placed[index - 1].y < 16) placed[index].y = placed[index - 1].y + 16;
    }
    const labelGroup = svgEl('g', { class: 'viz-endlabels' }, svg);
    for (const item of placed) {
      const anchorY = y(item.s.points[item.s.points.length - 1].v);
      const lx = left + plotW + 10;
      if (Math.abs(item.y - anchorY) > 3 || item.cx < left + plotW - 2) {
        svgEl('path', { d: `M${item.cx + 6},${anchorY}L${lx - 3},${item.y}`, class: 'viz-leader' }, labelGroup);
      }
      const label = svgEl('text', { x: lx, y: item.y, class: 'viz-endlabel', 'dominant-baseline': 'middle' }, labelGroup);
      const value = svgEl('tspan', { class: 'viz-endvalue' }, label);
      value.textContent = formatValue(item.s.points[item.s.points.length - 1].v, spec.fmt);
      const name = svgEl('tspan', { dx: 6 }, label);
      name.textContent = item.s.label;
    }
  }

  // Narrow charts have no end-label gutter: print the latest value above the end dot instead.
  if (!endLabels) {
    const valueGroup = svgEl('g', { class: 'viz-endlabels' }, svg);
    for (const s of labelled) {
      const last = s.points[s.points.length - 1];
      const label = svgEl('text', { x: x(toDecimalYear(last.t)), y: y(last.v) - 10, class: 'viz-endlabel', 'text-anchor': 'end' }, valueGroup);
      const value = svgEl('tspan', { class: 'viz-endvalue' }, label);
      value.textContent = formatValue(last.v, spec.fmt);
    }
  }

  // Crosshair + readout: snap to the nearest period that any series reports.
  const periods = [...new Set(series.flatMap((s) => s.points.map((p) => p.t)))].sort(
    (a, b) => toDecimalYear(a) - toDecimalYear(b)
  );
  const cross = svgEl('g', { class: 'viz-cross', visibility: 'hidden' }, svg);
  const crossLine = svgEl('line', { y1: top, y2: top + plotH, class: 'viz-crossline' }, cross);
  const crossDots = svgEl('g', {}, cross);
  const hit = svgEl('rect', { x: left, y: top, width: plotW, height: plotH, class: 'viz-hit' }, svg);
  plot.replaceChildren(svg);
  const tooltip = new Tooltip(plot);
  let active = periods.length - 1;

  const showAt = (index: number) => {
    active = Math.max(0, Math.min(periods.length - 1, index));
    const period = periods[active];
    const px = x(toDecimalYear(period));
    crossLine.setAttribute('x1', String(px));
    crossLine.setAttribute('x2', String(px));
    crossDots.replaceChildren();
    const rows: TooltipRow[] = [];
    let anchorY = top + plotH;
    for (const s of series) {
      const point = s.points.find((p) => p.t === period);
      if (!point) continue;
      const py = y(point.v);
      anchorY = Math.min(anchorY, py);
      svgEl('circle', { cx: px, cy: py, r: 4, class: `viz-dot tone-${s.tone}` }, crossDots);
      rows.push({ tone: s.tone, label: s.label, value: formatValue(point.v, spec.fmt) });
    }
    rows.sort((a, b) => Number(a.tone === 'context') - Number(b.tone === 'context'));
    cross.setAttribute('visibility', 'visible');
    tooltip.show(formatPeriod(period), rows, px, anchorY, width);
  };
  const hide = () => {
    cross.setAttribute('visibility', 'hidden');
    tooltip.hide();
  };

  hit.addEventListener('pointermove', (event) => {
    const box = svg.getBoundingClientRect();
    const px = event.clientX - box.left;
    let best = 0;
    let bestDistance = Infinity;
    periods.forEach((period, index) => {
      const distance = Math.abs(x(toDecimalYear(period)) - px);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    showAt(best);
  });
  hit.addEventListener('pointerleave', hide);
  bindKeys(plot, () => periods.length, () => active, showAt, hide);
  animateOnce(figure, svg);
}

function drawColumns(figure: HTMLElement, plot: HTMLElement, spec: ColumnChartSpec) {
  const width = Math.max(280, plot.clientWidth);
  const narrow = width < 560;
  const height = spec.height ?? (narrow ? 240 : 300);
  const values = spec.rows.map((row) => row.v);
  const ticks = niceTicks(0, Math.max(...values, spec.ref?.v ?? 0), narrow ? 4 : 5);
  const yMax = ticks[ticks.length - 1];
  const tickLabels = ticks.map((tick) => formatTick(tick, spec.fmt));
  const left = Math.ceil(Math.max(...tickLabels.map((label) => textWidth(label)))) + 12;
  const top = 22;
  const bottom = 30;
  const right = 8;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const band = plotW / spec.rows.length;
  const barW = Math.min(24, band * 0.6);
  const y = (value: number) => top + (1 - value / (yMax || 1)) * plotH;

  const svg = svgEl('svg', {
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': spec.label,
    class: 'viz-svg',
  });
  const grid = svgEl('g', { class: 'viz-grid' }, svg);
  ticks.forEach((tick, index) => {
    const ty = Math.round(y(tick)) + 0.5;
    svgEl('line', { x1: left, x2: left + plotW, y1: ty, y2: ty, class: tick === 0 ? 'viz-baseline' : 'viz-gridline' }, grid);
    svgText(tickLabels[index], { x: left - 8, y: ty, class: 'viz-tick', 'text-anchor': 'end', 'dominant-baseline': 'middle' }, grid);
  });
  if (spec.ref) {
    const ry = y(spec.ref.v);
    svgEl('line', { x1: left, x2: left + plotW, y1: ry, y2: ry, class: 'viz-ref' }, svg);
    svgText(`${spec.ref.label} ${formatTick(spec.ref.v, spec.fmt)}`, { x: left + plotW, y: ry - 6, class: 'viz-ref-label', 'text-anchor': 'end' }, svg);
  }

  const bars = svgEl('g', { class: 'viz-bars' }, svg);
  const hits: SVGRectElement[] = [];
  spec.rows.forEach((row, index) => {
    const cx = left + band * index + band / 2;
    const bx = cx - barW / 2;
    const tone = row.tone ?? 's1';
    svgEl('path', { d: columnPath(bx, y(row.v), barW, y(0)), class: `viz-bar tone-${tone}` }, bars);
    const showValue = !narrow || spec.rows.length <= 7;
    if (showValue) {
      svgText(formatValue(row.v, spec.fmt), { x: cx, y: y(row.v) - 7, class: 'viz-barvalue', 'text-anchor': 'middle' }, bars);
    }
    const label = narrow && row.label.length > 6 ? row.label.replace(/^20(\d\d)/, "'$1") : row.label;
    svgText(label, { x: cx, y: top + plotH + 18, class: 'viz-tick', 'text-anchor': 'middle' }, bars);
    hits.push(svgEl('rect', { x: cx - band / 2, y: top, width: band, height: plotH, class: 'viz-hit' }, svg));
  });

  plot.replaceChildren(svg);
  const tooltip = new Tooltip(plot);
  let active = spec.rows.length - 1;
  const showAt = (index: number) => {
    active = Math.max(0, Math.min(spec.rows.length - 1, index));
    const row = spec.rows[active];
    hits.forEach((rect, i) => rect.classList.toggle('is-active', i === active));
    const cx = left + band * active + band / 2;
    const rows: TooltipRow[] = [{ tone: row.tone ?? 's1', label: row.note ?? spec.label, value: formatValue(row.v, spec.fmt) }];
    tooltip.show(row.label, rows, cx, y(row.v), width);
  };
  const hide = () => {
    hits.forEach((rect) => rect.classList.remove('is-active'));
    tooltip.hide();
  };
  hits.forEach((rect, index) => {
    rect.addEventListener('pointerenter', () => showAt(index));
    rect.addEventListener('pointerleave', hide);
  });
  bindKeys(plot, () => spec.rows.length, () => active, showAt, hide);
  animateOnce(figure, svg);
}

function bindKeys(
  plot: HTMLElement,
  count: () => number,
  current: () => number,
  showAt: (index: number) => void,
  hide: () => void
) {
  if (plot.dataset.keysBound === 'true') return;
  plot.dataset.keysBound = 'true';
  plot.tabIndex = 0;
  plot.addEventListener('focus', () => showAt(current()));
  plot.addEventListener('blur', () => hide());
  plot.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') showAt(current() + 1);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') showAt(current() - 1);
    else if (event.key === 'Home') showAt(0);
    else if (event.key === 'End') showAt(count() - 1);
    else if (event.key === 'Escape') hide();
    else return;
    event.preventDefault();
  });
}

/** Redraws one [data-chart] figure from its JSON spec, e.g. after a script swaps the spec. */
export function drawChart(figure: HTMLElement) {
  draw(figure);
}

function draw(figure: HTMLElement) {
  const plot = figure.querySelector<HTMLElement>('.viz-plot');
  const source = figure.querySelector<HTMLScriptElement>('script[type="application/json"]');
  if (!plot || !source?.textContent) return;
  const spec = JSON.parse(source.textContent) as ChartSpec;
  // A redraw swaps in a fresh, listener-free plot node so key handlers never stack.
  plot.dataset.keysBound = 'false';
  const fresh = plot.cloneNode(false) as HTMLElement;
  plot.replaceWith(fresh);
  if (spec.kind === 'line') drawLine(figure, fresh, spec);
  else drawColumns(figure, fresh, spec);
  // The server reserves the wide-chart height; once drawn, the SVG sets it.
  fresh.style.minHeight = '0';
}

/** Per-mark tooltips for the HTML bar lists, which print their value at the tip already. */
function bindBarTips(root: HTMLElement) {
  for (const list of root.querySelectorAll<HTMLElement>('[data-bar-list]')) {
    const tooltip = new Tooltip(list);
    for (const row of list.querySelectorAll<HTMLElement>('[data-tip-title]')) {
      const show = () => {
        const listBox = list.getBoundingClientRect();
        const box = row.getBoundingClientRect();
        tooltip.show(
          row.dataset.tipTitle ?? '',
          [{ tone: (row.dataset.tipTone as Tone) ?? 's1', label: row.dataset.tipLabel ?? '', value: row.dataset.tipValue ?? '' }],
          box.left - listBox.left + box.width * 0.5,
          box.top - listBox.top,
          listBox.width
        );
      };
      row.addEventListener('pointerenter', show);
      row.addEventListener('focus', show);
      row.addEventListener('pointerleave', () => tooltip.hide());
      row.addEventListener('blur', () => tooltip.hide());
    }
  }
}

export function initCharts(root: HTMLElement = document.body) {
  const figures = [...root.querySelectorAll<HTMLElement>('[data-chart]')];
  const widths = new WeakMap<HTMLElement, number>();
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const figure = entry.target as HTMLElement;
      const width = Math.round(entry.contentRect.width);
      if (widths.get(figure) === width) continue;
      widths.set(figure, width);
      draw(figure);
    }
  });
  for (const figure of figures) observer.observe(figure);
  bindBarTips(root);
}
