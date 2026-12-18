import { tex, page, icon, glyph, NAME, st } from "./lib.mjs";
import { attentionLab, arcMap, arcMapV, forgettingCurve } from "./figs.mjs";
import { stats } from "./data.mjs";
import { q1Text } from "./lesson.mjs";

export function landingPage() {
  const cover = `<div class="cover"><div class="cover__in">${icon("lock")}<p>Commit a prediction to see this panel.</p></div></div>`;
  const lab = attentionLab({ d: 256, seed: 17, sel: 7, state: "predict", id: "labL", cover, side: `
    <div class="pred-rec" style="border-left-color:var(--rule-strong)"><span class="label">Predict first</span><span class="small">With ${tex("d = 256")} and no scaling, how much of the row for “it” goes to its single highest key?</span>
      <ol class="opts" style="margin-top:.4em">${["about 0.2", "about 0.5", "0.9 or more"].map((t, i) => `<li class="opt"><span class="opt__l">${"abc"[i]}</span><span class="small">${t}</span></li>`).join("")}</ol>
      <button class="btn btn--pen">Commit</button></div>` });
  const ghostLines = [100, 96, 99, 70].map((w) => `<i style="width:${w}%"></i>`).join("");
  const opt = (l, t) => `<li class="opt"><span class="opt__l">${l}</span><span>${t}</span></li>`;

  const css = `
.lhead .head__nav a { color: var(--ink-2); }
.hero { grid-row: 1; padding-top: var(--s8); }
.hero__kicker { margin-bottom: var(--s4); }
.hero h1 { font-size: var(--fs-display); line-height: 1.02; letter-spacing: -0.022em; font-weight: 420; max-width: 12em; }
.hero .lead { margin-top: var(--s4); max-width: 31em; }
.hero .actions { margin-top: var(--s5); }
.hero .fine { margin-top: var(--s3); font-size: var(--fs-caption); color: var(--ink-3); }
.facts { grid-row: 1; padding-top: calc(var(--s8) + 0.5rem); align-self: start; font-size: var(--fs-small); }
.facts dl { display: grid; grid-template-columns: 1fr auto; border-top: var(--rule-heavy) solid var(--ink); }
.facts dt, .facts dd { margin: 0; padding: 0.55em 0; border-bottom: var(--hair) solid var(--rule); font-variant-numeric: lining-nums tabular-nums; }
.facts dd { text-align: right; color: var(--ink-2); }
.facts dt small { display: block; color: var(--ink-3); font-size: var(--fs-caption); }
.facts .note-sm { margin-top: var(--s2); font-size: var(--fs-caption); color: var(--ink-3); line-height: var(--lh-note); }
.sect { margin-top: var(--s8); }
.sect__head { display: grid; grid-template-columns: minmax(0, var(--measure)) var(--margin); column-gap: var(--margin-gap); align-items: end; padding-top: var(--s4); border-top: var(--rule-heavy) solid var(--ink); margin-bottom: var(--s6); }
.sect__head > div { position: relative; }
.sect__head .num { position: absolute; right: calc(100% + var(--rail-gap)); bottom: 0.05em; font-size: var(--fs-h1); line-height: 1.08; color: var(--ink-3); font-weight: 300; font-variant-numeric: lining-nums; }
.sect__head .kick { display: block; color: var(--ink-3); font-size: var(--fs-label); font-variant-caps: all-small-caps; letter-spacing: var(--track-caps); font-weight: 600; margin-bottom: var(--s1); }
@media (max-width: 1279px) { .sect__head .num { position: static; display: block; font-size: var(--fs-h3); } }
.sect__head h2 { font-size: var(--fs-h1); font-weight: 440; letter-spacing: -0.015em; line-height: 1.08; }
.sect__head p { font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); }
.two { display: grid; grid-template-columns: minmax(0, var(--measure)) var(--margin); column-gap: var(--margin-gap); }
.two > .side { font-size: var(--fs-caption); line-height: var(--lh-note); color: var(--ink-2); }
.two > .side .label { display: block; margin-bottom: 0.2em; }
.two > .side > * + * { margin-top: var(--s3); }
.sample { border-top: var(--hair) solid var(--rule); padding-top: var(--s3); }
.sample .src { font-size: var(--fs-caption); color: var(--ink-3); margin-bottom: var(--s3); display: flex; gap: var(--s2); align-items: baseline; }
.ghost--short { -webkit-mask-image: linear-gradient(#000, transparent); mask-image: linear-gradient(#000, transparent); }
.method { list-style: none; padding: 0; margin: 0; counter-reset: m; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s5) var(--s6); }
.method li { counter-increment: m; display: grid; grid-template-columns: 2.4rem 1fr; }
.method li::before { content: counter(m); font-size: var(--fs-h2); line-height: 1.1; color: var(--ink-3); font-variant-numeric: lining-nums; font-weight: 400; }
.method h3 { font-size: var(--fs-h3); margin-bottom: 0.3em; }
.method p { font-size: var(--fs-small); line-height: 1.55; color: var(--ink-2); }
.nots { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: var(--hair) solid var(--rule); }
.nots > div { padding: var(--s3) var(--s4) var(--s3) 0; font-size: var(--fs-small); line-height: 1.5; color: var(--ink-2); }
.nots > div + div { padding-left: var(--s4); border-left: var(--hair) solid var(--rule); }
.nots b { display: block; color: var(--ink); font-size: var(--fs-body); margin-bottom: 0.2em; }
.map-legend { margin-top: var(--s3); }
.map-v { display: none; }
.colophon { margin-top: var(--s8); padding-top: var(--s4); border-top: var(--hair) solid var(--rule); display: grid; grid-template-columns: minmax(0, var(--measure)) var(--margin); column-gap: var(--margin-gap); font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); }
.colophon pre { font-family: var(--font-mono); font-size: 0.8125rem; background: var(--paper-sunk); padding: var(--s2) var(--s3); margin-top: var(--s2); overflow-x: auto; color: var(--ink); }
@media (max-width: 1279px) { .facts { grid-row: auto; padding-top: var(--s5); } .hero { padding-top: var(--s7); } }
@media (max-width: 1023px) {
  .sect__head, .two, .colophon { grid-template-columns: minmax(0, 1fr); row-gap: var(--s3); }
  .method { grid-template-columns: minmax(0, 1fr); }
  .nots { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .nots > div:nth-child(3) { border-left: 0; padding-left: 0; }
}
@media (max-width: 700px) { .map-h { display: none; } .map-v { display: block; } .nots { grid-template-columns: minmax(0, 1fr); } .nots > div + div { border-left: 0; padding-left: 0; border-top: var(--hair) solid var(--rule); } }
`;

  const body = `
<header class="head lhead"><div class="head__in">
  <a class="wordmark" href="landing.html">${glyph}<span>${NAME}</span><span class="wordmark__sub">a school for AI</span></a>
  <nav class="head__nav" aria-label="Main">
    <a href="map.html">Contents</a>
    <a class="hide-sm" href="#method">How it works</a>
    <a class="hide-sm" href="#">Source</a>
    <button class="icon-btn" aria-label="Switch to dark theme">${icon("theme")}</button>
  </nav>
</div></header>
<main class="book">
  <section class="hero span-all" style="grid-column: rail-start / main-end">
    <p class="hero__kicker kicker"><span class="label">An open-source school for AI</span><span class="id">${stats.total} lessons · free · no account</span></p>
    <h1>A school for AI that asks before it tells.</h1>
    <p class="lead">${stats.total} lessons, from vectors to reproducing papers, for programmers who know no machine learning yet. Every lesson opens with a question you answer before any explanation, puts a lab in your hands within two minutes, and schedules what you learned for review before you forget it.</p>
    <div class="actions"><a class="btn btn--pen btn--lg" href="lesson-start.html">Start at lesson 0.1<span class="k">8 min</span></a><a class="btn btn--lg" href="#">Take the placement test<span class="k">40 min</span></a></div>
    <p class="fine">The placement test proves chapters you already know, so you skip them. Progress stays in this browser.</p>
  </section>
  <aside class="facts in-margin">
    <dl>
      <dt>The spine<small>Minimum path to an ML or AI engineering job</small></dt><dd>${stats.spine} lessons<br>≈ ${stats.spineHours} h</dd>
      <dt>The elite path<small>Adds research and frontier lessons</small></dt><dd>${stats.elite} lessons<br>≈ ${stats.eliteHours} h</dd>
      <dt>Daily review<small>Capped so it stays short</small></dt><dd>≤ 15 min</dd>
      <dt>Exams<small>One per chapter, timed</small></dt><dd>16</dd>
      <dt>Capstones<small>One per part, with a rubric</small></dt><dd>9</dd>
    </dl>
    <p class="note-sm">Hours count each lesson at three times its core reading time, for the questions, lab and practice, plus about 12 hours per capstone.</p>
  </aside>

  <section class="sect span-wide" id="try">
    <div class="sect__head"><div><span class="num">1</span><span class="kick">A real question</span><h2>Every lesson starts with a question you answer first</h2></div><p>The text after a question is written for the answer you give. A wrong answer gets a second question, not a red mark.</p></div>
    <div class="two">
      <div class="sample">
        <p class="src"><span class="label">From 5.3</span>Scaled dot-product attention<span class="id">tf.attention</span></p>
        <section class="qa" data-state="open" style="margin-top:0 !important">
          <div class="qa__turn"><span class="qa__mark">Q1</span><p>${q1Text}</p>
          <ol class="opts opts--row">${opt("a", "The")}${opt("b", "trophy")}${opt("c", "suitcase")}${opt("d", "too")}</ol></div>
          <div class="qa__commit"><button class="btn btn--pen" disabled data-disabled>Commit<span class="k">↵</span></button><button class="btn btn--quiet">${icon("eye")}Show me</button><span class="hint">Choose an answer to commit it.</span></div>
        </section>
        <div class="fold" style="margin-top:var(--s4) !important"><span class="fold__tab">${icon("lock")}Opens when you commit</span><div class="ghost ghost--short">${ghostLines}</div></div>
      </div>
      <div class="side">
        <div><span class="label">If you answer (b)</span>The lesson asks how many words have overwritten “trophy” by the time the model reaches “too”. You count to ten, and change your answer yourself.</div>
        <div><span class="label">If you choose Show me</span>You see the answer at once. It is recorded, and the question comes back in your review sooner.</div>
      </div>
    </div>
  </section>

  <section class="sect span-wide" id="lab">
    <div class="sect__head"><div><span class="num">2</span><span class="kick">A real lab</span><h2>The figure is the experiment</h2></div><p>Each lab exists for one insight, asks for a prediction before it lets you touch it, and runs at 60 fps on a laptop.</p></div>
    ${lab.html}
    <p class="fig__cap" style="margin-top:var(--s3);max-width:var(--measure)"><span class="label">Figure 1</span>From 5.3. The left panel scores random queries and keys with the √d scaling, the right panel without. Rows are queries, columns keys; hatched cells are the future, which the causal mask hides.</p>
  </section>

  <section class="sect span-wide" id="map">
    <div class="sect__head"><div><span class="num">3</span><span class="kick">The whole course</span><h2>Sixteen chapters, in the order you need them</h2></div><p>Each arc is a prerequisite. Each dot is a lesson; dots fill with ink as you master them, and fade as you forget.</p></div>
  </section>
  <section class="span-all" style="margin-top:var(--s2)">
    <figure class="fig map-h" style="margin:0 !important">${arcMap({ width: 1344, progress: false, idp: "lmap" })}</figure>
    <figure class="fig map-v" style="margin:0 !important">${arcMapV({ progress: false, idp: "lmapv" })}</figure>
    <div class="legend map-legend"><span>${st("new")} spine lesson</span><span><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="2.8" fill="none" stroke="var(--rule-strong)" stroke-width="1.2"/></svg> elite path</span><span><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="2.8" fill="none" stroke="var(--rule-strong)" stroke-width="1.2" stroke-dasharray="1.6 1.6"/></svg> elective</span><span><svg width="34" height="12" aria-hidden="true"><path d="M2 11 A 15 9 0 0 1 32 11" fill="none" stroke="var(--rule-strong)"/></svg> requires</span><span><a href="map.html" class="arrow-link">Open the full contents</a></span></div>
  </section>

  <section class="sect span-wide" id="method">
    <div class="sect__head"><div><span class="num">4</span><span class="kick">The method</span><h2>What happens in a lesson, and after it</h2></div><p>Mastered means you still knew it at least three days later.</p></div>
    <ol class="method">
      <li><div><h3>You answer before you read</h3><p>Three to seven questions lead to each lesson’s central idea before the text states it. You commit an answer each time; the text then confirms what you reasoned out, or asks the question that shows the flaw.</p></div></li>
      <li><div><h3>You predict, then touch the lab</h3><p>Within two minutes of starting, a lab asks what will happen. Its result answers the question, and a wrong prediction is the one you remember.</p></div></li>
      <li><div><h3>Practice is graded like the job</h3><p>Numbers, derivations, bugs to find, code that must pass tests. Every wrong option names the misconception behind it. Each chapter ends in a timed exam that mixes in earlier chapters.</p></div></li>
      <li><div><h3>Review comes back before you forget</h3><p>Each lesson adds four or more cards, including “why” and “what would happen if”. The scheduler (FSRS) brings each back when your predicted recall falls to 90%.</p></div></li>
    </ol>
    <figure class="fig" style="margin-top:var(--s6) !important">
      <div class="two"><div>${forgettingCurve({ w: 640, h: 200 })}</div>
      <figcaption class="side"><span class="label">Figure 2</span>Predicted recall of one card. Each review in pen resets it, and the next fall is slower. Five reviews hold this card above 90% for two months.</figcaption></div>
    </figure>
  </section>

  <section class="sect span-wide">
    <div class="sect__head"><div><span class="num">5</span><span class="kick">What it will not do</span><h2>No streaks, no confetti, no account</h2></div><p>A session ends when the review queue is empty and the lesson is done.</p></div>
    <div class="nots">
      <div><b>No account</b>Progress lives in your browser. Export it as one JSON file whenever you like.</div>
      <div><b>No tracking</b>No cookies, no analytics, no third-party scripts by default.</div>
      <div><b>No nagging</b>No notifications and no streaks to lose. Miss a week and the queue is still capped at 15 minutes.</div>
      <div><b>Optional sync</b>Sync between devices with a random key. The server stores a hash of the key and your progress, nothing else.</div>
    </div>
  </section>

  <footer class="colophon span-wide">
    <div><span class="label">Run your own copy</span>Code is MIT, lessons are CC BY-SA 4.0. A lesson is one folder of Markdown; the build tells you exactly what is wrong with it.<pre>git clone https://github.com/…/margin &amp;&amp; cd margin
pnpm i &amp;&amp; pnpm dev</pre></div>
    <div><span class="label">Colophon</span>Set in Source Serif 4 and IBM Plex Mono. Mathematics by KaTeX. Built with Effect, served by Cloudflare Workers.</div>
  </footer>
</main>`;
  return page({ title: `${NAME} · a school for AI that asks before it tells`, body, css });
}
