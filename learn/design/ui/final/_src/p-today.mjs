// Today (home), first-run empty Today, Today after a long absence.
import { head, foot, page, icon, lg, legend, NAME, stateOfLesson, esc, md, momentNote } from "./lib.mjs";
import { L, T, S, CURRENT, QUEUE, queueMix, WEEK, REVIEW_MIN, FADING, lastReviewedDays, word, TODAY, trackState, SPINE, MASTERED, fmtDate, NOW } from "./data.mjs";
import { weekBars } from "./figs.mjs";

const LES = L[CURRENT], TR = T[LES.track];
export const todayCss = `
.today__head { grid-row: 1; padding-top: var(--s7); }
.today__head h1 { margin-top: var(--s2); }
.today__head .lead { margin-top: var(--s3); }
.today__side { grid-row: 1 / span 3; padding-top: calc(var(--s7) + 0.3rem); align-self: start; font-size: var(--fs-small); display: grid; gap: var(--s5); }
.today__side .label { display: block; margin-bottom: var(--s1); }
.today__side .toc li { font-size: var(--fs-caption); }
.big { font-size: var(--fs-h2); line-height: 1.1; font-variant-numeric: lining-nums; }
.big small { font-size: var(--fs-small); color: var(--ink-3); }
.bar1 { height: 4px; background: var(--paper-sunk); margin-top: var(--s1); position: relative; box-shadow: inset 0 0 0 1px var(--rule); }
.bar1 i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--pen); }
.plan { list-style: none; padding: 0; margin: var(--s6) 0 0; counter-reset: p; }
.plan > li { counter-increment: p; position: relative; padding: var(--s4) 0 var(--s5); border-top: var(--hair) solid var(--rule); }
.plan > li:first-child { border-top: var(--rule-heavy) solid var(--ink); }
.plan > li::before { content: counter(p); position: absolute; right: calc(100% + var(--rail-gap) * 0.55); top: var(--s4); font-size: var(--fs-h2); line-height: 1.15; color: var(--ink-3); font-weight: 300; font-variant-numeric: lining-nums; }
.plan h2 { font-size: var(--fs-h2); }
.plan .meta-row { margin-top: var(--s1); }
.plan .detail { margin-top: var(--s3); font-size: var(--fs-small); color: var(--ink-2); line-height: 1.55; }
.plan .actions { margin-top: var(--s4); }
.opening { margin-top: var(--s3); padding-left: var(--s3); border-left: var(--hair) solid var(--rule-strong); font-size: var(--fs-small); }
.opening .label { display: block; }
.fadelist { list-style: none; padding: 0; margin: 0; font-size: var(--fs-caption); }
.fadelist li { display: grid; grid-template-columns: 1.3rem 1fr; gap: 0.3em; padding: 0.3em 0; border-bottom: var(--hair) solid var(--rule); line-height: 1.35; }
.fadelist li .lg { margin-top: 0.15em; }
.fadelist .road { color: var(--pen); }
.weekbars { width: 100%; max-width: 300px; height: auto; }
@media (max-width: 1023px) {
  .today__head { padding-top: var(--s5); }
  .today__side { grid-row: auto; padding-top: var(--s5); order: 3; }
  .plan > li::before { position: static; display: block; font-size: var(--fs-h3); }
}`;

const fadeList = () => `<ol class="fadelist">${FADING.map((l) => { const road = LES.prereq.includes(l.id); return `<li>${lg(stateOfLesson(S[l.id]), { fading: true })}<span><a href="track.html" class="xref">${md(l.title)}</a> <span class="faint">· ${T[l.track].short} · last reviewed ${lastReviewedDays(l.id)} days ago</span>${road ? ` <span class="road">· on the road to Attention</span>` : ""}</span></li>`; }).join("")}</ol>`;

export function todayPage() {
  const n = QUEUE.length, lm = LES.read + LES.practice, road = FADING.filter((l) => LES.prereq.includes(l.id)).length;
  const tfDone = trackState("tf");
  const body = `
${head({ current: "today", due: n })}
<main class="book" id="main">
  <header class="today__head">
    <p class="kicker"><span class="label">Today · ${TODAY}</span></p>
    <h1>${word(n, true)} reviews, then Attention</h1>
    <p class="lead">About ${REVIEW_MIN + lm} minutes. When both are done, so are you for today.</p>
    <p style="margin-top:var(--s3)">The reviews come first: ${word(FADING.length)} lessons you know are fading, and ${word(road)} of them sit on the road to Attention.</p>
  </header>
  <aside class="in-margin today__side" aria-label="Where you are">
    <div><span class="label">Where you are</span><div class="big">${MASTERED} <small>of ${SPINE.length} spine lessons mastered</small></div><div class="bar1" aria-hidden="true"><i style="width:${((MASTERED / SPINE.length) * 100).toFixed(1)}%"></i></div>
      <p class="caption" style="margin-top:var(--s1)">${TR.name}: ${tfDone.done} of ${tfDone.of} learned. Phase ${TR.phase} of 9.</p></div>
    <div><span class="label">The next seven days</span>${weekBars()}
      <p class="caption">Cards per day. A new lesson adds about 5. Sunday is light: a good day for the build, attention.py (about ${Math.round(LES.build / 60)} h).</p>
      <details class="astable"><summary>Show as table</summary><table class="tbl"><thead><tr><th>Day</th><th class="r">Cards</th></tr></thead><tbody>${WEEK.map(([d, c], i) => `<tr><td>${i ? d : "Today"}</td><td class="r">${c}</td></tr>`).join("")}</tbody></table></details></div>
    <div><span class="label">Fading</span>${fadeList()}<p class="caption" style="margin-top:var(--s1)">Fading means predicted recall under 70%. The level you reached stays; a review brings recall back.</p></div>
    <div>${legend(["learned", "retained", "mastered"], true)}</div>
  </aside>
  <div class="today__main">
    <ol class="plan">
      <li>
        <h2>Review</h2>
        <div class="meta-row"><span><b class="num">${n}</b> cards</span><span>about ${REVIEW_MIN} min</span><span>Attention’s two fading prerequisites first</span></div>
        <p class="detail">Interleaved: ${queueMix.map(([t, c]) => `${c} from ${t.short}`).join(", ").replace(/, ([^,]+)$/, " and $1")}.</p>
        <div class="actions"><a class="btn btn--pen btn--lg" href="review.html">Start review (${n} cards, about ${REVIEW_MIN} min)<span class="k">R</span></a></div>
      </li>
      <li>
        <h2>${md(LES.title)}</h2>
        <div class="meta-row"><span>${icon("clock")} ${LES.read} min reading, ${LES.practice} practice</span><span>6 questions</span><span>1 lab, at Q2</span></div>
        <div class="opening"><span class="label">It opens with</span>${md(LES.q1)}</div>
        <p class="detail">The lesson saves at every answer: you can stop after the reading and practise tomorrow.</p>
        <div class="actions"><a class="btn btn--lg" href="lesson-start.html">Start the lesson<span class="k">L</span></a><a class="btn btn--quiet" href="map.html">Choose another lesson</a></div>
      </li>
      <li>
        <h2>That is the day</h2>
        <p class="detail">Tomorrow: ${WEEK[1][1]} reviews, including the first look back at Attention. You can work ahead, but each new lesson adds cards to next week, and new cards stop at ${8} a day to keep review inside its budget.</p>
      </li>
    </ol>
  </div>
</main>
${foot()}`;
  return page({ title: `Today · ${NAME}`, body, css: todayCss });
}

export function todayEmptyPage() {
  const st = L["start.method"] ? L["start.method"] : T.start.lessons[0];
  const body = `
${head({ current: "today", due: 0 })}
<main class="book" id="main">
  <header class="today__head">
    <p class="kicker"><span class="label">Today · first visit</span></p>
    <h1>Start with “${md(st.title)}”</h1>
    <p class="lead">About ${st.read + st.practice} minutes. There is nothing to review yet: cards arrive with your first lesson.</p>
    <div class="actions" style="margin-top:var(--s4)"><a class="btn btn--pen btn--lg" href="lesson-start.html">Start the lesson<span class="k">L</span></a><a class="btn btn--lg" href="start.html">Where to start · 10 min</a></div>
  </header>
  <aside class="in-margin today__side" aria-label="Before your first lesson">
    <div><span class="label">Where you are</span><div class="big">0 <small>of ${SPINE.length} spine lessons mastered</small></div><div class="bar1" aria-hidden="true"><i style="width:0"></i></div></div>
    <div class="side"><span class="label">Map and Progress</span>The map shows every lesson as an empty circle until you open it. Progress has nothing to draw until you learn a lesson; then it shows what you hold and what is fading.</div>
    <div class="side"><span class="label">Your data</span>Progress lives in this browser. Export it or turn on sync in <a href="settings.html">Settings</a> to keep a copy elsewhere.</div>
  </aside>
  <div class="today__main">
    <ol class="plan">
      <li><h2>Learn one lesson</h2><p class="detail">Each lesson opens with a question to answer before you read. Its cards join your review the next day.</p></li>
      <li><h2>Or find your level first</h2><p class="detail">If you know some of this already, “Where to start” asks ${10} questions in about 10 minutes and suggests tracks to prove instead of reading.</p></li>
    </ol>
  </div>
</main>
${foot()}`;
  return page({ title: `Today · ${NAME}`, body, css: todayCss });
}

export function todayAwayPage() {
  const body = `
${head({ current: "today", due: 212, alert: "" })}
<main class="book" id="main">
  <header class="today__head">
    ${momentNote("State shown: the same learner returning on 27 January 2027, after 41 days away.")}
    <p class="kicker"><span class="label">Today · Wednesday 27 January</span></p>
    <h1>212 reviews are waiting</h1>
    <p class="lead">You were away 41 days. 212 cards are due, about 4 days at 15 minutes a day. New lessons pause until the backlog is under 30 minutes.</p>
    <p style="margin-top:var(--s3)">The most overdue cards and the lessons under Attention come first. Nothing you reached is lost: each review brings recall back, and the level stays.</p>
  </header>
  <aside class="in-margin today__side" aria-label="Backlog">
    <div><span class="label">Backlog by day, at 15 minutes</span><table class="tbl"><thead><tr><th>Day</th><th class="r">Cards</th><th class="r">Left after</th></tr></thead><tbody><tr><td>Today</td><td class="r">54</td><td class="r">158</td></tr><tr><td>Thu</td><td class="r">53</td><td class="r">105</td></tr><tr><td>Fri</td><td class="r">53</td><td class="r">52</td></tr><tr><td>Sat</td><td class="r">52</td><td class="r">0</td></tr></tbody></table>
      <p class="caption" style="margin-top:var(--s1)">New cards from those days add a few each day; the table counts them.</p></div>
  </aside>
  <div class="today__main">
    <ol class="plan">
      <li><h2>Review</h2><div class="meta-row"><span><b class="num">54</b> cards today</span><span>about 15 min</span><span>212 due in all</span></div>
        <div class="actions"><a class="btn btn--pen btn--lg" href="review.html">Start review (54 cards)<span class="k">R</span></a></div></li>
      <li><h2>New lessons are paused</h2><p class="detail">They start again when the backlog is under 30 minutes, about Saturday.</p>
        <div class="actions"><a class="btn btn--quiet" href="lesson-start.html">Start the next lesson anyway</a></div></li>
    </ol>
  </div>
</main>
${foot()}`;
  return page({ title: `Today · ${NAME}`, body, css: todayCss });
}

export const PAGES = { today: todayPage, "today-empty": todayEmptyPage, "today-away": todayAwayPage };
