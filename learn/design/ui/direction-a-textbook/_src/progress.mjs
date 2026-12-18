import { head, foot, page, st } from "./lib.mjs";
import { stats } from "./data.mjs";
import { arcMap, arcMapV, retentionForecast, dueBars } from "./figs.mjs";

export function progressPage() {
  const rf = retentionForecast({ w: 640, h: 240 });
  const weak = [
    ["4.2", "Backpropagation", 0.74, 3, "Rework §3"],
    ["1.10", "Entropy", 0.82, 2, "3 cards today"],
    ["4.3", "Initialization", 0.84, 1, "1 card today"],
    ["3.6", "Metrics and validation", 0.85, 1, "2 cards today"],
    ["1.4", "The chain rule", 0.86, 0, "1 card today"],
  ];
  const css = `
.pg__head { grid-row: 1; padding-top: var(--s7); }
.pg__head .lead { margin-top: var(--s3); }
.pg__side { grid-row: 1; padding-top: calc(var(--s7) + 0.3rem); align-self: start; font-size: var(--fs-small); }
.pg__side dl { display: grid; grid-template-columns: 1fr auto; margin: 0; border-top: var(--rule-heavy) solid var(--ink); }
.pg__side dt, .pg__side dd { margin: 0; padding: 0.45em 0; border-bottom: var(--hair) solid var(--rule); font-variant-numeric: lining-nums tabular-nums; }
.pg__side dd { text-align: right; color: var(--ink-2); }
.pg__fig { margin-top: var(--s6) !important; border-top: var(--rule-heavy) solid var(--ink); padding-top: var(--s4); }
.pg__fig .label { display: block; margin-bottom: var(--s2); color: var(--ink); }
.map-v { display: none; }
.row2 { margin-top: var(--s7); display: grid; grid-template-columns: minmax(0, var(--measure)) var(--margin); column-gap: var(--margin-gap); row-gap: var(--s6); }
.row2 h2 { font-size: var(--fs-h3); margin-bottom: var(--s1); }
.row2 .side { font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); padding-top: 2.2rem; }
.row2 .side .label { display: block; margin-bottom: 0.2em; }
.row2 svg { max-width: 100%; height: auto; }
.chart-h { display: flex; align-items: baseline; justify-content: space-between; gap: var(--s3); padding-bottom: var(--s2); border-bottom: var(--hair) solid var(--ink); margin-bottom: var(--s3); }
.chart-h .faint { font-size: var(--fs-caption); }
.weak td .t { font-weight: 560; }
.weak .nw { white-space: nowrap; }
.weak td .no { color: var(--ink-3); margin-right: 0.4em; }
/* A dot on a 50–100% scale: a dot plot, so the scale need not start at zero. */
.rbar { display: inline-block; width: 6rem; height: 10px; position: relative; vertical-align: -0.05em; margin-right: 0.6em; background: linear-gradient(var(--rule-strong), var(--rule-strong)) 0 50% / 100% 1px no-repeat; }
.rbar i { position: absolute; top: 50%; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: var(--pen); box-shadow: 0 0 0 2px var(--paper); }
.rbar b { position: absolute; top: 0; bottom: 0; left: 80%; width: 1.5px; background: var(--ink); }
.soc { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
.socbar { display: flex; gap: 2px; height: 0.6rem; margin: var(--s1) 0 var(--s2); }
.socbar i, .sw { display: block; }
.sw { display: inline-block; width: 0.7em; height: 0.7em; margin-right: 0.35em; vertical-align: 0.02em; }
.s-a { background: var(--pen); }
.s-b { background: color-mix(in oklab, var(--pen) 50%, var(--paper)); }
.s-c { background: repeating-linear-gradient(135deg, var(--ink-3) 0 1.5px, transparent 1.5px 4px); box-shadow: inset 0 0 0 1px var(--ink-3); }
.s-d { background: var(--rule-strong); }
.soc > div { padding: var(--s3) var(--s3) var(--s3) 0; }
.soc > div + div { padding-left: var(--s3); border-left: var(--hair) solid var(--rule); }
.soc .v { font-size: var(--fs-h2); line-height: 1.1; font-variant-numeric: lining-nums; font-weight: 400; }
.soc .k { font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); margin-top: 0.2em; }
@media (max-width: 1023px) {
  .pg__head { padding-top: var(--s5); }
  .pg__side { grid-row: auto; padding-top: var(--s4); }
  .row2 { grid-template-columns: minmax(0, 1fr); }
  .row2 .side { padding-top: 0; }
  .map-h { display: none; } .map-v { display: block; }
  .soc { grid-template-columns: 1fr 1fr; }
  .soc > div:nth-child(3) { border-left: 0; padding-left: 0; }
}
@media (max-width: 600px) {
  .rbar { width: 3.5rem; }
  .weak .no { display: block; }
}
`;
  const body = `
${head({ current: "progress" })}
<main class="book">
  <header class="pg__head span-all" style="grid-column: rail-start / main-end">
    <p class="kicker"><span class="label">Progress</span><span class="id">as of Thursday 17 December</span></p>
    <h1>${stats.spineMastered} of ${stats.spine} spine lessons mastered</h1>
    <p class="lead">At five lessons a week the rest of the spine takes about seven weeks, plus two capstones. What you have mastered is holding: predicted recall across all of it is ${93}%.</p>
  </header>
  <aside class="pg__side in-margin">
    <dl><dt>Mastered</dt><dd>${stats.allMastered} lessons</dd><dt>Learned, not yet mastered</dt><dd>1</dd><dt>Cards in review</dt><dd>412</dd><dt>Exams passed</dt><dd>4 of 16</dd><dt>Capstones</dt><dd>2 of 9</dd><dt>Time so far</dt><dd>61 h</dd></dl>
  </aside>
  <figure class="fig pg__fig span-all">
    <span class="label">Mastery across the map</span>
    <div class="map-h">${arcMap({ width: 1344, progress: true, idp: "pm" })}</div>
    <div class="map-v">${arcMapV({ progress: true, idp: "pmv" })}</div>
    <div class="legend" style="margin-top:var(--s3)"><span>${st("mastered")} mastered</span><span>${st("mastered", 0.6)} recall fading</span><span>${st("due", 0.8)} due for review</span><span>${st("learned")} learned</span><span>${st("current")} next</span><span>${st("new")} not started</span></div>
  </figure>
  <div class="row2 span-wide">
    <section aria-labelledby="fc-h"><div class="chart-h"><h2 id="fc-h">Predicted recall of everything you have mastered</h2><span class="faint">412 cards · FSRS</span></div>${rf.svg}</section>
    <aside class="side"><span class="label">How to read it</span>The solid line assumes you keep reviewing; the scheduler holds recall near your 90% target. The dashed line is what happens if you stop today: ${rf.stop30}% after a month, ${rf.stop60}% after two.</aside>
    <section aria-labelledby="due-h"><div class="chart-h"><h2 id="due-h">Reviews due per day, next 30 days</h2><span class="faint">at one new lesson a day</span></div>${dueBars({ w: 640, h: 160 })}</section>
    <aside class="side"><span class="label">The cap</span>New cards are held back whenever a day would need more than 15 minutes, about 18 cards. You have not hit it this month.</aside>
    <section aria-labelledby="wk-h"><div class="chart-h"><h2 id="wk-h">Weak spots</h2><span class="faint">lowest predicted recall</span></div>
      <table class="tbl weak"><thead><tr><th>Lesson</th><th>Recall now</th><th class="r hide-sm">Lapses</th><th class="r">Next</th></tr></thead><tbody>
      ${weak.map(([n, t, r, lp, a]) => `<tr><td><span class="no">${n}</span><span class="t">${t}</span></td><td class="nw"><span class="rbar" aria-hidden="true"><i style="left:${((r - 0.5) / 0.5 * 100).toFixed(1)}%"></i><b></b></span>${Math.round(r * 100)}%</td><td class="r hide-sm">${lp}</td><td class="r nw"><a class="arrow-link" href="#">${a}</a></td></tr>`).join("")}
      </tbody></table></section>
    <aside class="side"><span class="label">Target line</span>Each line runs from 50% to 100%; the tick is your 90% target. Left of it, the lesson’s cards are due. Lapses count reviews graded Again. 4.2 also cost you two items on the chapter 4 exam, so it gets a rework, not only reviews.</aside>
    <section aria-labelledby="soc-h"><div class="chart-h"><h2 id="soc-h">How you answer the lesson questions</h2><span class="faint">147 questions in 31 lessons</span></div>
      <div class="socbar" aria-hidden="true"><i class="s-a" style="flex:58"></i><i class="s-b" style="flex:31"></i><i class="s-c" style="flex:7"></i><i class="s-d" style="flex:4"></i></div>
      <div class="soc"><div><div class="v">58%</div><div class="k"><i class="sw s-a"></i>right on the first answer</div></div><div><div class="v">31%</div><div class="k"><i class="sw s-b"></i>right after a follow-up question</div></div><div><div class="v">7%</div><div class="k"><i class="sw s-c"></i>Show me</div></div><div><div class="v">4%</div><div class="k"><i class="sw s-d"></i>wrong after the follow-up; the text explained</div></div></div></section>
    <aside class="side"><span class="label">What this tells you</span>Most of your learning happens at the follow-up. Answers you were shown return in review sooner than ones you worked out.</aside>
  </div>
</main>
${foot()}`;
  return page({ title: "Progress · Margin", body, css });
}
