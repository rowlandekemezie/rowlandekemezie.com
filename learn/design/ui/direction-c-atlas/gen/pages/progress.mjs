import * as D from "../data.mjs";
import * as M from "../map.mjs";
import { head, bar, tabbar, sprite, ic, glyph } from "../lib.mjs";
import { stripMap, miniField, SPINE_DONE, SPINE_TOTAL } from "../app-parts.mjs";
import { f1 } from "../geom.mjs";

const charted = D.LESSONS.filter((l) => D.CHARTED.has(D.state(l.id)));
const meanAt = (days) => charted.reduce((s, l) => s + M.Rat(l.id, days), 0) / charted.length;
const above = (days, th) => charted.filter((l) => M.Rat(l.id, days) >= th).length;

// with reviews: the scheduler reviews a place when it reaches 0.90; stability grows 2.2x per review
function withReviews(days) {
  const st = charted.map((l) => { const S = M.stab(l.id); return { S, t: 9 * S * (1 / D.R(l.id) - 1) }; });
  const out = [];
  for (let d = 0; d <= days; d++) {
    out.push(st.reduce((s, x) => s + 1 / (1 + x.t / (9 * x.S)), 0) / st.length);
    for (const x of st) { x.t += 1; if (1 / (1 + x.t / (9 * x.S)) < 0.9) { x.S *= 2.2; x.t = 0; } }
  }
  return out;
}

function forecastChart() {
  const W = 620, H = 250, l = 40, r = 128, t = 16, b = 30, N = 90;
  const X = (d) => l + (d / N) * (W - l - r), Y = (v) => t + (1 - (v - 0.5) / 0.5) * (H - t - b);
  const wr = withReviews(N), wo = Array.from({ length: N + 1 }, (_, d) => meanAt(d));
  const P = (a) => a.map((v, d) => (d ? "L" : "M") + f1(X(d)) + " " + f1(Y(v))).join("");
  return `<svg class="fchart" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="fc-t"><title id="fc-t">Forecast of mean recall across your 31 charted places over 90 days. With reviews it stays near ${wr[N].toFixed(2)}; with none it falls from ${wo[0].toFixed(2)} to ${wo[N].toFixed(2)}.</title>
    ${[0.5, 0.6, 0.7, 0.8, 0.9, 1].map((v) => `<line class="gl${v === 0.9 ? " is-target" : ""}" x1="${l}" x2="${W - r}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text class="ax" x="${l - 8}" y="${f1(Y(v) + 3.5)}" text-anchor="end">${v.toFixed(1)}</text>`).join("")}
    <text class="ax-t" x="${l + 6}" y="${f1(Y(0.9) + 14)}">target 0.90</text>
    ${[0, 30, 60, 90].map((d) => `<text class="ax" x="${f1(X(d))}" y="${H - 10}" text-anchor="middle">${d === 0 ? "today" : "+" + d + " d"}</text>`).join("")}
    <path class="ln-due" d="${P(wo)}"/><path class="ln-know" d="${P(wr)}"/>
    <circle class="pt-know" cx="${f1(X(N))}" cy="${f1(Y(wr[N]))}" r="4"/><circle class="pt-due" cx="${f1(X(N))}" cy="${f1(Y(wo[N]))}" r="4"/>
    <text class="lbl" x="${f1(X(N) + 10)}" y="${f1(Y(wr[N]) + 4)}">With reviews <tspan class="lbl sub">${wr[N].toFixed(2)}</tspan></text>
    <text class="lbl" x="${f1(X(N) + 10)}" y="${f1(Y(wo[N]) + 4)}">With none <tspan class="lbl sub">${wo[N].toFixed(2)}</tspan></text>
    ${[0, 7, 30, 90].map((d) => `<g class="hit"><title>+${d} days: with reviews ${wr[d].toFixed(2)}, with none ${wo[d].toFixed(2)}</title><rect x="${f1(X(d) - 8)}" y="${t}" width="16" height="${H - t - b}"/></g>`).join("")}
  </svg>`;
}

function calibration() {
  const W = 300, H = 250, l = 40, r = 14, t = 14, b = 34;
  const X = (v) => l + ((v - 0.6) / 0.4) * (W - l - r), Y = (v) => t + (1 - (v - 0.6) / 0.4) * (H - t - b);
  const bins = [[0.75, 0.72, 18], [0.85, 0.87, 64], [0.95, 0.94, 203]];
  return `<svg class="fchart cal" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="cal-t"><title id="cal-t">Calibration: predicted recall against what you actually recalled, in three bins. 0.75 predicted, 0.72 recalled (18 reviews); 0.85, 0.87 (64); 0.95, 0.94 (203).</title>
    ${[0.6, 0.7, 0.8, 0.9, 1].map((v) => `<line class="gl" x1="${l}" x2="${W - r}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text class="ax" x="${l - 8}" y="${f1(Y(v) + 3.5)}" text-anchor="end">${v.toFixed(1)}</text><text class="ax" x="${f1(X(v))}" y="${H - 18}" text-anchor="middle">${v.toFixed(1)}</text>`).join("")}
    <line class="diag" x1="${X(0.6)}" y1="${Y(0.6)}" x2="${X(1)}" y2="${Y(1)}"/>
    <text class="ax-t" x="${f1(X(0.905))}" y="${f1(Y(0.905) + 14)}" transform="rotate(-40 ${f1(X(0.905))} ${f1(Y(0.905) + 14)})">perfect</text>
    ${bins.map(([p, o, n]) => `<g><title>Predicted ${p}, recalled ${o}, ${n} reviews</title><line class="err" x1="${f1(X(p))}" x2="${f1(X(p))}" y1="${f1(Y(p))}" y2="${f1(Y(o))}"/><circle class="pt-know" cx="${f1(X(p))}" cy="${f1(Y(o))}" r="${f1(3.5 + Math.sqrt(n) / 4)}"/><text class="lbl sub" x="${f1(X(p) - 10)}" y="${f1(Y(o) + 4)}" text-anchor="end">${n}</text></g>`).join("")}
    <text class="ax-t" x="${W - r}" y="${H - 3}" text-anchor="end">predicted recall</text>
    <text class="ax-t" x="${l}" y="${t - 4}">recalled</text>
  </svg>`;
}

export default function progressPage() {
  const multiples = [[0.01, "Today"], [7, "In 7 days"], [30, "In 30 days"], [90, "In 90 days"]].map(([d, name], i) => `<figure class="mult">
      <div class="mult-map">${miniField({ id: "pm" + i, view: [24, 44, 690, 546], washDays: d, labels: "none", regionLabels: false, uncharted: false, exams: false, frame: false, cls: "mult-svg", title: `Your charted places ${name.toLowerCase()} if you stopped reviewing`, desc: `Mean recall ${meanAt(d).toFixed(2)}.` })}</div>
      <figcaption><b>${name}</b><span class="mono">${meanAt(d).toFixed(2)}</span><span class="muted">${above(d, 0.9)} of 31 at 0.90 or above</span></figcaption>
    </figure>`).join("");
  const rows = D.TRACKS.filter((t) => t.id !== "start").map((t) => {
    const ls = D.trackLessons(t.id), ch = ls.filter((l) => D.CHARTED.has(D.state(l.id)));
    const meanR = ch.length ? ch.reduce((s, l) => s + D.R(l.id), 0) / ch.length : null;
    const fading = ch.filter((l) => D.DUE.includes(l.id)).length;
    const exam = ["math", "code", "ml"].includes(t.id) ? `<span class="know">${ic("check", "sm")}passed</span>` : t.id === "dl" ? `<span>open to you</span>` : `<span class="muted">not yet</span>`;
    return `<tr${ch.length === 0 ? ' class="is-empty"' : ""}><td><span class="shield">${t.code}</span></td><td>${t.name}</td>
      <td class="tnum"><span class="frac"><i style="width:${(ch.length / ls.length) * 100}%"></i></span>${ch.length} of ${ls.length}</td>
      <td class="tnum mono">${meanR ? meanR.toFixed(2) : "–"}</td><td class="tnum">${fading ? `<span class="due">${fading}</span>` : `<span class="muted">0</span>`}</td><td>${exam}</td></tr>`;
  }).join("");
  return `${head("Progress")}
<body class="p-progress">
${sprite()}
${bar("progress")}
<main class="page" id="main">
  <p class="dateline"><span>Since 3 September</span><span aria-hidden="true">·</span><span>15 weeks</span></p>
  <h1 class="display">31 places charted. Six are fading; none is lost.</h1>
  <dl class="stats">
    <div><dt>Charted</dt><dd><b>31</b> of 101 places</dd><p>All 31 on the spine</p></div>
    <div><dt>The spine</dt><dd><b>${Math.round(SPINE_DONE)}</b> of ${Math.round(SPINE_TOTAL)} hours</dd><p>2 of 7 builds done</p></div>
    <div><dt>True retention</dt><dd><b>91%</b> against a 90% target</dd><p>285 checked reviews since September</p></div>
    <div><dt>Review time</dt><dd><b>7 min</b> a day, on average</dd><p>Next 30 days: 9 cards a day, highest 14</p></div>
  </dl>

  <section class="decay" aria-labelledby="dc-h">
    <div class="sec-row"><h2 class="caps" id="dc-h">If you stopped reviewing today</h2><p class="muted">Green is what you would still recall. Mean recall under each map.</p></div>
    <div class="mults">${multiples}</div>
    <p class="decay-note">Nothing on the map is ever taken away. A faded place keeps its symbol and comes back with one review, usually in less time than it took to learn.</p>
  </section>

  <div class="prog-cols">
    <section aria-labelledby="fc-h">
      <div class="sec-row"><h2 class="caps" id="fc-h">Recall forecast, next 90 days</h2><p class="muted">Mean across your 31 places · reviews take about 7 min a day</p></div>
      ${forecastChart()}
      <details class="tableview"><summary>Show as a table</summary><table><thead><tr><th>Day</th><th>With reviews</th><th>With none</th></tr></thead><tbody>${[0, 7, 30, 60, 90].map((d) => `<tr><td>+${d}</td><td>${withReviews(90)[d].toFixed(2)}</td><td>${meanAt(d).toFixed(2)}</td></tr>`).join("")}</tbody></table></details>
    </section>
    <section aria-labelledby="cal-h">
      <div class="sec-row"><h2 class="caps" id="cal-h">Is the scheduler right about you?</h2></div>
      ${calibration()}
      <p class="small ink2">When it predicts 0.85, you recall 87% of the time. The predictions track what you actually remember, so the intervals can be trusted. Dot size is the number of reviews.</p>
    </section>
  </div>

  <div class="prog-cols b">
    <section aria-labelledby="rg-h">
      <div class="sec-row"><h2 class="caps" id="rg-h">Regions</h2><p class="muted">Recall is the mean over charted places</p></div>
      <table class="rtable">
        <thead><tr><th></th><th>Region</th><th>Charted</th><th>Recall</th><th>Fading</th><th>Boss exam</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
    <aside class="weak" aria-labelledby="wk-h">
      <div class="sec-row"><h2 class="caps" id="wk-h">Where you miss most</h2></div>
      <ol class="weak-list">
        <li><p><b>KL divergence</b> <span class="shield">M</span></p><p class="ink2">Missed 3 of 7 reviews, each time on which way round the expectation is taken.</p><a class="btn sm secondary" href="#">Practise 3 items · 4 min</a></li>
        <li><p><b>Softmax and cross-entropy</b> <span class="shield">ML</span></p><p class="ink2">The gradient's sign: twice you wrote ${"<i>y</i> − <i>p</i>"} for ${"<i>p</i> − <i>y</i>"}.</p><a class="btn sm secondary" href="#">Practise 2 items · 3 min</a></li>
        <li><p><b>Misconception seen this week</b></p><p class="ink2">“The vocabulary is a dictionary” (Tokenization, P3). It returns on Saturday with a different string.</p></li>
      </ol>
    </aside>
  </div>

  <section class="spine-sec" aria-labelledby="sp-h">
    <div class="sec-row"><h2 class="caps" id="sp-h">The spine</h2><p><b>${Math.round(SPINE_DONE)} of ${Math.round(SPINE_TOTAL)} hours</b> <span class="muted">· the Deep learning build is open behind you</span></p></div>
    ${stripMap({ id: "p" })}
  </section>
</main>
${tabbar("progress")}
</body></html>`;
}
