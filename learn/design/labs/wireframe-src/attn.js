const C = require("./common.js");
const V = require("./values.js");
const { fx, minus } = C;

const TOK = ["the", "cat", "sat", "on", "the", "mat"];
const K = [[-1, 0.2], [0.9, 0.9], [0.2, -1], [-0.6, -0.6], [-0.9, 0.4], [0.3, 0.2]];
const VAL = [[-0.8, 0.5], [0.9, 0.7], [0.6, -0.8], [-0.5, -0.7], [-0.7, 0.6], [0.2, 0.1]];
function attend(q) { const s = K.map(k => (q[0] * k[0] + q[1] * k[1]) / Math.SQRT2); const m = Math.max(...s); const e = s.map(v => Math.exp(v - m)); const t = e.reduce((a, b) => a + b); const w = e.map(v => v / t); const o = [0, 0]; w.forEach((wi, i) => { o[0] += wi * VAL[i][0]; o[1] += wi * VAL[i][1]; }); return { dots: K.map(k => q[0] * k[0] + q[1] * k[1]), w, o }; }

function plane(x0, y0, S, R, title, inner, fs) {
  const sx = x => x0 + ((x + R) / (2 * R)) * S, sy = y => y0 + S - ((y + R) / (2 * R)) * S;
  let s = `<rect x="${x0}" y="${y0}" width="${S}" height="${S}" fill="#fafafa" stroke="#c4c4c4"/>`;
  s += `<line x1="${sx(-R)}" x2="${sx(R)}" y1="${sy(0)}" y2="${sy(0)}" stroke="#e0e0e0"/><line x1="${sx(0)}" x2="${sx(0)}" y1="${sy(-R)}" y2="${sy(R)}" stroke="#e0e0e0"/>`;
  s += `<text x="${x0 + 6}" y="${y0 + fs + 4}" font-size="${fs}" font-weight="600" fill="#4a4a4a">${title}</text>`;
  return s + inner(sx, sy);
}
const arrow = (x1, y1, x2, y2, w, color, id) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" marker-end="url(#${id})"/>`;

function stage(o, phone) {
  const fs = phone ? 11 : 11, W = phone ? 375 : 640;
  const S = phone ? 250 : 300, R1 = 3.2, R2 = 1.1;
  const p1 = phone ? [62, 8] : [10, 8], p2 = phone ? [62, 8 + S + 10] : [330, 8];
  const stripY = phone ? 8 + 2 * S + 20 : 8 + S + 12, H = stripY + 92;
  const id = "m" + o.id + (phone ? "p" : "d");
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.aria}" font-family="system-ui,sans-serif"><defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#555"/></marker><marker id="${id}q" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#111"/></marker></defs><rect width="${W}" height="${H}" fill="#fff"/>`;
  const at = o.q ? attend(o.q) : null;
  s += plane(p1[0], p1[1], S, R1, "Keys and query", (sx, sy) => {
    let t = "";
    if (o.scoreLines && o.q) { // contour lines perpendicular to q for dot product = c
      const n = Math.hypot(...o.q), u = [o.q[0] / n, o.q[1] / n];
      for (const c of [-2, -1, 0, 1, 2, 3]) { const d = c / n; const px = [u[0] * d, u[1] * d], perp = [-u[1], u[0]]; t += `<line x1="${sx(px[0] - perp[0] * 5)}" y1="${sy(px[1] - perp[1] * 5)}" x2="${sx(px[0] + perp[0] * 5)}" y2="${sy(px[1] + perp[1] * 5)}" stroke="#d0d0d0" stroke-dasharray="3 3"/>`; }
    }
    K.forEach((k, i) => { t += arrow(sx(0), sy(0), sx(k[0]), sy(k[1]), 1.6, "#555", id); const lx = sx(k[0] * 1.18), ly = sy(k[1] * 1.18); t += `<text x="${lx}" y="${ly + 4}" font-size="${fs}" text-anchor="middle" fill="#111" paint-order="stroke" stroke="#fafafa" stroke-width="3">${TOK[i]}${i === 0 ? "₁" : i === 4 ? "₂" : ""}${o.showScores && at ? ` ${fx(at.dots[i], 2)}` : ""}</text>`; });
    if (o.q) { t += arrow(sx(0), sy(0), sx(o.q[0]), sy(o.q[1]), 3, "#111", id + "q"); t += `<circle cx="${sx(o.q[0])}" cy="${sy(o.q[1])}" r="8" fill="#fff" stroke="#111" stroke-width="2"/><text x="${sx(o.q[0]) + 12}" y="${sy(o.q[1]) - 8}" font-size="${fs}" font-weight="700" fill="#111" paint-order="stroke" stroke="#fafafa" stroke-width="3">q</text>`; }
    if (o.ghostQ) t += `<circle cx="${sx(o.ghostQ[0])}" cy="${sy(o.ghostQ[1])}" r="6" fill="none" stroke="#777" stroke-dasharray="2 2"/>`;
    return t;
  }, fs);
  s += plane(p2[0], p2[1], S, R2, "Values and output", (sx, sy) => {
    let t = `<path d="${V.vhull.map((p, i) => `${i ? "L" : "M"}${sx(p[0])} ${sy(p[1])}`).join("")}Z" fill="#ececec" stroke="#b0b0b0"/>`;
    if (at && o.showOut) VAL.forEach((v, i) => { t += `<line x1="${sx(v[0])}" y1="${sy(v[1])}" x2="${sx(at.o[0])}" y2="${sy(at.o[1])}" stroke="#111" stroke-opacity=".55" stroke-width="${(0.5 + 8 * at.w[i]).toFixed(2)}"/>`; });
    VAL.forEach((v, i) => { t += `<circle cx="${sx(v[0])}" cy="${sy(v[1])}" r="4" fill="#555"/><text x="${sx(v[0]) + (i === 0 ? -7 : 7)}" y="${sy(v[1]) + (i === 0 ? 14 : -6)}" font-size="${fs}" fill="#111" ${i === 0 ? 'text-anchor="end"' : ""}>${TOK[i]}${i === 0 ? "₁" : i === 4 ? "₂" : ""}</text>`; });
    if (o.star) { const [x, y] = [sx(o.star[0]), sy(o.star[1])]; t += `<path d="M${x} ${y - 9}L${x + 2.6} ${y - 3}L${x + 9} ${y - 2.8}L${x + 4} ${y + 1.6}L${x + 5.6} ${y + 8}L${x} ${y + 4.4}L${x - 5.6} ${y + 8}L${x - 4} ${y + 1.6}L${x - 9} ${y - 2.8}L${x - 2.6} ${y - 3}Z" fill="#111"/>`; }
    if (at && o.showOut) t += `<circle cx="${sx(at.o[0])}" cy="${sy(at.o[1])}" r="8" fill="#fff" stroke="#111" stroke-width="3"/><text x="${sx(at.o[0]) + 12}" y="${sy(at.o[1]) + 18}" font-size="${fs}" font-weight="700" fill="#111" paint-order="stroke" stroke="#fafafa" stroke-width="3">output</text>`;
    return t;
  }, fs);
  // token strip with weight bars
  const bw = (W - 40) / 6;
  s += `<text x="12" y="${stripY + 10}" font-size="${fs}" fill="#4a4a4a">Attention weights from the query at “mat”</text>`;
  TOK.forEach((tk, i) => {
    const x = 20 + i * bw, base = stripY + 72, hmax = 46;
    s += `<rect x="${x + 6}" y="${base - hmax}" width="${bw - 12}" height="${hmax}" fill="#f6f6f6" stroke="#e0e0e0"/>`;
    if (at && o.showW) { const h = hmax * at.w[i]; s += `<rect x="${x + 6}" y="${base - h}" width="${bw - 12}" height="${h}" fill="#555"/><text x="${x + bw / 2}" y="${base - h - 4}" font-size="${fs}" text-anchor="middle" fill="#111" font-weight="600">${fx(at.w[i], 2)}</text>`; }
    else s += `<text x="${x + bw / 2}" y="${base - 18}" font-size="${fs + 2}" text-anchor="middle" fill="#888">?</text>`;
    s += `<text x="${x + bw / 2}" y="${base + 15}" font-size="${fs + 1}" text-anchor="middle" fill="#111" font-weight="${i === 5 ? 700 : 400}">${tk}</text>`;
  });
  return s + `</svg>`;
}
const both = o => `<div class="stagebar">${C.seg(["Toy", "Dimension", "Matrix"], 0)}<span>d = 2, scale 1/√2</span></div><div class="desk-only">${stage(o, false)}</div><div class="phone-only">${stage(o, true)}</div>`;
const ctrls = o => C.group("Toy", `<div class="toggles">${C.toggle("Scale by 1/√d", true)}${C.toggle("Causal mask", false)}${C.toggle("Show scores", !!o.scores)}${C.toggle("Edit keys and values", false)}</div>`) + `<div class="btnrow">${C.btn("Drag q on the stage", "link")}${C.btn("Reset q")}</div>`;
const wrows = (at, top) => TOK.map((t, i) => [t + (i === 0 ? "₁" : i === 4 ? "₂" : ""), fx(at.dots[i], 2), fx(at.w[i], 3)]);
const chs0 = [{ title: "Point the head at “sat”", status: "Not tried" }, { title: "Land the output on ★", status: "Not tried" }, { title: "The spread of q·k at d = 256", status: "Not tried" }];

const q0 = [0.5, 0.3], a0 = attend(q0);
const f1 = C.lab({ title: "One query, six keys", resetDisabled: true,
  stage: both({ id: "1", q: q0, aria: "Six keys as arrows and the query q = (0.5, 0.3). Values and their hull on the right. No weights shown." }),
  locked: true, controlsHtml: ctrls({}),
  card: C.qcard({ head: "Before you start", dotsN: 5, dotsAt: 0, body: `<p class="setup">The cat sat on the mat. The query comes from “mat”: q = (0.5, 0.3). Each token has a key (left) and a value (right).</p><p class="q">Which token gets the most attention from this query?</p>${C.opts(["cat", "mat", "sat", "on"], 1)}<p class="setup" style="margin:-4px 0 12px">You can also click a key on the stage.</p><div class="qacts">${C.btn("Lock in and run", "primary")}${C.btn("Skip to the controls", "link")}</div>` }),
  readoutsHtml: C.readouts("Readouts", [["Query q", "(0.50, 0.30)"], ["Length ‖q‖", "0.58"], ["Weights and output", { hidden: "after you answer" }]]),
  challengesHtml: C.challenges(chs0),
  state: "Query from “mat” at (0.50, 0.30), length 0.58. Six keys shown; weights not computed yet."
});

const f2 = C.lab({ title: "One query, six keys",
  stage: both({ id: "2", q: q0, showW: true, showOut: true, aria: "Weights revealed: cat 0.28, mat 0.20, the others 0.12 to 0.15. Output inside the value hull." }),
  locked: false, controlsHtml: ctrls({}),
  card: C.qcard({ head: "Your prediction", dotsN: 5, dotsAt: 0, body: `<div class="cmp"><b>You said</b><span>mat (the nearest key)</span><b>The lab</b><span>cat 28%, mat 20%.</span></div><div class="fu"><div class="k">Follow-up</div><p class="q">Attention scores are dot products. Turn on Show scores: which is larger, q·k for cat or for mat?</p>${C.opts(["cat", "mat", "They are equal"])}<div class="qacts">${C.btn("Check", "primary")}${C.btn("Show me", "link")}</div></div>` }),
  readoutsHtml: C.readouts("Weights", [{ th: ["Token", "q·k", "Weight"] }, ...wrows(a0)]),
  challengesHtml: C.challenges(chs0),
  state: `Query (0.50, 0.30), length 0.58. Most attention: cat 28%, mat 20%. Output (${fx(a0.o[0], 2)}, ${fx(a0.o[1], 2)}), inside the value hull.`
});

const q3 = V.q3, a3 = attend(q3);
const f3 = C.lab({ title: "One query, six keys",
  stage: both({ id: "3", q: q3, ghostQ: q0, showW: true, showOut: true, aria: "q dragged to length 3 in the same direction. cat now has 0.81 of the attention." }),
  locked: false, controlsHtml: ctrls({}),
  card: C.qcard({ head: "Question 1 of 4", dotsN: 5, dotsAt: 1, body: `<p class="q">Drag q outward along the same direction until ‖q‖ = 3. What happens to cat’s weight?</p>${C.opts(["Rises toward 0.8", "Stays the same", "Falls"], 0)}<div class="qacts">${C.btn("Check", "primary")}${C.btn("Show me", "link")}</div>` }),
  readoutsHtml: C.readouts("Readouts", [["Query q", `(${fx(q3[0], 2)}, ${fx(q3[1], 2)})`], ["Length ‖q‖", "3.00"], ["Weight on cat", fx(a3.w[1], 2)], ["Weight on mat", fx(a3.w[5], 2)], ["Output", `(${fx(a3.o[0], 2)}, ${fx(a3.o[1], 2)})`]]),
  challengesHtml: C.challenges(chs0),
  state: `Query (${fx(q3[0], 2)}, ${fx(q3[1], 2)}), length 3.00. Most attention: cat ${Math.round(a3.w[1] * 100)}%, mat ${Math.round(a3.w[5] * 100)}%. Output (${fx(a3.o[0], 2)}, ${fx(a3.o[1], 2)}), inside the value hull.`
});

const qt = V.hitTry.q, at4 = attend(qt);
const f4 = C.lab({ title: "One query, six keys",
  stage: both({ id: "4", q: qt, showW: true, showOut: true, star: V.star, aria: "Challenge in progress: the output sits 0.09 from the star target." }),
  locked: false, controlsHtml: ctrls({}),
  card: C.qcard({ head: "What this shows", dotsN: 5, dotsAt: 5, body: `<p class="insight">An attention output is a weighted average of the values, with weights set by how well the query matches each key, so it never leaves the region the values span.</p><ul><li>Scores are dot products, not distances: a long key pointing the query’s way beats a short key next to it.</li><li>A longer query in the same direction sharpens the weights, like a lower softmax temperature.</li><li>mat’s key sits inside the hull of the other keys, so it never gets more than half the attention (at most 0.21 here with ‖q‖ ≤ 3).</li></ul>` }),
  readoutsHtml: C.readouts("Readouts", [["Query q", `(${fx(qt[0], 2)}, ${fx(qt[1], 2)})`], ["Length ‖q‖", fx(Math.hypot(...qt), 2)], ["Output", `(${fx(at4.o[0], 2)}, ${fx(at4.o[1], 2)})`], ["Target ★", `(${fx(V.star[0], 2)}, ${fx(V.star[1], 2)})`], ["Distance to ★", fx(V.hitTry.d, 2)]]),
  challengesHtml: C.challenges([
    { title: "Point the head at “sat”", status: "Passed", line: `sat ${fx(V.attSat.w[2], 2)} at q = (1.33, −2.69), ‖q‖ = 3.00.` },
    { title: "Land the output on ★", status: "Failed", line: `Output ${fx(V.hitTry.d, 2)} from ★. Needed: within 0.05.` },
    { title: "The spread of q·k at d = 256", status: "Not tried" }]),
  state: `Query (${fx(qt[0], 2)}, ${fx(qt[1], 2)}). Output (${fx(at4.o[0], 2)}, ${fx(at4.o[1], 2)}), ${fx(V.hitTry.d, 2)} from the target. Most attention: ${TOK[at4.w.indexOf(Math.max(...at4.w))]} ${Math.round(Math.max(...at4.w) * 100)}%.`
});

function dimStrip() {
  const W = 480, H = 170; let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Eight weights at d = 256: unscaled one weight is 1.00; scaled the largest is 0.33." font-family="system-ui,sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>`;
  const row = (y, ws, label) => { s += `<text x="10" y="${y - 50}" font-size="12" fill="#111" font-weight="600">${label}</text>`; ws.forEach((w, i) => { const x = 10 + i * 57, h = 40 * w; s += `<rect x="${x}" y="${y - 40}" width="48" height="40" fill="#f6f6f6" stroke="#e0e0e0"/><rect x="${x}" y="${y - h}" width="48" height="${h}" fill="#555"/><text x="${x + 24}" y="${y + 13}" font-size="11" text-anchor="middle" fill="#111">${w >= 0.995 ? "1.00" : fx(w, 2)}</text>`; }); };
  row(75, V.dimW, "Scale off: largest weight " + fx(Math.max(...V.dimW), 4)); row(155, V.dimWs, "Scale on: largest weight " + fx(Math.max(...V.dimWs), 2));
  return s + `</svg>`;
}
const strips = `<div class="strips">
<div class="strip"><div class="sh">Dimension mode, d = 256</div>${dimStrip()}<div class="sb">Eight random keys (seed 7). Unscaled scores have standard deviation near 16, so the softmax is close to one-hot.</div></div>
<div class="strip"><div class="sh">Matrix mode, model not loaded</div><div class="sb" style="display:grid;gap:10px"><p style="margin:0">Real heads need the school GPT. Three preset sentences show frozen patterns until then.</p><div class="btnrow">${C.btn("Load the school GPT (0.9 MB)")}${C.btn("Use a preset sentence", "link")}</div><p style="margin:0;color:#4a4a4a">While loading: the button reads “Loading 0.4 of 0.9 MB” and the frozen pattern stays visible. On failure: “The model did not load: the network request failed. The preset patterns still work.” with Try again.</p></div></div>
</div>`;

const lesson = `<div class="lesson"><p>Each token offers a key to be scored and a value to be retrieved. The query from “mat” scores every key with a dot product, and a softmax turns the scores into weights.</p></div>`;
const body =
  C.frame(1, "Predict: before any control is touched", ["Keys, values and q are visible; the weight bars show “?” and the output point is absent, because either would give the answer.", "The answer can be chosen in the card or by clicking a key on the stage (Point form). Arrow keys move a crosshair between keys; Enter selects.", "Phone: the two planes stack; the token strip stays under them."], lesson + f1) +
  C.frame(2, "Reveal: a wrong prediction gets a follow-up, not a correction", ["The learner chose the nearest key. The follow-up sends them to Show scores, where the dot products (0.72 for cat, 0.21 for mat) answer it.", "Line widths from each value to the output are proportional to the weights."], f2) +
  C.frame(3, "Ask: Socratic step 1 of 4, answered by dragging q", ["The dashed circle marks where q started. Dragging is the answer’s evidence; the choice is committed in the card.", "Keyboard: arrows move q by 0.05 (Shift 0.5); + and − change its length."], f3) +
  C.frame(4, "State and challenges", ["The insight appears only after the path. The ★ challenge is open with the learner’s current attempt.", "Special states below: dimension mode and the matrix mode before the model is loaded."], f4, strips);

module.exports = C.page({ crumb: "learn/design/labs · attention-lab · tier 1 · wireframe", title: "One query, six keys", intro: "Grayscale wireframe of the lab shell, the predict step, the reveal, one Socratic step and the challenges. Keys, values and every weight come from the toy in labs.md §4.6 (d = 2, scale 1/√2).", body });
