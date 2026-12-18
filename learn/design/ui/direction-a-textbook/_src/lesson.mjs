import { tex, texd, head, foot, page, icon, st } from "./lib.mjs";
import { attentionLab, labScript } from "./figs.mjs";
import { chapters, stateOf, lessonId } from "./data.mjs";

export const lessonCss = `
.lesson__head { grid-row: 1; padding-top: var(--s7); }
.lesson__aside { grid-row: 1 / span 2; padding-top: calc(var(--s7) + 0.4rem); align-self: start; font-size: var(--fs-caption); line-height: var(--lh-note); color: var(--ink-2); }
.lesson__aside ul { list-style: none; padding: 0; margin: 0.3em 0 0; }
.lesson__aside li { padding-left: 0.9em; text-indent: -0.9em; margin-top: 0.3em; }
.lesson__aside li::before { content: "–"; display: inline-block; width: 0.9em; text-indent: 0; color: var(--ink-3); }
.lesson__aside .grp + .grp { margin-top: var(--s3); }
.lesson__aside .label { color: var(--ink-3); }
.lesson__aside .grp > .label { display: block; }
.lesson__aside .req { display: grid; grid-template-columns: auto 1fr; gap: 0.15em 0.5em; align-items: baseline; margin-top: 0.3em; }
.lesson__head h1 { margin-top: var(--s2); }
.lesson__head .meta-row { margin-top: var(--s3); }
.book > .rail { grid-row: 1 / span 20; }
.rail { padding-top: var(--s7); font-size: var(--fs-small); }
.rail .label { color: var(--ink-3); display: block; margin-bottom: var(--s1); }
.steps { list-style: none; padding: 0; margin: 0; border-left: var(--hair) solid var(--rule); }
.steps li { position: relative; padding: 0.28em 0 0.28em 0.9rem; line-height: 1.3; color: var(--ink-2); }
.steps li a { text-decoration: none; color: inherit; }
.steps li[data-s="done"] { color: var(--ink-3); }
.steps li[data-s="current"] { color: var(--ink); font-weight: 600; }
.steps li[data-s="current"]::before { content: ""; position: absolute; left: -1.5px; top: 0.3em; bottom: 0.3em; width: 2px; background: var(--pen); }
.steps .sec { font-variant-numeric: lining-nums; color: var(--ink-3); margin-right: 0.25em; font-weight: 400; }
.qdots { display: inline-flex; gap: 3px; margin-left: 0.35em; vertical-align: 0.05em; }
.qdots .st { width: 0.45rem; height: 0.45rem; }
.rail__meta { margin-top: var(--s4); padding-top: var(--s3); border-top: var(--hair) solid var(--rule); font-size: var(--fs-caption); color: var(--ink-3); display: grid; gap: var(--s2); }
.rail__meta .toc li { grid-template-columns: 0.9rem 1.9rem 1fr; padding-block: 0.12em; font-size: var(--fs-caption); }
.prose { padding-top: var(--s5); }
.fig--wide { width: calc(100% + var(--margin-gap) + var(--margin)); }
.fig--wide .fig__cap { max-width: var(--measure); margin-top: var(--s3); }
.practice { margin-top: var(--s7); }
.block-head { display: flex; align-items: baseline; gap: var(--s3); padding-bottom: var(--s2); border-bottom: var(--rule-heavy) solid var(--ink); flex-wrap: wrap; }
.block-head h2 { font-size: var(--fs-h2); }
.block-head .meta { color: var(--ink-3); font-size: var(--fs-small); font-variant-numeric: lining-nums; }
.block-head .right { margin-left: auto; }
.ex-grid { display: grid; grid-template-columns: minmax(0, var(--measure)) var(--margin); column-gap: var(--margin-gap); }
.ex-grid > .ex { grid-column: 1; }
.ex-side .label, .end-side .label { display: block; margin-bottom: 0.2em; }
.ex-grid > .ex-side { grid-column: 2; font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); padding-top: var(--s4); }
.attempt { display: flex; align-items: baseline; gap: var(--s2); font-size: var(--fs-small); }
.attempt + .attempt { margin-top: var(--s1); }
.attempt .n { font-family: var(--font-mono); font-size: var(--fs-micro); color: var(--ink-3); width: 4.5em; }
.pending-list { list-style: none; padding: 0; margin: 0; }
.pending-list li { display: grid; grid-template-columns: 2rem 1fr auto; gap: var(--s2); padding: var(--s2) 0; border-top: var(--hair) solid var(--rule); align-items: baseline; font-size: var(--fs-small); }
.pending-list .n { font-weight: 650; font-variant-numeric: lining-nums; }
.cards { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0; border-top: var(--hair) solid var(--rule); }
.cards li { padding: var(--s3) var(--s4) var(--s3) 0; border-bottom: var(--hair) solid var(--rule); display: grid; gap: 0.3em; align-content: start; }
.cards li:nth-child(odd) { border-right: var(--hair) solid var(--rule); }
.cards li:nth-child(even) { padding-left: var(--s4); }
.cards .kind { font-family: var(--font-mono); font-size: var(--fs-micro); color: var(--ink-3); display: flex; gap: 0.8em; }
.cards .kind b { font-weight: 500; color: var(--ink); }
.cards .front { font-size: var(--fs-small); line-height: 1.45; }
.cards .act { font-size: var(--fs-caption); color: var(--ink-3); }
.sources { counter-reset: src; list-style: none; padding: 0; margin: 0; font-size: var(--fs-small); line-height: 1.5; }
.sources li { counter-increment: src; display: grid; grid-template-columns: 2rem 1fr; padding: 0.35em 0; }
.sources li::before { content: "[" counter(src) "]"; color: var(--ink-3); font-variant-numeric: lining-nums; }
.sources .why { display: block; color: var(--ink-3); font-size: var(--fs-caption); }
.end-grid { display: grid; grid-template-columns: minmax(0, var(--measure)) var(--margin); column-gap: var(--margin-gap); row-gap: var(--s6); margin-top: var(--s7); }
.end-grid > .full { grid-column: 1 / -1; }
.end-side { font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); }
@media (max-width: 1279px) { .lesson__head, .lesson__aside { padding-top: var(--s6); } }
@media (max-width: 1023px) {
  .lesson__head { padding-top: var(--s5); }
  .lesson__aside { grid-row: auto; padding-top: var(--s3); border-top: var(--hair) solid var(--rule); margin-top: var(--s3); }
  .fig--wide { width: 100%; }
  .ex-grid, .end-grid { grid-template-columns: minmax(0, 1fr); }
  .ex-grid > .ex-side { grid-column: 1; padding-top: 0; }
  .cards { grid-template-columns: minmax(0, 1fr); }
  .cards li:nth-child(odd) { border-right: 0; }
  .cards li:nth-child(even) { padding-left: 0; }
}
`;

export const railSteps = (mode) => {
  const done = mode === "done";
  const row = (s, inner) => `<li data-s="${s}">${inner}</li>`;
  return `<ol class="steps">
    ${row(done ? "done" : "current", `<a href="#q1">Opening questions</a><span class="qdots">${done ? st("mastered") + st("mastered") + `<span class="st" data-s="started"></span>` : st("current") + st("new") + st("new")}</span>`)}
    ${row(done ? "done" : "", `<a href="#s1"><span class="sec">§1</span>Every output is a weighted average</a>`)}
    ${row(done ? "done" : "", `<a href="#s2"><span class="sec">§2</span>Why the scores are divided by √d</a>${done ? `<span class="qdots">${st("mastered") + st("mastered")}</span>` : ""}`)}
    ${row(done ? "done" : "", `<a href="#s3"><span class="sec">§3</span>Attention in a dozen lines</a>`)}
    ${row(done ? "done" : "", `<a href="#s4"><span class="sec">§4</span>The cost grows with the square</a>`)}
    ${row(done ? "current" : "", `<a href="#practice">Practice</a> <span class="faint num">${done ? "2 of 5" : "5 items"}</span>`)}
    ${row("", `<a href="#cards">Review cards</a>`)}
    ${row("", `<a href="#sources">Sources</a>`)}
  </ol>`;
};

export const chapterMini = () => {
  const c = chapters[5];
  return `<ol class="toc">${c.lessons.map((l, i) => { const s = stateOf(lessonId(c, l)); const cur = l.slug === "attention"; const ss = cur ? "current" : l.slug === "multi-head" ? "new" : s.s; return `<li><span>${st(ss, s.r)}</span><span class="no">5.${i + 1}</span><span class="t"${cur ? ' style="color:var(--ink);font-weight:600"' : ""}>${l.title.split(":")[0]}</span></li>`; }).join("")}</ol>`;
};

export const lessonHeader = (minutesNote, extra = "") => `
  <header class="lesson__head">
    <p class="kicker"><span class="label">Chapter 5 · Lesson 3 of 9</span><span class="id">tf.attention</span></p>
    <h1>Scaled dot-product attention</h1>
    <div class="meta-row"><span>${icon("clock")} 22 min core</span><span>5 questions</span><span>1 lab</span><span>5 practice items</span>${minutesNote ? `<span class="faint">${minutesNote}</span>` : ""}</div>
  </header>
  <aside class="in-margin lesson__aside">
    <div class="grp"><span class="label">After this lesson you can</span>
      <ul><li>Compute attention weights for three tokens by hand.</li><li>Derive why the variance of q·k grows with d.</li><li>Implement causal attention in PyTorch from memory.</li><li>Predict how scaling the scores changes the softmax.</li></ul></div>
    <div class="grp"><span class="label">Requires</span>
      <div class="req">${st("mastered", 0.96)}<a class="xref" href="#"><span class="num">1.2</span> Matrices are functions</a>${st("mastered", 0.95)}<a class="xref" href="#"><span class="num">3.3</span> Logistic regression</a>${st("mastered", 0.95)}<a class="xref" href="#"><span class="num">5.2</span> Embeddings</a></div></div>
    ${extra}
  </aside>`;

const opt = (l, t, attrs = "") => `<li class="opt"${attrs}><span class="opt__l">${l}</span><span>${t}</span></li>`;

export const q1Text = `Before reading on: a model reads “The trophy did not fit in the suitcase because <em>it</em> was too big.” To predict the next word it has to know what “it” refers to. A recurrent network has carried the sentence so far in one vector of 512 numbers, updated once per word. <span class="qa__ask">Which earlier word does that vector hold most precisely?</span>`;

export function lessonPage() {
  const R0 = attentionLab({ d: 256, seed: 17 }).R;
  const topRaw = Math.max(...R0.raw.W[7]).toFixed(2);
  const topScaled = Math.max(...R0.scaled.W[7]).toFixed(2);
  const lab = attentionLab({ d: 256, seed: 17, sel: 7, state: "revealed", predicted: 0.5, id: "lab1", side: `
        <div class="pred-rec"><span class="label">Q4 · your prediction</span><span class="you">about 0.5</span><br><span class="res">result ${topRaw} · scaled ${topScaled}</span></div>
        <div><span class="label">What to notice</span>Change d and watch the left panel: it stays equally soft at every width. The right panel is already sharp at d = 64.</div>
        <div><span class="label">Keys</span><kbd>←</kbd> <kbd>→</kbd> d · <kbd>↑</kbd> <kbd>↓</kbd> row · <kbd>R</kbd> resample · <kbd>F</kbd> full screen</div>` });

  const body = `
${head({ crumbs: [{ t: "Contents", href: "map.html" }, { t: "5 Transformers", href: "track.html" }, { t: "5.3 Scaled dot-product attention" }] })}
<main class="book lesson" id="top">
  <nav class="rail" aria-label="In this lesson"><div class="rail__stick">
    <span class="label">In this lesson</span>
    ${railSteps("done")}
    <div class="rail__meta"><span>About 6 minutes left</span><span class="label" style="margin:0">Chapter 5</span>${chapterMini()}</div>
  </div></nav>

  ${lessonHeader()}

  <article class="prose">
    <section class="qa" id="q1" data-state="revised" aria-label="Question 1">
      <div class="qa__turn"><span class="qa__mark">Q1</span><p>${q1Text}</p>
        <ol class="opts opts--row" aria-label="Answers">${opt("a", "The")}${opt("b", "trophy", ' data-checked data-struck')}${opt("c", "suitcase")}${opt("d", "too", " data-checked")}</ol></div>
      <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p><s>(b) trophy</s>&ensp;<span class="nw">(d) too</span><span class="qa__meta">committed 09:02 · changed after Q1′</span></p></div>
      <div class="qa__turn"><span class="qa__mark">Q1′</span><p><span class="qa__follow-tag">Follow-up to (b)</span>Each word partly overwrites the vector. Counting the words after “trophy”, <span class="qa__ask">how many times has the vector been rewritten by the time the model reaches “too”?</span></p></div>
      <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>10<span class="qa__ok">✓</span><span class="qa__meta">committed 09:03</span></p></div>
      <div class="qa__turn"><p>And “too” has been rewritten zero times. A fixed-size vector holds recent words best and early words worst, yet “it” needs a word from the start of the sentence.</p></div>
    </section>

    <section class="qa" id="q2" data-state="resolved" aria-label="Question 2">
      <div class="qa__turn"><span class="qa__mark">Q2</span><p>Suppose “it” could look back at every earlier word directly and score how relevant each one is. <span class="qa__ask">What two things would each earlier word need to provide: one to be scored against, one to be handed over?</span></p></div>
      <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>A label to compare with, and the information itself.<span class="qa__meta">committed 09:05</span></p></div>
      <div class="qa__turn"><p>Those are a <b>key</b> and a <b>value</b>. The word doing the looking brings a third vector, its <b>query</b>, and scores every key against it.</p></div>
    </section>

    <section class="qa" id="q3" data-state="shown" aria-label="Question 3">
      <div class="qa__turn"><span class="qa__mark">Q3</span><p>“It” scores three earlier words: trophy 2.0, suitcase 1.0, was 0.1. To mix their values the scores must become weights that are positive and sum to 1, so exponentiate each score and divide by the total. <span class="qa__ask">What weight does “trophy” get?</span></p></div>
      <div class="qa__turn qa__turn--shown"><span class="qa__mark">Shown</span><p><span class="qa__shown-tag">show me · 09:06</span>${tex("e^{2.0} / (e^{2.0} + e^{1.0} + e^{0.1}) = 7.39 / 11.21 = 0.66")}<span class="note"><b>Show me</b>It costs nothing and is recorded. An answer you were shown returns in review sooner than one you worked out: this one is due tomorrow.</span></p></div>
    </section>

    <div class="idea" role="note" aria-label="The idea">
      <div class="idea__head"><span class="label">The idea</span></div>
      <p>Attention replaces the single carried vector with a lookup. Each token compares its query with the key of every earlier token, turns the scores into weights with a softmax, and outputs the weighted average of their values.</p>
    </div>

    <h2 id="s1"><span class="secno">§1</span>Every output is a weighted average of values</h2>
    <p>Write the query of token ${tex("i")} as ${tex("q_i")}, and the key and value of token ${tex("j")} as ${tex("k_j")} and ${tex("v_j")}. All three are the token’s embedding multiplied by a learned matrix: ${tex("W_Q")}, ${tex("W_K")} or ${tex("W_V")}. With a score ${tex("s_{ij}")} for each pair, token ${tex("i")} outputs<label class="ref" for="sn1" title="Note 1">1</label><input type="checkbox" class="note-toggle" id="sn1" checked><span class="note" id="note1"><span class="n">1</span>The softmax in (1) is the one that turned logits into class probabilities in <a class="xref" href="#"><span class="num">3.3</span></a>. Adding the same constant to every score leaves the weights unchanged. Multiplying the scores does not, and §2 turns on that difference.</span></p>
    ${texd("o_i \\;=\\; \\sum_{j \\le i} \\alpha_{ij}\\, v_j, \\qquad \\alpha_{ij} \\;=\\; \\frac{\\exp(s_{ij})}{\\sum_{m \\le i} \\exp(s_{im})}", 1, "", "\\begin{aligned} o_i &= \\sum_{j \\le i} \\alpha_{ij}\\, v_j \\\\[4pt] \\alpha_{ij} &= \\frac{\\exp(s_{ij})}{\\sum_{m \\le i} \\exp(s_{im})} \\end{aligned}")}
    <p>The sums stop at ${tex("j \\le i")} because a language model may not look at words it has not produced yet. For “it” in Q3 the output is ${tex("0.66\\,v_{\\text{trophy}} + 0.24\\,v_{\\text{suitcase}} + 0.10\\,v_{\\text{was}}")}: two-thirds of one word, a quarter of another, almost nothing of the third.</p>

    <h2 id="s2"><span class="secno">§2</span>Why the scores are divided by √d</h2>
    <p>In a transformer the score is the dot product ${tex("s_{ij} = q_i \\cdot k_j")}. Queries and keys have ${tex("d")} components; the original transformer used ${tex("d = 64")} per head.<label class="ref" for="sn2" title="Note 2">2</label><input type="checkbox" class="note-toggle" id="sn2"><span class="note" id="note2"><span class="n">2</span>Vaswani et al. (2017): ${tex("d_{\\text{model}} = 512")} split across 8 heads of 64. See [1].</span> The lab below scores the same random queries and keys two ways. Answer Q4 before you touch it.</p>

    <section class="qa" id="q4" data-state="committed" aria-label="Question 4">
      <div class="qa__turn"><span class="qa__mark">Q4</span><p>Queries and keys have ${tex("d = 256")} components, each random with mean 0 and variance 1. With the raw dot product as the score, <span class="qa__ask">how much of the row for “it” goes to its single highest key?</span></p>
        <ol class="opts opts--row">${opt("a", "about 0.2")}${opt("b", "about 0.5", " data-checked")}${opt("c", "0.9 or more")}</ol></div>
      <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>(b) about 0.5<span class="qa__meta">committed 09:09 · lab opened</span></p></div>
    </section>

    <figure class="fig fig--wide" aria-labelledby="fig1-cap">
      ${lab.html}
      <figcaption class="fig__cap" id="fig1-cap"><span class="label">Figure 1</span>The same random queries and keys at ${tex("d = 256")}, scored two ways. Rows are queries, columns keys; hatched cells are later tokens that the causal mask hides. The vectors are random, so which key wins means nothing. How much it wins by is the point.</figcaption>
    </figure>

    <section class="qa" id="q5" data-state="resolved" aria-label="Question 5">
      <div class="qa__turn"><span class="qa__mark">Q5</span><p><span class="qa__follow-tag">You predicted 0.5; the lab says ${topRaw}</span>A raw score is a sum of 256 products ${tex("q_m k_m")}, each with mean 0 and variance 1, independent of the others. <span class="qa__ask">What is the standard deviation of the sum?</span></p></div>
      <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>16<span class="qa__ok">✓</span><span class="qa__meta">committed 09:11</span></p></div>
      <div class="qa__turn"><p>Variances of independent terms add, so the variance is 256 and the standard deviation 16. Two scores one standard deviation apart differ by a factor of ${tex("e^{16} \\approx 9")} million after exponentiation, and the softmax hands almost all the weight to the larger.</p></div>
    </section>

    <div class="idea" role="note" aria-label="The idea">
      <div class="idea__head"><span class="label">The idea</span></div>
      <p>Divide every score by ${tex("\\sqrt{d}")}. <span class="hl">The scaled score has variance 1 at any width</span>, so the softmax stays soft and the gradient reaches every key, not only the one that won at initialization.<span class="note mine"><span class="who">Your note</span>Same move as in 4.3 Initialization: keep the variance at 1 through every layer.</span></p>
    </div>
    ${texd("\\operatorname{Var}(q \\cdot k) \\;=\\; \\sum_{m=1}^{d} \\operatorname{Var}(q_m k_m) \\;=\\; d", 2)}
    ${texd("\\operatorname{Attention}(Q, K, V) \\;=\\; \\operatorname{softmax}\\!\\Big(\\frac{QK^{\\top}}{\\sqrt{d}} + M\\Big)\\,V", 3, "", "\\begin{aligned} &\\operatorname{Attention}(Q, K, V) \\\\[2pt] &\\quad= \\operatorname{softmax}\\!\\Big(\\frac{QK^{\\top}}{\\sqrt{d}} + M\\Big)\\,V \\end{aligned}")}
    <p><span class="note tutor" aria-label="Tutor thread on this paragraph"><span class="tutor__head"><span class="label">Tutor</span><span class="id">on this paragraph</span></span>
      <span class="tutor__msg tutor__msg--you" style="display:block"><b>You</b>Why divide by √d and not by d? Dividing by d seems cleaner.</span>
      <span class="tutor__msg tutor__msg--it" style="display:block"><b>Tutor</b>At ${tex("d = 64")}, what is the standard deviation of ${tex("q \\cdot k")}? Now divide by 64 instead of 8. What spread do the scores have, and what does a softmax do with eight scores that close together?</span>
      <span class="tutor__input"><span>Answer the tutor…</span><kbd>↵</kbd></span>
      <span class="tutor__foot" style="display:block">Grounded in §2 and (2). Off by default; runs on your own API key. It asks before it tells.</span></span>
    Here ${tex("M")} is the causal mask from (1): ${tex("M_{ij} = 0")} when ${tex("j \\le i")} and ${tex("-\\infty")} otherwise. Without the ${tex("\\sqrt{d}")}, training still runs, but the softmax’s gradient with respect to every losing score is close to zero, so keys that lost at initialization get almost no signal to improve. The variance argument is footnote 4 of [1]. <button class="ask-btn">${icon("ask")}Ask about this paragraph</button></p>

    <h2 id="s3"><span class="secno">§3</span>Attention in a dozen lines of PyTorch</h2>
    <p>Equation (3) for a batch of sequences. Every line maps to a symbol in (1) or (3).</p>
    <div class="listing">
      <div class="listing__cap"><span class="label">Listing 1</span><span class="id">attention.py</span><button class="btn btn--quiet act">${icon("copy")}Copy</button></div>
      <pre><code><span class="ln"><span class="tok-k">import</span> math</span><span class="ln"><span class="tok-k">import</span> torch</span><span class="ln"> </span><span class="ln"><span class="tok-k">def</span> <span class="tok-f">attention</span>(q, k, v, causal=<span class="tok-k">True</span>):</span><span class="ln">    <span class="tok-c"># q, k, v: (batch, n, d)</span></span><span class="ln">    d = q.size(-1)</span><span class="ln" data-hot>    scores = q @ k.transpose(-2, -1) / math.sqrt(d)   <span class="tok-c"># (batch, n, n)</span></span><span class="ln">    <span class="tok-k">if</span> causal:</span><span class="ln">        n = scores.size(-1)</span><span class="ln">        future = torch.ones(n, n, dtype=torch.bool, device=q.device).triu(1)</span><span class="ln">        scores = scores.masked_fill(future, <span class="tok-s">float("-inf")</span>)   <span class="tok-c"># M in (3)</span></span><span class="ln">    weights = scores.softmax(dim=-1)                   <span class="tok-c"># α in (1); rows sum to 1</span></span><span class="ln">    <span class="tok-k">return</span> weights @ v                                 <span class="tok-c"># (batch, n, d)</span></span></code></pre>
    </div>
    <p>Line 7 is the whole of §2.<label class="ref" for="sn3" title="Note 3">3</label><input type="checkbox" class="note-toggle" id="sn3"><span class="note" id="note3"><span class="n">3</span>PyTorch ships this as <code>torch.nn.functional.<wbr>scaled_dot_product_attention</code>, which can dispatch to fused kernels such as FlashAttention [3]. Write it by hand once; call the library after that.</span> Delete <code>/ math.sqrt(d)</code>, run it on random inputs with ${tex("d = 256")}, and print <code>weights.max(-1)</code>: you will get the right panel of Figure 1.</p>

    <h2 id="s4"><span class="secno">§4</span>The cost grows with the square of the length</h2>
    <p>The score matrix ${tex("QK^{\\top}")} has one entry per pair of tokens. At ${tex("n = 8{,}192")} tokens in 16-bit floats that is ${tex("8192^2 \\times 2")} bytes, 134 MB, for one head of one sequence; 32 heads make 4.3 GB per layer if all are stored at once. FlashAttention computes the same output tile by tile and never stores the full matrix [3]. The arithmetic is still quadratic in ${tex("n")}.</p>
  </article>

  <section class="span-wide practice" id="practice" aria-labelledby="practice-h">
    <div class="block-head"><h2 id="practice-h">Practice</h2><span class="meta">5 items · about 8 minutes · graded</span><span class="meta right">2 of 5 done</span></div>
    <div class="ex-grid">
      <div class="ex">
        <div class="ex__head"><span class="ex__no">Exercise 1</span><span class="ex__type">numeric</span><span class="ex__obj">Derive why the variance of q·k grows with d</span></div>
        <p class="ex__body">A head has ${tex("d = 128")}. Query and key components are independent with mean 0 and variance 1. What is the standard deviation of an unscaled score ${tex("q \\cdot k")}?</p>
        <div class="attempt"><span class="n">try 1</span><span class="field-blank"><input class="blank" data-state="wrong" value="128" aria-label="Standard deviation" readonly></span><span class="faint small">variance, not standard deviation</span></div>
        <div class="attempt"><span class="n">try 2</span><span class="field-blank"><input class="blank" data-state="right" value="11.3" aria-label="Standard deviation" readonly></span></div>
        <div class="fb" data-tone="right" style="margin-top:var(--s3)">${icon("check")}<div><p><span class="fb__t">Right on the second try.</span> ${tex("\\sqrt{128} \\approx 11.31")}. Dividing by it gives the scores standard deviation 1.</p></div></div>
      </div>
      <aside class="ex-side"><span class="label">Graded</span>Accepted: 11.2 to 11.4. A second try is allowed for numeric items; both tries are kept, and the first wrong one schedules an extra review card.</aside>

      <div class="ex">
        <div class="ex__head"><span class="ex__no">Exercise 2</span><span class="ex__type">predict</span><span class="ex__obj">Predict how scaling the scores changes the softmax</span></div>
        <p class="ex__body">You raise ${tex("d")} from 64 to 128 but forget a hard-coded constant: the code still divides by ${tex("\\sqrt{64} = 8")}. At initialization, the attention weights become</p>
        <ol class="opts">
          <li class="opt" data-checked data-verdict="wrong"><span class="opt__l">a</span><span>unchanged, because a softmax ignores the scale of its inputs<span class="opt__mark">your answer</span></span></li>
          <li class="opt" data-verdict="right"><span class="opt__l">b</span><span>sharper: the scores’ standard deviation rises from 1 to about 1.41<span class="opt__mark">correct</span></span></li>
          <li class="opt"><span class="opt__l">c</span><span>flatter, because more dimensions average each other out</span></li>
          <li class="opt"><span class="opt__l">d</span><span>exactly one-hot</span></li>
        </ol>
        <div class="fb" data-tone="wrong">${icon("cross")}<div><p><span class="fb__t">Not (a).</span> <span class="miscon">Misconception: a softmax is scale-invariant.</span> It is shift-invariant: adding the same number to every score changes nothing. Multiplying every score by 1.41 is the same as lowering the temperature to 0.71, and the largest weights grow.</p><p>Check it in Figure 1: set ${tex("d = 4")} and compare the panels. The scaling there is a factor of 2, and the right panel is already sharper.</p></div></div>
      </div>
      <aside class="ex-side"><span class="label">Why the other options are wrong</span>(c) confuses a sum with a mean: the dot product adds 128 terms, it does not average them. (d) overshoots: a standard deviation of 1.41 sharpens the weights but leaves every key some share.</aside>
    </div>
    <ul class="pending-list" style="margin-top:var(--s4)">
      <li><span class="n">3</span><span>Find the bug: a causal mask applied after the softmax <span class="ex__type">find the bug</span></span><span class="faint">not attempted</span></li>
      <li><span class="n">4</span><span>Derive ${tex("\\partial \\alpha_{i1} / \\partial s_{i2}")} and show it vanishes as the scores spread <span class="ex__type">derivation</span></span><span class="faint">not attempted</span></li>
      <li><span class="n">5</span><span>Implement causal attention that passes the six provided tests <span class="ex__type">code</span></span><span class="faint">not attempted</span></li>
    </ul>
    <div class="actions" style="margin-top:var(--s4)"><button class="btn btn--pen">Continue to exercise 3<span class="k">↵</span></button><span class="faint small">The lesson is learned when all five are answered. It is mastered after a successful review at least three days from now.</span></div>
  </section>

  <div class="span-wide end-grid">
    <section id="cards" aria-labelledby="cards-h">
      <div class="block-head"><h2 id="cards-h" class="h3">Four cards join your review queue</h2><span class="meta">first review Friday 18 December</span></div>
      <ul class="cards">
        <li><span class="kind"><b>why</b><span>from §2</span></span><span class="front">Why does attention divide ${tex("q \\cdot k")} by ${tex("\\sqrt{d}")} and not by ${tex("d")}?</span><span class="act"><a href="#">Edit</a> · <a href="#">Skip this card</a></span></li>
        <li><span class="kind"><b>what if</b><span>from Q4 and Figure 1</span></span><span class="front">What happens to a 512-dimensional head’s weights at initialization if the scaling is removed?</span><span class="act"><a href="#">Edit</a> · <a href="#">Skip this card</a></span></li>
        <li><span class="kind"><b>compute</b><span>from Q3, shown · due sooner</span></span><span class="front">Softmax of the scores 2.0, 1.0, 0.1: the first weight to two decimals.</span><span class="act"><a href="#">Edit</a> · <a href="#">Skip this card</a></span></li>
        <li><span class="kind"><b>implement</b><span>from §3</span></span><span class="front">Write causal scaled dot-product attention in PyTorch from memory. Mark the line that holds the scaling.</span><span class="act"><a href="#">Edit</a> · <a href="#">Skip this card</a></span></li>
      </ul>
    </section>
    <aside class="end-side" style="padding-top:var(--s5)"><span class="label">How cards are scheduled</span>Each card is due when its predicted recall falls to your target, 90%. The first interval is one day; each successful review stretches the next.</aside>

    <section id="sources" aria-labelledby="sources-h">
      <div class="block-head"><h2 id="sources-h" class="h3">Sources</h2></div>
      <ol class="sources" style="margin-top:var(--s2)">
        <li><span>Vaswani, A., Shazeer, N., Parmar, N., et al. (2017). Attention Is All You Need. <i>NeurIPS</i>. <span class="id">arXiv:1706.03762</span><span class="why">Equation (3), the √d footnote, and the head sizes in §2.</span></span></li>
        <li><span>Bahdanau, D., Cho, K., Bengio, Y. (2015). Neural Machine Translation by Jointly Learning to Align and Translate. <i>ICLR</i>. <span class="id">arXiv:1409.0473</span><span class="why">Attention over the states of a recurrent network, the bottleneck in Q1.</span></span></li>
        <li><span>Dao, T., Fu, D. Y., Ermon, S., Rudra, A., Ré, C. (2022). FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness. <i>NeurIPS</i>. <span class="id">arXiv:2205.14135</span><span class="why">Tiled attention that never stores the score matrix, §4.</span></span></li>
      </ol>
    </section>
    <aside class="end-side" style="padding-top:var(--s5)"><span class="label">Found a mistake?</span>Every lesson is a folder of Markdown. <a href="#">Edit this page</a> and the build checks your change against the answer keys.</aside>

    <nav class="pager full" aria-label="Lessons">
      <a href="#"><span class="label">Previous · 5.2</span><span class="t">Embeddings</span></a>
      <a class="next" href="#"><span class="label">Next · 5.4 · 20 min</span><span class="t">Multi-head attention and masking</span></a>
    </nav>
  </div>
</main>
${foot()}`;

  const css = lessonCss + `
.lab__side-anchor { display: none; }
`;
  return page({ title: "5.3 Scaled dot-product attention · Margin", body, css: lessonCss, script: labScript });
}
