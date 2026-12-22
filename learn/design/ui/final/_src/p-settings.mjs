// Settings, and system states: sync, import, export, storage, offline, errors.
import { head, foot, page, icon, NAME, statusLine, momentNote } from "./lib.mjs";
import { SETTINGS } from "./data.mjs";

const css = `
.set { display: grid; gap: var(--s7); margin-top: var(--s6); }
.set section > h2 { padding-bottom: var(--s1); border-bottom: var(--rule-heavy) solid var(--ink); margin-bottom: var(--s3); }
.rows { display: grid; gap: var(--s4); }
.row { display: grid; grid-template-columns: minmax(0, 15rem) minmax(0, 1fr); gap: var(--s1) var(--s4); align-items: start; }
.row > .label { padding-top: 0.55em; }
.row .field__help { margin-top: var(--s1); }
.slider { max-width: 28rem; }
.words { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--s1); max-width: 34rem; counter-reset: w; list-style: none; padding: 0; margin: var(--s2) 0; }
.words li { counter-increment: w; font-family: var(--font-mono); font-size: 0.875rem; padding: 0.35em 0.5em; border: var(--hair) solid var(--rule-strong); border-radius: var(--r1); background: var(--paper-raised); }
.words li::before { content: counter(w) " "; color: var(--ink-3); }
@media (max-width: 600px) { .row { grid-template-columns: minmax(0, 1fr); } .row > .label { padding-top: 0; } .words { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;
const slider = (id, label, v, min, max, step, unit, help) => `<div class="row"><label class="label" for="${id}">${label}</label><div><div class="slider"><span class="faint small">${min}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}" aria-valuetext="${v}${unit}"><output for="${id}">${v}${unit}</output></div>${help ? `<p class="field__help">${help}</p>` : ""}</div></div>`;

export function settingsPage() {
  const body = `
${head({ current: "settings" })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Settings</span></p><h1>Settings</h1>
    <p class="lead" style="margin-top:var(--s3)">Saved in this browser as you change them. With sync on, the later change wins on every device.</p>
    <div style="margin-top:var(--s3)">${statusLine("09:14")}</div></header>
  <div class="set">
    <section aria-labelledby="s-look"><h2 id="s-look" class="h3">Appearance</h2><div class="rows">
      <div class="row"><span class="label" id="th-l">Theme</span><div class="seg" role="radiogroup" aria-labelledby="th-l"><label><input type="radio" name="th" checked>Follow the system</label><label><input type="radio" name="th">Light</label><label><input type="radio" name="th">Dark</label></div></div>
      <div class="row"><span class="label" id="mo-l">Motion</span><div class="seg" role="radiogroup" aria-labelledby="mo-l"><label><input type="radio" name="mo" checked>Follow the system</label><label><input type="radio" name="mo">Reduce</label></div></div>
    </div></section>

    <section aria-labelledby="s-learn"><h2 id="s-learn" class="h3">Learning</h2><div class="rows">
      ${slider("ret", "Target retention", SETTINGS.retention.toFixed(2), "0.80", "0.95", "0.01", "", "Cards come due when predicted recall falls to this. Higher means more reviews: 0.95 roughly doubles the daily load of 0.90.")}
      ${slider("bud", "Daily review budget", SETTINGS.budget, 5, 60, 5, " min", "A session stops here and offers the rest.")}
      ${slider("new", "New cards a day", SETTINGS.newPerDay, 0, 30, 1, "", "From lessons you learn. Zero pauses new cards without pausing lessons.")}
      ${slider("plc", "Placed cards a day", SETTINGS.placedPerDay, 0, 30, 1, "", "From lessons you proved instead of reading.")}
      <div class="row"><label class="label" for="ds">Day starts at</label><div><select class="input" id="ds" style="max-width:8rem"><option>03:00</option><option selected>04:00</option><option>05:00</option></select><p class="field__help">Reviews done before this count for the day before.</p></div></div>
      <div class="row"><label class="label" for="pa">Path</label><div><select class="input" id="pa" style="max-width:20rem"><option selected>Spine: zero to job-ready</option><option>Spine and elite</option><optgroup label="The route to one job"><option>ML engineer</option><option>AI engineer</option><option>AI security engineer</option><option>Inference engineer</option><option>Research engineer</option><option>Research scientist</option><option>Applied scientist</option></optgroup></select><p class="field__help">Today suggests lessons on your path. A route to one job keeps only the lessons that job needs. Every other lesson stays on the map.</p></div></div>
    </div></section>

    <section aria-labelledby="s-typed"><h2 id="s-typed" class="h3">Your typed answers</h2><div class="rows">
      <div class="row"><span class="label">Keep my typed answers</span><div><label class="switch"><input type="checkbox" checked><span class="switch__track"></span>On</label><p class="field__help">Off keeps only the length and which answer you matched, not your words.</p></div></div>
      <div class="row"><span class="label">Erase</span><div><button class="btn btn--danger" type="button">Erase every typed answer</button><p class="field__help">Removes your words from this browser and, with sync on, from every device. Grades and matches stay.</p></div></div>
    </div></section>

    <section aria-labelledby="s-tutor"><h2 id="s-tutor" class="h3">Tutor</h2><div class="rows">
      <div class="row"><span class="label" id="tu-l">Tutor</span><div><div class="seg" role="radiogroup" aria-labelledby="tu-l"><label><input type="radio" name="tu">Off</label><label><input type="radio" name="tu" checked>My API key</label><label><input type="radio" name="tu">Local model</label></div><p class="field__help">Off by default. Never present in exams or placement.</p></div></div>
      <div class="row"><label class="label" for="ep">Endpoint</label><div><input class="input input--mono" id="ep" value="https://api.example.com/v1"><p class="field__help">Any provider with a compatible chat endpoint.</p></div></div>
      <div class="row"><label class="label" for="key">API key</label><div><input class="input input--mono" id="key" type="password" value="sk-0000000000000000" autocomplete="off" aria-describedby="key-w"><p class="field__help" id="key-w">${icon("warn")} Anyone with access to this browser profile can read this key. Use a key with a spending limit.</p><div class="actions" style="margin-top:var(--s2)"><button class="btn" type="button">Test the key</button><button class="btn btn--quiet" type="button">Remove the key</button></div></div></div>
      <div class="row"><span class="label">What it sends</span><p class="small">The tutor sends this lesson, your answers in it and your messages to api.example.com. That provider’s privacy terms apply.</p></div>
    </div></section>

    <section aria-labelledby="s-sync"><h2 id="s-sync" class="h3">Sync</h2><div class="rows">
      <div class="row"><span class="label">Sync</span><div><label class="switch"><input type="checkbox"><span class="switch__track"></span>Off</label><p class="field__help">Turning it on shows twelve words once. They encrypt your progress in this browser before it is sent; the server cannot read it. Enter the same words on another device to join it. Lose the words and the server copy cannot be opened.</p></div></div>
      <div class="row"><span class="label">Kept for</span><p class="small">A synced copy untouched for 400 days is deleted from the server.</p></div>
    </div></section>

    <section id="data" aria-labelledby="s-data"><h2 id="s-data" class="h3">Your data</h2><div class="rows">
      <div class="row"><span class="label">Where it is</span><p class="small">Your progress lives in this browser. Export it or turn on sync to keep a copy elsewhere. 6,842 events, 1.9 MB.</p></div>
      <div class="row"><span class="label">Export</span><div><button class="btn" type="button">${icon("download")}Export progress</button><p class="field__help">One JSON file with every event. Import it into any ${NAME} in any browser.</p></div></div>
      <div class="row"><span class="label">Import</span><div><button class="btn" type="button">${icon("upload")}Import a file</button><p class="field__help">Adds what is new and skips what is already here. Nothing is overwritten.</p></div></div>
    </div></section>
  </div>
</main>
${foot({ status: false })}`;
  return page({ title: `Settings · ${NAME}`, body, css });
}

const alertSync = `<a class="head__alert" href="settings.html#s-sync"><span class="dot"></span>Sync failed · saved here</a>`;
export function systemStatesPage() {
  const body = `
${head({ crumbs: [{ t: "Settings", href: "settings.html" }, { t: "System states" }], alert: alertSync })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">States</span></p><h1>Sync, files, storage and errors</h1>
    <p class="lead" style="margin-top:var(--s3)">The running head carries a status only when something needs you, as it does above: sync failed, and your work is safe in this browser.</p></header>
  <div class="span-lead set" style="margin-top:var(--s5)">
    <section aria-labelledby="y1"><h2 id="y1" class="h3">Sync turned on: the twelve words</h2>
      <p class="small">Write these down. They are shown once and are the only way to open your synced progress.</p>
      <ol class="words">${["ember", "lattice", "quarry", "noble", "tide", "violet", "anchor", "glass", "meadow", "copper", "signal", "drift"].map((w) => `<li>${w}</li>`).join("")}</ol>
      <div class="actions"><button class="btn btn--pen" type="button">I have written them down</button><button class="btn btn--quiet" type="button">${icon("copy")}Copy</button></div></section>
    <section aria-labelledby="y2"><h2 id="y2" class="h3">Two devices merged</h2>
      <div class="banner">${icon("sync")}<div><p><b>Synced with “laptop”: 38 new events merged.</b> Answers and reviews from both devices are kept; nothing was lost. Target retention was changed on both; the later change is kept: 0.90, set on “laptop” at 18:02.</p></div></div>
      <p class="caption" style="margin-top:var(--s1)">Progress merges by adding events, so the two devices cannot conflict. Only settings can differ, and the later change wins.</p></section>
    <section aria-labelledby="y3"><h2 id="y3" class="h3">Sync failed</h2>
      <div class="banner" data-tone="wrong" role="alert">${icon("warn")}<div><p><b>Sync failed at 09:12: the server did not answer.</b> Everything is saved in this browser. ${NAME} tries again every few minutes.</p><div class="actions"><button class="btn" type="button">Try now</button><button class="btn btn--quiet" type="button">Stop syncing and delete the server copy</button></div></div></div></section>
    <section aria-labelledby="y4"><h2 id="y4" class="h3">Import</h2>
      <div class="banner">${icon("check")}<div><p>Imported 4,210 events: 3,977 new, 233 already here, 0 rejected.</p></div></div>
      <div class="banner" data-tone="wrong" style="margin-top:var(--s2)">${icon("warn")}<div><p><b>Imported 1,020 events: 990 new, 18 already here, 12 rejected.</b> The 12 rejected lines refer to lessons this version of ${NAME} does not have. They are kept in the file; update ${NAME} and import it again to add them.</p><div class="actions"><button class="btn btn--quiet" type="button">Show the rejected lines</button></div></div></div></section>
    <section aria-labelledby="y5"><h2 id="y5" class="h3">Export done</h2>
      <div class="banner">${icon("download")}<div><p>Exported 6,842 events to derive-progress-2026-12-17.json (1.9 MB).</p></div></div></section>
    <section aria-labelledby="y6"><h2 id="y6" class="h3">Storage full</h2>
      <div class="banner" data-tone="wrong" role="alert">${icon("warn")}<div><p><b>This browser has no space left for ${NAME}.</b> Your last answer was not saved. Free space in the browser’s site settings, or export your progress now so nothing more is lost.</p><div class="actions"><button class="btn btn--pen" type="button">${icon("download")}Export progress</button></div></div></div></section>
    <section aria-labelledby="y7"><h2 id="y7" class="h3">Offline</h2>
      <div class="banner">${icon("offline")}<div><p><b>Offline.</b> Reviews and lessons you have opened work as usual and save here. Sync and the tutor wait for a connection.</p></div></div></section>
  </div>
</main>
${foot()}`;
  return page({ title: `System states · ${NAME}`, body, css, live: "Sync failed. Everything is saved in this browser." });
}

export const PAGES = { settings: settingsPage, "states-system": systemStatesPage };
