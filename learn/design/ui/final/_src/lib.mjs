import { createRequire } from "node:module";
import { existsSync } from "node:fs";
const require = createRequire(import.meta.url);

// KaTeX runs at build time only. The repo's own package first; KATEX_PATH overrides.
const KATEX_CANDIDATES = [process.env.KATEX_PATH, new URL("../../../../../node_modules/.pnpm/katex@0.16.47/node_modules/katex", import.meta.url).pathname].filter(Boolean);
export const KATEX_DIR = KATEX_CANDIDATES.find((p) => existsSync(p + "/package.json"));
const katex = require(KATEX_DIR);

/** The product name. Every page reads it from here. */
export const NAME = "Derive";

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Inline math. Short spans are marked so page() can tie trailing punctuation to them.
export const tex = (s) => {
  const k = katex.renderToString(s, { throwOnError: true, output: "htmlAndMathml", strict: "ignore" });
  return s.length <= 40 ? `<span class="m">${k}</span><!--/m-->` : k;
};
const disp = (s) => katex.renderToString(s, { displayMode: true, throwOnError: true, output: "htmlAndMathml", strict: "ignore" });
export const texd = (s, n, narrow = "") =>
  `<div class="eq${narrow ? " eq--two" : ""}">${narrow ? `<div class="eq__w">${disp(s)}</div><div class="eq__x">${disp(narrow)}</div>` : disp(s)}${n ? `<span class="eq__n">(${n})</span>` : "<span></span>"}</div>`;
// Curriculum text carries $…$ math; render it.
export const smart = (s) => String(s).replace(/"([^"]*)"/g, "\u201c$1\u201d").replace(/(\w)'(\w)/g, "$1\u2019$2").replace(/'([^']*)'/g, "\u2018$1\u2019");
export const md = (s) => esc(smart(s)).replace(/\$([^$]+)\$/g, (_, m) => tex(m.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"))).replace(/`([^`]+)`/g, "<code>$1</code>");
const tie = (html) => html
  .replace(/<span class="m">((?:(?!<span class="m">)[\s\S])*?)<\/span><!--\/m-->([.,;:?!)\u2019\u201d]+)/g, '<span class="m nw">$1$2</span>')
  .replace(/<!--\/m-->/g, "");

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
  gear: `<path d="M19.0 10.3L21.4 10.7L21.4 13.3L19.0 13.7L18.7 14.8L18.2 15.7L19.6 17.7L17.7 19.6L15.7 18.2L14.8 18.7L13.7 19.0L13.3 21.4L10.7 21.4L10.3 19.0L9.2 18.7L8.3 18.2L6.3 19.6L4.4 17.7L5.8 15.7L5.3 14.8L5.0 13.7L2.6 13.3L2.6 10.7L5.0 10.3L5.3 9.2L5.8 8.3L4.4 6.3L6.3 4.4L8.3 5.8L9.2 5.3L10.3 5.0L10.7 2.6L13.3 2.6L13.7 5.0L14.8 5.3L15.7 5.8L17.7 4.4L19.6 6.3L18.2 8.3L18.7 9.2Z" stroke-linejoin="round"/><circle cx="12" cy="12" r="3"/>`,
  ask: `<path d="M5 5h14v10H10l-4 4v-4H5z"/>`,
  lock: `<rect x="5.5" y="10.5" width="13" height="9" rx="1"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>`,
  copy: `<rect x="8" y="8" width="11" height="11" rx="1"/><path d="M5 15V5h10"/>`,
  close: `<path d="M6 6l12 12M18 6L6 18"/>`,
  download: `<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>`,
  upload: `<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>`,
  flag: `<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>`,
  warn: `<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.2v.3"/>`,
  info: `<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.3"/>`,
  play: `<path d="M8 5.5v13l10.5-6.5z"/>`,
  pause: `<path d="M8.5 5.5v13M15.5 5.5v13"/>`,
  step: `<path d="M6 5.5v13l8-6.5zM17.5 5.5v13"/>`,
  sync: `<path d="M5 12a7 7 0 0 1 12-5l2 2M19 12a7 7 0 0 1-12 5l-2-2M19 4.5V9h-4.5M5 19.5V15h4.5"/>`,
  offline: `<path d="M4 4l16 16M8.5 8.8A6 6 0 0 0 6.6 18H17M11 6.1A6 6 0 0 1 17.6 11 4 4 0 0 1 20 16.6"/>`,
  key: `<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2.5 2.5"/>`,
  table: `<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 10h16M4 14.5h16M10 5v14"/>`,
  calc: `<rect x="5.5" y="3.5" width="13" height="17" rx="1"/><path d="M8.5 7h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h.01M15.5 18h.01"/>`,
};
export const icon = (n, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// Wordmark: a page with a ruled margin and the learner's pen mark in it.
export const glyph = `<svg class="wordmark__glyph" viewBox="0 0 20 20" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="17" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M13 1.5v17" stroke="currentColor" stroke-width="1.2"/><path d="M4.5 6h6M4.5 9h6M4.5 12h6M4.5 15h4" stroke="currentColor" stroke-width="1" opacity=".55"/><circle cx="15.75" cy="8.5" r="1.6" fill="var(--pen)"/></svg>`;

// ---------- Lesson state glyph (§7): one legend everywhere ----------
export const STATE_NAME = { unseen: "Not opened", next: "Next", opened: "Opened", completed: "Completed", learned: "Learned", proved: "Proved", retained: "Retained", mastered: "Mastered" };
const PIE = {
  quarter: "M8 8 L8 1.5 A6.5 6.5 0 0 1 14.5 8 Z",
  half: "M8 8 L8 1.5 A6.5 6.5 0 0 1 8 14.5 Z",
  three: "M8 8 L8 1.5 A6.5 6.5 0 1 1 1.5 8 Z",
};
export const lgInner = (state, fading = false) => {
  let s = `<circle class="o${state === "next" ? " on" : ""}" cx="8" cy="8" r="6.5"/>`;
  if (state === "opened") s += `<circle class="f" cx="8" cy="8" r="1.9"/>`;
  if (state === "completed") s += `<path class="f" d="${PIE.quarter}"/>`;
  if (state === "learned") s += `<path class="f" d="${PIE.half}"/>`;
  if (state === "proved") s += `<path class="h" d="${PIE.half}"/><path class="f" d="M8 1.5v13" stroke="var(--pen)" stroke-width="1"/>`;
  if (state === "retained") s += `<path class="f" d="${PIE.three}"/>`;
  if (state === "mastered") s += `<circle class="f" cx="8" cy="8" r="6.5"/>`;
  if (state === "next") s += `<circle class="cur" cx="8" cy="8" r="3"/>`;
  if (fading) s += `<circle class="fd" cx="8" cy="8" r="8.6"/>`;
  return s;
};
export const lg = (state, { fading = false, cls = "lg", label = true } = {}) => {
  const name = STATE_NAME[state] + (fading ? ", fading" : "");
  return `<svg class="${cls}" viewBox="-1.5 -1.5 19 19"${fading ? " data-fading" : ""} ${label ? `role="img" aria-label="${name}"` : `aria-hidden="true"`}>${label ? `<title>${name}</title>` : ""}${lgInner(state, fading)}</svg>`;
};
export const stateOfLesson = (s) => (s.proved && s.state === "learned" ? "proved" : s.state);
export const legend = (states = ["unseen", "opened", "completed", "learned", "proved", "retained", "mastered"], withFading = true) =>
  `<p class="legend" aria-label="Key to lesson states">${states.map((s) => `<span>${lg(s, { label: false })}${STATE_NAME[s]}</span>`).join("")}${withFading ? `<span>${lg("mastered", { fading: true, label: false })}Fading</span>` : ""}</p>`;
// Defs used by state glyphs (hatched Proved) and lab plates (unstable range).
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<pattern id="lg-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="var(--paper)"/><line x1="0" y1="0" x2="0" y2="3" stroke="var(--pen)" stroke-width="1.3"/></pattern>
<pattern id="unstable" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--wrong)" stroke-width="1.4"/></pattern>
<pattern id="hatch-ink" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="var(--hatch)" stroke-width="1.5"/></pattern>
</defs></svg>`;

// ---------- Socratic route marker (how a step went), drawn by shape ----------
export const rm = (kind, label = "") => {
  const names = { first: "Right first try", follow: "Right after a follow-up", shown: "Shown", open: "Open", exhausted: "Revealed after two follow-ups" };
  let s = "";
  if (kind === "first") s = `<circle class="first" cx="6" cy="8" r="4.5"/>`;
  if (kind === "open") s = `<circle class="open" cx="6" cy="8" r="4.5"/>`;
  if (kind === "shown") s = `<circle class="shown" cx="6" cy="8" r="4.5"/>`;
  if (kind === "follow" || kind === "exhausted") s = `<path class="loop" d="M10.3 6.6c4-4.6 9.6-3.2 9.6 1.4 0 4.6-5.6 6-9.6 1.4"${kind === "exhausted" ? ' stroke-dasharray="1.6 1.6"' : ""}/><circle class="ring" cx="6" cy="8" r="4.5"/>${label ? `<text x="20" y="4">${label}</text>` : ""}`;
  return `<svg class="rm" viewBox="0 0 24 16" role="img" aria-label="${names[kind]}"><title>${names[kind]}</title>${s}</svg>`;
};

// ---------- Running head, foot, page ----------
export const statusLine = (saved = "09:14", extra = "") => `<p class="status" aria-label="Storage status"><span class="ok">Local</span><span>· saved ${saved}</span><span>· sync off</span><span>· target retention 0.90</span>${extra}</p>`;

export const head = ({ crumbs = [], current = "", due = 14, focus = false, right = "", alert = "" } = {}) => `
<a class="skip" href="#main">Skip to content</a>
<header class="head${focus ? " head--focus" : ""}"><div class="head__in">
  <a class="wordmark" href="today.html" aria-label="${NAME}, today">${glyph}<span class="wordmark__name">${NAME}</span></a>
  ${crumbs.length ? `<nav class="crumbs" aria-label="Breadcrumb">${crumbs.map((c, i) => (i ? `<span class="sep" aria-hidden="true">/</span>` : "") + (c.href ? `<a href="${c.href}">${c.t}</a>` : `<span aria-current="page">${c.t}</span>`)).join("")}</nav>` : ""}
  ${alert}
  ${focus ? `<div class="head__nav">${right}</div>` : `<nav class="head__nav" aria-label="Main">
    <a href="today.html"${current === "today" ? ' aria-current="page"' : ""}>Today</a>
    <a href="map.html"${current === "map" ? ' aria-current="page"' : ""}>Map</a>
    <a class="hide-sm" href="progress.html"${current === "progress" ? ' aria-current="page"' : ""}>Progress</a>
    <a class="due-chip" href="review.html"${due ? "" : " data-zero"} aria-label="${due} reviews due"><b>${due}</b> due</a>
    <a class="icon-btn hide-sm" href="search.html" aria-label="Search lessons (/)">${icon("search")}</a>
    <a class="icon-btn" href="settings.html" aria-label="Settings"${current === "settings" ? ' aria-current="page"' : ""}>${icon("gear")}</a>
    <button class="icon-btn hide-sm" type="button" data-theme-toggle aria-label="Switch theme">${icon("theme")}</button>
  </nav>`}
</div></header>`;

export const foot = ({ status = true } = {}) => `
<footer class="foot"><div class="foot__in">
  <span>${NAME} · an open-source school for AI</span>
  <span>Code MIT · lessons CC BY-SA 4.0</span>
  ${status ? statusLine() : ""}
  <nav aria-label="Footer"><a href="settings.html#data">Export progress</a><a href="settings.html">Settings</a><a href="keys.html">Keys <kbd>?</kbd></a><a href="landing.html">About</a></nav>
</div></footer>`;

// The only script on most pages: theme toggle, before first paint. Effect UI: SetTheme.
const THEME_JS = `(function(){var k='derive-theme',t=localStorage.getItem(k);if(t)document.documentElement.dataset.theme=t;document.addEventListener('click',function(e){var b=e.target.closest('[data-theme-toggle]');if(!b)return;var d=document.documentElement,m=matchMedia('(prefers-color-scheme: dark)').matches,cur=d.dataset.theme||(m?'dark':'light'),n=cur==='dark'?'light':'dark';d.dataset.theme=n;localStorage.setItem(k,n)})})();`;

export const page = ({ title, body, css = "", script = "", live = "" }) => {
  const hasMath = body.includes('class="katex"');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="preload" href="fonts/SourceSerif4-Roman.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="tokens.css">
${hasMath ? `<link rel="stylesheet" href="katex/katex.css">\n` : ""}<link rel="stylesheet" href="components.css">
${css ? `<style>${css}</style>` : ""}
<script>${THEME_JS}</script>
</head>
<body>
${DEFS}
${body}
<div class="live" aria-live="polite" id="live">${live}</div>
${script ? `<script type="module">${script}</script>` : ""}
</body>
</html>
`;
  return tie(html);
};

export const fmtMin = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")} min` : ""}`);
// A note that says which moment a state screen depicts. Mocks only.
export const momentNote = (s) => `<p class="statebar">${s}</p>`;
