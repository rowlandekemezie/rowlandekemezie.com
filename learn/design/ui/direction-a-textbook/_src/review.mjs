import { tex, page, icon, glyph, NAME, st } from "./lib.mjs";

export function reviewPage() {
  const queue = [
    ["4.2", "why", "done"], ["1.4", "compute", "done"], ["4.2", "what if", "done"], ["3.6", "why", "done"], ["5.2", "recall", "done"], ["1.10", "compute", "done"],
    ["4.3", "what if", "cur"], ["4.5", "why", ""], ["5.1", "compute", ""], ["4.2", "compute", ""], ["1.10", "why", ""], ["3.6", "compute", ""], ["4.5", "what if", ""], ["5.2", "recall", ""],
  ];
  const results = ["good", "good", "again", "good", "easy", "hard"];
  const css = `
.rhead { height: var(--header-h); border-bottom: var(--hair) solid var(--rule); }
.rhead__in { height: 100%; display: flex; align-items: center; gap: var(--s4); padding-inline: var(--gutter); font-size: var(--fs-small); }
.rprog { display: flex; align-items: center; gap: var(--s3); flex: 1; justify-content: center; }
.rprog .ticks { gap: 3px; }
.rprog .ticks i { display: block; width: 1.4rem; height: 4px; background: var(--paper-sunk); }
.rprog .ticks i[data-r] { background: var(--pen); }
.rprog .ticks i[data-r="again"] { background: color-mix(in oklab, var(--pen) 35%, var(--paper)); }
.rprog .ticks i[data-cur] { background: var(--ink); }
.rprog .num { color: var(--ink-2); }
.rv { padding-top: var(--s7); }
.rv__card { grid-column: main; }
.rv__kick { display: flex; gap: var(--s2); align-items: baseline; flex-wrap: wrap; }
.kind { font-family: var(--font-mono); font-size: var(--fs-micro); padding: 0.1em 0.5em; border: var(--hair) solid var(--ink); border-radius: var(--r1); color: var(--ink); }
.rv__prompt { margin-top: var(--s3); font-size: var(--fs-lead); line-height: 1.45; text-wrap: pretty; }
.rv__yours { margin-top: var(--s5); }
.rv__yours .label, .rv__ref .label { display: block; margin-bottom: var(--s1); }
.yours { border: var(--hair) solid var(--rule-strong); background: var(--paper-raised); border-radius: var(--r1); padding: 0.75em 0.9em; color: var(--pen); font-style: italic; line-height: var(--lh-text); }
.rv__ref { margin-top: var(--s4); padding-top: var(--s3); border-top: 1.5px dashed var(--rule-strong); position: relative; }
.rv__ref .opened { position: absolute; top: -0.8em; left: 0; background: var(--paper); padding-right: 0.6em; font-size: var(--fs-label); font-variant-caps: all-small-caps; letter-spacing: var(--track-caps); font-weight: 600; color: var(--ink-3); }
.rv__ref p { line-height: var(--lh-text); }
.rv__ref .src { margin-top: var(--s2); font-size: var(--fs-caption); color: var(--ink-3); }
.rv__grade { margin-top: var(--s5); }
.rv__grade .q { font-weight: 600; margin-bottom: var(--s2); display: flex; justify-content: space-between; align-items: baseline; gap: var(--s3); flex-wrap: wrap; }
.rv__grade .q span { font-weight: 400; font-size: var(--fs-caption); color: var(--ink-3); }
.rv__side { grid-column: margin; grid-row: 1; padding-top: calc(var(--s7) + 0.2rem); align-self: start; font-size: var(--fs-caption); line-height: var(--lh-note); color: var(--ink-2); }
.rv__side .grp + .grp { margin-top: var(--s5); }
.rv__side .label { display: block; margin-bottom: 0.25em; }
.qlist { list-style: none; padding: 0; margin: 0; }
.qlist li { display: grid; grid-template-columns: 1.4rem 2.6rem 1fr auto; gap: 0.3em; padding: 0.18em 0; align-items: baseline; color: var(--ink-3); font-variant-numeric: lining-nums; }
.qlist li[data-cur] { color: var(--ink); font-weight: 600; }
.qlist li[data-done] { color: var(--ink-2); }
.qlist .r { font-family: var(--font-mono); font-size: var(--fs-micro); }
.rv__rail { grid-column: rail; grid-row: 1; padding-top: calc(var(--s7) + 0.2rem); font-size: var(--fs-caption); color: var(--ink-3); line-height: var(--lh-note); }
.rv__rail .label { display: block; margin-bottom: 0.25em; }
.rv__rail dl { display: grid; grid-template-columns: auto 1fr; gap: 0.3em 0.6em; margin: 0; }
.rv__rail dd { margin: 0; text-align: right; }
.rv__rail dt, .rv__rail dd { font-variant-numeric: lining-nums tabular-nums; }
@media (max-width: 1023px) {
  .rv { padding-top: var(--s4); }
  .rv__side { grid-column: main; grid-row: auto; padding-top: var(--s5); }
  .rv__rail { display: none; }
}
@media (max-width: 600px) {
  .rhead__in { gap: var(--s2); }
  .rhead .hide-sm, .rhead .label { display: none; }
  .rprog { gap: var(--s2); }
  .rprog .ticks { flex: 1; }
  .rprog .ticks i { flex: 1 1 0; width: auto; min-width: 3px; }
}
`;
  const body = `
<header class="rhead"><div class="rhead__in">
  <a class="wordmark" href="today.html">${glyph}<span class="hide-sm">${NAME}</span></a>
  <span class="label" style="color:var(--ink)">Review</span>
  <div class="rprog"><span class="ticks" aria-hidden="true">${queue.map((q, i) => `<i${i < 6 ? ` data-r="${results[i]}"` : ""}${q[2] === "cur" ? " data-cur" : ""}></i>`).join("")}</span><span class="num"><span class="nw">7 of 14</span><span class="hide-sm"> · about 4 min left</span></span></div>
  <a class="btn btn--quiet" href="today.html">End session</a>
</div></header>
<main class="book rv">
  <aside class="rv__rail"><span class="label">This card</span><dl><dt>Last seen</dt><dd>9 days ago</dd><dt>Recall now</dt><dd>84%</dd><dt>Reviews</dt><dd>4</dd><dt>Lapses</dt><dd>1</dd></dl></aside>
  <article class="rv__card" aria-labelledby="prompt">
    <div class="rv__kick"><span class="kind">what if</span><span class="label">From 4.3 Initialization</span><span class="id">dl.init · card 3 of 5</span></div>
    <p class="rv__prompt" id="prompt">Every weight in a three-layer MLP is initialized to exactly 0. You train it with SGD. What happens to the units in a hidden layer, and why?</p>
    <div class="rv__yours"><span class="label">Your answer · written before reveal</span><div class="yours">They all get the same gradient, so they stay identical. The layer behaves like one unit.</div></div>
    <div class="rv__ref"><span class="opened">Reference · revealed at 09:14</span>
      <p>Every unit in the layer computes the same output and receives the same gradient, so the units update identically and remain copies of each other. The layer acts like a single unit however wide it is. Random initialization breaks the symmetry; the scale of that randomness is what 4.3 is about.</p>
      <p class="src">From 4.3 §1 · <a href="#">reread, 3 min</a></p></div>
    <div class="rv__grade"><p class="q">How did your recall go? <span>Grade the recall, not the wording.</span></p>
      <div class="grades" role="group" aria-label="Grade">
        <button class="grade"><b>Again <kbd>1</kbd></b><span>&lt; 10 min</span></button>
        <button class="grade"><b>Hard <kbd>2</kbd></b><span>2 days</span></button>
        <button class="grade" data-active><b>Good <kbd>3</kbd></b><span>11 days</span></button>
        <button class="grade"><b>Easy <kbd>4</kbd></b><span>26 days</span></button>
      </div>
      <p class="faint small" style="margin-top:var(--s2);font-size:var(--fs-caption)">Hard means you got there slowly or only in part. Again brings the card back in this session, after a question that leads to it.</p>
    </div>
  </article>
  <aside class="rv__side">
    <div class="grp"><span class="label">This session</span>
      <ol class="qlist">${queue.map((q, i) => `<li${q[2] === "cur" ? " data-cur" : q[2] === "done" ? " data-done" : ""}><span>${q[2] === "done" ? st(results[i] === "again" ? "learned" : "mastered") : q[2] === "cur" ? st("current") : st("new")}</span><span>${q[0]}</span><span>${q[1]}</span><span class="r">${q[2] === "done" ? results[i] : ""}</span></li>`).join("")}</ol></div>
    <div class="grp"><span class="label">Why the order is mixed</span>Cards from different chapters are interleaved, so each one has to be recalled from scratch, not from the card before it.</div>
  </aside>
</main>`;
  return page({ title: "Review · 7 of 14 · Margin", body, css });
}
