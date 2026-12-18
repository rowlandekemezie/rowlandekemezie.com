import * as D from "../data.mjs";
import * as M from "../map.mjs";
import { head, bar, tabbar, sprite, ic, glyph } from "../lib.mjs";
import { stripMap, miniField, SPINE_DONE, SPINE_TOTAL } from "../app-parts.mjs";

const FADING = [
  ["math.kl", 2], ["ml.softmax", 2], ["math.chain-rule", 1], ["dl.backprop", 1], ["math.mle", 1], ["ml.evaluation", 1],
];
const WEEK = [["Thu", 17, 12, true], ["Fri", 18, 9], ["Sat", 19, 14], ["Sun", 20, 7], ["Mon", 21, 11], ["Tue", 22, 6], ["Wed", 23, 10]];

export default function todayPage() {
  const focus = new Set([...D.DUE, "dl.normalization", "dl.residuals", "dl.training-diagnostics", D.HERE]);
  const map = miniField({ id: "tdy", view: [30, 26, 704, 456], here: D.HERE, focus, labels: [...focus], uncharted: false, regionLabels: true });
  const rows = FADING.map(([id, n]) => {
    const l = D.byId[id], r = D.R(id), t = D.trackOf(id);
    return `<tr><td>${glyph("due")}</td><td><b>${l.title}</b> <span class="shield">${t.code}</span></td>
      <td class="rbar-cell"><span class="rbar" style="--r:${((r - 0.6) / 0.4) * 100}%"><i></i><s style="--t:${((0.9 - 0.6) / 0.4) * 100}%"></s></span></td>
      <td class="tnum mono">${r.toFixed(2)}</td><td class="tnum">${n} card${n > 1 ? "s" : ""}</td></tr>`;
  }).join("");
  const max = Math.max(...WEEK.map((w) => w[2]));
  const week = WEEK.map(([d, n, c, today]) => `<li${today ? ' class="is-today"' : ""}><span class="wk-bar" style="--h:${(c / max) * 100}%"><i></i></span><b class="tnum">${c}</b><span>${d} ${n}</span></li>`).join("");
  return `${head("Today")}
<body class="p-today">
${sprite()}
${bar("today")}
<main class="page" id="main">
  <div class="today-grid">
    <section class="today-main" aria-labelledby="t-h">
      <p class="dateline"><span>${D.TODAY}</span><span aria-hidden="true">·</span><span>Week 16 since you started</span></p>
      <h1 class="display" id="t-h">12 reviews, then Tokenization.</h1>
      <p class="lead">About 22 minutes. The reviews come first: six places you know are fading, and two of them sit on the road to Attention.</p>

      <ol class="plan" aria-label="Today's route">
        <li class="plan-step">
          <span class="wp" aria-hidden="true">1</span>
          <div class="ps-body">
            <h2 class="ps-title">Review</h2>
            <p class="ps-meta"><b>12 cards</b> · about 9 min</p>
            <p class="ps-why">8 from six fading places, 3 first checks on what you learned on Monday, and 1 you missed on Tuesday.</p>
          </div>
          <a class="btn lg" href="review.html">${ic("review")}Start review</a>
        </li>
        <li class="plan-step">
          <span class="wp wp-here" aria-hidden="true"><svg viewBox="-16 -16 32 32" class="here-mini"><circle r="9"/><path d="M0 -14V-11M0 11V14M-14 0H-11M11 0H14"/></svg></span>
          <div class="ps-body">
            <h2 class="ps-title">Tokenization</h2>
            <p class="ps-meta"><b>13 min left</b> · Q3 of 6, then the lab</p>
            <p class="ps-why"><span class="shield">TF</span> Transformers · place 1 of 8 · <span class="spine">on the spine</span></p>
          </div>
          <a class="btn lg secondary" href="lesson.html">Continue</a>
        </li>
        <li class="plan-end">
          <p><b>That is the day.</b> Nothing else is due until tomorrow. When Tokenization is done, Embeddings opens and the four new cards join Friday's review.</p>
        </li>
      </ol>

      <section class="fading" aria-labelledby="f-h">
        <div class="sec-row"><h2 class="caps" id="f-h">Fading, in today's review</h2><p class="muted">Recall now, against your target of 0.90</p></div>
        <table class="ftable">
          <thead><tr><th></th><th>Place</th><th>Recall</th><th></th><th></th></tr></thead>
          <tbody>${rows}
          <tr class="is-check"><td>${glyph("learned")}</td><td><b>Normalization, Residuals, Training diagnostics</b> <span class="shield">DL</span></td><td colspan="2" class="muted">First check, 3 days after learning</td><td class="tnum">3 cards</td></tr>
          </tbody>
        </table>
      </section>
    </section>

    <aside class="today-side" aria-label="Where today's work sits">
      <figure class="mapcard">
        <figcaption><span class="caps">On the map</span><a href="map.html" class="muted">Open ${ic("right", "sm")}</a></figcaption>
        <div class="mapcard-svg">${map}</div>
        <p class="mapcard-note">Ringed places are fading. Reviewing them brings the green back; nothing is lost that one card cannot restore.</p>
      </figure>
      <section class="week" aria-labelledby="w-h">
        <h2 class="caps" id="w-h">Review load, next 7 days</h2>
        <ol class="wk">${week}</ol>
        <p class="muted small">Cards per day. A new lesson adds about 4. Sunday is light: a good day for the Attention lab.</p>
      </section>
      <section class="after" aria-labelledby="a-h">
        <h2 class="caps" id="a-h">After today, on your route</h2>
        <ol class="after-list">
          <li>${glyph("locked")}<b>Embeddings</b><span>18 min · lab</span></li>
          <li>${glyph("locked")}<b>Attention</b><span>25 min · lab · the place you marked</span></li>
          <li>${glyph("locked")}<b>Multi-head attention</b><span>18 min</span></li>
        </ol>
        <p class="muted small">Your Deep learning build, an autograd engine, is still open behind you. It is not on the road to Attention; take it when you want a long session.</p>
      </section>
    </aside>
  </div>

  <section class="spine-sec" aria-labelledby="s-h">
    <div class="sec-row"><h2 class="caps" id="s-h">The spine</h2><p><b>${Math.round(SPINE_DONE)} of ${Math.round(SPINE_TOTAL)} hours</b> <span class="muted">· at your pace since September, 2.5 hours a week, job-ready around August 2027</span></p></div>
    ${stripMap()}
  </section>
</main>
${tabbar("today")}
</body></html>`;
}
