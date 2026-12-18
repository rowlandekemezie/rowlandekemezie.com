// Boss exam: start, in progress, submit/locked/cooldown/abandoned, result (pass), result (fail with Repair tasks).
import { head, foot, page, icon, lg, NAME, md, esc, momentNote, tex } from "./lib.mjs";
import { L, T, S, K, EXAMS, fmtDate } from "./data.mjs";

const DL = T.dl.lessons.filter((l) => l.path === "spine");
const ML = T.ml.lessons.filter((l) => l.path === "spine");
// 17 track items: one per lesson, three lessons get a second. 7 from prerequisite tracks.
const groups = (() => {
  let n = 0;
  const g = DL.map((l, i) => ({ l, items: [++n].concat([1, 3, 8].includes(i) ? [++n] : []) }));
  const pre = { name: "From earlier tracks", items: Array.from({ length: K.EXAM_ITEMS - n }, () => ++n) };
  return { g, pre };
})();
const ESTMIN = 32, TIMER = Math.min(60, Math.round(1.25 * ESTMIN));

const examCss = `
.exam { display: grid; grid-template-columns: 16rem minmax(0, 40rem) 17rem; gap: var(--s6); max-width: 86rem; margin: 0 auto; padding: var(--s5) var(--gutter) var(--s7); }
.exam__nav { position: sticky; top: calc(var(--header-h) + var(--s3)); align-self: start; }
.exam__side { align-self: start; display: grid; gap: var(--s4); font-size: var(--fs-caption); color: var(--ink-2); }
.exam__item h1 { font-size: var(--fs-h3); margin-top: var(--s1); }
.calc { border: var(--hair) solid var(--rule-strong); border-radius: var(--r1); padding: var(--s2); background: var(--paper-raised); }
.calc output { display: block; font-family: var(--font-mono); font-size: 1rem; text-align: right; padding: var(--s1); border-bottom: var(--hair) solid var(--rule); margin-bottom: var(--s1); }
.calc__keys { display: grid; grid-template-columns: repeat(5, 1fr); gap: 3px; }
.calc__keys button { min-height: 2rem; border: var(--hair) solid var(--rule); background: var(--paper); border-radius: var(--r1); font-family: var(--font-mono); font-size: 0.8125rem; color: var(--ink); cursor: pointer; }
.result-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: var(--rule-heavy) solid var(--ink); margin-top: var(--s4); }
.result-grid > div { padding: var(--s2) var(--s3) var(--s2) 0; border-bottom: var(--hair) solid var(--rule); }
.result-grid b { display: block; font-size: var(--fs-h2); font-weight: 400; font-variant-numeric: lining-nums; }
.missed { list-style: none; padding: 0; margin: 0; }
.missed > li { padding: var(--s4) 0; border-top: var(--hair) solid var(--rule); }
.missed details { margin-top: var(--s2); }
.missed summary { cursor: pointer; display: inline-flex; min-height: var(--target-min); align-items: center; color: var(--ink-2); text-decoration: underline; text-decoration-color: var(--rule-strong); text-underline-offset: .2em; }
.repairs { list-style: none; padding: 0; margin: 0; }
.repairs li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--s2); padding: var(--s2) 0; border-bottom: var(--hair) solid var(--rule); align-items: center; font-size: var(--fs-small); }
@media (max-width: 1279px) { .exam { grid-template-columns: 14rem minmax(0, 1fr); } .exam__side { grid-column: 2; } }
@media (max-width: 1023px) { .exam { grid-template-columns: minmax(0, 1fr); } .exam__nav { position: static; order: 2; } .exam__side { grid-column: 1; order: 3; } .result-grid { grid-template-columns: minmax(0, 1fr); } }
`;

const short = (t) => { const s = t.split(/[:,]/)[0]; if (s.length <= 30) return s; const w = s.split(" "); let o = ""; for (const x of w) { if ((o + " " + x).trim().length > 28) break; o = (o + " " + x).trim(); } return o + "…"; };
const navigator = (cur = 9, done = new Set(), flags = new Set()) => `<nav class="navi" aria-label="Questions by lesson">
  ${groups.g.map(({ l, items }) => `<div class="navi__grp"><span class="label">${md(short(l.title))}</span><div class="navi__items">${items.map((n) => `<a href="#"${n === cur ? ' aria-current="step"' : ""}${done.has(n) ? " data-done" : ""}${flags.has(n) ? " data-flag" : ""} aria-label="Question ${n}${done.has(n) ? ", answered" : ""}${flags.has(n) ? ", flagged" : ""}">${n}</a>`).join("")}</div></div>`).join("")}
  <div class="navi__grp"><span class="label">${groups.pre.name}</span><div class="navi__items">${groups.pre.items.map((n) => `<a href="#"${done.has(n) ? " data-done" : ""}${flags.has(n) ? " data-flag" : ""} aria-label="Question ${n}${done.has(n) ? ", answered" : ""}">${n}</a>`).join("")}</div></div>
</nav>`;

const examHead = (right) => head({ focus: true, crumbs: [{ t: `${T.dl.name} exam` }], right });

export function examStartPage() {
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: T.dl.name, href: "track.html" }, { t: "Exam" }] })}
<main class="book" id="main">
  <header class="span-lead page-top">${momentNote("State shown: Monday 14 December, 10:02, before the Neural networks exam.")}<p class="kicker"><span class="label">${T.dl.name} · exam</span></p>
    <h1>${K.EXAM_ITEMS} questions, about 40 minutes</h1>
    <p class="lead" style="margin-top:var(--s3)">The timer pauses when you leave. The exam measures you, not the clock.</p></header>
  <div style="margin-top:var(--s5)">
    <dl class="facts">
      <dt>Questions</dt><dd>${K.EXAM_ITEMS}: 17 from this track, at least one per lesson; 7 from the tracks it builds on</dd>
      <dt>Time</dt><dd>${TIMER} minutes of active time<small>1.25 × the estimated ${ESTMIN} minutes; paused while this tab is hidden</small></dd>
      <dt>During</dt><dd>No Show me, no tutor, no marking. Flag a question and come back to it.</dd>
      <dt>To pass</dt><dd>80% overall, 80% on this track’s questions, and at least 50% on every lesson</dd>
      <dt>If you do not pass</dt><dd>A Repair task for each objective under 50%; a new exam after 48 hours</dd>
      <dt>Unfinished</dt><dd>An exam not submitted within 24 hours is set aside: no pass, no wait</dd>
    </dl>
    <p style="margin-top:var(--s3)">Exam answers count as evidence for mastery. They change no card’s review schedule.</p>
    <div class="actions" style="margin-top:var(--s5)"><a class="btn btn--pen btn--lg" href="exam.html">Start the exam<span class="k">↵</span></a><a class="btn btn--lg" href="track.html">Not now</a></div>
  </div>
  <aside class="in-margin side" style="margin-top:var(--s6)"><div><span class="label">Bring</span>Paper, or use the working pad and calculator beside each question. Nothing you type in the pad is marked.</div></aside>
</main>
${foot()}`;
  return page({ title: `Exam: ${T.dl.name} · ${NAME}`, body });
}

export function examPage() {
  const done = new Set([1, 2, 3, 4, 5, 7, 8, 9, 10, 18, 19]), flags = new Set([3]);
  const body = `
${examHead(`<span class="timer" role="timer" aria-label="Active time used">13:40</span><span class="faint small hide-sm">of ${TIMER}:00 · paused when hidden</span><a class="btn" href="states-exam.html#submit">Submit</a>`)}
<main class="exam" id="main">
  ${navigator(6, done, flags)}
  <section class="exam__item" aria-labelledby="item-h">
    ${momentNote("State shown: Monday 14 December, 10:16, question 6 of 24.")}
    <p class="kicker"><span class="label">Question 6 of ${K.EXAM_ITEMS}</span><span class="tag">numeric</span><span class="faint small">${md(L["dl.init"].title.split(":")[0])}</span></p>
    <h1 id="item-h">A layer has 512 inputs, each with variance 1, and ReLU activations. What standard deviation does He initialisation give the weights?</h1>
    <div class="field" style="margin-top:var(--s4)"><label for="ans">Your answer, to three decimal places</label><input class="input input--mono" id="ans" inputmode="decimal" value="0.062" style="max-width:12rem"></div>
    <div class="actions" style="margin-top:var(--s4)"><a class="btn" href="#">${icon("back")}Question 5<span class="k">K</span></a><a class="btn btn--pen" href="#">Question 7<span class="k">J</span></a><button class="btn btn--quiet" type="button" aria-pressed="false">${icon("flag")}Flag</button></div>
    <div class="field" style="margin-top:var(--s5)"><label for="pad">Working pad, not marked</label><textarea class="pad" id="pad">Var(w) = 2 / fan_in = 2 / 512
sd = sqrt(2/512) = sqrt(0.00390625)</textarea></div>
  </section>
  <aside class="exam__side" aria-label="Exam rules and tools">
    <div class="banner">${icon("info")}<p>No Show me, no tutor and no marking until you finish. That is what lets a pass mean something.</p></div>
    <div class="calc" aria-label="Calculator"><output>0.0625</output><div class="calc__keys">${["7", "8", "9", "÷", "√", "4", "5", "6", "×", "x²", "1", "2", "3", "−", "ln", "0", ".", "=", "+", "C"].map((k) => `<button type="button">${k}</button>`).join("")}</div></div>
    <p>11 of ${K.EXAM_ITEMS} answered · 1 flagged</p>
  </aside>
</main>`;
  return page({ title: `Exam, question 6 · ${NAME}`, body, css: examCss });
}

export function examStatesPage() {
  const tfLeft = T.tf.lessons.filter((l) => l.path === "spine" && !["learned", "retained", "mastered"].includes(S[l.id].state));
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: "Exam states" }] })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">States</span></p><h1>Exam: submit, not yet, wait, set aside</h1></header>
  <div class="span-lead" style="margin-top:var(--s6);display:grid;gap:var(--s6)">
    <section id="submit" aria-labelledby="x1"><h2 id="x1" class="h3">Submit, with flagged and blank questions</h2>
      <div class="dialog" role="dialog" aria-modal="false" aria-labelledby="sub-h" style="margin-top:var(--s2)">
        <div class="dialog__head"><h3 id="sub-h" class="h3">Submit the exam?</h3></div>
        <p>22 of ${K.EXAM_ITEMS} answered. Question 3 is flagged; questions 21 and 23 are blank and will score 0. Active time 31:05 of ${TIMER}:00.</p>
        <div class="actions" style="margin-top:var(--s3)"><a class="btn" href="exam.html">Go to question 3</a><a class="btn" href="exam.html">Go to question 21</a><a class="btn btn--pen" href="exam-result.html">Submit</a></div>
        <p class="caption" style="margin-top:var(--s2)">After you submit, nothing can be changed.</p></div></section>
    <section aria-labelledby="x2"><h2 id="x2" class="h3">Not yet: lessons left to learn</h2>
      <div class="banner" style="margin-top:var(--s2)">${icon("lock")}<div><p><b>${T.tf.name} exam.</b> Learn ${tfLeft.length} more lessons to take this exam: ${tfLeft.map((l) => md(l.title)).join("; ")}.</p><p class="caption" style="margin-top:var(--s1)">Exams are the only thing that waits for you. Every lesson stays open.</p><div class="actions"><a class="btn btn--pen" href="lesson-start.html">Next: Attention</a><a class="btn" href="prove.html">Prove the lessons you know</a></div></div></div></section>
    <section aria-labelledby="x3"><h2 id="x3" class="h3">The 48-hour wait after a fail</h2>
      ${momentNote("State shown: Tuesday 20 October, 08:40, the day after a failed Learning from data exam.")}
      <div class="banner">${icon("clock")}<div><p><b>${T.ml.name} exam.</b> You can take it again from Wednesday 21 October, 15:40, in 31 hours. The wait puts a night’s sleep and a round of reviews between attempts, so the next exam measures what you kept.</p><div class="actions"><a class="btn btn--pen" href="exam-fail.html#repairs">Do the 3 Repair tasks (about 15 min)</a></div></div></div></section>
    <section aria-labelledby="x4"><h2 id="x4" class="h3">Set aside after 24 hours</h2>
      <div class="banner">${icon("info")}<div><p><b>${T.dl.name} exam, started Sunday 13 December at 10:02.</b> It was not submitted within 24 hours, so it is set aside: no pass, no fail, no wait. The 9 answers you gave still count as evidence.</p><div class="actions"><a class="btn btn--pen" href="exam-start.html">Start a new exam</a></div></div></div></section>
  </div>
</main>
${foot()}`;
  return page({ title: `Exam states · ${NAME}`, body });
}

const missedItem = (n, lesson, q, yours, right, why) => `<li><p class="kicker"><span class="label">Question ${n}</span><span class="faint small">${md(L[lesson].title.split(/[:,]/)[0])}</span></p>
  <p style="margin-top:var(--s1)">${q}</p><p class="small" style="margin-top:var(--s1)"><span class="faint">You answered</span> <span class="pen">${yours}</span></p>
  <details><summary>Try it again, then show the answer</summary><p class="small" style="margin-top:var(--s1)"><b>${right}</b> ${why}</p></details></li>`;

export function examResultPage() {
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: T.dl.name, href: "track.html" }, { t: "Exam result" }] })}
<main class="book" id="main">
  <header class="span-lead page-top">${momentNote("State shown: Monday 14 December, 10:41, after submitting.")}<p class="kicker"><span class="label">${T.dl.name} · exam result</span></p>
    <h1>Passed</h1>
    <p class="lead" style="margin-top:var(--s3)">${T.dl.name} is passed. 21.5 of 24 points; every lesson at 50% or more.</p>
    <div class="result-grid"><div><span class="label">Exam score</span><b>0.90</b><span class="caption">pass needs 0.80</span></div><div><span class="label">Track questions</span><b>0.88</b><span class="caption">15.0 of 17; pass needs 0.80</span></div><div><span class="label">Lowest lesson</span><b>0.50</b><span class="caption">${md(L["dl.normalization"].title.split(/[:,]/)[0])}; floor 0.50</span></div></div>
    <p class="caption" style="margin-top:var(--s2)">Active time 34 min 12 s. These answers count as evidence for mastery; no card’s review schedule changed.</p></header>
  <section style="margin-top:var(--s6)" aria-labelledby="m-h">
    <div class="block-head"><h2 id="m-h" class="h3">Three questions to try again</h2><span class="meta">answers one click away</span></div>
    <ol class="missed">
      ${missedItem(11, "dl.normalization", "LayerNorm over a vector [2, 4, 6] with no learned scale or shift. What is the first output, to two decimals?", "−1.00", "−1.22.", "Mean 4, variance 8/3, standard deviation 1.63: (2 − 4)/1.63. You divided by the range’s half, 2. <span class=\"miscon\">Misconception: normalising by the spread, not the standard deviation.</span>")}
      ${missedItem(14, "dl.normalization", "Why does BatchNorm behave differently at evaluation time?", "It turns itself off", "It uses running averages of the mean and variance from training.", "Batch statistics at evaluation would make a prediction depend on the other examples in its batch.")}
      ${missedItem(22, "ml.regularization", "Ridge with λ = 0 on two identical columns: what goes wrong with the closed form?", "The weights become 0", "XᵀX is singular, so the inverse does not exist.", "Any λ > 0 makes XᵀX + λI invertible, which is the point of the penalty here.")}
    </ol>
  </section>
  <aside class="in-margin side" style="margin-top:var(--s6)"><div><span class="label">Per lesson</span><table class="tbl"><tbody>${DL.slice(0, 14).map((l, i) => `<tr><td>${md(l.title.split(/[:,]/)[0])}</td><td class="r">${[1, 1, 1, 1, 0.9, 1, 0.5, 1, 1, 1, 0.8, 1, 1, 1][i].toFixed(2)}</td></tr>`).join("")}</tbody></table></div></aside>
</main>
${foot()}`;
  return page({ title: `Exam passed · ${NAME}`, body, css: examCss, live: "Exam submitted. Passed." });
}

export function examFailPage() {
  const reps = [["ml.regularization", 0], ["ml.validation", 1], ["ml.evaluation", 1]];
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: T.ml.name, href: "track.html" }, { t: "Exam result" }] })}
<main class="book" id="main">
  <header class="span-lead page-top">${momentNote("State shown: Monday 19 October, 15:40, after the first Learning from data exam.")}<p class="kicker"><span class="label">${T.ml.name} · exam result</span></p>
    <h1>Not passed this time</h1>
    <p class="lead" style="margin-top:var(--s3)">The exam score reached 0.80; the track questions did not, and one lesson is under 0.50. Three objectives scored under 0.50, so each has a Repair task. You can take a new exam from Wednesday 21 October, 15:40.</p>
    <div class="result-grid"><div><span class="label">Exam score</span><b>0.80</b><span class="caption">pass needs 0.80</span></div><div><span class="label">Track questions</span><b>0.74</b><span class="caption">12.5 of 17; pass needs 0.80</span></div><div><span class="label">Lowest lesson</span><b>0.33</b><span class="caption">${md(L["ml.regularization"].title)}; floor 0.50</span></div></div>
    <p class="caption" style="margin-top:var(--s2)">The new exam has new questions, and at least half of its track questions target the objectives below. Nothing on the map goes backwards: every lesson keeps its level.</p></header>
  <section id="repairs" style="margin-top:var(--s6)" aria-labelledby="r-h">
    <div class="block-head"><h2 id="r-h" class="h3">Repair tasks</h2><span class="meta">about 5 min each · on Today until done</span></div>
    <ul class="repairs">${reps.map(([id, o]) => `<li><span><b>${md(L[id].objText[o]).replace(/\.$/, "")}</b><span class="caption" style="display:block">${md(L[id].title)} · reread its section, answer its question again, then two items</span></span><a class="btn" href="states-lesson.html">Repair</a></li>`).join("")}</ul>
  </section>
  <section style="margin-top:var(--s6)" aria-labelledby="m2-h">
    <div class="block-head"><h2 id="m2-h" class="h3">Questions to try again</h2><span class="meta">7 of 24</span></div>
    <ol class="missed">
      ${missedItem(5, "ml.regularization", "Write the gradient of the loss with an L2 penalty λ‖w‖² added.", "∇L + λw", "∇L + 2λw.", "The square brings down a 2. <span class=\"miscon\">Misconception: dropping the factor from the derivative of a square.</span>")}
      ${missedItem(9, "ml.validation", "Patients contribute several scans each. Which split keeps the validation score honest?", "Random split of scans", "Split by patient.", "Scans of one patient look alike; a random split puts the same patient on both sides.")}
    </ol>
    <p class="caption" style="margin-top:var(--s2)">Five more below on the full result. Exam answers do not change any card’s review schedule.</p>
  </section>
</main>
${foot()}`;
  return page({ title: `Exam not passed · ${NAME}`, body, css: examCss, live: "Exam submitted. Not passed. Three Repair tasks added." });
}

export const PAGES = { "exam-start": examStartPage, exam: examPage, "states-exam": examStatesPage, "exam-result": examResultPage, "exam-fail": examFailPage };
