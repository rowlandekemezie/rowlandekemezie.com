const C = require("./common.js");
const V = require("./values.js");
const { fx, thou } = C;

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function binom(r,N,p){let k=0;for(let i=0;i<N;i++)if(r()<p)k++;return k;}
function reruns(N,R,seed){const r=mulberry32(seed);const out=[];for(let i=0;i<R;i++){const D=binom(r,N,0.1);const B=binom(r,D,0.06/0.1);out.push((B-(D-B))/N);}return out;}
const binsOf = (xs, lo, hi, w) => { const b = []; for (let x = lo; x < hi - 1e-9; x += w) b.push([x, xs.filter(v => v * 100 >= x - 1e-9 && v * 100 < x + w - 1e-9).length]); return b; };
const big = reruns(V.reqPaired, 2000, 12);
const smallBins = binsOf(V.re, -4, 8, 0.2);
const bigBins = binsOf(big, -2, 6, 0.2);
const seBig = Math.sqrt(0.0996 / V.reqPaired) * 100;

function hist(o, phone) {
  const W = phone ? 375 : 640, H = phone ? 210 : 250, PH = phone ? 130 : 150, fs = 11;
  const L = 34, R = 14, T = 46, B = H - 26;
  const xlo = o.xlo ?? -4, xhi = o.xhi ?? 8;
  const sx = x => L + ((x - xlo) / (xhi - xlo)) * (W - L - R);
  const bins = o.bins || [], ymax = o.ymax || 260;
  const sy = c => B - (c / ymax) * (B - T);
  let s = `<svg viewBox="0 0 ${W} ${H + PH}" role="img" aria-label="${o.aria}" font-family="system-ui,sans-serif"><rect width="${W}" height="${H + PH}" fill="#fff"/>`;
  s += `<text x="8" y="14" font-size="${fs}" fill="#4a4a4a">Reruns, by B − A on the fresh questions (points)</text>`;
  for (const c of o.yt || [0, 100, 200]) s += `<line x1="${L}" x2="${W - R}" y1="${sy(c)}" y2="${sy(c)}" stroke="#ececec"/><text x="${L - 4}" y="${sy(c) + 4}" font-size="${fs - 1}" text-anchor="end" fill="#555">${c}</text>`;
  for (let x = Math.ceil(xlo); x <= xhi; x += (phone ? 2 : 1)) s += `<text x="${sx(x)}" y="${B + 14}" font-size="${fs - 1}" text-anchor="middle" fill="#555">${C.minus(String(x))}</text>`;
  s += `<line x1="${L}" x2="${W - R}" y1="${B}" y2="${B}" stroke="#555"/>`;
  const bw = o.bw || 0.4;
  for (const [lo, c] of bins) { if (!c) continue; const x = sx(lo), w = Math.max(1, sx(lo + bw) - sx(lo) - 1.5); s += `<rect x="${x + 0.75}" y="${sy(c)}" width="${w}" height="${B - sy(c)}" fill="${o.shade && lo + 1e-9 >= o.shade ? "#444" : "#9a9a9a"}"/>`; }
  if (o.empty) s += `<text x="${(L + W - R) / 2}" y="${(T + B) / 2}" font-size="${fs + 2}" text-anchor="middle" fill="#4a4a4a">${o.empty}</text>`;
  // zero rule
  s += `<line x1="${sx(0)}" x2="${sx(0)}" y1="${T - 6}" y2="${B}" stroke="#111" stroke-width="1.5"/><text x="${sx(0) + 4}" y="${T - 8}" font-size="${fs}" fill="#111">0</text>`;
  if (o.threshold) s += `<line x1="${sx(o.threshold)}" x2="${sx(o.threshold)}" y1="${T - 6}" y2="${B}" stroke="#111" stroke-dasharray="4 3"/><text x="${sx(o.threshold) + 4}" y="${T + 6}" font-size="${fs}" fill="#111">${o.thresholdLabel}</text>`;
  // measurement brackets
  (o.brackets || []).forEach((br, i) => { const y = 24 + i * 12; s += `<line x1="${sx(br[0])}" x2="${sx(br[1])}" y1="${y}" y2="${y}" stroke="#111" stroke-width="${br[3] ? 2 : 1.2}" ${br[3] ? "" : 'stroke-dasharray="4 3"'}/><line x1="${sx(br[0])}" x2="${sx(br[0])}" y1="${y - 4}" y2="${y + 4}" stroke="#111"/><line x1="${sx(br[1])}" x2="${sx(br[1])}" y1="${y - 4}" y2="${y + 4}" stroke="#111"/><circle cx="${sx(2)}" cy="${y}" r="3" fill="#111"/><text x="${Math.min(sx(br[1]) + 6, W - 120)}" y="${y + 4}" font-size="${fs}" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="3">${br[2]}</text>`; });
  if (o.note) s += `<text x="${W - R}" y="${T + 18}" font-size="${fs + 1}" text-anchor="end" font-weight="600" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="3">${o.note}</text>`;
  // power chart
  const pT = H + 22, pB = H + PH - 22, pL = L, pR = W - (phone ? 60 : 84);
  const lx = n => pL + ((Math.log10(n) - Math.log10(50)) / (Math.log10(20000) - Math.log10(50))) * (pR - pL);
  const ly = p => pB - p * (pB - pT);
  s += `<text x="8" y="${H + 10}" font-size="${fs}" fill="#4a4a4a">Power at α = 0.05 against questions n (log scale)</text>`;
  for (const p of [0, 0.5, 1]) s += `<line x1="${pL}" x2="${pR}" y1="${ly(p)}" y2="${ly(p)}" stroke="#ececec"/><text x="${pL - 4}" y="${ly(p) + 4}" font-size="${fs - 1}" text-anchor="end" fill="#555">${p}</text>`;
  s += `<line x1="${pL}" x2="${pR}" y1="${ly(0.8)}" y2="${ly(0.8)}" stroke="#111" stroke-dasharray="4 3"/><text x="${pR + 4}" y="${ly(0.8) + 4}" font-size="${fs - 1}" fill="#111">0.8</text>`;
  for (const n of phone ? [100, 1000, 10000] : [50, 100, 500, 1000, 5000, 10000, 20000]) s += `<text x="${lx(n)}" y="${pB + 14}" font-size="${fs - 1}" text-anchor="middle" fill="#555">${thou(n)}</text>`;
  const pc = V.powerCurve;
  s += `<path d="${pc.map((r, i) => `${i ? "L" : "M"}${lx(r[0]).toFixed(1)} ${ly(r[1]).toFixed(1)}`).join("")}" fill="none" stroke="#111" stroke-width="2"/>`;
  s += `<path d="${pc.map((r, i) => `${i ? "L" : "M"}${lx(r[0]).toFixed(1)} ${ly(r[2]).toFixed(1)}`).join("")}" fill="none" stroke="#555" stroke-width="2" stroke-dasharray="5 3"/>`;
  s += `<text x="${lx(2600)}" y="${ly(0.97)}" font-size="${fs}" fill="#111" font-weight="600">Paired</text><text x="${lx(9000)}" y="${ly(0.42)}" font-size="${fs}" fill="#111" font-weight="600">Unpaired</text>`;
  if (o.powerMark) { const [n, p] = o.powerMark; s += `<circle cx="${lx(n)}" cy="${ly(p)}" r="5" fill="#fff" stroke="#111" stroke-width="2"/><text x="${lx(n) + 8}" y="${ly(p) - 6}" font-size="${fs}" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="3">n = ${thou(n)}: ${fx(p, 2)}</text>`; }
  if (o.powerHidden) s += `<rect x="${pL}" y="${pT - 4}" width="${pR - pL}" height="${pB - pT + 8}" fill="#f6f6f6"/><text x="${(pL + pR) / 2}" y="${(pT + pB) / 2 + 4}" font-size="${fs + 1}" text-anchor="middle" fill="#4a4a4a">Power appears after you answer.</text>`;
  return s + `</svg>`;
}
const both = o => `<div class="stagebar">${C.seg(["Two models", "Many variants"], 0)}<span>${o.bar}</span></div><div class="desk-only">${hist(o, false)}</div><div class="phone-only">${hist(o, true)}</div>`;

function ctrls(o) {
  return C.group("Setup", C.slider("Model A", "70.0%", (0.70 - 0.5) / 0.49) + C.slider("Model B", "72.0%", (0.72 - 0.5) / 0.49) + C.slider("Questions n", thou(o.n || 500), (Math.log10(o.n || 500) - Math.log10(50)) / Math.log10(400)) + C.slider("Disagreement", "10%", 0.2))
    + C.group("Analysis", `<div class="btnrow">${C.seg(["Paired", "Unpaired"], o.unpaired ? 1 : 0)}${C.seg(["α 0.01", "α 0.05", "α 0.10"], 1)}</div>`)
    + `<div class="btnrow">${C.btn("Rerun 2,000 times", "primary")}${C.btn("Seed 11", "sm")}</div>`;
}
const table22 = `<table class="ro" style="margin-top:8px"><tr><th></th><th class="v">B right</th><th class="v">B wrong</th></tr><tr><td>A right</td><td class="v">330</td><td class="v">20</td></tr><tr><td>A wrong</td><td class="v">30</td><td class="v">120</td></tr></table>`;
const chs0 = [{ title: "Questions needed, paired", status: "Not tried" }, { title: "Standard error, unpaired", status: "Not tried" }, { title: "Twenty variants, one false alarm", status: "Not tried" }];
const pctAhead = Math.round(V.reAhead / 20), pctTie = Math.round(V.reTie / 20);
const ci = [2 - 1.96 * V.sePaired * 100, 2 + 1.96 * V.sePaired * 100], ciu = [2 - 1.96 * V.seUnpaired * 100, 2 + 1.96 * V.seUnpaired * 100];

const f1 = C.lab({ title: "Is a two-point gain real?", resetDisabled: true,
  stage: both({ bar: "500 shared questions, paired", aria: "Empty histogram awaiting 2,000 reruns. The measured gap of 2.0 points is marked.", empty: "2,000 reruns will fall here", powerHidden: true, brackets: [] }),
  locked: true, controlsHtml: ctrls({}),
  card: C.qcard({ head: "Before you start", dotsN: 4, dotsAt: 0, body: `<p class="setup">Model A scored 70.0% and model B 72.0% on the same 500 questions. They disagree on 50: B right on 30, A right on 20.</p><p class="q">Rerun both on 500 fresh questions from the same pool. How often does B come out ahead?</p>${C.opts(["About 99%", "About 90%", "About 75%", "About 50%"], 0)}<div class="qacts">${C.btn("Lock in and run", "primary")}${C.btn("Skip to the controls", "link")}</div>` }),
  readoutsHtml: C.readouts("Measured", [["A", "70.0%"], ["B", "72.0%"], ["B − A", "2.0 points"], ["95% interval", { hidden: "after you answer" }]], table22),
  challengesHtml: C.challenges(chs0),
  state: "A 70.0%, B 72.0% on 500 shared questions; they disagree on 50. No reruns yet."
});

const f2 = C.lab({ title: "Is a two-point gain real?",
  stage: both({ bar: "500 shared questions, paired", aria: `Histogram of 2,000 reruns centred near 2 points; ${pctAhead}% of reruns right of zero.`, bins: smallBins, bw: 0.2, ymax: 160, yt: [0, 50, 100, 150], shade: 0.2, brackets: [[ci[0], ci[1], "95% interval, paired", true]], note: `B ahead in ${thou(V.reAhead)} of 2,000 (${pctAhead}%)`, powerMark: [500, V.powerPaired500] }),
  locked: false, controlsHtml: ctrls({}),
  card: C.qcard({ head: "Your prediction", dotsN: 4, dotsAt: 0, body: `<div class="cmp"><b>You said</b><span>About 99%</span><b>The lab</b><span>B ahead in ${pctAhead}% of 2,000 reruns, tied in ${pctTie}%.</span></div><div class="fu"><div class="k">Follow-up</div><p class="q">The gap lives in the 50 questions where they disagree: B won 30, A won 20. If those were coin flips, how far from 25–25 is a typical split?</p>${C.numeric("", "plus or minus", "questions")}<div class="qacts">${C.btn("Check", "primary")}${C.btn("Show me", "link")}</div></div>` }),
  readoutsHtml: C.readouts("Measured", [["B − A", "2.0 points"], ["Standard error, paired", fx(V.sePaired * 100, 2) + " points"], ["95% interval", `${fx(ci[0], 1)} to ${fx(ci[1], 1)}`], ["Power at n = 500", fx(V.powerPaired500, 2)]], table22),
  challengesHtml: C.challenges(chs0),
  state: `500 questions, paired, 10% disagreement: B − A = 2.0 points, 95% interval ${fx(ci[0], 1)} to ${fx(ci[1], 1)}. In 2,000 reruns B was ahead ${pctAhead}% of the time.`
});

const f3 = C.lab({ title: "Is a two-point gain real?",
  stage: both({ bar: "500 shared questions, unpaired analysis", aria: "Same reruns; the unpaired 95% interval is twice as wide as the paired one.", bins: smallBins, bw: 0.2, ymax: 160, yt: [0, 50, 100, 150], shade: 0.2, brackets: [[ciu[0], ciu[1], "Unpaired", true], [ci[0], ci[1], "Paired", false]], powerMark: [500, V.powerUnpaired500] }),
  locked: false, controlsHtml: ctrls({ unpaired: true }),
  card: C.qcard({ head: "Question 1 of 3", dotsN: 4, dotsAt: 1, body: `<p class="q">Switch the analysis to unpaired. Does the 95% interval for B − A get wider or narrower?</p>${C.opts(["Wider", "Narrower", "The same"], 0)}<div class="qacts">${C.btn("Check", "primary")}${C.btn("Show me", "link")}</div>` }),
  readoutsHtml: C.readouts("Measured", [{ th: ["", "Paired", "Unpaired"] }, ["Standard error", fx(V.sePaired * 100, 2), fx(V.seUnpaired * 100, 2)], ["95% interval ±", fx(1.96 * V.sePaired * 100, 1), fx(1.96 * V.seUnpaired * 100, 1)], ["Power at n = 500", fx(V.powerPaired500, 2), fx(V.powerUnpaired500, 2)]], table22),
  challengesHtml: C.challenges(chs0),
  state: `Unpaired analysis: 95% interval ${fx(ciu[0], 1)} to ${fx(ciu[1], 1)} points, against ${fx(ci[0], 1)} to ${fx(ci[1], 1)} paired. The reruns themselves did not change.`
});

const sigShare = big.filter(x => Math.abs(x * 100) / seBig > 1.959964).length / 2000;
const f4 = C.lab({ title: "Is a two-point gain real?",
  stage: both({ bar: `${thou(V.reqPaired)} shared questions, paired`, aria: `Histogram of 2,000 reruns at n = ${V.reqPaired}; ${Math.round(sigShare * 100)}% fall beyond the significance line.`, bins: bigBins, bw: 0.2, xlo: -2, xhi: 6, ymax: 300, yt: [0, 100, 200, 300], shade: 1.4, threshold: 1.96 * seBig, thresholdLabel: `significant beyond ${fx(1.96 * seBig, 2)}`, note: `${fx(sigShare, 3)} of reruns significant`, powerMark: [V.reqPaired, 0.8] }),
  locked: false, controlsHtml: ctrls({ n: V.reqPaired }),
  card: C.qcard({ head: "What this shows", dotsN: 4, dotsAt: 4, body: `<p class="insight">An eval score is an estimate with a standard error. When two models answer the same questions, only the questions they disagree on add to the error of their difference.</p><ul><li>Unpaired, the 2-point gap is 0.7 standard errors; paired, it is 1.4.</li><li>80% power for a 2-point gain: about 8,100 questions unpaired, 1,955 paired at 10% disagreement.</li><li>Test 20 variants that are no better and one will look significant on average.</li></ul>` }),
  readoutsHtml: C.readouts("Measured", [["Questions n", thou(V.reqPaired)], ["Standard error, paired", fx(seBig, 2) + " points"], ["Power, normal approximation", "0.80"], ["Power, 2,000 simulated reruns", fx(V.simPower, 3)]]),
  challengesHtml: C.challenges([
    { title: "Questions needed, paired", status: "Passed", line: `${thou(V.reqPaired)} questions. The simulation’s power at that size: ${fx(V.simPower, 2)}.` },
    { title: "Standard error, unpaired", status: "Failed", line: "You said 0.0200. Needed: 0.0287, within 5%." },
    { title: "Twenty variants, one false alarm", status: "Not tried" }]),
  state: `${thou(V.reqPaired)} questions, paired: standard error ${fx(seBig, 2)} points. In 2,000 reruns, ${fx(sigShare * 100, 1)}% showed a significant gain.`
});

function manyStrip() {
  const W = 480, H = 230, L = 40, R = 16, sx = x => L + ((x + 6) / 12) * (W - L - R);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Twenty intervals around zero; one, at plus 3.0 points, excludes zero." font-family="system-ui,sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>`;
  s += `<line x1="${sx(0)}" x2="${sx(0)}" y1="6" y2="${H - 20}" stroke="#111"/>`;
  V.many.forEach((m, i) => { const y = 10 + i * 10.2, sig = m[3]; s += `<line x1="${sx(m[1] * 100)}" x2="${sx(m[2] * 100)}" y1="${y}" y2="${y}" stroke="${sig ? "#111" : "#9a9a9a"}" stroke-width="${sig ? 3 : 1.5}"/><circle cx="${sx(m[0] * 100)}" cy="${y}" r="${sig ? 3.5 : 2.5}" fill="#111"/>${sig ? `<text x="${sx(m[1] * 100) - 6}" y="${y + 4}" font-size="11" text-anchor="end" fill="#111" font-weight="600" paint-order="stroke" stroke="#fff" stroke-width="3">variant ${i + 1}: +${fx(m[0] * 100, 1)}, significant</text>` : ""}`; });
  for (const x of [-6, -3, 0, 3, 6]) s += `<text x="${sx(x)}" y="${H - 6}" font-size="10" text-anchor="middle" fill="#555">${C.minus(String(x))}</text>`;
  return s + `</svg>`;
}
const strips = `<div class="strips">
<div class="strip"><div class="sh">Many variants mode</div>${manyStrip()}<div class="sb">Twenty prompt variants, none better than the baseline (seed 1). One interval excludes zero by chance.</div></div>
<div class="strip"><div class="sh">Simulating</div><div class="sb" style="display:grid;gap:8px"><div class="lockline" style="border-style:solid">Rerunning: 1,200 of 2,000. Dots fall into the bins as they finish.</div><p style="margin:0;color:#4a4a4a">A batch of 2,000 reruns takes under 5 ms, so the animation is paced for reading (about 1.5 s). Reduced motion: the histogram appears at once.</p>${C.btn("Skip to the result", "sm")}</div></div>
</div>`;

const lesson = `<div class="lesson"><p>Model B beats model A by two points on a 500-question eval. Before you ship B, ask what a fresh 500 questions would say.</p></div>`;
const body =
  C.frame(1, "Predict: before any control is touched", ["The agreement table is shown because the question needs it. The interval and the power chart stay hidden: both would answer the question.", "Phone: controls stack under the stage; the 2 × 2 table stays in the readouts."], lesson + f1) +
  C.frame(2, "Reveal: a wrong prediction gets a follow-up, not a correction", ["2,000 reruns fall into the histogram (dark bars: B ahead). The card puts the committed answer beside the result.", "The follow-up asks for the coin-flip spread of 50 discordant questions (±3.5). The explanation comes after it."], f2) +
  C.frame(3, "Ask: Socratic step 1 of 3, answered by switching the analysis", ["The reruns stay the same; only the interval drawn from the measurement changes. The histogram shows which interval matches what reruns do."], f3) +
  C.frame(4, "State and challenges", [`n set to ${thou(V.reqPaired)} from the sample-size challenge; the lab simulates at the entered n and prints the achieved power.`, "Special states below: many-variants mode and the simulation in progress."], f4, strips);

module.exports = C.page({ crumb: "learn/design/labs · eval-significance · tier 1 · wireframe", title: "Is a two-point gain real?", intro: "Grayscale wireframe of the lab shell, the predict step, the reveal, one Socratic step and the challenges. Reruns are simulated with the lab's model (seeded); intervals and power use the formulas in labs.md §4.10.", body });
