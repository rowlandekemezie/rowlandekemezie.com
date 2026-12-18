import { head, foot, page, icon, st, fmtMin } from "./lib.mjs";
import { chapters, stateOf, lessonId } from "./data.mjs";

const OPENS = {
  tokenization: "If each character is one input, a 1,000-word essay is about 6,000 inputs. If each word is one input, the vocabulary must hold every word anyone has written. What would you want in between?",
  embeddings: "Token 4,821 is “cat” and 4,822 is “cot”. Should the model treat neighbouring ids as similar? If not, what should it receive in place of the integer?",
  attention: "A recurrent network has carried a sentence in one vector of 512 numbers. Which earlier word does that vector hold most precisely?",
  "multi-head": "One attention row produces one weighted average. “It” needs its noun and whether that noun is plural. Can one softmax row give you both?",
  "transformer-block": "Attention moves information between tokens. Which part of the network transforms each token on its own, and in which order would you put the two?",
  positional: "Remove the causal mask and shuffle the words of a sentence. Does the attention output for “cat” change? What does that tell you is missing?",
  gpt: "You have every piece. A training sequence has 256 tokens. How many next-token predictions does one forward pass make?",
  sampling: "The model gives “the” probability 0.4, and 50,000 other tokens share 0.3 between them. If you always sample, how often do you pick from that long tail?",
  "kv-cache": "Generating token 1,001 recomputes the keys and values of the first 1,000 tokens. How many of those numbers changed since token 1,000?",
};

export function trackPage() {
  const c = chapters[5];
  const total = c.lessons.reduce((a, l) => a + l.min, 0);
  const rows = c.lessons.map((l, i) => {
    const s = stateOf(lessonId(c, l));
    const tag = s.s === "current" ? `<span class="tag tag--pen">next</span>` : s.s === "learned" ? `<span class="tag">learned yesterday</span>` : s.s === "mastered" ? `<span class="tag">mastered · recall ${Math.round(s.r * 100)}%</span>` : "";
    return `<li class="les" data-s="${s.s}">
      <span class="les__st">${st(s.s, s.r)}</span>
      <span class="les__no">5.${i + 1}</span>
      <div class="les__body"><h3><a href="${l.slug === "attention" ? "lesson.html" : "#"}">${l.title}</a>${tag}</h3>
        <p class="les__q"><span class="label">Opens with</span>${OPENS[l.slug]}</p></div>
      <span class="les__meta">${l.min} min${l.lab ? `<br><span class="id">${l.lab}</span>` : ""}</span>
    </li>`;
  }).join("");
  const css = `
.trk__folio { grid-row: 1 / span 2; padding-top: var(--s6); }
.trk__folio .folio { font-size: calc(var(--fs-folio) * 1.35); line-height: 0.8; font-weight: 250; letter-spacing: -0.05em; color: var(--ink); font-variant-numeric: lining-nums; }
.trk__folio .sub { margin-top: var(--s2); color: var(--ink-3); font-size: var(--fs-small); }
.trk__head { grid-row: 1; padding-top: var(--s7); }
.trk__head h1 { font-size: calc(var(--fs-h1) * 1.2); margin-top: var(--s2); }
.trk__head .lead { margin-top: var(--s3); }
.chq { margin-top: var(--s5); padding: var(--s3) 0 var(--s3) var(--s4); border-left: var(--rule-heavy) solid var(--ink); }
.chq .label { display: block; color: var(--ink); margin-bottom: 0.2em; }
.chq p { font-size: var(--fs-lead); line-height: 1.4; }
.chq .faint { font-size: var(--fs-caption); margin-top: var(--s1); }
.trk__side { grid-row: 1 / span 2; padding-top: calc(var(--s7) + 0.3rem); align-self: start; font-size: var(--fs-small); }
.trk__side .grp + .grp { margin-top: var(--s5); }
.trk__side .label { display: block; margin-bottom: var(--s1); }
.facts2 { display: grid; grid-template-columns: 1fr auto; border-top: var(--hair) solid var(--ink); }
.facts2 > * { padding: 0.4em 0; border-bottom: var(--hair) solid var(--rule); font-variant-numeric: lining-nums tabular-nums; }
.facts2 > :nth-child(even) { text-align: right; color: var(--ink-2); }
.leaves { font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); }
.leaves p + p { margin-top: 0.5em; }
.lessons { list-style: none; padding: 0; margin: var(--s6) 0 0; border-top: var(--rule-heavy) solid var(--ink); }
.les { display: grid; grid-template-columns: 1.2rem 2.8rem minmax(0, 1fr) auto; gap: 0 var(--s2); padding: var(--s3) 0; border-bottom: var(--hair) solid var(--rule); align-items: baseline; }
.les__no { font-size: var(--fs-h3); color: var(--ink-3); font-variant-numeric: lining-nums; }
.les h3 { font-size: var(--fs-h3); font-weight: 580; display: flex; flex-wrap: wrap; gap: 0.2em 0.6em; align-items: baseline; }
.les h3 a { text-decoration: none; }
.les h3 a:hover { text-decoration: underline; text-decoration-color: var(--rule-strong); }
.les[data-s="current"] h3 a { color: var(--pen); }
.les[data-s="current"] { box-shadow: inset 2px 0 0 var(--pen); padding-left: var(--s2); margin-left: calc(-1 * var(--s2)); }
.les__q { margin-top: 0.3em; font-size: var(--fs-small); color: var(--ink-2); line-height: 1.5; }
.les__q .label { margin-right: 0.5em; }
.les__meta { white-space: nowrap; text-align: right; font-size: var(--fs-small); color: var(--ink-3); font-variant-numeric: lining-nums; line-height: 1.4; }
.tag { font-family: var(--font-mono); font-size: var(--fs-micro); font-weight: 400; color: var(--ink-3); border: var(--hair) solid var(--rule); padding: 0 0.45em; border-radius: var(--r1); }
.tag--pen { color: var(--on-pen); background: var(--pen); border-color: var(--pen); }
.endblocks { margin-top: var(--s7); display: grid; gap: var(--s7); }
.eb { display: grid; grid-template-columns: minmax(0, var(--measure)) var(--margin); column-gap: var(--margin-gap); }
.eb__main { border-top: var(--rule-heavy) solid var(--ink); padding-top: var(--s3); }
.eb__main .kicker { margin-bottom: var(--s1); }
.eb__main h2 { font-size: var(--fs-h2); }
.eb__main > p { margin-top: var(--s2); color: var(--ink-2); font-size: var(--fs-small); line-height: 1.55; }
.eb__side { padding-top: var(--s4); font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); }
.eb__side .label { display: block; margin-bottom: 0.2em; }
.mixbar { display: flex; height: 0.5rem; margin-top: var(--s3); gap: 2px; }
.mixbar i { display: block; background: var(--ink-2); }
.mixbar i.old { background: var(--rule-strong); }
.mixl { display: flex; flex-wrap: wrap; gap: var(--s1) var(--s4); margin-top: var(--s1); font-size: var(--fs-caption); color: var(--ink-3); }
.rubric { margin-top: var(--s3); }
.rubric td:first-child { width: 9.5rem; font-weight: 600; }
@media (max-width: 1279px) { .trk__folio { display: none; } }
@media (max-width: 1023px) {
  .trk__head { padding-top: var(--s5); }
  .trk__side { grid-row: auto; padding-top: var(--s5); }
  .eb { grid-template-columns: minmax(0, 1fr); }
  .les { grid-template-columns: 1.2rem 2.4rem minmax(0, 1fr); }
  .les__meta { grid-column: 3; text-align: left; margin-top: 0.3em; }
}
`;
  const body = `
${head({ crumbs: [{ t: "Contents", href: "map.html" }, { t: "5 Transformers" }] })}
<main class="book">
  <aside class="rail trk__folio" aria-hidden="true"><div class="folio">5</div><div class="sub">Chapter five<br>of sixteen</div></aside>
  <header class="trk__head">
    <p class="kicker"><span class="label">Part IV · Language models</span><span class="id">tf</span></p>
    <h1>Transformers</h1>
    <p class="lead">From token ids to next-token probabilities. You build every piece in PyTorch, then a small GPT that trains on a laptop.</p>
    <div class="chq"><span class="label">The question this chapter answers</span><p>Why does a transformer read a 1,000-token prompt in one pass, but write its reply one token at a time?</p><p class="faint">You will be asked it again in the chapter exam, without the lessons open.</p></div>
  </header>
  <aside class="in-margin trk__side">
    <div class="grp"><span class="label">This chapter</span>
      <div class="facts2"><span>Lessons</span><span>9</span><span>Core reading</span><span>${fmtMin(total)}</span><span>Questions to answer</span><span>41</span><span>Labs</span><span>6</span><span>Review cards</span><span>38</span><span>Done</span><span>2 mastered, 1 learned</span></div></div>
    <div class="grp"><span class="label">Requires</span><div class="req" style="display:grid;grid-template-columns:auto 1fr;gap:.25em .5em;align-items:baseline">${st("mastered", 0.95)}<span>1 Math for ML</span>${st("mastered", 0.96)}<span>2 Numerical programming</span>${st("due", 0.86)}<span>4 Neural networks <span class="faint">· 3 cards due</span></span></div></div>
    <div class="grp leaves"><span class="label">What this chapter leaves out</span><p>Encoder–decoder transformers, linear and sparse attention, and recurrent attention beyond the history in 5.3.</p><p>Decoder-only models are what you will train, fine-tune and serve. The others are worth reading about once you can build this one.</p></div>
    <div class="grp"><span class="label">Know this already?</span><p class="small muted" style="font-size:var(--fs-caption);line-height:var(--lh-note)">Take the chapter exam cold. Pass it and every lesson here is marked proven, with its cards added to review.</p><a class="btn" style="margin-top:var(--s2)" href="exam.html">Prove chapter 5 · 45 min</a></div>
  </aside>
  <section aria-label="Lessons">
    <ol class="lessons">${rows}</ol>
  </section>
  <div class="span-wide endblocks">
    <div class="eb">
      <div class="eb__main"><p class="kicker"><span class="label">Chapter exam</span>${st("exam")}</p><h2>24 items, 45 minutes, pass at 80%</h2>
        <p>Opens when all nine lessons are learned; six to go. A third of the items come from chapters 1 to 4, because forgetting them is how people fail here.</p>
        <div class="mixbar" aria-label="Item mix">${[["", 8], ["", 5], ["", 4], ["", 3], ["old", 4]].map(([k, n]) => `<i class="${k}" style="flex:${n}"></i>`).join("")}</div>
        <div class="mixl"><span>8 numeric</span><span>5 derivation</span><span>4 find the bug</span><span>3 choose and justify</span><span>4 from earlier chapters · lighter</span></div>
      </div>
      <aside class="eb__side"><span class="label">Last exam</span>Chapter 4, Monday: 21 of 24. <a href="exam.html">See the breakdown</a>.</aside>
    </div>
    <div class="eb">
      <div class="eb__main"><p class="kicker"><span class="label">Part IV capstone</span>${st("capstone")}<span class="faint small">after chapter 6</span></p><h2>Train a character-level GPT on Shakespeare</h2>
        <p>About 12 hours. Your own attention, block and training loop, no <code>nn.Transformer</code>. A reviewer grades it against this rubric.</p>
        <table class="tbl rubric"><thead><tr><th>Criterion</th><th>Passes when</th></tr></thead><tbody>
          <tr><td>Correctness</td><td>Your attention matches <code>scaled_dot_product_attention</code> to within 1e-5 on the provided tests.</td></tr>
          <tr><td>Training</td><td>Validation loss below 1.60 nats per character on the held-out split.</td></tr>
          <tr><td>Ablation</td><td>You remove the √d scaling or the residuals and report what changes, with numbers and a loss curve.</td></tr>
          <tr><td>Write-up</td><td>A reviewer reproduces your best run from the README in under 30 minutes.</td></tr>
        </tbody></table>
      </div>
      <aside class="eb__side"><span class="label">Why a rubric</span>A capstone is evidence for a hiring manager. Each criterion is a claim you can point to in an interview.</aside>
    </div>
  </div>
</main>
${foot()}`;
  return page({ title: "5 Transformers · Margin", body, css });
}
