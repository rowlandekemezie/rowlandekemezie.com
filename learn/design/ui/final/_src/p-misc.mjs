// 404, the ? key sheet, search results, capstone, tutor on a phone, tutor states.
import { head, foot, page, icon, lg, rm, NAME, md, esc, momentNote, tex, stateOfLesson } from "./lib.mjs";
import { ALL, L, T, S, CURRENT, totals } from "./data.mjs";
import { tutorPhoneBody as lessonPageBody } from "./p-lesson.mjs";

export function notFoundPage() {
  const body = `
${head({})}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Not found</span></p><h1>No page at this address</h1>
    <p class="lead" style="margin-top:var(--s3)">The link may be old: lessons are found by name, and a renamed lesson keeps its place on the map.</p>
    <form class="tutor__input" role="search" style="max-width:28rem;margin-top:var(--s4)" action="search.html"><input type="search" name="q" aria-label="Search lessons" placeholder="Search ${totals.lessons} lessons"><button class="icon-btn" aria-label="Search">${icon("search")}</button></form>
    <div class="actions" style="margin-top:var(--s4)"><a class="btn btn--pen" href="today.html">Today</a><a class="btn" href="map.html">The map</a></div></header>
</main>
${foot()}`;
  return page({ title: `Not found · ${NAME}`, body });
}

const KEYS = [
  ["Everywhere", [["?", "This sheet"], ["/", "Search lessons"], ["G then T", "Today"], ["G then M", "Map"], ["G then P", "Progress"]]],
  ["Today", [["R", "Start review"], ["L", "Start the next lesson"]]],
  ["Lesson", [["J", "Next question"], ["K", "Previous question"], ["A–E", "Choose an option"], ["↵", "Commit"], ["T", "Open the tutor"]]],
  ["Review", [["Space", "Show the answer"], ["1", "Again"], ["2", "Hard"], ["3", "Good"], ["4", "Easy"]]],
  ["Lab", [["← → ↑ ↓", "Move the mark or handle; Shift for small steps"], ["Space", "Play or pause"], ["S", "Step"], ["[ ]", "Learning rate down, up"], ["R", "Reset"], ["F", "Full screen"]]],
  ["Exam", [["J", "Next question"], ["K", "Previous question"], ["F", "Flag"]]],
];
export function keysPage() {
  const body = `
${head({})}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Keys</span></p><h1>Keyboard</h1>
    <p class="lead" style="margin-top:var(--s3)">Press <kbd>?</kbd> on any page for this sheet. Keys never act while you type in a field.</p></header>
  <div class="span-wide" style="margin-top:var(--s5)">
    <div class="dialog" role="dialog" aria-modal="false" aria-labelledby="ks-h" style="max-width:none">
      <div class="dialog__head"><h2 id="ks-h" class="h3">Keys</h2><button class="icon-btn" type="button" aria-label="Close (Escape)">${icon("close")}</button></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr));gap:var(--s4) var(--s6)">
      ${KEYS.map(([g, ks]) => `<section aria-label="${g}"><span class="label" style="display:block;margin-bottom:var(--s1)">${g}</span><table class="tbl"><tbody>${ks.map(([k, d]) => `<tr><td style="white-space:nowrap">${k.split(" ").map((x) => (["then", "for"].includes(x) ? x : `<kbd>${x}</kbd>`)).join(" ")}</td><td>${d}</td></tr>`).join("")}</tbody></table></section>`).join("")}
      </div></div>
  </div>
</main>
${foot()}`;
  return page({ title: `Keys · ${NAME}`, body });
}

export function searchPage() {
  const q = "softmax";
  const hits = ALL.filter((l) => /softmax|attention/i.test(l.title + " " + l.objText.join(" "))).slice(0, 8);
  const body = `
${head({})}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Search</span></p><h1 class="h2">Lessons that teach “${q}”</h1>
    <form class="tutor__input" role="search" style="max-width:32rem;margin-top:var(--s3)"><input type="search" value="${q}" aria-label="Search lessons"><button class="icon-btn" aria-label="Search">${icon("search")}</button></form>
    <p class="caption" style="margin-top:var(--s2)" role="status">${hits.length} lessons. Matches titles and objectives; works offline.</p></header>
  <ol class="lessons span-lead" style="margin-top:var(--s4);list-style:none;padding:0">
    ${hits.map((l) => { const s = S[l.id]; const o = l.objText.find((x) => /softmax|attention/i.test(x)) || l.objText[0]; return `<li style="display:grid;grid-template-columns:1.3rem minmax(0,1fr) auto;gap:var(--s2);padding:var(--s2) 0;border-bottom:var(--hair) solid var(--rule);align-items:start">${lg(stateOfLesson(s), { fading: s.fading })}<span><a href="track.html" style="font-weight:560">${md(l.title)}</a><span class="caption" style="display:block">${T[l.track].name}${l.path !== "spine" ? ` · ${l.path}` : ""} · ${md(o)}</span></span><span class="faint small">${l.read + l.practice} min</span></li>`; }).join("")}
  </ol>
  <aside class="in-margin side page-top"><div><span class="label">No results?</span>Try the name of an operation or a symbol’s name, such as “chain rule” or “eigenvalue”. Search runs on this device.</div></aside>
</main>
${foot()}`;
  return page({ title: `Search: ${q} · ${NAME}`, body });
}

export function capstonePage() {
  const rubric = [
    ["Correctness", "The model trains and the loss falls", "Matches the reference loss within 5% at the same budget", "And the attention and sampling tests pass", "And you found and fixed a bug the tests did not catch, with evidence"],
    ["Measurement", "One loss curve", "Train and validation curves with a baseline", "And a sweep of one hyperparameter with error bars from 3 seeds", "And a claim tested against a stated prediction"],
    ["Write-up", "What you built", "And what you measured", "And what surprised you, with numbers", "A reader could reproduce it from the write-up alone"],
  ];
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: "Phase 4 capstone" }] })}
<main class="book" id="main">
  <header class="span-lead page-top">${momentNote("State shown: a future day, the capstone submitted and self-scored.")}<p class="kicker"><span class="label">Phase 4 · capstone</span></p>
    <h1>Train a small GPT and report what you measured</h1>
    <p class="lead" style="margin-top:var(--s3)">Scored on a rubric of 0 to 3 per row, by you, against the rubric’s words. The receipts let you check later that the files you scored are the files you have.</p></header>
  <section style="margin-top:var(--s5)" aria-labelledby="rb-h">
    <div class="block-head"><h2 id="rb-h" class="h3">Rubric</h2><span class="meta">your scores in pen</span></div>
    <table class="tbl" style="margin-top:var(--s2)"><thead><tr><th>Row</th><th>1</th><th class="hide-sm">2</th><th class="hide-sm">3</th><th class="r">You</th></tr></thead><tbody>
      ${rubric.map(([r, a, b, c, d], i) => `<tr><td>${r}<span class="caption" style="display:block">0: ${a.toLowerCase().startsWith("one") || i === 2 ? "missing" : "does not run"}</span></td><td>${b}</td><td class="hide-sm">${c}</td><td class="hide-sm">${d}</td><td class="r pen" style="font-style:italic">${[2, 3, 2][i]}</td></tr>`).join("")}</tbody></table>
  </section>
  <section style="margin-top:var(--s6)" aria-labelledby="rc-h">
    <div class="block-head"><h2 id="rc-h" class="h3">Receipts</h2><span class="meta">attached to this submission</span></div>
    <table class="tbl" style="margin-top:var(--s2)"><thead><tr><th>File</th><th class="r">Receipt</th></tr></thead><tbody>
      <tr><td><code>gpt.py</code></td><td class="r mono">9f3c07a1</td></tr><tr><td><code>train_log.csv</code></td><td class="r mono">4be2d915</td></tr><tr><td><code>report.md</code></td><td class="r mono">c0a7e352</td></tr></tbody></table>
    <p class="caption" style="margin-top:var(--s2)">A receipt is the first 8 hex digits of the file’s hash, taken when you submitted. It lets you check that a file has not changed since. It proves nothing to anyone else.</p>
    <div class="actions" style="margin-top:var(--s4)"><button class="btn btn--pen" type="button">${icon("download")}Export portfolio (Markdown)</button><button class="btn" type="button">Check a file against its receipt</button></div>
  </section>
  <aside class="in-margin side page-top"><div><span class="label">What the export holds</span>One Markdown file per capstone: the brief, your rubric scores with the rubric’s words, the receipts, and links to your files where you host them. Nothing is uploaded.</div></aside>
</main>
${foot()}`;
  return page({ title: `Capstone · ${NAME}`, body });
}

export function tutorPhonePage() { return lessonPageBody(); }

export function tutorStatesPage() {
  const states = [
    ["Waiting for a reply", `<span class="tutor__msg tutor__msg--you" style="display:block"><b>You</b>Is the mask applied before or after the scaling?</span><span class="tutor__msg" style="display:block" role="status"><b>Tutor</b><span class="tutor__wait" aria-label="Waiting for the reply"><i></i><i></i><i></i></span></span>`],
    ["A refusal", `<span class="tutor__msg tutor__msg--you" style="display:block"><b>You</b>Which option is right for Q6?</span><span class="tutor__msg" style="display:block"><b>Tutor</b>Q6 is open, so I will not give Q6’s answer. Here is a question instead: in row 10 of ${tex("QK^{\\top}")}, which columns are there, and which of them should row 10 be allowed to use?</span>`],
    ["Reply hidden by the leak check", `<span class="tutor__msg tutor__msg--sys" style="display:block" role="status">The tutor’s reply gave the answer away, so it is hidden. Commit your answer, or use Show me.</span>`],
    ["No key yet", `<span class="tutor__msg tutor__msg--err" style="display:block"><b>Not set up</b>The tutor needs your own API key or a local model. <a href="settings.html#s-tutor">Set it up in Settings</a></span>`],
    ["Key rejected", `<span class="tutor__msg tutor__msg--err" style="display:block" role="alert"><b>Key rejected</b>api.example.com refused the key (401). Check it in Settings, or switch to a local model. <a href="settings.html#s-tutor">Settings</a></span>`],
    ["Hosted budget spent", `<span class="tutor__msg tutor__msg--err" style="display:block"><b>Budget</b>The hosted tutor has used today’s budget. Use your own key or a local model in Settings.</span>`],
    ["More help, level 3 of 3", `<span class="tutor__level"><span>Help level 3 of 3</span><span class="faint">most help</span></span><span class="tutor__msg" style="display:block"><b>Tutor</b>Write row 10 of the score matrix as ten scores. Which of them belong to tokens after position 10, and what number in them would make their softmax weight exactly zero?</span>`],
  ];
  const body = `
${head({ crumbs: [{ t: "Lesson", href: "lesson.html" }, { t: "Tutor states" }] })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">States</span></p><h1>The tutor</h1>
    <p class="lead" style="margin-top:var(--s3)">Each state as it appears in the margin. On a phone the same panel is a sheet from the bottom that never covers the answer field. The tutor is absent from exams and placement.</p></header>
  <div class="span-wide" style="margin-top:var(--s5);display:grid;grid-template-columns:repeat(auto-fill,minmax(17rem,1fr));gap:var(--s5)">
    ${states.map(([t, inner]) => `<section aria-label="${t}"><span class="label" style="display:block;margin-bottom:var(--s1)">${t}</span><div class="tutor"><span class="tutor__head"><span class="label">Tutor</span><span class="faint small">Q6 open</span></span><span class="tutor__scope" style="display:block">Asks before it tells. Sees §1–§2 and your answers to Q1–Q5.</span>${inner}<span class="tutor__input"><input type="text" aria-label="Message the tutor" placeholder="Ask about this paragraph…"><button class="icon-btn" type="button" aria-label="Send">${icon("arrow")}</button></span></div></section>`).join("")}
  </div>
</main>
${foot()}`;
  return page({ title: `Tutor states · ${NAME}`, body });
}

export const PAGES = { 404: notFoundPage, keys: keysPage, search: searchPage, capstone: capstonePage, "tutor-phone": tutorPhonePage, "states-tutor": tutorStatesPage };
