import * as D from "../data.mjs";
import * as M from "../map.mjs";
import * as P from "../lesson-parts.mjs";
import { head, sprite, ic, MARK, glyph } from "../lib.mjs";
import { stripMap, miniField, SPINE_TOTAL } from "../app-parts.mjs";

const COMPETENCE = [
  ["Foundations", 17, "Differentiate a composite function with the chain rule. Derive cross-entropy from maximum likelihood. Write vectorised NumPy without loops."],
  ["Machine learning", 13, "Fit logistic regression from scratch with gradient descent. Pick a metric for a problem and defend it. Spot leakage from a validation curve."],
  ["Deep learning", 16, "Implement reverse-mode autodiff and train an MLP with it. Diagnose a broken run from its loss curve."],
  ["Language models", 33, "Implement BPE, attention and a small GPT. Estimate training compute and KV-cache memory for a given model."],
  ["AI engineering", 22, "Ship an LLM feature with an eval suite and a measured baseline. Budget its cost and latency."],
  ["Systems", 14, "Serve a model under a latency budget and say where the time goes."],
  ["Career", 9, "Hold a portfolio of builds that each prove one of the above. Pass ML and AI engineering interviews."],
];

export default function landingPage() {
  const relief = M.renderRelief({ id: "hero", here: null, view: [-10, 20, 1118, 548], lessonLabels: ["start.method", "math.chain-rule", "ml.logistic-regression", "dl.backprop", "tf.attention", "llm.rlhf", "eng.rag", "career.interviews", "sys.distributed"].filter((id) => D.byId[id]), title: "The field of AI in relief: 101 places in 16 regions. Height is how many prerequisite steps a place is from the start. The red road is the spine to job-ready." });
  const comp = COMPETENCE.map(([ph, h, can]) => `<tr><th scope="row">${ph}</th><td class="tnum mono">${h} h</td><td>${can}</td></tr>`).join("");
  return `${head("An open school for AI")}
<body class="p-landing">
${sprite()}
<header class="bar pub">
  <a class="wordmark" href="#">${MARK}<span>Charted</span><small>an open school for AI</small></a>
  <nav class="nav" aria-label="Main"><a href="map.html">${ic("map")}The map</a><a href="#how">How a lesson works</a><a href="#source">${ic("github")}Source</a></nav>
  <span class="spacer"></span>
  <a class="btn quiet sm" href="#">Sync from another device</a>
  <a class="btn sm" href="lesson-start.html">Start at the beginning</a>
</header>
<main id="main">
  <section class="hero" aria-labelledby="hero-h">
    <div class="hero-top">
      <div>
        <p class="caps sepia">Sheet 1 · the field of AI · surveyed December 2026</p>
        <h1 class="display" id="hero-h">The field of AI as a map, and a route through it.</h1>
      </div>
      <div class="hero-side">
        <p class="lead">101 lessons, each a place on the map, laid out by what it needs. The red road is the shortest route to a job in the field: ${Math.round(SPINE_TOTAL)} hours. What you learn turns green, and fades where you stop reviewing it.</p>
        <div class="row gap"><a class="btn lg" href="lesson-start.html">Start at the beginning</a><a class="btn lg secondary" href="#">Take the placement check · 20 min</a></div>
        <p class="hero-fine">Free and open source. No account and no tracking: your progress stays in this browser.</p>
      </div>
    </div>
    <div class="hero-map">${relief}
      <dl class="hero-key">
        <div><dt>Height</dt><dd>Prerequisite steps from the start</dd></div>
        <div><dt><svg viewBox="0 0 28 8" class="lg-sw"><path d="M1 4H27" style="stroke:var(--map-spine);stroke-width:2.6"/></svg></dt><dd>The spine to job-ready</dd></div>
        <div><dt><svg viewBox="0 0 28 8" class="lg-sw"><path d="M1 4H27" style="stroke:var(--map-wash);stroke-width:2"/></svg></dt><dd>What one learner knows, 15 weeks in</dd></div>
      </dl>
      <p class="hero-3d">${ic("expand", "sm")}Drag to turn the relief <span class="muted">· a 3D view loads only when you ask</span></p>
    </div>
  </section>

  <section class="land-sec" aria-labelledby="road-h">
    <div class="land-head"><h2 class="land-h2" id="road-h">The main road</h2><p>Seven stages, each ending in a boss exam and a build you can show. Beyond job-ready the map keeps going: 25 more places on the elite path, then research.</p></div>
    ${stripMap({ id: "land" })}
  </section>

  <section class="land-sec how" id="how" aria-labelledby="how-h">
    <div class="land-head"><h2 class="land-h2" id="how-h">Every lesson opens with a question</h2><p>You answer before anything is explained. The questions are the route through the lesson; the text confirms what you have already worked out.</p></div>
    <div class="how-grid">
      <ol class="soc">
        <li class="soc-step">
          <span class="wp" aria-hidden="true">1</span>
          <p class="soc-k">You answer first</p>
          <p class="soc-q">A model can only read integers from a fixed list: the 50,000 most frequent words. It meets <i>unfollowable</i>, which never appeared. Which integer does it use?</p>
          <p class="soc-a"><span class="ck">A</span>The integer of the most similar word in the list <span class="tag">your answer</span></p>
        </li>
        <li class="soc-step is-detour">
          <span class="wp wp-followup" aria-hidden="true">1a</span>
          <p class="soc-k">A wrong answer gets a question back, not a correction</p>
          <p class="soc-q">Most similar by what measure? At this point the model has 50,000 strings and nothing else. Is <i>unfollowable</i> closest to <i>unfollow</i>, <i>unfold</i> or <i>table</i>, and what rule decides?</p>
        </li>
        <li class="soc-step is-idea">
          <span class="wp wp-right" aria-hidden="true">${ic("check", "sm")}</span>
          <p class="soc-k">Then the idea, stated plainly</p>
          <p class="soc-p">There is no meaning to compare yet; meaning is what the model learns from the integers. So a word-level vocabulary reserves one integer, <span class="mono">[UNK]</span>, for everything outside its list.</p>
        </li>
      </ol>
      <figure class="how-lab">
        <figcaption><span class="caps">Lab 1 · BPE tokenizer</span><span class="muted small">predict first, then run it</span></figcaption>
        <div class="how-predict"><p class="soc-k">Before you touch the controls</p><p>Which pair of symbols merges first in this text?</p><p class="how-picks"><span class="pair">l o</span><span class="pair is-picked">e s</span><span class="pair">n e</span><span class="pair">s t</span></p></div>
        <div class="how-chips">${P.chips(4)}</div>
        <p class="how-cap">After four merges: <b>15 symbols</b>, the corpus shrinks from 95 tokens to 61. Each merge saves exactly as many tokens as its pair occurs.</p>
      </figure>
    </div>
  </section>

  <section class="land-sec" aria-labelledby="comp-h">
    <div class="land-head"><h2 class="land-h2" id="comp-h">What you can do at each stage</h2><p>Each line is checked by a graded item and a build. Nothing here is claimed without an assessment that would catch its absence.</p></div>
    <table class="comp"><thead><tr><th>After</th><th>Hours</th><th>You can</th></tr></thead><tbody>${comp}</tbody></table>
  </section>

  <section class="land-sec two" aria-labelledby="ret-h">
    <div>
      <h2 class="land-h2" id="ret-h">It keeps what you learn</h2>
      <p class="land-p">Every lesson ends in practice and adds four review cards. A scheduler brings each card back just before you would forget it, about 7 minutes a day for one lesson a day. Some cards ask why, or what would happen if. A place counts as mastered only after you recall it three days later.</p>
      <p class="land-p">The map shows the result. Here is one learner's field today and, if they stopped reviewing, three months from now.</p>
    </div>
    <div class="ret-maps">
      <figure>${miniField({ id: "lr0", view: [24, 44, 690, 546], washDays: 0.01, labels: "none", regionLabels: false, uncharted: false, cls: "mult-svg" })}<figcaption><b>Today</b> · mean recall 0.92</figcaption></figure>
      <figure>${miniField({ id: "lr1", view: [24, 44, 690, 546], washDays: 90, labels: "none", regionLabels: false, uncharted: false, cls: "mult-svg" })}<figcaption><b>In 90 days, no reviews</b> · 0.66</figcaption></figure>
    </div>
  </section>

  <section class="land-sec two" aria-labelledby="pl-h">
    <div>
      <h2 class="land-h2" id="pl-h">Start where you are</h2>
      <p class="land-p">If you already write NumPy or know the chain rule, a placement check proves it in about 20 minutes and charts those places for you. They still come back in review, so a lucky guess does not stay green for long.</p>
    </div>
    <ul class="pl-list">
      <li>${glyph("placed")}<b>NumPy arrays</b><span>placed out · 4 of 4 items</span></li>
      <li>${glyph("placed")}<b>Broadcasting</b><span>placed out · 3 of 3</span></li>
      <li>${glyph("open")}<b>einsum</b><span>1 of 3 · start here</span></li>
    </ul>
  </section>

  <section class="land-sec two" id="source" aria-labelledby="os-h">
    <div>
      <h2 class="land-h2" id="os-h">Open, all the way down</h2>
      <p class="land-p">Code under MIT. Lessons are Markdown with their sources listed, one folder each, and the build tells a contributor exactly what is wrong. The tutor is optional and uses your own API key; it asks before it tells, and an eval suite checks that it does.</p>
    </div>
    <pre class="code os-tree"><code>lessons/
  tf.tokenization/
    lesson.md        <span class="c"># 6 questions, the idea, practice</span>
    lab.ts           <span class="c"># predict, then run</span>
    cards.yaml       <span class="c"># 4 review cards</span>
    sources.bib</code></pre>
  </section>
</main>
<footer class="land-foot">
  <p>${MARK}<b>Charted</b> · an open school for AI · map sheet 1 of 1</p>
  <p class="muted">No cookies. No trackers. Export your progress as one JSON file at any time.</p>
</footer>
</body></html>`;
}
