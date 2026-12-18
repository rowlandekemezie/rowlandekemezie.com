import { tex, head, foot, page, icon, st } from "./lib.mjs";
import { chapters, stateOf, lessonId, stats } from "./data.mjs";
import { arcMap } from "./figs.mjs";

export function todayPage() {
  const c5 = chapters[5];
  const ch5 = c5.lessons.map((l, i) => { const s = stateOf(lessonId(c5, l)); return `<li><span>${st(s.s, s.r)}</span><span class="no">5.${i + 1}</span><span class="t"${s.s === "current" ? ' style="color:var(--pen);font-weight:600"' : ""}>${l.title.split(":")[0]}</span><span class="min">${l.min}</span></li>`; }).join("");
  const week = [
    ["Mon 14", "Exam: chapter 4", 18, "89%", 62],
    ["Tue 15", "5.2 Embeddings", 11, "91%", 41],
    ["Wed 16", "5.3 Attention", 13, "92%", 48],
    ["Thu 17", "5.4 (planned)", 14, "", 0],
  ];
  const css = `
.today__date { grid-row: 1 / span 3; padding-top: var(--s7); }
.folio { font-size: var(--fs-folio); line-height: 0.82; font-weight: 300; letter-spacing: -0.04em; color: var(--ink); font-variant-numeric: lining-nums; }
.folio-sub { margin-top: var(--s2); color: var(--ink-3); font-size: var(--fs-small); }
.today__head { grid-row: 1; padding-top: var(--s7); }
.today__head h1 { margin-top: var(--s2); }
.today__head .lead { margin-top: var(--s3); }
.today__side { grid-row: 1 / span 3; padding-top: calc(var(--s7) + 0.3rem); align-self: start; font-size: var(--fs-small); }
.today__side .label { display: block; margin-bottom: var(--s1); }
.today__side .toc li { grid-template-columns: 1rem 2rem 1fr auto; font-size: var(--fs-caption); }
.today__side .grp + .grp { margin-top: var(--s5); }
.today__side .big { font-size: var(--fs-h2); line-height: 1.1; font-variant-numeric: lining-nums; }
.today__side .big small { font-size: var(--fs-small); color: var(--ink-3); }
.bar1 { height: 4px; background: var(--paper-sunk); margin-top: var(--s1); position: relative; }
.bar1 i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--pen); }
.plan { list-style: none; padding: 0; margin: var(--s6) 0 0; counter-reset: p; }
.plan > li { counter-increment: p; position: relative; padding: var(--s4) 0 var(--s5); border-top: var(--hair) solid var(--rule); }
.plan > li:first-child { border-top: var(--rule-heavy) solid var(--ink); }
.plan > li::before { content: counter(p); position: absolute; right: calc(100% + var(--rail-gap) * 0.55); top: var(--s4); font-size: var(--fs-h2); line-height: 1.15; color: var(--ink-3); font-weight: 300; font-variant-numeric: lining-nums; }
.plan h2 { font-size: var(--fs-h2); }
.plan .meta-row { margin-top: var(--s1); }
.plan .detail { margin-top: var(--s3); font-size: var(--fs-small); color: var(--ink-2); line-height: 1.55; }
.plan .actions { margin-top: var(--s4); }
.mix { display: flex; gap: 2px; margin-top: var(--s3); max-width: 28rem; }
.mix i { height: 1.6rem; display: grid; place-items: center; font-style: normal; font-family: var(--font-mono); font-size: 0.7rem; color: var(--ink-2); background: var(--paper-sunk); border-top: 2px solid var(--ink-3); }
.mix-l { display: flex; gap: var(--s3); font-size: var(--fs-caption); color: var(--ink-3); margin-top: var(--s1); flex-wrap: wrap; }
.opening { margin-top: var(--s3); padding-left: var(--s3); border-left: var(--hair) solid var(--rule-strong); font-size: var(--fs-small); }
.opening .label { display: block; }
.stop h2 { color: var(--ink-2); }
.week { margin-top: var(--s7); }
.week h2 { font-size: var(--fs-h3); margin-bottom: var(--s2); }
.weak { margin-top: var(--s6); padding: var(--s3) 0; border-top: var(--hair) solid var(--rule); border-bottom: var(--hair) solid var(--rule); display: grid; grid-template-columns: auto 1fr auto; gap: var(--s3); align-items: baseline; font-size: var(--fs-small); }
.whole { margin-top: var(--s7); }
.whole .label { display: block; margin-bottom: var(--s2); }
@media (max-width: 1279px) { .today__date { display: none; } }
@media (max-width: 1023px) {
  .today__head { padding-top: var(--s5); }
  .today__side { grid-row: auto; padding-top: var(--s5); }
  .plan > li::before { position: static; display: block; font-size: var(--fs-h3); }
  .whole { display: none; }
  .today__side { order: 3; }
  .today__main { order: 2; }
}
@media (max-width: 600px) {
  .mix-n { display: none; }
  .weak { grid-template-columns: auto 1fr; }
  .weak .arrow-link { grid-column: 2; }
}
`;
  const body = `
${head({ current: "today" })}
<main class="book">
  <aside class="rail today__date"><div class="folio">17</div><div class="folio-sub">December 2026<br>Thursday</div></aside>
  <header class="today__head">
    <p class="kicker"><span class="label">Today</span></p>
    <h1>Fourteen reviews, then lesson 5.4</h1>
    <p class="lead">About 35 minutes. When both are done, so are you for today.</p>
  </header>
  <aside class="in-margin today__side">
    <div class="grp"><span class="label">Where you are</span><div class="big">${stats.spineMastered} <small>of ${stats.spine} spine lessons mastered</small></div><div class="bar1"><i style="width:${(stats.spineMastered / stats.spine * 100).toFixed(1)}%"></i></div></div>
    <div class="grp"><span class="label">Chapter 5 · Transformers</span><ol class="toc">${ch5}</ol></div>
    <div class="grp"><span class="label">Last 7 days</span><span class="small">Recall on reviews <b class="num">91%</b>, target 90%. The scheduler is holding.</span></div>
  </aside>
  <div class="today__main">
    <ol class="plan">
      <li>
        <h2>Review</h2>
        <div class="meta-row"><span><b class="num">14</b> cards</span><span>about 9 min</span><span>3 overdue, shown first</span></div>
        <div class="mix" aria-label="Cards by chapter">${[["1", 3], ["3", 2], ["4", 5], ["5", 4]].map(([c, n]) => `<i style="flex:${n}">ch ${c}<span class="mix-n"> · ${n}</span></i>`).join("")}</div>
        <div class="mix-l"><span>Interleaved across four chapters</span><span>5 why · 3 what if · 4 compute · 2 recall</span></div>
        <div class="actions"><a class="btn btn--pen btn--lg" href="review.html">Start review (14 cards)<span class="k">R</span></a></div>
      </li>
      <li>
        <h2>5.4 Multi-head attention and masking</h2>
        <div class="meta-row"><span>${icon("clock")} 20 min core</span><span>4 questions</span><span>1 lab</span><span>${st("learned")} requires 5.3, learned yesterday</span></div>
        <div class="opening"><span class="label">It opens with</span>One attention row produces one weighted average. “It” needs to know which noun it refers to and whether that noun is singular. How many separate averages does that take, and could one softmax row give you both?</div>
        <div class="actions"><a class="btn btn--lg" href="lesson-start.html">Start 5.4<span class="k">L</span></a><a class="btn btn--quiet" href="map.html">Choose another lesson</a></div>
      </li>
      <li class="stop">
        <h2>Then stop</h2>
        <p class="detail">Tomorrow: 11 reviews, including your first look back at 5.3. Nothing else is due. You can work ahead, but each new lesson adds cards to next week, and the scheduler caps new cards to keep daily review under 15 minutes.</p>
      </li>
    </ol>
    <div class="weak"><span>${st("due", 0.74)}</span><span><b>4.2 Backpropagation</b> is your weakest lesson: predicted recall 74%. Three of today’s cards come from it, and your chapter 4 exam missed two of its four items.</span><a class="arrow-link" href="#">Rework §3 · 6 min</a></div>
    <section class="week" aria-labelledby="wk">
      <h2 id="wk">This week</h2>
      <table class="tbl"><thead><tr><th>Day</th><th>New</th><th class="r">Reviews</th><th class="r hide-sm">Recall</th><th class="r">Minutes</th></tr></thead>
      <tbody>${week.map(([d, n, r, a, m]) => `<tr><td>${d}</td><td>${n}</td><td class="r">${r}</td><td class="r hide-sm">${a || "–"}</td><td class="r">${m || "–"}</td></tr>`).join("")}</tbody></table>
    </section>
  </div>
  <section class="span-all whole"><span class="label">All sixteen chapters · you are in chapter 5</span>${arcMap({ width: 1344, progress: true, compact: true, idp: "tmap" })}</section>
</main>
${foot()}`;
  return page({ title: "Today · Margin", body, css });
}
