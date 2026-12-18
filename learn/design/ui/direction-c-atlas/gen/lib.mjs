// Shared shell for the mockups: <head>, app bar, icon sprite, math.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const katex = require("/tmp/claude-0/s/307470267605/scratchpad/dirc/katex-0.19.1/package/dist/katex.js");

export const tex = (s) => katex.renderToString(s, { displayMode: false, throwOnError: true });
export const dtex = (s) => katex.renderToString(s, { displayMode: true, throwOnError: true });

// 20 x 20 grid, 1.5 stroke, square caps. Drawn for this project; no icon font.
export const ICONS = {
  today: '<rect x="3.5" y="4.5" width="13" height="12"/><path d="M3.5 8.5h13M7 2.5v4M13 2.5v4"/><circle cx="10" cy="12.5" r="1.2" fill="currentColor" stroke="none"/>',
  map: '<path d="M2.5 5l5-2 5 2 5-2v12l-5 2-5-2-5 2z"/><path d="M7.5 3v12M12.5 5v12"/>',
  review: '<path d="M4 10a6 6 0 0 1 10.5-4M16 10a6 6 0 0 1-10.5 4"/><path d="M14.5 2.5v3.5H11M5.5 17.5V14H9"/>',
  progress: '<path d="M3 16.5c2-1 3-5 5-5s2.5 2.5 4.5 2.5S15.5 6 17 3.5"/><path d="M3 3.5v13h14"/>',
  search: '<circle cx="8.5" cy="8.5" r="5"/><path d="M12.2 12.2l4.3 4.3"/>',
  settings: '<path d="M3 6h8M15 6h2M3 14h2M9 14h8"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="14" r="2"/>',
  theme: '<circle cx="10" cy="10" r="6.5"/><path d="M10 3.5v13A6.5 6.5 0 0 0 10 3.5z" fill="currentColor"/>',
  play: '<path d="M6 4l10 6-10 6z"/>',
  pause: '<path d="M6.5 4v12M13.5 4v12"/>',
  step: '<path d="M4 4l8 6-8 6zM15.5 4v12"/>',
  back: '<path d="M16 4l-8 6 8 6zM4.5 4v12"/>',
  reset: '<path d="M4 10a6 6 0 1 0 2-4.5"/><path d="M3.5 2.5v4h4"/>',
  expand: '<path d="M3.5 8V3.5H8M12 3.5h4.5V8M16.5 12v4.5H12M8 16.5H3.5V12"/>',
  check: '<path d="M4 10.5l4 4 8-9"/>',
  cross: '<path d="M5 5l10 10M15 5L5 15"/>',
  flag: '<path d="M5 17.5v-15M5 3.5h10l-2.5 3.5L15 10.5H5"/>',
  clock: '<circle cx="10" cy="10" r="7"/><path d="M10 5.5V10l3 2"/>',
  right: '<path d="M3.5 10h13M11.5 5l5 5-5 5"/>',
  left: '<path d="M16.5 10h-13M8.5 5l-5 5 5 5"/>',
  down: '<path d="M10 3.5v13M5 11.5l5 5 5-5"/>',
  tutor: '<path d="M3.5 4.5h13v9h-7l-4 3v-3h-2z"/><path d="M8 8.2a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.3"/><circle cx="10" cy="12.4" r=".2"/>',
  layers: '<path d="M10 3l7.5 4-7.5 4-7.5-4z"/><path d="M2.5 11l7.5 4 7.5-4"/>',
  plus: '<path d="M10 4v12M4 10h12"/>',
  minus: '<path d="M4 10h12"/>',
  locate: '<circle cx="10" cy="10" r="5"/><path d="M10 1.5v4M10 14.5v4M1.5 10h4M14.5 10h4"/>',
  list: '<path d="M7 5h10M7 10h10M7 15h10M3 5h1M3 10h1M3 15h1"/>',
  route: '<circle cx="5" cy="15" r="2"/><circle cx="15" cy="5" r="2"/><path d="M6.5 13.5c3-3 1-6 4-7.5s2.5-.5 3-.5"/>',
  copy: '<rect x="6.5" y="6.5" width="10" height="10"/><path d="M13.5 6.5v-3h-10v10h3"/>',
  key: '<circle cx="6.5" cy="13.5" r="3.5"/><path d="M9 11l7.5-7.5M14 6l2 2M12 8l1.5 1.5"/>',
  book: '<path d="M3 4.5c3-1 5-1 7 .5v12c-2-1.5-4-1.5-7-.5zM17 4.5c-3-1-5-1-7 .5v12c2-1.5 4-1.5 7-.5z"/>',
  eye: '<path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.5"/>',
  send: '<path d="M3 10l14-6-5 13-2.5-5z"/>',
  close: '<path d="M5 5l10 10M15 5L5 15"/>',
  github: '<path d="M7.5 16.5c-3 1-3-1.5-4.5-2M12.5 18.5v-3c0-1 .1-1.4-.5-2 2.5-.3 5-1.2 5-5.5a4.2 4.2 0 0 0-1.1-2.9 4 4 0 0 0-.1-2.9s-1-.3-3.1 1.1a10.6 10.6 0 0 0-5.6 0C5 1.9 4 2.2 4 2.2a4 4 0 0 0-.1 2.9A4.2 4.2 0 0 0 2.8 8c0 4.3 2.5 5.2 5 5.5-.6.6-.6 1.2-.5 2v3"/>',
};
export const sprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 20 20">${v}</symbol>`).join("")}</svg>`;
export const ic = (k, cls = "") => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${k}"/></svg>`;

export const MARK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8c5.6 0 9.2 3.9 9.2 8.8 0 5.2-4.2 9.6-9.6 9.6-5 0-8.4-3.7-8.4-8.4 0-5.6 3.8-10 8.8-10z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M12.2 6.6c3.3 0 5.4 2.3 5.4 5.1 0 3-2.5 5.6-5.6 5.6-2.9 0-4.9-2.2-4.9-4.9 0-3.2 2.2-5.8 5.1-5.8z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12.3" cy="11.9" r="2" fill="var(--map-wash)"/><path d="M1.5 19.5c4-1 6.5-4 10.8-7.6" fill="none" stroke="var(--map-spine)" stroke-width="2"/></svg>`;

export function head(title, extra = "") {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Charted</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="katex/katex.min.css">
<link rel="stylesheet" href="atlas.css">
${extra}
</head>`;
}

export function bar(active, opts = {}) {
  const nav = [
    ["today", "Today", "today.html"],
    ["map", "Map", "map.html"],
    ["review", "Review", "review.html", '<span class="count">12</span>'],
    ["progress", "Progress", "progress.html"],
  ];
  return `<header class="bar${opts.cls ? " " + opts.cls : ""}">
  <a class="wordmark" href="today.html">${MARK}<span>Charted</span></a>
  <nav class="nav" aria-label="Main">${nav.map(([k, label, href, extra]) => `<a href="${href}"${k === active ? ' aria-current="page"' : ""}>${ic(k)}<span>${label}</span>${extra || ""}</a>`).join("")}</nav>
  <span class="spacer"></span>
  ${opts.center || ""}
  <div class="search" role="search">${ic("search", "sm")}<span>Find a place, lab or idea</span><kbd>/</kbd></div>
  <button class="iconbtn" aria-label="Settings">${ic("settings")}</button>
  <button class="iconbtn" aria-label="Switch to dark theme">${ic("theme")}</button>
</header>`;
}

// phone tab bar (shown < 720px)
export function tabbar(active) {
  const items = [["today", "Today"], ["map", "Map"], ["review", "Review"], ["progress", "Progress"]];
  return `<nav class="tabbar" aria-label="Main">${items.map(([k, l]) => `<a href="${k}.html"${k === active ? ' aria-current="page"' : ""}>${ic(k)}<span>${l}</span>${k === "review" ? '<i class="dot">12</i>' : ""}</a>`).join("")}</nav>`;
}

export const glyph = (st) => {
  const m = {
    mastered: '<circle class="g-know" cx="6" cy="6" r="4.3"/>',
    placed: '<circle class="g-know" cx="6" cy="6" r="4.3"/>',
    learned: '<circle class="g-open" style="stroke:var(--map-node-know)" cx="6" cy="6" r="4.3"/><circle class="g-dot" cx="6" cy="6" r="1.8"/>',
    progress: '<circle class="g-open" style="stroke:var(--map-node-know)" cx="6" cy="6" r="4.3"/><path class="g-half" d="M6 1.7A4.3 4.3 0 0 0 6 10.3Z"/>',
    open: '<circle class="g-open" cx="6" cy="6" r="4.3"/>',
    locked: '<circle class="g-locked" cx="6" cy="6" r="4.3"/>',
    due: '<circle class="g-know" cx="6" cy="6" r="3.2"/><circle class="g-due" cx="6" cy="6" r="5.2"/>',
  };
  return `<svg class="glyph" viewBox="0 0 12 12" aria-hidden="true">${m[st] || m.open}</svg>`;
};

export const STATE_LABEL = { mastered: "Mastered", placed: "Placed out", learned: "Learned, check due", progress: "In progress", open: "Open", locked: "Needs earlier places", due: "Fading, review due" };
export const fmtH = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} min` : `${Math.round(min)} min`);
