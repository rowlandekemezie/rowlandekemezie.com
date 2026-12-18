// Shared helpers for the static mockups. Run: node _build/build.mjs
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const KATEX = process.env.KATEX ?? '/tmp/claude-0/s/307470267605/scratchpad/b-instrument/pkgs/x/katex-0.19.1/package/dist/katex.js'
const katex = require(KATEX)

export const tex = (s, display = false) => katex.renderToString(s, { displayMode: display, throwOnError: true, output: 'htmlAndMathml' })
export const eq = (s, no) => `<div class="eq"><div>${tex(s, true)}</div>${no ? `<span class="eqno">(${no})</span>` : '<span></span>'}</div>`
export const sym = s => `<span class="sym">${s}</span>`

// 16px icons, 1.5px stroke, square caps, drawn on a 16 grid
const I = {
  search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
  theme: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11" /><path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" stroke="none"/>',
  sliders: '<path d="M2 4h12M2 8h12M2 12h12"/><rect x="4" y="2.5" width="2" height="3" fill="currentColor"/><rect x="9.5" y="6.5" width="2" height="3" fill="currentColor"/><rect x="6" y="10.5" width="2" height="3" fill="currentColor"/>',
  today: '<rect x="2.5" y="3" width="11" height="10.5"/><path d="M2.5 6.5h11M5.5 1.5v3M10.5 1.5v3"/><rect x="5" y="9" width="2" height="2" fill="currentColor" stroke="none"/>',
  map: '<rect x="1.5" y="2" width="4" height="3"/><rect x="10.5" y="2" width="4" height="3"/><rect x="6" y="11" width="4" height="3"/><path d="M3.5 5v3.5h9V5M8 8.5V11"/>',
  review: '<rect x="2.5" y="4.5" width="9" height="9"/><path d="M5 2.5h8.5V11"/>',
  progress: '<path d="M2 14h12"/><path d="M4 11V8M7 11V4M10 11V6M13 11V9"/>',
  lock: '<rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>',
  check: '<path d="M2.5 8.5l3.5 3.5 7.5-8"/>',
  cross: '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/>',
  play: '<path d="M4.5 3v10l8.5-5z" fill="currentColor"/>',
  pause: '<path d="M5 3v10M11 3v10"/>',
  step: '<path d="M3.5 3v10l7-5z" fill="currentColor" stroke="none"/><path d="M12.5 3v10"/>',
  back: '<path d="M12.5 3v10l-7-5z" fill="currentColor" stroke="none"/><path d="M3.5 3v10"/>',
  reset: '<path d="M3 8a5 5 0 1 0 1.5-3.6"/><path d="M2.5 2v3.5H6"/>',
  expand: '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
  tutor: '<path d="M2.5 3h11v8H8l-3 2.5V11H2.5z"/><path d="M6.5 6a1.5 1.5 0 1 1 2 1.4V8.5"/>',
  flag: '<path d="M3.5 14V2.5h8l-2 3 2 3h-8"/>',
  arrow: '<path d="M2.5 8h10.5M9 4l4 4-4 4"/>',
  arrowL: '<path d="M13.5 8H3M7 4L3 8l4 4"/>',
  branch: '<path d="M4 2v6a3 3 0 0 0 3 3h6"/><path d="M10 8l3 3-3 3"/>',
  eye: '<path d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8s-2.5 4.5-6.5 4.5S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="1.8"/>',
  timer: '<circle cx="8" cy="9" r="5"/><path d="M8 9V6.5M6 1.5h4"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  external: '<path d="M9 2.5h4.5V7M13.5 2.5L7.5 8.5M11.5 10v3.5h-9v-9H6"/>',
  copy: '<rect x="5" y="5" width="8.5" height="8.5"/><path d="M2.5 10.5v-8h8"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  dots: '<circle cx="3.5" cy="8" r=".9" fill="currentColor"/><circle cx="8" cy="8" r=".9" fill="currentColor"/><circle cx="12.5" cy="8" r=".9" fill="currentColor"/>',
}
export const icon = (n, cls = 'icon') => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true">${I[n]}</svg>`
export const kbd = (...ks) => `<span class="keys">${ks.map(k => `<kbd class="kbd">${k}</kbd>`).join('')}</span>`

// Mark: a bowl and its tangent. "Derive" is the act of finding that line.
export const mark = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 3.5C5 15.5 15 15.5 17.5 3.5" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.5"/><path d="M2.6 4.6L9.2 17.2" stroke="currentColor" stroke-width="1.6"/><rect x="4.4" y="8.3" width="3" height="3" fill="currentColor" transform="rotate(-27 5.9 9.8)"/></svg>`

export function head(title, extra = '') {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${title}</title>
<link rel="preload" href="fonts/instrument-sans-latin-wdth-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/source-serif-4-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="katex/katex.min.css">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="components.css">
${extra}
</head>`
}

export function appbar(active, { due = 18 } = {}) {
  const item = (k, label, href, extra = '') => `<a href="${href}"${active === k ? ' aria-current="page"' : ''}>${label}${extra}</a>`
  return `<header class="appbar">
  <a class="brand" href="landing.html" aria-label="Derive, home">${mark}<span>Derive</span></a>
  <nav class="nav" aria-label="Main">
    ${item('today', 'Today', 'today.html')}
    ${item('map', 'Map', 'map.html')}
    ${item('review', 'Review', 'review.html', `<span class="count" aria-label="${due} due">${due}</span>`)}
    ${item('progress', 'Progress', 'progress.html')}
  </nav>
  <div class="tools">
    <button class="search" type="button">${icon('search')}<span>Search lessons and ids</span>${kbd('/')}</button>
    <button class="icon-btn hide-sm" type="button" aria-label="Switch theme (T)">${icon('theme')}</button>
    <button class="icon-btn" type="button" aria-label="Settings">${icon('sliders')}</button>
  </div>
</header>`
}

export function statusbar(left = [], right = []) {
  const L = [
    `<span><span class="dot" style="background:var(--ink-2)"></span>&nbsp; <b>Local</b> · saved 14:02</span>`,
    `<span class="hide-sm">sync <b>off</b></span>`,
    `<span class="hide-sm">target retention <b>0.90</b></span>`,
    ...left,
  ]
  const R = [...right, `<span class="hide-sm">${kbd('?')} keys</span>`, `<span class="hide-sm">v0.1.0 · MIT · CC BY-SA 4.0</span>`]
  return `<footer class="statusbar" aria-label="Status">${L.join('<span class="sep"></span>')}<span class="right">${R.join('')}</span></footer>`
}

export function tabbar(active) {
  const t = (k, label, ic, href) => `<a href="${href}"${active === k ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`
  return `<nav class="tabbar" aria-label="Main">${t('today', 'Today', 'today', 'today.html')}${t('map', 'Map', 'map', 'map.html')}${t('review', 'Review 18', 'review', 'review.html')}${t('progress', 'Progress', 'progress', 'progress.html')}</nav>`
}

export const page = (title, active, body, { extraHead = '', status = statusbar(), bodyClass = '' } = {}) =>
  `${head(title, extraHead)}
<body class="${bodyClass}">
${appbar(active)}
${body}
${status}
${tabbar(active)}
</body>
</html>
`
