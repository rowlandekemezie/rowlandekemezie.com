import { page, icon, tex } from "./lib.mjs";
import { attentionLab } from "./figs.mjs";

export function labPage() {
  const cover = `<div class="cover"><div class="cover__in">${icon("lock")}<p>Commit a prediction to see this panel and use the controls.</p></div></div>`;
  const lab = attentionLab({ d: 256, seed: 17, sel: 7, state: "predict", id: "labF", cover, full: true });
  const css = `
body { min-height: 100vh; display: flex; flex-direction: column; }
.labhead { display: flex; align-items: center; gap: var(--s4); padding: 0 var(--gutter); height: var(--header-h); border-bottom: var(--hair) solid var(--rule); font-size: var(--fs-small); }
.labhead .t { display: flex; gap: var(--s2); align-items: baseline; }
.labhead .right { margin-left: auto; display: flex; gap: var(--s3); align-items: center; color: var(--ink-3); }
.labwrap { flex: 1; display: grid; grid-template-columns: minmax(18rem, 25rem) minmax(0, 1fr); gap: var(--s7); padding: var(--s6) var(--gutter) var(--s6); max-width: 1680px; width: 100%; margin: 0 auto; }
.predict { align-self: start; position: sticky; top: var(--s5); }
.predict .kicker { margin-bottom: var(--s2); }
.predict h1 { font-size: var(--fs-h2); line-height: 1.25; font-weight: 500; margin-bottom: var(--s3); }
.predict p { font-size: var(--fs-body); }
.predict .opts { margin-top: var(--s3); }
.predict .qa__commit { margin-top: var(--s3); }
.predict .aside { margin-top: var(--s5); padding-top: var(--s3); border-top: var(--hair) solid var(--rule); font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); display: grid; gap: var(--s3); }
.predict .aside .label { display: block; }
.labwrap .lab { border-top-width: 2px; }
.labwrap .hm { width: 400px; height: auto; }
.labwrap .bars { width: 400px; height: auto; }
.labwrap .lab__panels { grid-template-columns: max-content max-content; }
@media (max-width: 600px) { .labhead .t .faint, .labhead .right > span { display: none; } .labhead { gap: var(--s2); } }
@media (max-width: 1100px) { .labwrap { grid-template-columns: 1fr; } .predict { position: static; } .labwrap .hm, .labwrap .bars { width: 100%; max-width: 400px; } .labwrap .lab__panels { grid-template-columns: 1fr; } }
`;
  const opt = (l, t, a = "") => `<li class="opt"${a}><span class="opt__l">${l}</span><span>${t}</span></li>`;
  const body = `
<header class="labhead">
  <a class="btn btn--quiet" href="lesson.html">${icon("back")}Back to 5.3 §2</a>
  <span class="t"><span class="label" style="color:var(--ink)">Lab</span><span class="id">attention-lab</span><span class="faint">Scaled dot-product attention</span></span>
  <span class="right"><span><kbd>Esc</kbd> closes</span><button class="icon-btn" aria-label="Switch theme">${icon("theme")}</button></span>
</header>
<main class="labwrap">
  <section class="predict qa" data-state="open" style="border-left:0;padding-left:0">
    <p class="kicker"><span class="label">Q4 · predict before you touch</span></p>
    <h1>How much of the row for “it” goes to its single highest key?</h1>
    <p>Queries and keys have ${tex("d = 256")} components, each random with mean 0 and variance 1. The left panel divides the scores by √d. The right panel uses the raw dot product.</p>
    <ol class="opts">${opt("a", "about 0.2, like the scaled panel")}${opt("b", "about 0.5")}${opt("c", "0.9 or more", " data-pending")}</ol>
    <div class="qa__commit"><button class="btn btn--pen">Commit (c)<span class="k">↵</span></button><button class="btn btn--quiet">${icon("eye")}Show me</button></div>
    <div class="aside">
      <div><span class="label">Why predict first</span>The panel answers the question either way. A prediction that turns out wrong is the one you remember.</div>
      <div><span class="label">What this lab is for</span>One thing: seeing that the spread of q·k grows with d, and what that does to a softmax.</div>
      <div><span class="label">Keys</span><kbd>a</kbd>–<kbd>c</kbd> choose · <kbd>↵</kbd> commit · <kbd>?</kbd> show me · <kbd>Esc</kbd> back to the lesson</div>
    </div>
  </section>
  <section aria-label="Attention lab">${lab.html}
    <p class="fig__cap" style="margin-top:var(--s3);max-width:38rem"><span class="label">Figure 1</span>Rows are queries, columns keys; hatched cells are later tokens that the causal mask hides. The vectors are random, so which key wins means nothing. How much it wins by is the point.</p>
  </section>
</main>`;
  return page({ title: "Lab: attention · Margin", body, css });
}
