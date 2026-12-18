import * as D from "../data.mjs";
import * as M from "../map.mjs";
import { head, bar, tabbar, sprite, ic, glyph, tex, dtex } from "../lib.mjs";
import { miniField } from "../app-parts.mjs";

// the session: 12 cards planned, one re-queued after a miss
const Q = [
  ["math.chain-rule", "right"], ["math.mle", "right"], ["math.kl", "missed"], ["ml.softmax", "right"],
  ["dl.backprop", "now"], ["ml.evaluation"], ["dl.normalization"], ["dl.residuals"], ["dl.training-diagnostics"],
  ["ml.softmax"], ["math.kl"], ["ml.logistic-regression"], ["math.kl", "requeue"],
];

export default function reviewPage() {
  const W = 760, step = (W - 40) / (Q.length - 1);
  const route = `<svg class="atlas sroute" viewBox="0 0 ${W} 58" role="img" aria-label="Session route: card 5 of 12, four done, one card re-queued after a miss.">
    <path class="sr-done" d="M20 22H${20 + step * 4}"/><path class="sr-ahead" d="M${20 + step * 4} 22H${20 + step * 11}"/><path class="sr-extra" d="M${20 + step * 11} 22H${20 + step * 12}"/>
    ${Q.map(([id, st], i) => {
      const x = 20 + step * i, t = D.trackOf(id);
      const w = t.code.length * 7 + 10;
      return `<g class="sr-stop is-${st || "ahead"}" transform="translate(${x} 22)"><rect x="${-w / 2}" y="-9" width="${w}" height="18" rx="3"/><text y="4" text-anchor="middle">${t.code}</text>${st === "missed" ? `<circle class="sr-miss" cx="${w / 2}" cy="-9" r="3.5"/>` : ""}<text class="sr-n" y="26" text-anchor="middle">${st === "requeue" ? "+1" : i + 1}</text></g>`;
    }).join("")}
  </svg>`;
  const focus = new Set(["dl.backprop", "dl.mlp", "dl.autodiff", "math.chain-rule"]);
  const map = miniField({ id: "rvw", view: [430, 70, 250, 220], focus, labels: [...focus], uncharted: false, regionLabels: false, selected: "dl.backprop" });
  return `${head("Review")}
<body class="p-review">
${sprite()}
${bar("review")}
<div class="sessionbar">
  <div class="sb-left"><p class="sb-count"><b>Card 5 of 12</b><span class="muted">about 6 min left</span></p></div>
  <div class="sb-route">${route}</div>
  <div class="sb-right"><a class="btn quiet sm" href="today.html">End session</a></div>
</div>
<main class="review-grid" id="main">
  <div class="rv-main">
    <article class="rcard is-revealed" aria-labelledby="rc-q">
      <header class="rc-meta">
        <span class="rc-kind">Why</span>
        <span class="shield">DL</span><b>Backpropagation</b>
        <span class="muted">last seen 19 days ago · recall ${D.R("dl.backprop").toFixed(2)}</span>
      </header>
      <p class="rc-q" id="rc-q">A sigmoid's slope is never larger than ${tex("\\tfrac14")}. Why does that make the first layers of a ten-layer sigmoid network slow to learn?</p>
      <div class="answer-text"><span class="at-label">You wrote · committed 08:12</span>Backprop multiplies one slope per layer, so the gradient reaching layer 1 has been multiplied by at most a quarter, ten times. Almost nothing arrives.</div>
      <div class="idea">
        <p class="idea-label">Stated plainly</p>
        <p>The gradient at layer 1 is the gradient at the top times one local factor per layer above it:</p>
        <div class="math-display">${dtex("\\frac{\\partial L}{\\partial h_1} = \\frac{\\partial L}{\\partial h_{10}} \\prod_{k=2}^{10} \\sigma'(z_k)\\, w_k")}</div>
        <p>and every factor ${tex("\\sigma'(z_k)")} is at most ${tex("\\tfrac14")}.</p>
        <p>With weights near 1, those nine factors of at most ${tex("\\tfrac14")} leave ${tex("4^{-9} \\approx 3.8 \\times 10^{-6}")} of the signal, and the tenth layer's own slope takes it to about a millionth. The first layers barely move. ReLU's slope is exactly 1 wherever it is active, and the residual connections you learned on Monday add a path whose factor is 1.</p>
      </div>
      <div class="grade" role="group" aria-labelledby="gr-h">
        <p class="grade-h" id="gr-h">How close was your answer? <span class="muted">You grade why cards; numeric cards grade themselves.</span></p>
        <div class="grade-row">
          <button class="gbtn g-again"><kbd>1</kbd><b>Missed it</b><span>again in 10 min</span></button>
          <button class="gbtn g-hard"><kbd>2</kbd><b>Partly</b><span>in 4 days</span></button>
          <button class="gbtn g-good is-suggested"><kbd>3</kbd><b>Got it</b><span>in 23 days</span></button>
          <button class="gbtn g-easy"><kbd>4</kbd><b>Easily</b><span>in 51 days</span></button>
        </div>
        <p class="grade-foot muted">Your answer named the product and the quarter; it did not compute the size. Both count here.</p>
      </div>
    </article>

    <article class="rcard is-next" aria-label="Next card, not yet answered">
      <header class="rc-meta"><span class="rc-kind is-whatif">What if</span><span class="shield">ML</span><b>Evaluation metrics</b><span class="muted">card 6</span></header>
      <p class="rc-q">A spam filter has precision 0.95 on today's inbox. Spam becomes ten times rarer and the filter does not change. What happens to its precision, and why?</p>
      <div class="answer-text is-empty"><span class="at-label">Your answer</span><span class="placeholder">Type a sentence or two. The answer appears after you commit.</span></div>
      <div class="q-actions"><button class="btn" disabled>Commit</button><button class="btn quiet showme">${ic("eye", "sm")}Show me<span class="showme-note">recorded, costs nothing</span></button><span class="muted small"><kbd>Ctrl</kbd> <kbd>Enter</kbd> to commit</span></div>
    </article>
  </div>

  <aside class="rv-side" aria-label="What this card refreshes">
    <figure class="mapcard">
      <figcaption><span class="caps">This card refreshes</span><span class="muted small">grid ${M.gridRef("dl.backprop")}</span></figcaption>
      <div class="mapcard-svg">${map}</div>
      <div class="refresh">
        <div class="rf-row"><span>Recall now</span><span class="rbar" style="--r:${((0.87 - 0.6) / 0.4) * 100}%"><i></i><s style="--t:75%"></s></span><b class="mono">0.87</b></div>
        <div class="rf-row is-after"><span>After "Got it"</span><span class="rbar" style="--r:${((0.99 - 0.6) / 0.4) * 100}%"><i></i><s style="--t:75%"></s></span><b class="mono">0.99</b></div>
        <p class="muted small">When you grade, the wash under Backpropagation deepens on the map. It is the one animation in a review.</p>
      </div>
    </figure>
    <section class="sofar" aria-labelledby="sf-h">
      <h2 class="caps" id="sf-h">This session</h2>
      <ol class="sf-list">
        <li class="is-right"><span class="sf-n">1</span><div><p class="sf-q"><span class="rc-kind sm">Numeric</span> Slope of ${tex("\\sin(x^2)")} at ${tex("x=1")}</p><p class="sf-a"><span class="mono">1.08</span> ${ic("check", "sm")}<span class="know">right</span> <span class="muted">· ${tex("2\\cos 1")}</span></p></div></li>
        <li class="is-right"><span class="sf-n">2</span><div><p class="sf-q"><span class="rc-kind sm is-whatif">What if</span> One huge outlier joins the data. What happens to the maximum-likelihood mean of a Gaussian?</p><p class="sf-a">${ic("check", "sm")}<span class="know">Got it</span> <span class="muted">· next in 19 days</span></p></div></li>
        <li class="is-missed"><span class="sf-n">3</span><div><p class="sf-q"><span class="rc-kind sm">Why</span> Why is ${tex("D_{\\mathrm{KL}}(p\\,\\|\\,q)")} not the same as ${tex("D_{\\mathrm{KL}}(q\\,\\|\\,p)")}?</p><p class="sf-a">${ic("flag", "sm")}<span class="due">Missed it</span></p><p class="sf-a muted">Back as card 13, after a follow-up question.</p></div></li>
        <li class="is-right"><span class="sf-n">4</span><div><p class="sf-q"><span class="rc-kind sm">Numeric</span> First entry of ${tex("\\operatorname{softmax}(2, 1, 0)")}, two decimals</p><p class="sf-a"><span class="mono">0.67</span> ${ic("check", "sm")}<span class="know">right</span> <span class="muted">· ${tex("e^2/(e^2+e+1)")}</span></p></div></li>
      </ol>
    </section>
  </aside>
</main>
${tabbar("review")}
</body></html>`;
}
