import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const KATEX = process.env.KATEX_PATH || "/tmp/claude-0/s/307470267605/scratchpad/dira/pk/katex-0.19.1/package";
const katex = require(KATEX);

// Short inline math is marked so that page() can tie trailing punctuation to it (no line starting with a comma).
export const tex = (s) => {
  const k = katex.renderToString(s, { throwOnError: true, output: "htmlAndMathml", strict: "ignore" });
  return s.length <= 40 ? `<span class="m">${k}</span><!--/m-->` : k;
};
const disp = (s) => katex.renderToString(s, { displayMode: true, throwOnError: true, output: "htmlAndMathml", strict: "ignore" });
// texd(s, n): numbered display equation. Pass `narrow` to typeset a second, broken version for phones.
export const texd = (s, n, attrs = "", narrow = "") =>
  `<div class="eq${narrow ? " eq--two" : ""}"${attrs}>${narrow ? `<div class="eq__w">${disp(s)}</div><div class="eq__x">${disp(narrow)}</div>` : disp(s)}${n ? `<span class="eq__n">(${n})</span>` : "<span></span>"}</div>`;
const tie = (html) => html
  .replace(/<span class="m">((?:(?!<span class="m">)[\s\S])*?)<\/span><!--\/m-->([.,;:?!)\u2019\u201d]+)/g, '<span class="m nw">$1$2</span>')
  .replace(/<!--\/m-->/g, "");

export const NAME = "Margin";

const ICONS = {
  check: `<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>`,
  cross: `<path d="M6 6l12 12M18 6L6 18"/>`,
  arrow: `<path d="M4 12h15M13 6l6 6-6 6"/>`,
  back: `<path d="M20 12H5M11 6l-6 6 6 6"/>`,
  theme: `<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none"/>`,
  search: `<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>`,
  expand: `<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>`,
  reset: `<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/>`,
  clock: `<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>`,
  gear: `<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>`,
  ask: `<path d="M5 5h14v10H10l-4 4v-4H5z"/>`,
  eye: `<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.5"/>`,
  lock: `<rect x="5.5" y="10.5" width="13" height="9" rx="1"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>`,
  copy: `<rect x="8" y="8" width="11" height="11" rx="1"/><path d="M5 15V5h10"/>`,
  close: `<path d="M6 6l12 12M18 6L6 18"/>`,
  book: `<path d="M4 5.5h6a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H4zM20 5.5h-6a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h6z"/>`,
  download: `<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>`,
  flag: `<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>`,
};
export const icon = (n, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

export const glyph = `<svg class="wordmark__glyph" viewBox="0 0 20 20" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="17" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M13 1.5v17" stroke="currentColor" stroke-width="1.2"/><path d="M4.5 6h6M4.5 9h6M4.5 12h6M4.5 15h4" stroke="currentColor" stroke-width="1" opacity=".55"/><circle cx="15.75" cy="8.5" r="1.6" fill="var(--pen)"/></svg>`;

export const st = (s, r, extra = "") => `<span class="st" data-s="${s}"${r != null && r < 1 && (s === "mastered" || s === "due") ? ` style="--r:${r}"` : ""}${extra}></span>`;

export const head = ({ crumbs = [], current = "", due = 14, minimal = false, right = "" } = {}) => `
<header class="head"><div class="head__in">
  <a class="wordmark" href="landing.html">${glyph}<span>${NAME}</span></a>
  ${crumbs.length ? `<nav class="crumbs" aria-label="Breadcrumb">${crumbs.map((c, i) => (i ? `<span class="sep">/</span>` : "") + (c.href ? `<a href="${c.href}">${c.t}</a>` : `<span>${c.t}</span>`)).join("")}</nav>` : ""}
  ${minimal ? right : `<nav class="head__nav" aria-label="Main">
    <a href="today.html"${current === "today" ? ' aria-current="page"' : ""}>Today</a>
    <a href="map.html"${current === "map" ? ' aria-current="page"' : ""}>Contents</a>
    <a class="hide-sm" href="progress.html"${current === "progress" ? ' aria-current="page"' : ""}>Progress</a>
    <a class="due-chip" href="review.html"><b>${due}</b> due</a>
    <button class="icon-btn hide-sm" aria-label="Search lessons (/)">${icon("search")}</button>
    <button class="icon-btn" aria-label="Switch to dark theme">${icon("theme")}</button>
  </nav>`}
</div></header>`;

export const foot = () => `
<footer class="foot"><div class="foot__in">
  <span>${NAME} · an open-source school for AI</span>
  <span>Code MIT · lessons CC BY-SA 4.0</span>
  <span>No account, no cookies; progress lives in this browser</span>
  <span><a href="#">Export progress</a> · <a href="#">Settings</a> · <a href="#">Source</a></span>
</div></footer>`;

export const page = (o) => tie(pageRaw(o));
const pageRaw = ({ title, body, css = "", bodyClass = "", script = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="preload" href="fonts/SourceSerif4-Roman.subset.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="katex/katex.min.css">
<link rel="stylesheet" href="book.css">
${css ? `<style>${css}</style>` : ""}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
${body}
${script ? `<script>${script}</script>` : ""}
</body>
</html>
`;

export const fmtMin = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`);
