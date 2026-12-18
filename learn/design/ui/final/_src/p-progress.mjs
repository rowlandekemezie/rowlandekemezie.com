// Progress: headline, stop-reviewing forecast on the arc map, calibration (§7), weak objectives, surprises,
// your answers this week, coverage, time. Every chart has a table.
import { head, foot, page, icon, lg, rm, legend, NAME, md, esc, stateOfLesson } from "./lib.mjs";
import { TRACKS, T, L, S, SPINE, MASTERED, FADING, forecast, trackState, word, count, lastReviewedDays, K } from "./data.mjs";
import { forecastMultiples } from "./figs.mjs";

const css = `
.multiples { height: auto; }
.wk { display: grid; grid-template-columns: minmax(10rem, 16rem) minmax(0, 1fr); gap: var(--s1) var(--s3); align-items: center; font-size: var(--fs-small); }
.wk__cells { display: flex; flex-wrap: wrap; gap: 2px; }
.wk__cells .rm { width: 1.6rem; }
.hours { display: flex; align-items: flex-end; gap: 4px; height: 6rem; border-bottom: var(--hair) solid var(--ink); max-width: 30rem; }
.hours i { flex: 1; background: color-mix(in oklab, var(--ink) 35%, var(--paper)); }
.hours-l { display: flex; justify-content: space-between; max-width: 30rem; font-size: var(--fs-caption); color: var(--ink-3); margin-top: 2px; }
.calib { display: grid; gap: var(--s1); max-width: 30rem; font-size: var(--fs-small); }
.calib__row { display: grid; grid-template-columns: 11rem minmax(0, 1fr) 3rem; gap: var(--s2); align-items: center; }
.calib__bar { height: 0.9rem; background: var(--paper-sunk); box-shadow: inset 0 0 0 1px var(--rule); position: relative; }
.calib__bar i { position: absolute; left: 0; top: 0; bottom: 0; }
.weak li { display: grid; grid-template-columns: 1.3rem minmax(0, 1fr) auto; gap: var(--s2); align-items: center; padding: var(--s2) 0; border-bottom: var(--hair) solid var(--rule); font-size: var(--fs-small); }
.weak { list-style: none; padding: 0; margin: 0; }
section.pg { margin-top: var(--s7); }
@media (max-width: 600px) { .wk { grid-template-columns: minmax(0, 1fr); } .calib__row { grid-template-columns: 7.5rem minmax(0, 1fr) 2.6rem; } }
`;

const week = [
  ["Attention (today)", ["follow", "follow", "first", "shown", "first", "first"]],
  [md(L["tf.embeddings"].title), ["first", "follow", "first", "first", "first"]],
  [md(L["dl.rnn"].title.split(":")[0]) + " <span class=\"faint\">(elite, opened)</span>", ["follow", "open", "open", "open"]],
];

export function progressPage() {
  const fade = FADING.length;
  const f0 = forecast[0], f6 = forecast[forecast.length - 1];
  const body = `
${head({ current: "progress" })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Progress</span></p>
    <h1>${MASTERED} of ${SPINE.length} spine lessons mastered. ${word(fade, true)} are fading; none is lost.</h1>
    <p class="lead" style="margin-top:var(--s3)">${count("retained")} more are retained and ${count("learned")} learned. Mastered means a graded answer, with no hints, at least a week after you learned the lesson.</p></header>

  <section class="pg span-wide" aria-labelledby="f-h">
    <div class="block-head"><h2 id="f-h" class="h3">If you stopped reviewing today</h2><span class="meta">learned lessons whose predicted recall stays at 70% or more</span></div>
    <div class="figscroll" style="margin-top:var(--s3)">${forecastMultiples()}</div>
    <p class="caption" style="max-width:var(--measure)">Each circle is a track; the filled share is how many of its learned lessons you would still hold. A dashed ring marks a track with something fading. Today you hold ${f0.held} of ${f0.of}; with no reviews at all, ${f6.held} in six months. Fourteen minutes of review today keeps the top row full.</p>
    <details class="astable"><summary>Show as table</summary><table class="tbl"><thead><tr><th>Track</th>${forecast.map((f) => `<th class="r">${f.label}</th>`).join("")}</tr></thead><tbody>${TRACKS.filter((t) => forecast[0].per[t.id].of).map((t) => `<tr><td>${t.name}</td>${forecast.map((f) => `<td class="r">${f.per[t.id].held} of ${f.per[t.id].of}</td>`).join("")}</tr>`).join("")}</tbody></table></details>
  </section>

  <section class="pg" aria-labelledby="c-h">
    <div class="block-head"><h2 id="c-h" class="h3">Your rating and your marks</h2><span class="meta">last 60 days</span></div>
    <div class="calib" style="margin-top:var(--s3)" role="img" aria-label="Self-rated success 92% on 41 recall cards; graded success 68% on 37 questions on the same objectives.">
      <div class="calib__row"><span>You rated yourself right</span><span class="calib__bar"><i style="width:92%;background:var(--pen)"></i></span><b class="num">92%</b></div>
      <div class="calib__row"><span>Graded right</span><span class="calib__bar"><i style="width:68%;background:var(--ink)"></i></span><b class="num">68%</b></div>
    </div>
    <p style="margin-top:var(--s3)">You rate yourself right on 92% of recall cards and answer 68% of graded questions on the same objectives correctly. Try typing your answer before revealing.</p>
    <details class="astable"><summary>Show as table</summary><table class="tbl"><thead><tr><th>Measure</th><th class="r">Answers</th><th class="r">Right</th></tr></thead><tbody><tr><td>Recall cards, your own grade</td><td class="r">41</td><td class="r">92%</td></tr><tr><td>Graded questions, same objectives</td><td class="r">37</td><td class="r">68%</td></tr></tbody></table></details>
  </section>
  <aside class="in-margin side pg" aria-label="About this comparison"><div><span class="label">How this is counted</span>Shown once both counts reach 20 in 60 days, and only when the two differ by more than 15 points. Self-graded reviews count towards Retained, never towards Mastered.</div></aside>

  <section class="pg" aria-labelledby="w-h">
    <div class="block-head"><h2 id="w-h" class="h3">Weak objectives</h2><span class="meta">${FADING.length + 1} of at most 10</span></div>
    <ol class="weak">
      ${FADING.slice(0, 4).map((l, i) => `<li>${lg(stateOfLesson(S[l.id]), { fading: true })}<span><b>${md(l.objText[0]).replace(/\.$/, "")}</b><span class="caption" style="display:block">${md(l.title)} · ${["fading, and forgotten twice this month", "fading; last reviewed " + lastReviewedDays(l.id) + " days ago", "fading", "fading; a slow answer last time"][i]}</span></span><a class="btn" href="states-lesson.html">Repair · 5 min</a></li>`).join("")}
      <li>${lg("next")}<span><b>${md(L["tf.attention"].objText[0]).replace(/\.$/, "")}</b><span class="caption" style="display:block">Attention · a misconception matched at Q2 (the nearest key wins), not yet retained</span></span><a class="btn" href="lesson.html#q2">Repair · 5 min</a></li>
    </ol>
  </section>

  <section class="pg" aria-labelledby="a-h">
    <div class="block-head"><h2 id="a-h" class="h3">Your answers this week</h2><span class="meta">lesson questions · a record, not a grade</span></div>
    <div class="wk" style="margin-top:var(--s3)">${week.map(([t, cells]) => `<span>${t}</span><span class="wk__cells">${cells.map((k, i) => rm(k)).join("")}</span>`).join("")}</div>
    <p class="legend" style="margin-top:var(--s2)"><span>${rm("first")}first try</span><span>${rm("follow")}after a follow-up</span><span>${rm("shown")}shown</span><span>${rm("open")}open</span></p>
  </section>

  <section class="pg" aria-labelledby="s-h">
    <div class="block-head"><h2 id="s-h" class="h3">Surprises</h2><span class="meta">predictions that missed</span></div>
    <ul class="weak" style="margin-top:var(--s1)">
      <li>${rm("follow")}<span>Attention, Q2: you expected the nearest key, mat, to win; cat did, 0.28 to 0.20.</span><a class="arrow-link" href="lesson.html#q2">Q2</a></li>
      <li>${rm("shown")}<span>Attention, Q4: you asked to be shown the softmax of 2, 1, 0.</span><a class="arrow-link" href="lesson.html#q4">Q4</a></li>
    </ul>
  </section>

  <section class="pg" aria-labelledby="t-h">
    <div class="block-head"><h2 id="t-h" class="h3">Time</h2><span class="meta">active hours per week, last 12 weeks</span></div>
    <div class="hours" style="margin-top:var(--s3)" role="img" aria-label="Active hours per week: 6.5, 7, 5, 8, 6, 4, 7.5, 6, 6.5, 3, 7, 6">${[6.5, 7, 5, 8, 6, 4, 7.5, 6, 6.5, 3, 7, 6].map((h) => `<i style="height:${(h / 8) * 100}%"></i>`).join("")}</div>
    <div class="hours-l"><span>24 Sep</span><span>this week</span></div>
    <p class="caption" style="margin-top:var(--s1)">No target. A short week costs some recall, which the next reviews restore.</p>
  </section>

  <section class="pg span-wide" aria-labelledby="cov-h">
    <div class="block-head"><h2 id="cov-h" class="h3">Coverage</h2><span class="meta">spine lessons by state</span></div>
    <div class="tblwrap" style="margin-top:var(--s2)"><table class="tbl"><thead><tr><th>Track</th><th class="r">Learned</th><th class="r hide-sm">Retained</th><th class="r">Mastered</th><th class="r">Fading</th><th class="r">Spine</th></tr></thead><tbody>
    ${TRACKS.filter((t) => trackState(t.id).done).map((t) => { const ls = t.lessons.filter((l) => l.path === "spine"); const c = (s) => ls.filter((l) => S[l.id].state === s).length; return `<tr><td>${t.name}</td><td class="r">${c("learned")}</td><td class="r hide-sm">${c("retained")}</td><td class="r">${c("mastered")}</td><td class="r">${ls.filter((l) => S[l.id].fading).length}</td><td class="r">${ls.length}</td></tr>`; }).join("")}</tbody></table></div>
    ${legend()}
  </section>
</main>
${foot()}`;
  return page({ title: `Progress · ${NAME}`, body, css });
}

export function progressEmptyPage() {
  const body = `
${head({ current: "progress", due: 0 })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Progress</span></p><h1>Nothing to show yet</h1>
    <p class="lead" style="margin-top:var(--s3)">Progress counts answers, so it fills in after your first lesson: what you hold, what is fading, and how your own grades compare with graded questions.</p>
    <div class="actions" style="margin-top:var(--s4)"><a class="btn btn--pen" href="today-empty.html">Back to Today</a></div></header>
</main>
${foot()}`;
  return page({ title: `Progress · ${NAME}`, body });
}

export const PAGES = { progress: progressPage, "progress-empty": progressEmptyPage };
