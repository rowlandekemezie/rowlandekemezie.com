// tf.attention: lesson start, lesson in progress (lab at Q2), free-text self-match, lesson close, lesson edges.
import { tex, texd, md, head, foot, page, icon, lg, rm, NAME, statusLine, stateOfLesson, legend, momentNote, esc } from "./lib.mjs";
import { L, T, S, CURRENT, daysAgo, lastReviewedDays, fmtDate, NOW, shortTitle } from "./data.mjs";
import { keyPlane, valuePlane, weightStrip, attnStateLine, attend, f2 } from "./figs.mjs";

const LES = L[CURRENT];
const TR = T[LES.track];
const idx = TR.lessons.findIndex((l) => l.id === CURRENT) + 1;
const NEXT = TR.lessons[idx];
const PREV = TR.lessons[idx - 2];
const crumbs = [{ t: "Map", href: "map.html" }, { t: TR.name, href: "track.html" }, { t: LES.title }];
const W = attend([0.5, 0.3]).w;

export const lessonHeader = () => `
  <header class="lesson__head">
    <p class="kicker"><span class="label">${TR.name} · lesson ${idx} of ${TR.lessons.length}</span></p>
    <h1>${LES.title}</h1>
    <p class="lead promise">${md(LES.promise)}</p>
    <div class="meta-row"><span>${icon("clock")} ${LES.read} min reading</span><span>${LES.practice} min practice</span><span>6 questions</span><span>1 lab</span><span>6 practice items</span></div>
  </header>`;

const reqList = (full) => `<ol class="req">${LES.prereq.map((id) => {
  const s = S[id], st = stateOfLesson(s);
  const fadeNote = s.fading ? `<span class="faint">${full ? ` May have faded (last reviewed ${lastReviewedDays(id)} days ago). <a href="review.html">Refresh: ${id === "dl.backprop" ? 5 : 4} cards, about 2 min</a>` : " fading"}</span>` : "";
  return `<li>${lg(st, { fading: s.fading })}<span><a class="xref" href="track.html">${md(L[id].title)}</a>${fadeNote}</span></li>`;
}).join("")}</ol>`;

export const lessonAside = (full = false, extra = "") => `
  <aside class="in-margin lesson__aside" aria-label="About this lesson">
    <div><span class="label">After this lesson you can</span><ol class="objs">${LES.objText.map((o) => `<li><span>${md(o)}</span></li>`).join("")}</ol></div>
    <div><span class="label">Uses</span>${reqList(full)}</div>
    ${extra}
  </aside>`;

const opt = (name, l, t, { checked = false, struck = false, verdict = "", mark = "" } = {}) =>
  `<label class="opt"${struck ? " data-struck" : ""}${verdict ? ` data-verdict="${verdict}"` : ""}><input type="radio" name="${name}" value="${l}"${checked ? " checked" : ""}><span class="opt__l">${l}</span><span>${t}${mark}</span></label>`;

const Q1_TEXT = `“The trophy did not fit in the suitcase because it was too big.” A recurrent network has carried the sentence in one vector of 512 numbers, overwritten a little at every word. <span class="qa__ask">When it reaches “it”, which word does that vector hold more precisely, “trophy” or “suitcase”?</span>`;
const Q1_OPTS = [["a", "trophy"], ["b", "suitcase"], ["c", "Both equally: the vector holds the whole sentence"]];

const railSteps = (cur) => {
  const steps = [
    ["q1", "follow", "Q1", "What one vector keeps"],
    ["q2", "follow", "Q2", "Lab: which key wins"],
    ["q3", "first", "Q3", "What each word hands over"],
    ["q4", "shown", "Q4", "Scores into weights"],
    ["q5", "first", "Q5", "The spread of q·k"],
    ["q6", "open", "Q6", "Keeping the future out"],
  ];
  return `<ol class="steps">${steps.map(([id, k, q, t], i) => {
    const n = i + 1, state = n < cur ? "done" : n === cur ? "current" : "sealed";
    return `<li data-s="${state}">${n < cur ? rm(k) : n === cur ? rm("open") : `<span></span>`}${n <= cur ? `<a href="#${id}"${n === cur ? ' aria-current="step"' : ""}>${q} ${t}</a>` : `<span>${q} ${t}</span>`}</li>`;
  }).join("")}
    <li data-s="sealed"><span></span><span>Practice · 6 items</span></li>
    <li data-s="sealed"><span></span><span>Close and cards</span></li></ol>`;
};

const tutorNote = () => `<span class="note tutor" role="complementary" aria-label="Tutor, on this paragraph">
  <span class="tutor__head"><span class="label">Tutor</span><button class="icon-btn" type="button" aria-label="Close tutor">${icon("close")}</button></span>
  <span class="tutor__scope" style="display:block"><span style="display:block">Asks before it tells. Sees §1–§2 and your answers to Q1–Q5. Q6 is open, so it will not give Q6’s answer.</span><span class="faint" style="display:block;margin-top:.3em">Grounded in: Q1–Q5 · Lab 1 · §1–§2</span></span>
  <span class="tutor__level"><span>Help level 1 of 3</span><button class="linkbtn" type="button">More help</button></span>
  <span class="tutor__msg tutor__msg--you" style="display:block"><b>You</b>Why divide by √d and not by d? Dividing by d looks cleaner.</span>
  <span class="tutor__msg" style="display:block"><b>Tutor</b>At ${tex("d = 64")}, what is the standard deviation of ${tex("q \\cdot k")}? Now divide by 64 instead of 8. What spread do the scores have, and what does a softmax do with scores that close together?</span>
  <span class="tutor__input"><input type="text" aria-label="Answer the tutor" placeholder="Answer the tutor…"><button class="icon-btn" type="button" aria-label="Send">${icon("arrow")}</button></span>
  <span class="tutor__foot" style="display:block">Optional, off by default. Runs on the model you set in Settings: this lesson, your answers in it and your messages go to localhost:11434.</span>
</span>`;

export const labPlate = ({ state = "revealed" } = {}) => {
  const revealed = state === "revealed", follow = state === "followup", predict = state === "predict";
  return `
<figure class="fig fig--wide plate" id="lab1" aria-labelledby="lab1-cap" data-lab="attention-lab" data-state="${state}">
  <div class="plate__head"><span class="label">Lab 1</span><span class="caption">Attention is scored by dot products. Drag q and watch the weights.</span>
    <span class="tools"><a class="btn btn--quiet" href="lab.html" aria-label="Open the lab full screen">${icon("expand")}<span class="hide-sm">Full screen</span></a></span></div>
  <div class="plate__body">
    <div class="plate__stage">
      <div class="planes">
        <figure>${keyPlane({ showScores: !predict, mark: revealed || follow ? 5 : null, id: `kp-${state}` })}<figcaption>Keys and the query. ${predict ? "Drag q, or use the arrow keys, once you have answered." : "Scores q·k printed beside each key."}</figcaption></figure>
        <figure>${valuePlane({ revealed, id: `vp-${state}` })}<figcaption>Values and their hull. ${revealed ? "The ring is the output: a weighted average, so always inside the hull." : "The output appears when you answer."}</figcaption></figure>
      </div>
      ${weightStrip({ predicted: revealed || follow ? 5 : null, revealed })}
      ${predict ? `<div class="cover" style="top:auto;height:7.5rem;bottom:0"><div class="cover__in">Weights appear when you commit Q2.</div></div>` : ""}
    </div>
    <div class="plate__side">
      ${revealed ? `<div class="pvm"><span class="label">Prediction against measurement</span>
        <dl><dt>Your first answer</dt><dd class="you">mat</dd><dt>Most attention</dt><dd>cat ${f2(W[1])}</dd><dt>mat gets</dt><dd>${f2(W[5])}</dd><dt>q·k, cat · mat</dt><dd>0.72 · 0.21</dd></dl>
        mat is the nearest key, but its dot product with q is a third of cat’s. Length counts as well as direction.</div>
      <div><span class="label">What to notice</span>Drag q outward along the same line to length 3. cat’s weight rises towards 0.8; mat never passes 0.21.</div>` : follow ? `<div><span class="label">Show scores is on</span>Read q·k beside each key. The weights stay hidden until you answer Q2 again.</div>` : `<div><span class="label">Predict first</span>The controls work once you commit Q2. <button class="linkbtn" type="button">Skip to the controls</button></div>`}
    </div>
  </div>
  <div class="ctl-row" style="margin-top:var(--s3)"${predict ? ' title="Answer the question to use the controls."' : ""}>
    <label class="switch ctl"${predict ? ' aria-disabled="true"' : ""}><input type="checkbox"${!predict ? " checked" : ""}${predict ? ' aria-disabled="true" aria-describedby="lab1-why"' : ""}><span class="switch__track"></span>Show scores</label>
    <label class="switch ctl"${predict ? ' aria-disabled="true"' : ""}><input type="checkbox" checked${predict ? ' aria-disabled="true"' : ""}><span class="switch__track"></span>Scale 1/√d</label>
    <label class="switch ctl"${predict ? ' aria-disabled="true"' : ""}><input type="checkbox"${predict ? ' aria-disabled="true"' : ""}><span class="switch__track"></span>Causal mask</label>
    <button class="btn btn--quiet ctl" type="button"${predict ? ' aria-disabled="true"' : ""}>${icon("reset")}Reset</button>
    ${predict ? `<span class="lab-inert" id="lab1-why">Answer the question to use the controls.</span>` : ""}
  </div>
  <div class="stateline"><p aria-live="polite">${revealed ? attnStateLine([0.5, 0.3]) : "Query (0.50, 0.30), length 0.58. Weights hidden until you answer."}</p><details class="astable"><summary>Show as table</summary>
    <table class="tbl"><thead><tr><th>Token</th><th class="r">Key</th><th class="r">q·k</th><th class="r">Weight</th></tr></thead><tbody>${["the₁", "cat", "sat", "on", "the₂", "mat"].map((t, i) => `<tr><td>${t}</td><td class="r">(${[[-1.0, 0.2], [0.9, 0.9], [0.2, -1.0], [-0.6, -0.6], [-0.9, 0.4], [0.3, 0.2]][i].map((x) => x.toFixed(1)).join(", ")})</td><td class="r">${revealed || follow ? attend([0.5, 0.3]).raw[i].toFixed(2) : "?"}</td><td class="r">${revealed ? f2(W[i]) : "?"}</td></tr>`).join("")}</tbody></table></details></div>
  <figcaption class="fig__cap" id="lab1-cap"><span class="label">Figure 1</span>Six keys in two dimensions (${tex("d = 2")}), scaled by ${tex("1/\\sqrt{2}")}. The query comes from “mat”. Arrows are keys, the heavy arrow is ${tex("q")}; on the right, values, their hull and the output.</figcaption>
</figure>`;
};

// ---------- the Socratic exchange, answered up to Q5, Q6 open ----------
const q1Done = () => `
<section class="qa" id="q1" aria-label="Question 1: right after a follow-up">
  <fieldset class="qa__turn" disabled><legend class="qa__q"><span class="qa__mark">Q1 ${rm("follow")}</span>${Q1_TEXT}</legend>
    <div class="opts opts--row">${Q1_OPTS.map(([l, t]) => opt("q1", l, t, { checked: l === "b", struck: l === "c" })).join("")}</div></fieldset>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p><s>(c) Both equally: the vector holds the whole sentence</s><span class="qa__meta">09:25</span></p></div>
  <div class="qa__turn"><span class="qa__mark">Q1′</span><p><span class="qa__tag">Follow-up to (c)</span>The same 512 numbers must also carry a 2,000-word document. <span class="qa__ask">Can every word in it survive intact?</span></p></div>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>No, not in 512 numbers<span class="qa__meta">09:26 · answered, not graded</span></p></div>
  <div class="qa__turn"><span class="qa__mark">Q1</span><p><span class="qa__again">Asked again</span><span class="qa__ask">Which word does the vector hold more precisely, “trophy” or “suitcase”?</span></p></div>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>(b) suitcase<span class="qa__meta">09:27 · changed after Q1′</span></p></div>
  <div class="qa__turn reveal"><p>Yes. By “it”, the vector has been overwritten once since “suitcase” and seven times since “trophy”. Yet “it” needs “trophy”. One fixed vector holds recent words best, so the word a pronoun points back to is often the one it holds worst.</p></div>
</section>`;

const q2Done = () => `
<p>Attention removes the bottleneck. The word that needs context looks back at every earlier word directly and scores each one. Each earlier word ${tex("j")} offers a <b>key</b> ${tex("k_j")}, a vector of ${tex("d")} numbers; the word doing the looking brings a <b>query</b> ${tex("q")}. The score is the dot product ${tex("q \\cdot k_j")}, and a softmax turns the scores into weights. Figure 1 draws six keys in two dimensions and one query. Answer Q2 before you move anything.</p>
<section class="qa" id="q2" aria-label="Question 2, the lab: right after a follow-up">
  <fieldset class="qa__turn" disabled><legend class="qa__q"><span class="qa__mark">Q2 ${rm("follow")}</span>The keys and the query ${tex("q = (0.5, 0.3)")} are drawn in Figure 1. <span class="qa__ask">Which token gets the most attention from this query?</span></legend>
    <div class="opts opts--row">${[["a", "cat"], ["b", "mat"], ["c", "sat"], ["d", "on"]].map(([l, t]) => opt("q2", l, t, { checked: l === "a", struck: l === "b" })).join("")}</div></fieldset>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p><s>(b) mat</s><span class="qa__meta">09:29 · placed on Figure 1</span></p></div>
  <div class="qa__turn"><span class="qa__mark">Q2′</span><p><span class="qa__tag">Follow-up to (b)</span>Attention scores are dot products. Turn on <b>Show scores</b>: <span class="qa__ask">which is larger, q·k for cat or for mat?</span></p></div>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>cat: 0.72 against 0.21<span class="qa__meta">09:31 · answered, not graded</span></p></div>
  <div class="qa__turn"><span class="qa__mark">Q2</span><p><span class="qa__again">Asked again</span><span class="qa__ask">Which token gets the most attention from this query?</span></p></div>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>(a) cat<span class="qa__meta">09:31 · changed after Q2′</span></p></div>
  <div class="qa__turn reveal"><p><span class="predicted">You predicted mat; the lab gives cat ${f2(W[1])}, mat ${f2(W[5])}</span>A dot product rewards length as well as direction. cat’s key is long and points the way ${tex("q")} points, so it wins although mat’s key sits nearer. The query is short, so the weights stay flat: no token gets a third.</p></div>
</section>
${labPlate({ state: "revealed" })}`;

const q3Done = () => `
<p>Scoring is half the job. Once “it” has weighed every earlier word, it takes a mix of something from each.</p>
<section class="qa" id="q3" aria-label="Question 3: right first try">
  <div class="qa__turn"><span class="qa__mark">Q3 ${rm("first")}</span><p>The key decides how much of each word “it” takes. <span class="qa__ask">What should each word hand over once it is chosen, and should that be the same vector as its key?</span></p></div>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You wrote</span><p class="wrote"><span class="label">Frozen at 09:33</span>Its content. Probably a separate vector, since what makes a word match the question isn’t what it should pass on.</p></div>
  <fieldset class="qa__turn" disabled><legend class="qa__q"><span class="qa__mark">Match</span><span class="qa__ask">Which is closest to what you wrote?</span></legend>
    <div class="opts">${opt("q3m", "a", "The key itself: one vector can do both jobs.")}${opt("q3m", "b", "A second vector: what makes a word match differs from what it passes on.", { checked: true })}${opt("q3m", "c", "Something else")}</div></fieldset>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>(b)<span class="qa__meta">09:34 · your pick is the match; nothing checks it</span></p></div>
  <div class="qa__turn reveal"><p>That second vector is the <b>value</b> ${tex("v_j")}. Query, key and value are the word’s embedding times three learned matrices: ${tex("q = xW_Q")}, ${tex("k = xW_K")}, ${tex("v = xW_V")}. The features that make “trophy” match “what was too big?” need not be the features it should pass on.</p></div>
</section>`;

const q4Shown = () => `
<h2 id="s1"><span class="secno">§1</span>Every output is a weighted average of values</h2>
<p>With a score ${tex("s_{ij}")} for every pair, token ${tex("i")} outputs<label class="ref" for="sn1" title="Note 1">1</label><input type="checkbox" class="note-toggle" id="sn1"><span class="note" id="note1"><span class="n">1</span>The softmax in (1) is the one that turned logits into class probabilities in logistic regression. Adding the same number to every score leaves the weights unchanged; multiplying them does not, and §2 turns on that difference.</span></p>
${texd("o_i \\;=\\; \\sum_{j} \\alpha_{ij}\\, v_j, \\qquad \\alpha_{ij} \\;=\\; \\frac{\\exp(s_{ij})}{\\sum_{m} \\exp(s_{im})}", 1, "\\begin{aligned} o_i &= \\sum_{j} \\alpha_{ij}\\, v_j \\\\[4pt] \\alpha_{ij} &= \\frac{\\exp(s_{ij})}{\\sum_{m} \\exp(s_{im})} \\end{aligned}")}
<section class="qa" id="q4" aria-label="Question 4: shown">
  <div class="qa__turn"><span class="qa__mark">Q4 ${rm("shown")}</span><p>The scores for three words are 2, 1 and 0. Turn them into positive weights that sum to 1. <span class="qa__ask">What weight does the first word get?</span></p></div>
  <div class="qa__turn qa__turn--shown"><span class="qa__mark">Shown</span><p><span class="qa__shown-tag">Show me · 09:36</span>${tex("e^{2} / (e^{2} + e^{1} + e^{0}) = 7.39 / 11.11 = 0.665")}. The others get 0.245 and 0.090. Dividing by the sum alone gives ${tex("2/3, 1/3, 0")}, and a score of ${tex("-1")} would get a negative weight.<span class="note"><span class="note__head">Show me</span>It changes no review schedule and no mastery level. It is recorded for the lesson close and the tutor, and practice adds an item on this objective when one is spare.</span></p></div>
</section>`;

const q5Done = () => `
<h2 id="s2"><span class="secno">§2</span>Why the scores are divided by √d</h2>
<p>In Figure 1, ${tex("d = 2")} and every score is small. Real heads are wider: 64 or 128 numbers per query and key.</p>
<section class="qa" id="q5" aria-label="Question 5: right first try">
  <div class="qa__turn"><span class="qa__mark">Q5 ${rm("first")}</span><p>${tex("q")} and ${tex("k")} each have 256 independent components with mean 0 and variance 1. <span class="qa__ask">What is the standard deviation of ${tex("q \\cdot k")}?</span></p></div>
  <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p><span class="mono">16</span><span class="qa__meta">09:41</span></p></div>
  <div class="qa__turn reveal"><p>Variances of independent terms add: 256 terms of variance 1 give variance 256, standard deviation 16. Scores that far apart make the softmax nearly one-hot, and the gradient to every other key nearly vanishes.</p></div>
</section>
<div class="idea" role="note" aria-label="The idea"><span class="label">The idea</span>
  <p>Divide every score by ${tex("\\sqrt{d}")}. <span class="hl">The scaled score has variance 1 at any width</span>, so the softmax stays soft and every key keeps a gradient.<span class="note mine"><span class="note__head">Your note</span>Same move as initialisation: keep the variance at 1 through every layer.</span></p>
</div>
${texd("\\operatorname{Var}(q \\cdot k) \\;=\\; \\sum_{m=1}^{d} \\operatorname{Var}(q_m k_m) \\;=\\; d", 2)}
<p class="tutor-anchor">${tutorNote()}So the score matrix for a whole sequence is ${tex("QK^{\\top}/\\sqrt{d}")}, one row per query, and the layer outputs ${tex("\\operatorname{softmax}(QK^{\\top}/\\sqrt{d})\\,V")}. Without the ${tex("\\sqrt{d}")} training still runs, but keys that lose at initialisation get almost no signal to improve. <button class="ask-btn" type="button">${icon("ask")}Ask about this paragraph</button></p>`;

const q6Open = (sticky = true) => `
<section class="qa" id="q6" data-state="open" aria-label="Question 6, open">
  <fieldset class="qa__turn"><legend class="qa__q"><span class="qa__mark">Q6 ${rm("open")}</span>Training processes all 1,024 positions of a sequence in one pass. <span class="qa__ask">What stops position 10 from reading token 11, the token it must predict?</span></legend>
    <div class="opts">${opt("q6", "a", "Nothing is needed: the model only sees the past.")}${opt("q6", "b", "A mask that sets the scores to later positions to −∞ before the softmax.", { checked: true })}${opt("q6", "c", "The softmax gives later positions zero weight on its own.")}</div>
  </fieldset>
  <div class="qa__commit${sticky ? " qa__commit--sticky" : ""}"><button class="btn btn--pen" type="button">Commit (b)<span class="k">↵</span></button><button class="btn btn--quiet" type="button">Show me</button><span class="hint kbd-hint"><kbd>J</kbd> <kbd>K</kbd> next and previous question</span></div>
</section>
<div class="fold" aria-label="Sealed until you commit Q6"><span class="fold__tab">${icon("lock")}Sealed until you commit Q6</span>
  <p class="manifest"><span><b>2</b> paragraphs</span><span><b>1</b> equation</span><span><b>1</b> listing</span><span><b>1</b> side note</span><span>about <b>6</b> min</span></p>
  <ul class="fold__list"><li><span class="k">§3</span><span>Attention in a dozen lines of PyTorch</span><span class="faint">listing</span></li><li><span class="k">§4</span><span>The cost grows with the square of the length</span><span class="faint">2 paragraphs</span></li><li><span class="k">Then</span><span>Practice: 6 items, graded</span><span class="faint">${LES.practice} min</span></li></ul>
</div>`;

export function lessonPage() {
  const body = `
${head({ crumbs })}
<main class="book lesson" id="main">
  <nav class="rail" aria-label="In this lesson"><div class="rail__stick"><span class="label">In this lesson</span>${railSteps(6)}
    <div class="rail__meta"><span>About 31 minutes left: 6 reading, 25 practice</span><span>Saved at every answer. Leave and it reopens at Q6.</span></div></div></nav>
  ${lessonHeader()}
  ${lessonAside()}
  <article class="prose" aria-label="Lesson">
    ${q1Done()}${q2Done()}${q3Done()}${q4Shown()}${q5Done()}${q6Open()}
  </article>
  <div class="lesson-foot">${statusLine("09:43")}<nav class="pager" aria-label="Lessons" style="border:0;padding:0;grid-template-columns:auto auto;gap:var(--s5)"><a href="track.html"><span class="label">Previous</span><span class="small">${md(PREV.title)}</span></a><a class="next" href="track.html"><span class="label">Next · ${NEXT.read + NEXT.practice} min</span><span class="small">${md(NEXT.title)}</span></a></nav></div>
</main>
${foot({ status: false })}`;
  return page({ title: `${LES.title} · ${NAME}`, body, live: "Q5 committed: right first try. Q6 is open." });
}

// ---------- lesson start: Q1 first, on the first screen at 375 ----------
export function lessonStartPage() {
  const css = `@media (max-width: 600px) { .lesson__head .meta-row { display: none; } .lesson__head .promise { font-size: var(--fs-body); } }`;
  const body = `
${head({ crumbs })}
<main class="book lesson" id="main">
  <nav class="rail" aria-label="In this lesson"><div class="rail__stick"><span class="label">In this lesson</span>${railSteps(1)}
    <div class="rail__meta"><span>About ${LES.read + LES.practice} minutes: ${LES.read} reading, ${LES.practice} practice</span><span>Saved at every answer.</span></div></div></nav>
  ${lessonHeader()}
  ${lessonAside(true, `<div class="side"><span class="label">How the questions work</span>Answer before you read on. A wrong answer gets a follow-up question, then the first question again. Show me reveals the answer and changes no review schedule and no mastery level.</div>`)}
  <article class="prose" aria-label="Lesson">
    <section class="qa" id="q1" data-state="open" aria-label="Question 1, open">
      <fieldset class="qa__turn"><legend class="qa__q"><span class="qa__mark">Q1 ${rm("open")}</span>${Q1_TEXT}</legend>
        <div class="opts opts--row">${Q1_OPTS.map(([l, t]) => opt("q1", l, t, { checked: l === "b" })).join("")}</div></fieldset>
      <div class="qa__commit qa__commit--sticky"><button class="btn btn--pen" type="button">Commit (b) suitcase<span class="k">↵</span></button><button class="btn btn--quiet" type="button">Show me</button></div>
    </section>
    <div class="fold" aria-label="Sealed until you commit Q1"><span class="fold__tab">${icon("lock")}Sealed until you commit Q1</span>
      <p class="manifest"><span><b>1</b> paragraph</span><span><b>Q2</b> and <b>Lab 1</b></span><span>about <b>3</b> min to the lab</span></p>
    </div>
  </article>
</main>
${foot()}`;
  return page({ title: `${LES.title} · ${NAME}`, body, css });
}

// ---------- free-text self-match, open ----------
export function selfMatchPage() {
  const body = `
${head({ crumbs })}
<main class="book lesson" id="main">
  <nav class="rail" aria-label="In this lesson"><div class="rail__stick"><span class="label">In this lesson</span>${railSteps(3)}</div></nav>
  ${lessonHeader()}
  <aside class="in-margin lesson__aside" aria-label="About this step">
    <div class="side"><span class="label">Why you pick</span>No model reads your answer. You compare your own words with the candidates and pick the closest. Nothing checks the pick: questions in a lesson are for learning, so they count towards no grade.</div>
    <div class="side"><span class="label">If you pick “Something else”</span>You get a follow-up question, then Q3 again in your own words.</div>
  </aside>
  <article class="prose" aria-label="Lesson">
    ${momentNote("State shown: Q3 committed at 09:33, before the pick. Q1 and Q2 are above, folded.")}
    <section class="qa" id="q3" data-state="open" aria-label="Question 3, choose the closest answer">
      <div class="qa__turn"><span class="qa__mark">Q3 ${rm("open")}</span><p>The key decides how much of each word “it” takes. <span class="qa__ask">What should each word hand over once it is chosen, and should that be the same vector as its key?</span></p></div>
      <div class="qa__turn qa__turn--you"><span class="qa__mark">You wrote</span><p class="wrote"><span class="label">Frozen at 09:33 · 104 characters</span>Its content. Probably a separate vector, since what makes a word match the question isn’t what it should pass on.</p></div>
      <fieldset class="qa__turn"><legend class="qa__q"><span class="qa__mark">Match</span><span class="qa__ask">Which is closest to what you wrote?</span> <span class="faint small">Order shuffled for this run.</span></legend>
        <div class="opts">${opt("q3m", "a", "The key itself: one vector can do both jobs.")}${opt("q3m", "b", "A second vector: what makes a word match differs from what it passes on.", { checked: true })}${opt("q3m", "c", "Something else")}</div></fieldset>
      <div class="qa__commit qa__commit--sticky"><button class="btn btn--pen" type="button">This one is closest: (b)<span class="k">↵</span></button><button class="btn btn--quiet" type="button">Show me</button></div>
    </section>
    <div class="fold" aria-label="Sealed until you pick"><span class="fold__tab">${icon("lock")}Sealed until you pick</span><p class="manifest"><span><b>1</b> paragraph</span><span>§1 and <b>1</b> equation</span><span>about <b>3</b> min</span></p></div>
  </article>
</main>
${foot()}`;
  return page({ title: `Q3, your words · ${NAME}`, body, live: "Q3 committed. Choose the closest answer." });
}

// ---------- lesson close ----------
const PRACTICE = [
  [1, "derivation-to-number", 0, "first", "q = [1, 0]; three keys and values, d = 2, scaled. Output?"],
  [2, "derivation-to-number", 1, "first", "d = 64, unit-variance components. Standard deviation of q·k, and of q·k/√d?"],
  [3, "find-the-bug", 2, "second", "Four lines of attention code. Which line is wrong?"],
  [4, "numeric", 3, "first", "FLOPs for QKᵀ in one head, T = 4096, d = 128?"],
  [5, "predict-output", 2, "first", "A causal model reads 10 tokens; token 5 changes. Which outputs can change?"],
  [6, "choice", 4, "first", "Shuffle the inputs of attention with no positions. What happens to the outputs?"],
];
export function lessonClosePage({ completedOnly = false } = {}) {
  const P = completedOnly ? PRACTICE.map((p) => (p[0] === 4 ? [...p.slice(0, 3), "second", p[4]] : p)) : PRACTICE;
  const learnedAt = new Date("2026-12-17T10:31:00");
  const day = (n) => fmtDate(new Date(learnedAt.getTime() + n * 864e5));
  const chain = [
    ["Q1", "follow", "Right after a follow-up", "(c) Both equally → Q1′ “No, not in 512 numbers” → (b) suitcase"],
    ["Q2", "follow", "Right after a follow-up", "(b) mat → Q2′ “cat: 0.72 against 0.21” → (a) cat"],
    ["Q3", "first", "Right first try", "Your words; you matched (b), a second vector"],
    ["Q4", "shown", "Shown", "Show me at 09:36"],
    ["Q5", "first", "Right first try", "16"],
    ["Q6", "first", "Right first try", "(b) a mask before the softmax"],
  ];
  const cards = [
    ["recall", "why", "§2", "Why divide attention scores by √d?"],
    ["recall", "what if", "Q6", "What would happen in training without the causal mask?"],
    ["recall", "fact", "§3", "Over which axis does the softmax in attention run?"],
    ["item", "compute", "§4", "FLOPs of QKᵀ per head, in terms of T and d."],
    ["recall", "why", "§4", "Why subtract the row maximum before the softmax?"],
  ];
  const body = `
${head({ crumbs })}
<main class="book" id="main">
  <header class="span-lead page-top">
    <p class="kicker"><span class="label">${TR.name} · lesson ${idx} of ${TR.lessons.length} · close</span></p>
    <h1>${completedOnly ? "Completed. One objective still needs a correct answer" : "Attention, learned"}</h1>
    ${completedOnly ? `<p class="lead" style="margin-top:var(--s3)">Completed. One objective still needs a correct answer: ${md(LES.objText[3]).replace(/\.$/, "")}. Two more items on it are ready, about 6 minutes.</p>
    <div class="actions" style="margin-top:var(--s3)"><a class="btn btn--pen" href="lesson.html">Two items on O4<span class="k">↵</span></a><a class="btn" href="today.html">Later</a></div>`
    : `<p class="lead" style="margin-top:var(--s3)">Learned at 10:31: every objective has a correct first answer in practice. It becomes <b>retained</b> with a correct review from ${day(3)}, and <b>mastered</b> with a graded answer, no hints, from ${day(7)}.</p>`}
  </header>
  <section class="span-wide" aria-labelledby="chain-h" style="margin-top:var(--s6)">
    <div class="end-grid" style="margin-top:0">
      <div>
        <div class="block-head"><h2 id="chain-h" class="h3">Your chain in this lesson</h2><span class="meta">questions are not graded</span></div>
        <table class="tbl chain" style="margin-top:var(--s2)"><thead><tr><th>Step</th><th>How it went</th><th class="hide-sm">Your answers</th></tr></thead><tbody>
          ${chain.map(([q, k, how, a]) => `<tr><td>${rm(k)}${q}</td><td>${how}</td><td class="hide-sm">${a}</td></tr>`).join("")}</tbody></table>
      </div>
      <aside class="end-side"><span class="label">Show me</span>You used it once, at Q4. It changed no schedule and no mastery level. Practice gave you one more item on computing weights, and the tutor can see that you used it.</aside>
      <div>
        <div class="block-head"><h2 class="h3">Practice</h2><span class="meta">${P.filter((p) => p[3] === "first").length} of 6 right first try</span></div>
        <table class="tbl" style="margin-top:var(--s2)"><thead><tr><th>Item</th><th class="hide-sm">Kind</th><th>Objective</th><th class="r">Result</th></tr></thead><tbody>
          ${P.map(([n, kind, o, res, t]) => `<tr><td>${n}. ${esc(t)}</td><td class="hide-sm"><span class="tag">${kind}</span></td><td>O${o + 1}</td><td class="r">${res === "first" ? `<span class="verdict" data-tone="right">${icon("check")}first try</span>` : `<span class="verdict" data-tone="wrong">${icon("cross")}second try</span>`}</td></tr>`).join("")}</tbody></table>
      </div>
      <aside class="end-side"><span class="label">What counts</span>An objective is practised when an item on it is right at the first attempt, with at most one hint and no solution shown. ${completedOnly ? "O4’s only item was right at the second attempt, so O4 is not practised yet." : "Item 3 was right at the second try; item 5 covers the same objective at the first, so O3 counts."}</aside>
      <section id="cards" aria-labelledby="cards-h">
        <div class="block-head"><h2 id="cards-h" class="h3">${cards.length + 1} cards join your review</h2><span class="meta">first review ${day(1)}</span></div>
        <ul class="cards" style="margin-top:var(--s2)">
          <li data-mistake><span class="kind"><b>from your mistake</b><span>Q2, you chose mat</span></span><span class="front">A query and six keys: does the nearest key get the most attention? Say why or why not.</span><span class="act"><a href="#">Edit</a><a href="#">Skip this card</a></span></li>
          ${cards.map(([k, t, from, f]) => `<li><span class="kind"><b>${t}</b><span>${k} · from ${from}</span></span><span class="front">${esc(f)}</span><span class="act"><a href="#">Edit</a><a href="#">Skip this card</a></span></li>`).join("")}
        </ul>
        <p class="caption" style="margin-top:var(--s2)">Fronts only. You see each answer the first time you review the card.</p>
      </section>
      <aside class="end-side"><span class="label">How cards are scheduled</span>Each card is due when its predicted recall falls to your target, 0.90. Shown answers and lesson questions do not move these dates.</aside>
      <section aria-labelledby="build-h">
        <div class="block-head"><h2 id="build-h" class="h3">Build: attention.py</h2><span class="meta">about ${Math.round(LES.build / 60)} h · optional today</span></div>
        <p style="margin-top:var(--s2)">Single-head causal attention in NumPy and PyTorch. <code>pytest tests/test_attention.py</code> checks it against the library to ${tex("10^{-5}")}, that no output depends on a later token, that every row of weights sums to 1, and that scores of ${tex("10^4")} give no NaN.</p>
      </section>
      <aside class="end-side"><span class="label">Sources</span>Bahdanau, Cho, Bengio 2014, arXiv 1409.0473. Vaswani et al. 2017, NeurIPS, arXiv 1706.03762.</aside>
      <nav class="pager full" aria-label="Next">
        <a href="today.html"><span class="label">Back to</span><span class="t">Today</span></a>
        <a class="next" href="track.html"><span class="label">Next · ${NEXT.read + NEXT.practice} min</span><span class="t">${md(NEXT.title)}</span></a>
      </nav>
    </div>
  </section>
</main>
${foot()}`;
  return page({ title: `${completedOnly ? "Completed" : "Learned"}: ${LES.title} · ${NAME}`, body, live: completedOnly ? "Lesson completed. One objective still needs a correct answer." : "Lesson learned." });
}

// ---------- lesson edge states ----------
export function lessonStatesPage() {
  const mh = NEXT; // the lesson after attention needs attention
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: "Lesson states" }] })}
<main class="book" id="main">
  <header class="span-lead page-top"><p class="kicker"><span class="label">States</span></p><h1>Lesson edges</h1>
    <p class="lead" style="margin-top:var(--s3)">What a lesson shows when it opens out of order, when what it builds on is fading, when an objective is missing at the close, and when the network is gone. Nothing here locks: lessons warn and stay open.</p></header>
  <div class="span-lead" style="margin-top:var(--s6);display:grid;gap:var(--s6)">
    <section aria-labelledby="e1"><h2 id="e1" class="h3">Missing prerequisite, on open</h2>
      <p class="caption" style="margin:var(--s1) 0 var(--s2)">${md(mh.title)}, opened today before Attention is learned.</p>
      <div class="banner" role="note">${icon("info")}<div><p>This lesson uses attention, which you have not learned.</p>
        <div class="actions"><a class="btn btn--pen" href="lesson-start.html">Learn it first (${LES.read + LES.practice} min)</a><a class="btn" href="prove.html">Test out (3 questions, about 3 min)</a><a class="btn btn--quiet" href="#">Continue anyway</a></div></div></div></section>
    <section aria-labelledby="e2"><h2 id="e2" class="h3">A prerequisite is fading</h2>
      <p class="caption" style="margin:var(--s1) 0 var(--s2)">In the margin of the lesson start; on a phone, under Q1.</p>
      <div class="banner" role="note">${icon("info")}<div><p>“${md(L["dl.backprop"].title)}” may have faded (last reviewed ${lastReviewedDays("dl.backprop")} days ago). <a href="review.html">Refresh: 5 cards, about 2 min</a></p></div></div></section>
    <section aria-labelledby="e3"><h2 id="e3" class="h3">Completed, an objective missing</h2>
      <p class="caption" style="margin:var(--s1) 0 var(--s2)">The close when an item was right only at the second attempt. Drawn in full on <a href="lesson-close-completed.html">the completed close</a>.</p>
      <div class="banner" role="note">${lg("completed")}<div><p>Completed. One objective still needs a correct answer: ${md(LES.objText[3]).replace(/\.$/, "")}.</p><div class="actions"><a class="btn btn--pen" href="#">Two items, about 6 min</a></div></div></div></section>
    <section aria-labelledby="e4"><h2 id="e4" class="h3">A Repair task</h2>
      <p class="caption" style="margin:var(--s1) 0 var(--s2)">From a failed exam objective, or a card forgotten six times. One step of the lesson, then two items.</p>
      <div class="banner" data-tone="pen" role="note">${icon("reset")}<div><p><b>Repair: the spread of q·k.</b> Reread §2, answer Q5 again, then two items. About 5 minutes.</p><div class="actions"><a class="btn btn--pen" href="lesson.html#q5">Start the repair</a></div></div></div></section>
    <section aria-labelledby="e5"><h2 id="e5" class="h3">Two follow-ups, then the answer</h2>
      <section class="qa" aria-label="Question 5, revealed after two follow-ups" style="margin-top:var(--s2)">
        <div class="qa__turn"><span class="qa__mark">Q5 ${rm("exhausted")}</span><p><span class="qa__ask">What is the standard deviation of ${tex("q \\cdot k")}?</span></p></div>
        <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p><s>About 1</s> · <s>256</s> · <s>4</s><span class="qa__meta">three answers, two follow-ups</span></p></div>
        <div class="qa__turn reveal"><p>16. The variance is 256, and the standard deviation is its square root. Practice adds an item on this objective when one is spare; nothing else changes.</p></div>
      </section></section>
    <section aria-labelledby="e6"><h2 id="e6" class="h3">Opened offline, not saved on this device</h2>
      <div class="banner" data-tone="wrong" role="alert">${icon("offline")}<div><p><b>This lesson is not on this device yet, and there is no connection.</b> Lessons you have opened before work offline; this one has not been downloaded. Your reviews and the lessons you have opened still work.</p><div class="actions"><a class="btn" href="review.html">Review instead (14 due)</a><a class="btn btn--quiet" href="#">Try again</a></div></div></div></section>
  </div>
</main>
${foot()}`;
  return page({ title: `Lesson edges · ${NAME}`, body });
}

// ---------- the tutor on a phone: a bottom sheet that leaves Q6's answers and Commit visible ----------
export function tutorPhoneBody() {
  const css = `
body { padding-bottom: 50vh; }
.sheet { max-height: 46vh; }
@media (min-width: 601px) { .sheet { left: auto; right: var(--gutter); width: 24rem; bottom: var(--s3); border: var(--hair) solid var(--ink); border-top-width: var(--rule-heavy); } body { padding-bottom: 0; } }`;
  const body = `
${head({ crumbs })}
<main class="book lesson" id="main">
  <article class="prose" aria-label="Lesson" style="padding-top:var(--s4)">
    <h1 class="vh">Attention, question 6, with the tutor open</h1>
    ${momentNote("State shown: Q6 open on a phone, the tutor opened with T. Earlier questions are above.")}
    ${q6Open(false).split('<div class="fold"')[0]}
  </article>
</main>
<section class="sheet" role="dialog" aria-modal="false" aria-labelledby="sheet-h">
  <div class="sheet__grip" aria-hidden="true"></div>
  <div class="tutor"><span class="tutor__head"><span class="label" id="sheet-h">Tutor</span><button class="icon-btn" type="button" aria-label="Close the tutor">${icon("close")}</button></span>
    <span class="tutor__scope" style="display:block">Asks before it tells. Sees §1–§2 and your answers to Q1–Q5. Q6 is open, so it will not give Q6’s answer.</span>
    <span class="tutor__msg tutor__msg--you" style="display:block"><b>You</b>Doesn’t the model only see the past anyway?</span>
    <span class="tutor__msg" style="display:block"><b>Tutor</b>When it generates, yes. In training, all 1,024 tokens go in at once. What is in row 10 of ${tex("QK^{\\top}")}, and which of those columns hold tokens after position 10?</span>
    <span class="tutor__input"><input type="text" aria-label="Answer the tutor" placeholder="Answer the tutor…"><button class="icon-btn" type="button" aria-label="Send">${icon("arrow")}</button></span>
    <span class="tutor__level"><span>Help level 1 of 3</span><button class="linkbtn" type="button">More help</button></span>
  </div>
</section>`;
  return page({ title: `Tutor on a phone · ${NAME}`, body, css });
}
