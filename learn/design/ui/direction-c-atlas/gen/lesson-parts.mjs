// Content and components for the Tokenization lesson (tf.tokenization), shared by
// lesson.html (completed), lesson-start.html (opening state) and lab.html (full-screen lab).
import * as D from "./data.mjs";
import * as M from "./map.mjs";
import { tex, dtex, ic, glyph } from "./lib.mjs";

export const CORPUS = [
  ["low", 5], ["lower", 2], ["newest", 6], ["widest", 3],
];
export const MERGES = [["e", "s", 9], ["es", "t", 9], ["est", "_", 9], ["l", "o", 7], ["lo", "w", 7], ["n", "e", 6], ["ne", "w", 6], ["new", "est_", 6], ["low", "_", 5], ["w", "i", 3]];
export const LENGTHS = [95, 86, 77, 68, 61, 54, 48, 42, 36, 31, 28];
export function segment(word, k) {
  let toks = [...word, "_"];
  for (const [a, b] of MERGES.slice(0, k)) {
    const t = [];
    for (let i = 0; i < toks.length; i++) {
      if (i < toks.length - 1 && toks[i] === a && toks[i + 1] === b) { t.push(a + b); i++; } else t.push(toks[i]);
    }
    toks = t;
  }
  return toks;
}

// ---------- locator strip ----------
export function locator(o = {}) {
  const ls = D.trackLessons("tf");
  return `<div class="locator">
  <a class="loc-track" href="track.html"><span class="shield">TF</span><span>Transformers</span></a>
  <span class="loc-sep">${ic("right", "sm")}</span>
  <span class="loc-here">Tokenization</span>
  <ol class="loc-stops" aria-label="Places in this track">${ls.map((l, i) => `<li class="${l.id === "tf.tokenization" ? "is-here" : ""}" title="${l.title}"><span>${i + 1}</span></li>`).join("")}</ol>
  <span class="spacer"></span>
  <span class="loc-status">${o.status || ""}</span>
  <button class="btn sm secondary loc-tutor">${ic("tutor", "sm")}Tutor</button>
</div>`;
}

// ---------- header ----------
export function header() {
  return `<header class="l-head">
  <p class="l-kicker"><span class="shield">TF</span>Transformers · place 1 of 8 · <span class="spine">on the spine</span></p>
  <h1 class="l-title">Tokenization</h1>
  <p class="l-dek">How text becomes the integers a model reads, and why that choice decides how long every sequence is.</p>
  <ul class="l-meta">
    <li>${ic("clock", "sm")}22 min core</li><li>6 questions</li><li>1 lab</li><li>5 practice items</li><li>4 review cards</li>
  </ul>
  <dl class="l-needs">
    <div><dt>Needs</dt><dd>${glyph("mastered")}PyTorch tensors <span class="muted">mastered</span></dd><dd>${glyph("mastered")}Probability <span class="muted">mastered</span></dd></div>
    <div><dt>Opens</dt><dd>${glyph("locked")}Embeddings <span class="muted">next on the spine</span></dd><dd>${glyph("locked")}Cost and latency <span class="muted">Building with models</span></dd></div>
  </dl>
  <details class="objectives"${""}>
    <summary>After this lesson you can <span class="muted">(5 objectives, each tested in practice)</span></summary>
    <ol>
      <li>Implement BPE training and encoding from scratch.</li>
      <li>Predict how a word splits, given a merge table.</li>
      <li>Compute vocabulary size and embedding-table parameters.</li>
      <li>Explain why byte-level BPE never needs an unknown token.</li>
      <li>Estimate how the number of tokens changes the cost of attention.</li>
    </ol>
  </details>
</header>`;
}

// ---------- Socratic step pieces ----------
const wp = (n, state) => `<span class="wp wp-${state}" aria-hidden="true">${n}</span>`;
export const showMe = () => `<button class="btn quiet showme">${ic("eye", "sm")}Show me<span class="showme-note">recorded, costs nothing</span></button>`;

export function q1(state) {
  const opts = [
    ["A", "The integer of the most similar word in the list"],
    ["B", "One integer reserved for every word it does not know"],
    ["C", "A new integer, added to the list when the word arrives"],
    ["D", "None. It cannot read the sentence"],
  ];
  const picked = state === "open-picked" ? "A" : state === "done" ? "A" : null;
  const head = `<p class="q-label">${wp("1", state === "done" ? "detour" : "open")}<span>Q1 · Before any explanation</span></p>
    <p class="q-text">A model can only read integers from a fixed list. Suppose the list is the 50,000 most frequent words in its training text, one integer each. The model now meets <i>unfollowable</i>, which never appeared in that text. Which integer does it use?</p>`;
  const choices = `<ol class="choices" role="radiogroup" aria-label="Q1 answer">${opts.map(([k, t]) => {
    let cls = "choice"; let tag = "";
    if (picked === k) { cls += " is-picked"; tag = state === "done" ? '<span class="tag">your answer</span>' : ""; }
    if (state === "done" && k === "B") { cls += " is-answer"; tag = '<span class="tag know">the answer, after 1a</span>'; }
    return `<li class="${cls}" role="radio" aria-checked="${picked === k}"><span class="ck">${k}</span><span class="ct">${t}</span>${tag}</li>`;
  }).join("")}</ol>`;
  if (state !== "done") {
    return `<section class="step is-open" aria-labelledby="q1">${head.replace("<p class=\"q-text\">", '<p class="q-text" id="q1">')}${choices}
    <div class="q-actions"><button class="btn">Commit answer A</button>${showMe()}<span class="q-hint">Press <kbd>A</kbd>–<kbd>D</kbd>, then <kbd>Enter</kbd></span></div>
    </section>`;
  }
  return `<section class="step is-detour" aria-labelledby="q1">${head}${choices}
    <p class="q-commit">${ic("check", "sm")}Committed at 09:41</p>
    <div class="detour">
      <p class="q-label">${wp("1a", "followup")}<span>Follow-up · if that were so</span></p>
      <p class="q-text">Most similar by what measure? At this point the model has the 50,000 strings and nothing else: no meanings, those are what training will produce. Is <i>unfollowable</i> closest to <i>unfollow</i>, <i>unfold</i> or <i>table</i>, and what rule decides?</p>
      <div class="answer-text"><span class="at-label">You wrote</span>By spelling, unfollow. But that is a guess from letters. Nothing in the list says what any word means, so there is no rule for "similar".</div>
      <p class="q-commit">${ic("check", "sm")}Committed at 09:43</p>
    </div>
    <div class="idea"><p class="idea-label">Stated plainly</p>
      <p>There is no meaning to compare yet; meaning is what the model learns <em>from</em> the integers. So a word-level vocabulary reserves one integer, usually written <code>[UNK]</code>, for everything outside its list. <i>unfollowable</i>, every misspelling, every new product name and most of a Python file become the same <code>[UNK]</code>, and whatever they meant is gone before the model sees it.</p>
    </div>
  </section>`;
}

export function q2() {
  return `<section class="step is-right" aria-labelledby="q2">
    <p class="q-label">${wp("2", "right")}<span>Q2 · The other extreme</span></p>
    <p class="q-text" id="q2">Use one integer per character instead. About 100 characters cover English text, and nothing is ever unknown. How many integers does the word <i>tokenization</i> become?</p>
    <div class="numrow"><span class="numfield is-right" role="textbox" aria-label="Your answer">12</span><span class="unit">integers</span><span class="q-commit inline">${ic("check", "sm")}Committed</span></div>
    <p>Twelve, against one in the word-level list. Characters remove the unknown-word problem by making every sequence several times longer, and length is not free.</p>
  </section>`;
}

export function q3() {
  return `<section class="step is-shown" aria-labelledby="q3">
    <p class="q-label">${wp("3", "shown")}<span>Q3 · What length costs</span></p>
    <p class="q-text" id="q3">Attention, which you build in place 3, compares every position with every other position. A page is 300 tokens as words and 1,800 as characters. How many times more comparisons does attention make on the character version?</p>
    <div class="numrow"><span class="numfield is-empty" aria-label="Your answer">&nbsp;</span><span class="unit">times</span><span class="shown-tag">${ic("eye", "sm")}You chose Show me. Recorded: this step comes back in review on Saturday.</span></div>
    <p>Thirty-six. Six times the tokens is six squared times the comparisons:</p>
    <div class="math-display">${dtex("\\frac{n_{\\text{char}}^2}{n_{\\text{word}}^2} = \\left(\\frac{1800}{300}\\right)^2 = 36")}<span class="eqno">(1)</span></div>
    <p>So the units have to sit between words and characters: small enough that nothing is unknown, large enough that sequences stay short. The question is how to choose them from data.</p>
  </section>`;
}

// ---------- the lab ----------
export function chips(k, scale = 1) {
  const cw = 8.2, h = 26, gap = 4, pad = 7;
  const rows = CORPUS.map(([w, f], r) => {
    let x = 92; const y = 14 + r * 40;
    const toks = segment(w, k);
    const parts = toks.map((t) => {
      const shown = t.replace(/_/g, "▁");
      const tw = Math.max(22, shown.length * cw + pad * 2);
      const merged = t.replace(/_/g, "").length > 1 || (t.length > 1);
      const fresh = k > 0 && (t === MERGES[k - 1][0] + MERGES[k - 1][1]);
      const g = `<g class="chip${merged ? " is-merged" : ""}${fresh ? " is-fresh" : ""}" transform="translate(${x} ${y})"><rect width="${tw}" height="${h}" rx="3"/><text x="${tw / 2}" y="17.5">${shown.replace("▁", '<tspan class="eow">▁</tspan>')}</text></g>`;
      x += tw + gap; return g;
    }).join("");
    return `<text class="cw" x="0" y="${y + 17.5}">${w}</text><text class="cf" x="62" y="${y + 17.5}">×${f}</text>${parts}<text class="cn" x="${x + 8}" y="${y + 17.5}">${toks.length} × ${f} = ${toks.length * f}</text>`;
  }).join("");
  return `<svg class="lab-corpus" viewBox="0 0 470 170" role="img" aria-label="Corpus after ${k} merges">${rows}</svg>`;
}

export function lengthChart(k, opts = {}) {
  const W = 300, H = 150, l = 34, r = 10, t = 14, b = 26;
  const X = (i) => l + (i / 10) * (W - l - r), Y = (v) => t + (1 - (v - 20) / 80) * (H - t - b);
  const pts = LENGTHS.map((v, i) => [X(i), Y(v)]);
  const done = pts.slice(0, k + 1), ahead = pts.slice(k);
  const P = (a) => a.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  return `<svg class="lab-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Corpus length falls from 95 to 28 tokens over 10 merges; the first merges save the most.">
    ${[20, 40, 60, 80, 100].map((v) => `<line class="gl" x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${l - 6}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join("")}
    ${[0, 2, 4, 6, 8].map((i) => `<text class="ax" x="${X(i)}" y="${H - 8}" text-anchor="middle">${i}</text>`).join("")}
    ${opts.empty ? "" : `<path class="ln-ahead" d="${P(ahead)}"/><path class="ln" d="${P(done)}"/>
    ${done.map(([x, y], i) => `<circle class="pt" cx="${x}" cy="${y}" r="${i === k ? 4 : 2.4}"/>`).join("")}
    <text class="lbl" x="${X(k) + 6}" y="${Y(LENGTHS[k]) - 9}">${LENGTHS[k]} tokens</text>
    ${k > 0 ? `<text class="lbl sub" x="${X(k) + 6}" y="${Y(LENGTHS[k]) - 22}">−${LENGTHS[k - 1] - LENGTHS[k]} from merge ${k}</text>` : ""}`}
    <text class="ax-t" x="${l}" y="9">tokens in corpus</text><text class="ax-t" x="${W - r}" y="${H - 8}" text-anchor="end">10 merges</text>
  </svg>`;
}

export function mergeTable(k, opts = {}) {
  const rows = MERGES.slice(0, Math.max(k, 0)).map(([a, b, c], i) => `<tr${i === k - 1 ? ' class="is-last"' : ""}><td>${i + 1}</td><td class="mono">${a.replace("_", "▁")} + ${b.replace("_", "▁")}</td><td class="mono">${(a + b).replace("_", "▁")}</td><td class="tnum">${c}</td></tr>`).join("");
  const next = k < MERGES.length ? `<tr class="is-next"><td>${k + 1}</td><td class="mono">${MERGES[k][0]} + ${MERGES[k][1]}</td><td class="mono">${MERGES[k][0] + MERGES[k][1]}</td><td class="tnum">${MERGES[k][2]}</td></tr>` : "";
  return `<table class="merges"><thead><tr><th>#</th><th>pair</th><th>new</th><th>count</th></tr></thead><tbody>${opts.empty ? `<tr class="is-empty"><td colspan="4">Merges appear once you commit a prediction.</td></tr>` : rows + next}</tbody></table>`;
}

export function lab(state, o = {}) {
  // state: "predict" (before you touch) | "revealed"
  const k = state === "predict" ? 0 : 4;
  const predict = state === "predict";
  const record = predict ? "" : `<div class="lab-record">
      <p><span class="lr-label">You predicted</span><span class="pair is-wrong">l o</span><span>It occurs 7 times: low ×5, lower ×2.</span></p>
      <p><span class="lr-label">Then you counted</span><span class="pair is-right">e s</span><span>9 times: newest ×6, widest ×3. Merge 1 agrees. <span class="muted">s t and t ▁ also occur 9 times; ties go to the pair seen first.</span></span></p>
    </div>`;
  const pairs = [["l o", ""], ["o w", ""], ["e s", ""], ["w e", ""], ["s t", ""], ["e r", ""]];
  const predictPanel = predict ? `<div class="lab-predict" role="group" aria-labelledby="lp-q">
      <p class="q-label">${wp("4", "open")}<span>Q4 · Predict before you touch</span></p>
      <p class="q-text" id="lp-q">Count pairs of neighbouring symbols across the corpus, weighting each word by how often it occurs. Which pair becomes the first new symbol?</p>
      <div class="pair-choices" role="radiogroup">${pairs.map(([p], i) => `<button class="pair${i === 0 ? " is-picked" : ""}" role="radio" aria-checked="${i === 0}">${p}</button>`).join("")}<span class="pair-or">or type one</span><span class="numfield sm">&nbsp;</span></div>
      <div class="q-actions"><button class="btn">Commit prediction: l o</button>${showMe()}</div>
      <p class="lab-lock">${ic("key", "sm")}The controls open when you commit. The lab will answer the question.</p>
    </div>` : "";
  return `<figure class="lab${predict ? " is-predict" : ""}${o.full ? " is-full" : ""}" aria-labelledby="lab1-cap">
    <div class="lab-bar">
      <span class="lab-id">Lab 1</span><span class="lab-name">BPE tokenizer</span>
      <span class="spacer"></span>
      ${o.full ? `<a class="btn sm quiet" href="lesson.html">${ic("left", "sm")}Back to the lesson</a>` : `<button class="btn sm quiet">${ic("expand", "sm")}Full screen</button>`}
      <button class="btn sm quiet">${ic("reset", "sm")}Reset</button>
    </div>
    ${record}
    <div class="lab-body">
      <div class="lab-left">
        <p class="lab-h">Corpus <span class="muted">· word, count, symbols · ▁ ends a word</span></p>
        ${chips(k)}
        <div class="lab-stats">
          <div><span class="ls-k">Vocabulary</span><span class="ls-v tnum">${11 + k}</span><span class="ls-s">11 symbols + ${k} merges</span></div>
          <div><span class="ls-k">Corpus length</span><span class="ls-v tnum">${LENGTHS[k]}</span><span class="ls-s">${k ? `tokens, from 95` : "tokens"}</span></div>
        </div>
      </div>
      <div class="lab-right">
        <p class="lab-h">Merge table</p>
        ${mergeTable(k, { empty: predict })}
        ${lengthChart(k, { empty: predict })}
      </div>
      ${predictPanel}
    </div>
    <div class="lab-controls"${predict ? ' aria-disabled="true"' : ""}>
      <button class="iconbtn" aria-label="Step back"${predict ? " disabled" : ""}>${ic("back")}</button>
      <button class="btn sm"${predict ? " disabled" : ""}>${ic("step", "sm")}Next merge</button>
      <button class="iconbtn" aria-label="Play all merges"${predict ? " disabled" : ""}>${ic("play")}</button>
      <label class="slider"><span>Merges</span><span class="sl-track"><span class="sl-fill" style="width:${k * 10}%"></span><span class="sl-thumb" style="left:${k * 10}%"></span></span><span class="tnum">${k} / 10</span></label>
      <span class="lab-keys"><kbd>←</kbd><kbd>→</kbd> step · <kbd>Space</kbd> play</span>
    </div>
    <figcaption id="lab1-cap"><b>What to notice.</b> Each merge saves exactly as many tokens as the pair occurs, so the first merges save the most and later ones less. Vocabulary size is a trade between shorter sequences and a bigger embedding table.</figcaption>
  </figure>`;
}

// ---------- after the lab ----------
export function q5() {
  return `<section class="step is-right" aria-labelledby="q5">
    <p class="q-label">${wp("5", "right")}<span>Q5 · An unseen word, after 50,000 merges</span></p>
    <p class="q-text" id="q5">Run the same procedure on billions of words of real text for 50,000 merges. <i>unfollowable</i> still never appears in it. How does it come out?</p>
    <ol class="choices is-committed">
      <li class="choice"><span class="ck">A</span><span class="ct">As <code>[UNK]</code></span></li>
      <li class="choice is-picked is-answer"><span class="ck">B</span><span class="ct">In pieces that each became a symbol: <span class="mono">un · follow · able</span></span><span class="tag know">your answer</span></li>
      <li class="choice"><span class="ck">C</span><span class="ct">As twelve single characters</span></li>
      <li class="choice"><span class="ck">D</span><span class="ct">As one new symbol</span></li>
    </ol>
    <div class="idea is-main"><p class="idea-label">Stated plainly: byte-pair encoding</p>
      <p>What you just ran is <b>byte-pair encoding</b> (BPE). <em>Training</em> starts from single symbols and repeats one step a fixed number of times: count every adjacent pair across the corpus, weighted by how often each word occurs, and merge the most frequent pair everywhere. The output is an ordered merge table. <em>Encoding</em> new text splits it into single symbols and applies the merges in the order they were learned. Frequent words end up as one token, rare words as a few pieces, and nothing is unknown while every single symbol stays in the vocabulary.</p>
    </div>
    <p>Written out, merge ${tex("m")} picks the pair with the largest weighted count, where ${tex("f(w)")} is how often word ${tex("w")} occurs and ${tex("c_w(a,b)")} counts the pair inside it:</p>
    <div class="math-display">${dtex("(a,b)_m = \\operatorname*{arg\\,max}_{(a,b)} \\; \\sum_{w} f(w)\\, c_w(a,b)")}<span class="eqno">(2)</span></div>
    <p>Each merge adds one symbol, so a base alphabet ${tex("B")} and ${tex("M")} merges give ${tex("|V| = |B| + M")}. In the lab, ${tex("|B| = 11")} and four merges gave 15. The whole training loop fits in a screen:</p>
    <div class="code" role="region" aria-label="Python: train_bpe">
      <div class="code-bar"><span>train_bpe.py</span><span class="muted">Python</span><span class="spacer"></span><button class="btn sm quiet">${ic("copy", "sm")}Copy</button></div>
<pre><code><span class="k">from</span> collections <span class="k">import</span> Counter

<span class="k">def</span> <span class="f">train_bpe</span>(words: dict[tuple[str, ...], int], merges: int):
    rules = []
    <span class="k">for</span> _ <span class="k">in</span> <span class="f">range</span>(merges):
        pairs = Counter()
        <span class="k">for</span> word, freq <span class="k">in</span> words.items():
            <span class="k">for</span> a, b <span class="k">in</span> <span class="f">zip</span>(word, word[<span class="n">1</span>:]):
                pairs[a, b] += freq
        <span class="k">if not</span> pairs:
            <span class="k">break</span>
        best = <span class="f">max</span>(pairs, key=pairs.get)  <span class="c"># ties: first seen wins</span>
        rules.append(best)
        words = {<span class="f">merge</span>(w, best): f <span class="k">for</span> w, f <span class="k">in</span> words.items()}
    <span class="k">return</span> rules</code></pre>
    </div>
  </section>`;
}

export function q6() {
  return `<section class="step is-right" aria-labelledby="q6">
    <h2 class="l-h2" id="bytes">Bytes, so that nothing is ever unknown</h2>
    <p class="q-label">${wp("6", "right")}<span>Q6 · A smaller alphabet</span></p>
    <p class="q-text" id="q6">Your base alphabet is the 100 or so characters of English. A user pastes a sentence in Japanese and an emoji. Those characters are not in the alphabet, so they are unknown again. Which alphabet of exactly 256 symbols can spell every string a computer can store?</p>
    <div class="answer-text is-right"><span class="at-label">You wrote</span>The 256 possible byte values</div>
    <p>GPT-2 runs BPE on bytes. Its base alphabet is the 256 byte values, so any string, in any script, with emoji or broken encoding, has a spelling. Its vocabulary has 50,257 entries: 256 bytes, 50,000 merges and one end-of-text token (Radford et al., 2019).</p>
  </section>`;
}

export function budget() {
  return `<section class="prose">
    <h2 class="l-h2" id="budget">Vocabulary size is a budget</h2>
    <p>Every entry is a row in the embedding table, which you build in the next place. Llama 2 has 32,000 entries of 4,096 numbers each:</p>
    <div class="math-display">${dtex("32{,}000 \\times 4{,}096 \\approx 131\\text{M parameters}")}<span class="eqno">(3)</span></div>
    <p>Llama 3 8B uses 128,256 entries at the same width, 525 M parameters or about 6.5% of the model, spent so that the same text takes fewer tokens. Neither choice is settled as right; the trade from the lab holds at every scale.</p>
    <p>The model sees <i>strawberry</i> as a few tokens, not ten letters. A question about how many r's it contains asks about something the model was never shown directly. How much of the letter-counting and arithmetic trouble of language models comes from tokenization, and how much from elsewhere, is still argued.</p>
  </section>`;
}

// ---------- margin ----------
export const NOTES = {
  ties: `<aside class="note"><p class="note-h">Ties</p><p>Three pairs tie at 9 in this corpus. Libraries break ties by first occurrence or by sort order. Either works if training and encoding agree; a tokenizer that disagrees with itself encodes the same text two ways.</p></aside>`,
  utf8: `<aside class="note"><p class="note-h">Bytes per character</p><p>UTF-8 spells <i>é</i> with two bytes and most Chinese characters with three, so a byte-level tokenizer trained mostly on English spends more tokens per character elsewhere. That is a property of the training data, not of the language.</p></aside>`,
  gage: `<aside class="note"><p class="note-h">Where the name comes from</p><p>Gage (1994) introduced byte-pair encoding as a compression scheme: replace the most common pair of bytes with an unused byte, and repeat. Sennrich et al. (2016) applied it to words for translation.</p></aside>`,
};

export function tutor(o = {}) {
  return `<aside class="tutor${o.sheet ? " is-sheet" : ""}" aria-label="Tutor">
    <div class="tutor-bar">${ic("tutor", "sm")}<b>Tutor</b><span class="muted">on this lesson</span><span class="spacer"></span><button class="iconbtn sm-btn" aria-label="Close tutor">${ic("close", "sm")}</button></div>
    <p class="tutor-ground">Grounded in: Q1–Q3 · Lab 1 · §1</p>
    <div class="msg me"><p class="msg-who">You · on Q2</p><p>Why not use a bigger word list, a million words? Then almost nothing is unknown.</p></div>
    <div class="msg ai"><p class="msg-who">Tutor</p><p>Each entry is a row of 4,096 numbers in the embedding table. How many parameters is a million rows? And a word seen once in a billion words of text: how often does its row get trained?</p></div>
    <div class="msg me"><p class="msg-who">You</p><p>4.1 billion. And almost never.</p></div>
    <div class="msg ai"><p class="msg-who">Tutor</p><p>Then put that next to your answer to Q2. What would you change about the vocabulary now?</p></div>
    <p class="tutor-guard">${ic("key", "sm")}Q5 is still ahead of you. I will discuss it after you commit an answer.</p>
    <div class="tutor-input"><span>Ask about this paragraph</span><button class="iconbtn" aria-label="Send">${ic("send", "sm")}</button></div>
    <p class="tutor-foot">Uses your own API key, set in Settings. Off until you turn it on.</p>
  </aside>`;
}

// ---------- end of lesson ----------
export function practice() {
  return `<section class="practice" aria-labelledby="pr-h">
    <div class="sec-head"><h2 class="l-h2" id="pr-h">Practice</h2><p class="muted">5 items · 2 right, 1 to revisit, 2 left · these are the summary of the lesson</p></div>
    <article class="item is-right">
      <p class="item-meta"><span class="item-n">P1</span><span class="item-type">Predict the output</span><span class="muted">objective 2</span></p>
      <p class="item-q">Apply the merges <span class="mono">e s</span>, <span class="mono">es t</span>, <span class="mono">l o</span> in that order. How many tokens is <i>lowest</i>? Ignore the end-of-word marker.</p>
      <div class="numrow"><span class="numfield is-right">3</span><span class="unit">tokens</span><span class="verdict know">${ic("check", "sm")}Right</span></div>
      <p class="item-fb"><span class="mono">lo · w · est</span>. Merges apply in learned order, so <span class="mono">es</span> exists before <span class="mono">est</span> can form.</p>
    </article>
    <article class="item is-right">
      <p class="item-meta"><span class="item-n">P2</span><span class="item-type">Numeric</span><span class="muted">objective 3</span></p>
      <p class="item-q">A byte-level tokenizer has 31,744 merges and 2 special tokens. The model width is 2,048. How many parameters are in the embedding table?</p>
      <div class="numrow"><span class="numfield is-right wide">65,540,096</span><span class="unit">parameters</span><span class="verdict know">${ic("check", "sm")}Right</span></div>
      <p class="item-fb">${tex("(256 + 31{,}744 + 2) \\times 2{,}048 = 32{,}002 \\times 2{,}048")}.</p>
    </article>
    <article class="item is-wrong">
      <p class="item-meta"><span class="item-n">P3</span><span class="item-type">Choose and explain</span><span class="muted">objective 4</span></p>
      <p class="item-q">Why does GPT-2's tokenizer never output an unknown token?</p>
      <ol class="choices is-committed">
        <li class="choice is-picked is-wrongpick"><span class="ck">A</span><span class="ct">Its 50,257 entries cover every English word.</span><span class="tag due">your answer</span></li>
        <li class="choice is-answer"><span class="ck">B</span><span class="ct">Every string is a sequence of bytes, and all 256 bytes are in the vocabulary.</span><span class="tag know">answer</span></li>
        <li class="choice"><span class="ck">C</span><span class="ct">Unseen words map to the nearest known word by embedding distance.</span></li>
        <li class="choice"><span class="ck">D</span><span class="ct">It was trained on enough text to have seen every word.</span></li>
      </ol>
      <div class="misconception"><p class="mc-h">${ic("flag", "sm")}Misconception: the vocabulary is a dictionary</p>
        <p>A list of 50,257 entries cannot hold every word. Names, code, typos and other languages are unbounded, and many entries are fragments like <span class="mono">ing</span> or <span class="mono">▁the</span>, not words. What makes an unknown impossible is the fallback: whatever the merges cannot cover is spelled out byte by byte.</p>
        <p class="mc-next">This item returns in review on Saturday with a different string.</p>
      </div>
    </article>
    <article class="item is-todo"><p class="item-meta"><span class="item-n">P4</span><span class="item-type">Find the bug</span><span class="muted">objective 1 · 4 min</span></p><p class="item-q">An encoder applies merges in order of pair frequency in the new text, not in learned order. Write an input on which it disagrees with the trained tokenizer.</p><button class="btn sm secondary">Start P4</button></article>
    <article class="item is-todo"><p class="item-meta"><span class="item-n">P5</span><span class="item-type">Estimate</span><span class="muted">objective 5 · 2 min</span></p><p class="item-q">A tokenizer change cuts the tokens in a 6,000-character document from 2,000 to 1,500. By what fraction does the attention score computation shrink?</p><button class="btn sm secondary">Start P5</button></article>
  </section>`;
}

export function cards() {
  const cs = [
    ["Why", "Why does a word-level vocabulary lose information that a BPE vocabulary keeps?", "Fri 18 Dec"],
    ["What if", "What happens to sequence length and to the embedding table if you double the number of merges?", "Fri 18 Dec"],
    ["Predict", "Tokenize <i>lowest</i> with the merges e s, es t, l o, applied in order.", "Sun 20 Dec"],
    ["Why", "Why can byte-level BPE encode any string, including ones it never saw?", "Sun 20 Dec"],
  ];
  return `<section class="newcards" aria-labelledby="nc-h">
    <div class="sec-head"><h2 class="l-h2" id="nc-h">4 cards join your review</h2><p class="muted">Tokenization turns green on the map after its first review, and counts as mastered after a good review 3 or more days from today.</p></div>
    <ol class="cardlist">${cs.map(([t, q, d]) => `<li class="icard"><span class="ic-type">${t}</span><p>${q}</p><span class="ic-due">${ic("today", "sm")}${d}</span></li>`).join("")}</ol>
  </section>`;
}

export function sources() {
  return `<section class="sources" aria-labelledby="src-h">
    <h2 class="l-h2" id="src-h">Sources</h2>
    <ol>
      <li>Rico Sennrich, Barry Haddow, Alexandra Birch. 2016. <i>Neural Machine Translation of Rare Words with Subword Units.</i> ACL. <span class="mono">arXiv:1508.07909</span>. The corpus in Lab 1 is their example.</li>
      <li>Philip Gage. 1994. <i>A New Algorithm for Data Compression.</i> The C Users Journal 12(2).</li>
      <li>Alec Radford, Jeffrey Wu, Rewon Child, David Luan, Dario Amodei, Ilya Sutskever. 2019. <i>Language Models are Unsupervised Multitask Learners.</i> OpenAI. Byte-level BPE, the 50,257-entry vocabulary.</li>
      <li>Taku Kudo, John Richardson. 2018. <i>SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing.</i> EMNLP System Demonstrations. <span class="mono">arXiv:1808.06226</span>.</li>
    </ol>
  </section>`;
}

export function whereNext() {
  return `<section class="wherenext" aria-labelledby="wn-h">
    <h2 class="l-h2" id="wn-h">Where this sits</h2>
    <div class="wn-grid">
      <div class="wn-map">${M.renderNeighbourhood("tf.tokenization", { w: 420, h: 170 })}</div>
      <div class="wn-next">
        <p class="caps muted">Next on your route</p>
        <a class="nextcard" href="#"><span class="shield">TF</span><span><b>Embeddings</b><span>18 min core · lab · 2 of 8</span></span>${ic("right")}</a>
        <p class="wn-sub">Your four new cards are due from tomorrow. Today's queue: 12 cards, about 9 minutes.</p>
        <a class="btn secondary" href="map.html">${ic("map", "sm")}See it on the map</a>
      </div>
    </div>
  </section>`;
}

export function rail(state) {
  const items = state === "start"
    ? [["1", "open", "Q1 · Before any explanation"], ["2", "ahead", "Q2 · The other extreme"], ["3", "ahead", "Q3 · What length costs"], ["4", "ahead", "Lab · Which pair merges first"], ["5", "ahead", "Q5 · An unseen word"], ["", "ahead-idea", "The idea, stated plainly"], ["6", "ahead", "Q6 · A smaller alphabet"], ["", "ahead-idea", "Vocabulary size is a budget"], ["", "ahead-idea", "Practice · 5 items"]]
    : [["1", "detour", "Q1 · Before any explanation", "detour via 1a"], ["2", "right", "Q2 · The other extreme"], ["3", "shown", "Q3 · What length costs", "shown"], ["4", "detour", "Lab · Which pair merges first", "predicted l o"], ["5", "right", "Q5 · An unseen word"], ["", "idea", "The idea: byte-pair encoding"], ["6", "right", "Q6 · A smaller alphabet"], ["", "idea", "Vocabulary size is a budget"], ["", "idea", "Practice · 2 of 5 right"], ["", "idea", "4 review cards"], ["", "idea", "Sources"]];
  const loc = M.renderField({ id: "loc", view: [560, 112, 240, 200], labels: ["tf.tokenization", "tf.embeddings", "tf.attention", "dl.mlp", "dl.backprop", "llm.pretraining", "llm.data", "tf.multi-head", "dl.cnn"], here: "tf.tokenization", frame: false, milestones: false, regionLabels: false, contourLabels: false, uncharted: false, exams: false, nodeR: 4, title: "Where Tokenization sits on the map", desc: "Tokenization is the first place in Transformers, between Neural networks to the west and Training LLMs to the east." });
  return `<nav class="rail" aria-label="This lesson">
    <p class="caps muted">Your route through this lesson</p>
    <ol class="rail-route is-${state}">${items.map(([n, s, t, sub]) => `<li class="rr rr-${s}"><span class="rr-wp">${n}</span><span class="rr-t">${t}${sub ? `<span class="rr-sub">${sub}</span>` : ""}</span></li>`).join("")}</ol>
    <div class="rail-map"><p class="caps muted">On the map · grid H2</p>${loc}<a class="rail-link" href="map.html">Open the map ${ic("right", "sm")}</a></div>
  </nav>`;
}
