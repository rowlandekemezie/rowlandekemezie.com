import * as D from "../data.mjs";
import * as M from "../map.mjs";
import { head, bar, tabbar, sprite, ic, glyph, fmtH } from "../lib.mjs";
import { miniField } from "../app-parts.mjs";

const OPENS = {
  "tf.tokenization": ["A model reads integers from a fixed list. What does it do with a word that is not on the list?", "BPE tokenizer"],
  "tf.embeddings": ["Integers 17 and 18 stand for unrelated words. Should the model treat them as close?", "Embedding space"],
  "tf.attention": ["In “the keys to the cabinet are”, which earlier words should decide the next one, and who decides?", "Attention weights"],
  "tf.multi-head": ["One attention pattern per layer. What is lost when a verb must look at its subject and its object at once?", null],
  "tf.transformer-block": ["Attention mixes information across positions. What mixes it within one position?", null],
  "tf.positional": ["Shuffle the words of a sentence. What does attention without positions give back?", "Rotary positions"],
  "tf.sampling": ["Always take the most likely next token. What does a long reply look like?", "Sampling"],
  "tf.kv-cache": ["Generating token 1,001: which numbers from the first 1,000 must be computed again?", "KV cache calculator"],
};

export default function trackPage() {
  const ls = D.trackLessons("tf");
  const coreMin = ls.reduce((s, l) => s + l.core, 0), studyMin = ls.reduce((s, l) => s + D.studyMin(l), 0);
  const focus = new Set(ls.map((l) => l.id));
  const inset = miniField({ id: "trk", view: [532, 92, 250, 344], here: D.HERE, focus, labels: "focus", uncharted: false, regionLabels: true, contourLabels: true });
  const rows = ls.map((l, i) => {
    const st = D.state(l.id), [q, lab] = OPENS[l.id];
    const needs = l.prereqs.filter((p) => !p.startsWith("tf.")).map((p) => D.byId[p]);
    return `<li class="it-row${l.id === D.HERE ? " is-here" : ""}">
      <span class="it-n">${i + 1}</span>
      <div class="it-body">
        <p class="it-title">${glyph(st)}<a href="${l.id === D.HERE ? "lesson.html" : "#"}">${l.title}</a>${l.id === D.HERE ? `<span class="it-here">You are here · 13 min left</span>` : ""}</p>
        <p class="it-q"><span class="it-qlabel">Opens with</span>${q}</p>
        ${needs.length ? `<p class="it-needs">Also needs ${needs.map((n) => `${glyph(D.DUE.includes(n.id) ? "due" : D.state(n.id))}${n.title}`).join(", ")}</p>` : ""}
      </div>
      <p class="it-meta"><span class="tnum">${l.core} min</span>${lab ? `<span>${ic("play", "sm")}Lab: ${lab}</span>` : ""}</p>
    </li>`;
  }).join("");
  return `${head("Transformers")}
<body class="p-track">
${sprite()}
${bar("map")}
<main class="page" id="main">
  <nav class="zoomcrumb lg" aria-label="Zoom"><a href="map.html">${ic("map", "sm")}The field</a>${ic("right", "sm")}<span aria-current="location">Transformers</span></nav>
  <div class="track-head">
    <header>
      <p class="l-kicker"><span class="shield xl">TF</span><span>Region 6 of 16 · phase 4, Language models · <span class="spine">all on the spine</span></span></p>
      <h1 class="display">Transformers</h1>
      <p class="lead">How a sequence of integers becomes a prediction of the next one. You build every piece: the tokenizer, the embedding table, attention, the block, and the cache that makes generation fast.</p>
      <dl class="track-facts">
        <div><dt>Places</dt><dd>8</dd></div>
        <div><dt>Core reading</dt><dd>${fmtH(coreMin)}</dd></div>
        <div><dt>With practice</dt><dd>about ${fmtH(studyMin)}</dd></div>
        <div><dt>Labs</dt><dd>6</dd></div>
        <div><dt>Boss exam</dt><dd>45 min</dd></div>
      </dl>
      <div class="row gap"><a class="btn lg" href="lesson.html">${ic("route")}Continue Tokenization</a><a class="btn lg secondary" href="exam.html">See the boss exam</a></div>
    </header>
    <figure class="track-inset">
      <div class="mapcard-svg">${inset}</div>
      <figcaption>Sheet 1, grid H2 to I5. The region sits on a ridge: its places sit 5 to 14 prerequisite steps from the start.</figcaption>
    </figure>
  </div>

  <section class="profile-sec" aria-labelledby="pf-h">
    <div class="sec-row"><h2 class="caps" id="pf-h">Route profile</h2><p class="muted">Distance is study time with practice; height is prerequisite depth. The steepest climb is into Embeddings, where the road from Neural networks joins.</p></div>
    <div class="profile-wrap">${M.renderTrackProfile("tf", { w: 1240, h: 270, here: D.HERE })}</div>
  </section>

  <div class="track-cols">
    <section aria-labelledby="it-h">
      <div class="sec-row"><h2 class="caps" id="it-h">Itinerary</h2><p class="muted">Each place opens with a question you answer before any explanation</p></div>
      <ol class="itinerary">${rows}</ol>
    </section>
    <aside class="track-side">
      <section class="summit" aria-labelledby="ex-h">
        <p class="summit-mark"><svg viewBox="-12 -12 24 24" class="atlas"><path class="m-exam" d="M0 -9L9 7H-9Z"/><circle class="m-exam-dot" cx="0" cy="2" r="1.8"/></svg><span class="caps">Boss exam</span></p>
        <h2 class="summit-h" id="ex-h">Transformers, end to end</h2>
        <p>18 items in 45 minutes, closed book, no tutor. Every item is new: numeric answers, code to predict, explanations in your own words, and three items from earlier regions mixed in. It opens when all eight places are charted.</p>
        <ul class="summit-list">
          <li>Pass at 80%, or 15 of 18</li>
          <li>Retake after 3 days, with different items</li>
          <li>A pass turns the trig point green and the region's border solid</li>
        </ul>
      </section>
      <section class="summit is-build" aria-labelledby="bd-h">
        <p class="summit-mark"><svg viewBox="-12 -12 24 24" class="atlas"><rect class="m-capstone" x="-7" y="-7" width="14" height="14"/></svg><span class="caps">The build, after Training LLMs</span></p>
        <h2 class="summit-h" id="bd-h">Pretrain, fine-tune and measure a 10M-parameter GPT</h2>
        <p>18 hours over about two weeks. Uses this region's tokenizer and block, and the training loop from the next region. Reviewed against a rubric you can read now.</p>
      </section>
      <section class="leaves" aria-labelledby="lo-h">
        <h2 class="caps" id="lo-h">What this region leaves out</h2>
        <ul>
          <li><b>Recurrent networks</b> and state-space models. An elective in Neural networks.</li>
          <li><b>Fast attention kernels</b> such as FlashAttention. In ML systems, once you know what they speed up.</li>
          <li><b>Encoder-decoder models</b> for translation. Mentioned in Positions; not built.</li>
          <li><b>The 2014 to 2017 history.</b> In Further reading at the end of Attention.</li>
        </ul>
      </section>
    </aside>
  </div>
</main>
${tabbar("map")}
</body></html>`;
}
