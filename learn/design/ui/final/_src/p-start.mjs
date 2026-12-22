// Landing, Where to start (probe and result), Prove a track (block in progress and result).
import { head, foot, page, icon, lg, legend, NAME, md, esc, momentNote, tex, glyph } from "./lib.mjs";
import { TRACKS, T, L, S, totals, K, SETTINGS, SPINE } from "./data.mjs";

const landingCss = `
.hero { padding-top: var(--s8); }
.hero h1 { font-size: var(--fs-display); line-height: 1.02; letter-spacing: var(--track-display); max-width: 14ch; }
.hero .lead { margin-top: var(--s4); max-width: 36em; }
.sample { margin-top: var(--s5); }
.lsec { margin-top: var(--s8); }
.lsec h2 { margin-bottom: var(--s3); }
.facts--land { max-width: 40rem; }
`;

export function landingPage() {
  const tr = TRACKS.filter((t) => t.phase > 0);
  const body = `
${head({ due: 0 })}
<main class="book" id="main">
  <header class="span-lead hero">
    <p class="kicker"><span class="label">${NAME} · a free, open-source school for AI</span></p>
    <h1>Derive it, then read on.</h1>
    <p class="lead">A course in ${totals.lessons} lessons, from the first vector to the engineering and research behind current language models. Every lesson opens with a question you answer before anything is explained. Nothing to pay, no account.</p>
    <div class="actions" style="margin-top:var(--s5)"><a class="btn btn--pen btn--lg" href="today-empty.html">Start the first lesson</a><a class="btn btn--lg" href="start.html">Where to start · 10 min</a></div>
  </header>
  <aside class="in-margin side" style="padding-top:var(--s8)"><div><span class="label">The course in numbers</span>
    <dl class="facts facts--land">
      <dt>Lessons</dt><dd>${totals.lessons} in ${totals.tracks} tracks</dd>
      <dt>The spine</dt><dd>${totals.spine} lessons<small>about ${totals.hoursSpine} hours with builds</small></dd>
      <dt>Further</dt><dd>${totals.elite} elite, ${totals.elective} elective</dd>
      <dt>Labs</dt><dd>${totals.labs} lessons have one</dd>
      <dt>Review</dt><dd>up to ${SETTINGS.budget} min a day</dd>
      <dt>Exams</dt><dd>one per main track<small>${K.EXAM_ITEMS} questions, about 40 min</small></dd>
      <dt>Capstones</dt><dd>${totals.capstones}, one per phase<small>and one each for security and inference</small></dd>
    </dl></div></aside>

  <section class="span-lead lsec" aria-labelledby="l1">
    <h2 id="l1">A lesson starts with a question</h2>
    <p class="muted" style="max-width:var(--measure)">This is the first question of “${md(L["tf.attention"].title)}”. Pick an answer and commit. A wrong answer gets a follow-up question, then the first question again. The lab arrives by the second question: you predict what it will show, then use it.</p>
    <section class="qa sample" aria-label="Sample question">
      <fieldset class="qa__turn"><legend class="qa__q"><span class="qa__mark">Q1</span>“The trophy did not fit in the suitcase because it was too big.” A recurrent network has carried the sentence in one vector of 512 numbers, overwritten a little at every word. <span class="qa__ask">When it reaches “it”, which word does that vector hold more precisely, “trophy” or “suitcase”?</span></legend>
        <div class="opts opts--row">${[["a", "trophy"], ["b", "suitcase"], ["c", "Both equally: the vector holds the whole sentence"]].map(([l, t]) => `<label class="opt"><input type="radio" name="sample" value="${l}"><span class="opt__l">${l}</span><span>${t}</span></label>`).join("")}</div></fieldset>
      <div class="qa__commit"><a class="btn btn--pen" href="lesson-start.html">Commit and continue in the lesson</a></div>
    </section>
  </section>

  <section class="span-lead lsec" aria-labelledby="l2">
    <h2 id="l2">Progress counts answers, not visits</h2>
    <div style="max-width:var(--measure)" class="prose">
      <p>A lesson is <b>learned</b> when every objective in it has a right first answer in practice. It is <b>retained</b> when you answer it right again at least ${K.RETAIN_GAP} days later, and <b>mastered</b> when you answer a graded question on it, with no hints, at least a week after learning it. Self-grading alone never makes a lesson mastered.</p>
      <p>The map fills in as those answers arrive and shows a dashed ring when predicted recall falls under 70%. A review brings it back. There are no points, streaks or badges, and nothing is sent to anyone.</p>
      ${legend()}
    </div>
  </section>

  <section class="span-lead lsec" aria-labelledby="l3">
    <h2 id="l3">What a day looks like</h2>
    <div style="max-width:var(--measure)" class="prose">
      <p>Today shows your reviews first, up to ${SETTINGS.budget} minutes, then one lesson. Reviews are cards from lessons you have learned, timed for when you are about to forget them. Every ${7} learning days there is a mixed set of graded questions across your tracks; at the end of a track, an exam; at the end of a phase, a capstone project scored on a rubric.</p>
      <p>The tutor is optional and off by default. It runs on your own API key or a model on your own computer, asks before it tells, and is absent from exams.</p>
    </div>
  </section>

  <section class="span-lead lsec" aria-labelledby="l4">
    <h2 id="l4">Your work stays with you</h2>
    <div style="max-width:var(--measure)" class="prose">
      <p>Your progress lives in this browser. Export it to a file at any time, or turn on sync: twelve words you keep encrypt it before it leaves the browser, so the server holds only data it cannot read. Code is MIT-licensed and lessons are CC BY-SA 4.0. Every lesson is a Markdown file in the public repository; a mistake is fixed with a pull request.</p>
    </div>
    <div class="actions" style="margin-top:var(--s4)"><a class="btn btn--pen btn--lg" href="today-empty.html">Start the first lesson</a><a class="btn btn--lg" href="map.html">See the whole map</a></div>
  </section>
</main>
${foot({ status: false })}`;
  return page({ title: `${NAME}: a free, open-source school for AI`, body, css: landingCss });
}

const PROBE = ["math", "code", "ml", "dl", "tf"];
export function startPage() {
  const body = `
${head({ focus: true, crumbs: [{ t: "Where to start" }], right: `<span class="small faint hide-sm">Question 4 of 10</span><a class="btn btn--quiet" href="landing.html">Stop</a>` })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Where to start · about 10 minutes</span></p>
    <h1 class="h2">Two questions from each of five tracks</h1>
    <p class="lead" style="margin-top:var(--s2)">No hints and no marks until the end. This places you nowhere: it suggests which tracks to prove, and you decide.</p></header>
  <section style="margin-top:var(--s5)" aria-labelledby="pq">
    <p class="kicker"><span class="label">Question 4 of 10 · ${T.code.name}</span></p>
    <fieldset class="qa__turn" style="margin-top:var(--s2)"><legend class="qa__q" id="pq">An array <code>a</code> has shape (32, 1, 8) and <code>b</code> has shape (4, 1). <span class="qa__ask">What is the shape of <code>a + b</code>?</span></legend>
      <div class="opts">${[["a", "(32, 4, 8)"], ["b", "(32, 1, 8)"], ["c", "It raises an error"], ["d", "(32, 4, 1)"]].map(([l, t], i) => `<label class="opt"><input type="radio" name="p4" value="${l}"${i === 0 ? " checked" : ""}><span class="opt__l">${l}</span><span class="mono">${t}</span></label>`).join("")}</div></fieldset>
    <div class="qa__commit qa__commit--sticky"><button class="btn btn--pen" type="button">Next question<span class="k">↵</span></button><button class="btn btn--quiet" type="button">I don’t know</button></div>
  </section>
  <aside class="in-margin side page-top" aria-label="Probe progress"><div><span class="label">The ten questions</span>
    <ol class="lessons" style="list-style:none;padding:0">${PROBE.map((id, i) => `<li style="display:flex;justify-content:space-between;font-size:var(--fs-caption);padding:.3em 0;border-bottom:var(--hair) solid var(--rule)"><span>${T[id].name}</span><span class="faint">${i < 1 ? "2 answered" : i === 1 ? "1 of 2" : "next"}</span></li>`).join("")}</ol></div></aside>
</main>`;
  return page({ title: `Where to start · ${NAME}`, body });
}

export function startResultPage() {
  const res = { math: 2, code: 2, ml: 1, dl: 0, tf: 0 };
  const body = `
${head({ due: 0, crumbs: [{ t: "Where to start" }] })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">Where to start · result</span></p>
    <h1>Prove Math and Code; learn the rest</h1>
    <p class="lead" style="margin-top:var(--s3)">Two right answers in a track suggest proving it: a short test per lesson instead of reading. Nothing is placed yet, and your answers count as evidence either way.</p></header>
  <section style="margin-top:var(--s5)">
    <table class="tbl"><thead><tr><th>Track</th><th class="r">Right</th><th>Suggestion</th><th class="r hide-sm">Proving takes</th></tr></thead><tbody>
    ${PROBE.map((id) => { const n = T[id].lessons.filter((l) => l.path === "spine").length; return `<tr><td>${T[id].name}</td><td class="r">${res[id]} of 2</td><td>${res[id] === 2 ? `<a href="prove.html">Prove this track</a>` : "Learn it"}</td><td class="r hide-sm">${res[id] === 2 ? `about ${Math.round(n * 2.5)} min` : "–"}</td></tr>`; }).join("")}</tbody></table>
    <div class="actions" style="margin-top:var(--s5)"><a class="btn btn--pen btn--lg" href="prove.html">Prove ${T.math.name} (about ${Math.round(T.math.lessons.filter((l) => l.path === "spine").length * 2.5)} min)</a><a class="btn btn--lg" href="today-empty.html">Start from the first lesson instead</a></div>
  </section>
  <aside class="in-margin side page-top"><div><span class="label">How proving works</span>One block of at least three questions per lesson, no hints, no feedback until the end. Pass a block and the lesson is <b>Proved</b>: learned, with its cards added to review at up to ${SETTINGS.placedPerDay} a day. Fail one and you learn that lesson, or retest it after 24 hours.</div></aside>
</main>
${foot()}`;
  return page({ title: `Where to start: result · ${NAME}`, body });
}

// Prove a track (Transformers), as the learner did on Monday 14 December.
const tf = T.tf.lessons.filter((l) => l.path === "spine");
const proveOutcome = (() => {
  const out = {}, bad = new Set();
  tf.forEach((l, i) => {
    if (l.prereq.some((p) => bad.has(p))) { out[l.id] = "not tested"; bad.add(l.id); return; }
    if (i === 0) out[l.id] = "passed";
    else if (i === 1) { out[l.id] = "failed"; bad.add(l.id); }
    else out[l.id] = "stopped";
  });
  return out;
})();

export function provePage() {
  const cur = tf[1];
  const body = `
${head({ focus: true, crumbs: [{ t: `Prove ${T.tf.name}` }], right: `<span class="small faint hide-sm">Block 2 · question 2 of 3</span><a class="btn btn--quiet" href="prove-result.html">Stop after this block</a>` })}
<main class="book" id="main">
  <header class="span-lead page-top">${momentNote("State shown: Monday 14 December, 10:52. Block 1 is done; its result stays hidden until the end.")}
    <p class="kicker"><span class="label">Prove ${T.tf.name} · block 2 of ${tf.length}</span></p>
    <h1 class="h2">${md(cur.title)}</h1>
    <p class="lead" style="margin-top:var(--s2)">No hints and no feedback until you stop or finish. You can stop at the end of any block.</p></header>
  <section style="margin-top:var(--s5)">
    <p class="kicker"><span class="label">Question 2 of 3</span><span class="tag">numeric</span></p>
    <div class="field" style="margin-top:var(--s2)"><label for="pv" class="qa__q" style="color:var(--ink);font-size:var(--fs-body)">A vocabulary of 32,000 tokens and an embedding width of 512. How many parameters does the embedding table hold?</label>
      <input class="input input--mono" id="pv" inputmode="numeric" value="16384000" style="max-width:14rem"></div>
    <div class="actions qa__commit--sticky" style="margin-top:var(--s4)"><button class="btn btn--pen" type="button">Next question<span class="k">↵</span></button><button class="btn btn--quiet" type="button">I don’t know</button></div>
  </section>
  <aside class="in-margin side page-top" aria-label="Blocks"><div><span class="label">Blocks</span>
    <ol class="lessons">${tf.slice(0, 4).map((l, i) => `<li>${lg(i === 0 ? "learned" : "unseen", { label: false })}<span class="small">${md(l.title.split(/[:;]/)[0])}</span><span class="min">${i === 0 ? "done" : i === 1 ? "now" : ""}</span></li>`).join("")}</ol>
    <p style="margin-top:var(--s2)">A block passes when every objective has a right answer and the mean is at least 0.8. Two failed blocks in a row end the test.</p></div></aside>
</main>`;
  return page({ title: `Prove ${T.tf.name} · ${NAME}`, body });
}

export function proveResultPage() {
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: T.tf.name, href: "track.html" }, { t: "Prove: result" }] })}
<main class="book" id="main">
  <header class="span-lead page-top">${momentNote("State shown: Monday 14 December, 11:03.")}<p class="kicker"><span class="label">Prove ${T.tf.name} · result</span></p>
    <h1>One lesson proved</h1>
    <p class="lead" style="margin-top:var(--s3)">“${md(tf[0].title)}” is proved: learned, without reading it. “${md(tf[1].title)}” did not pass, so the lessons that build on it were not tested. You stopped there.</p></header>
  <section style="margin-top:var(--s5)">
    <table class="tbl"><thead><tr><th>Lesson</th><th>Result</th><th class="r hide-sm">Questions right</th></tr></thead><tbody>
    ${tf.map((l, i) => { const o = proveOutcome[l.id]; return `<tr><td>${lg(o === "passed" ? "proved" : "unseen", { label: false })} ${md(l.title)}</td><td>${o === "passed" ? "Proved" : o === "failed" ? "Not passed: learn it, or retest from Tuesday 11:03" : o === "not tested" ? "Not tested: builds on a lesson that did not pass" : "Not tested: you stopped"}</td><td class="r hide-sm">${o === "passed" ? "3 of 3" : o === "failed" ? "2 of 3" : "–"}</td></tr>`; }).join("")}</tbody></table>
    <p class="caption" style="margin-top:var(--s2)">The right answer in the failed block still counts as practice for its objective. The proved lesson’s 5 cards join review today, inside the ${SETTINGS.placedPerDay}-a-day limit for placed cards. It becomes retained and mastered by the same 3- and 7-day rules as any lesson.</p>
    <div class="actions" style="margin-top:var(--s4)"><a class="btn btn--pen" href="lesson-start.html">Learn “${md(tf[1].title.split(/[:;]/)[0])}”</a><a class="btn" href="map.html">See it on the map</a></div>
  </section>
  <aside class="in-margin side page-top"><div>${legend(["proved", "learned"], false)}<p style="margin-top:var(--s1)">Proved lessons are drawn hatched on the map until a review three days later makes them retained.</p></div></aside>
</main>
${foot()}`;
  return page({ title: `Prove: result · ${NAME}`, body });
}

export const PAGES = { landing: landingPage, start: startPage, "start-result": startResultPage, prove: provePage, "prove-result": proveResultPage };
