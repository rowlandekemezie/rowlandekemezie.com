const C = require("./common.js");
const V = require("./values.js");
const { fx, sig, thou, sci, minus } = C;

const f = p => 0.5 * (p[0] ** 2 + 50 * p[1] ** 2);
function gd(lr, steps, p0 = [-4, 1]) { const pts = [p0]; let p = p0; for (let t = 0; t < steps; t++) { p = [p[0] - lr * p[0], p[1] - lr * 50 * p[1]]; pts.push(p); } return pts; }
const gd0385_30 = gd(0.0385, 30);

// ---------- contour + paths + loss chart
function stage(o) {
  const { W, H, CH, phone } = o;
  const fs = phone ? 10 : 11;
  const U = phone ? [-6, 6] : [-6.4, 6.4], Vr = phone ? [-3.6, 3.6] : [-3.6, 3.6];
  const sx = u => ((u - U[0]) / (U[1] - U[0])) * W;
  const sy = v => H - ((v - Vr[0]) / (Vr[1] - Vr[0])) * H;
  const kx = W / (U[1] - U[0]), ky = H / (Vr[1] - Vr[0]);
  const levels = [1000, 300, 100, 30, 10, 3, 1, 0.3, 0.1, 0.03, 0.01];
  const grays = ["#fcfcfc", "#f6f6f6", "#efefef", "#e6e6e6", "#dcdcdc", "#d1d1d1", "#c6c6c6", "#bbbbbb", "#b0b0b0", "#a6a6a6", "#9c9c9c"];
  let s = `<svg viewBox="0 0 ${W} ${H + CH}" role="img" aria-label="${o.aria}" font-family="system-ui,sans-serif">`;
  s += `<defs><clipPath id="clip${o.id}"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>`;
  s += `<g clip-path="url(#clip${o.id})"><rect width="${W}" height="${H}" fill="${grays[0]}"/>`;
  levels.forEach((c, i) => { s += `<ellipse cx="${sx(0)}" cy="${sy(0)}" rx="${(Math.sqrt(2 * c) * kx).toFixed(1)}" ry="${(Math.sqrt(2 * c / 50) * ky).toFixed(1)}" fill="${grays[i]}" stroke="#8f8f8f" stroke-width="0.5"/>`; });
  // contour labels
  if (!phone) for (const c of [1, 10]) s += `<text x="${(sx(Math.sqrt(2 * c)) + 3).toFixed(1)}" y="${sy(0) - 3}" font-size="${fs - 1}" fill="#3a3a3a">f = ${c}</text>`;
  // axes ticks inside
  const ut = phone ? [-4, -2, 0, 2, 4] : [-6, -4, -2, 0, 2, 4, 6];
  for (const u of ut) s += `<line x1="${sx(u)}" x2="${sx(u)}" y1="${H - 5}" y2="${H}" stroke="#555"/><text x="${sx(u)}" y="${H - 8}" font-size="${fs - 1}" text-anchor="middle" fill="#555">${minus(String(u))}</text>`;
  for (const v of [-3, -2, -1, 1, 2, 3]) s += `<line x1="0" x2="5" y1="${sy(v)}" y2="${sy(v)}" stroke="#555"/><text x="8" y="${sy(v) + 3.5}" font-size="${fs - 1}" fill="#555">${minus(String(v))}</text>`;
  s += `<text x="${W - 10}" y="${H - 22}" font-size="${fs}" text-anchor="end" font-style="italic" fill="#111">u</text><text x="8" y="${fs + 4}" font-size="${fs}" font-style="italic" fill="#111">v</text>`;
  // minimum
  const mx = sx(0), my = sy(0);
  s += `<path d="M${mx - 5} ${my - 5}L${mx + 5} ${my + 5}M${mx - 5} ${my + 5}L${mx + 5} ${my - 5}" stroke="#111" stroke-width="2"/>`;
  // runs
  for (const r of o.runs || []) {
    const d = r.pts.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join("");
    s += `<path d="${d}" fill="none" stroke="${r.color || "#111"}" stroke-width="${r.w || 2}" ${r.dash ? `stroke-dasharray="${r.dash}"` : ""}/>`;
    r.pts.forEach((p, i) => { if (i === 0) return; const x = sx(p[0]), y = sy(p[1]); if (y < -10 || y > H + 10) return; s += r.square ? `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="#fff" stroke="${r.color || "#111"}" stroke-width="1.5"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${r.color || "#111"}"/>`; });
    if (r.label) { const p = r.labelAt || r.pts[r.pts.length - 1]; s += `<text x="${(sx(p[0]) + (r.ldx || 8)).toFixed(1)}" y="${(sy(p[1]) + (r.ldy || -8)).toFixed(1)}" font-size="${fs}" font-weight="600" fill="#111" ${r.anchor ? `text-anchor="${r.anchor}"` : ""} paint-order="stroke" stroke="#fff" stroke-width="3">${r.label}</text>`; }
  }
  // start handle
  const st = [sx(-4), sy(1)];
  s += `<circle cx="${st[0]}" cy="${st[1]}" r="9" fill="#fff" fill-opacity=".7" stroke="#111" stroke-width="2"/><circle cx="${st[0]}" cy="${st[1]}" r="2.5" fill="#111"/>`;
  if (o.startLabel) s += `<text x="${st[0] + 14}" y="${st[1] - 12}" font-size="${fs}" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="3">Start (−4, 1)</text>`;
  s += `</g>`;
  if (o.legend) { const lw = phone ? 170 : 210, lh = 10 + o.legend.length * 18; const lx = W - lw - 8, ly = 8; s += `<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="4" fill="#fff" stroke="#c4c4c4"/>`; o.legend.forEach((l, i) => { const yy = ly + 16 + i * 18; s += `<line x1="${lx + 8}" x2="${lx + 34}" y1="${yy - 4}" y2="${yy - 4}" stroke="${l.color || "#111"}" stroke-width="2" ${l.dash ? `stroke-dasharray="${l.dash}"` : ""}/>` + (l.square ? `<rect x="${lx + 18}" y="${yy - 7}" width="6" height="6" fill="#fff" stroke="${l.color || "#111"}" stroke-width="1.5"/>` : `<circle cx="${lx + 21}" cy="${yy - 4}" r="3" fill="#111"/>`) + `<text x="${lx + 40}" y="${yy}" font-size="${fs}" fill="#111">${l.label}</text>`; }); }
  // off-view marker
  if (o.off) { const x = sx(o.off.u); const top = o.off.v > 0; const y = top ? 0 : H; s += `<path d="M${x - 7} ${top ? 12 : H - 12}L${x} ${top ? 2 : H - 2}L${x + 7} ${top ? 12 : H - 12}Z" fill="#111"/><text x="${x + 12}" y="${top ? 12 : H - 6}" font-size="${fs}" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="3">${o.off.text}</text>`; }
  if (o.stageNote) s += `<text x="${W / 2}" y="${H / 2}" font-size="${fs + 1}" text-anchor="middle" fill="#111">${o.stageNote}</text>`;
  s += `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#c4c4c4"/>`;
  // loss chart
  const ch = o.chart; const L = phone ? 40 : 48, R = phone ? 74 : 96, T = H + 26, B = H + CH - 22;
  const cx = t => L + (t / ch.xmax) * (W - L - R);
  const cy = y => { const ly = Math.log10(Math.max(y, 10 ** ch.ymin)); return B - ((ly - ch.ymin) / (ch.ymax - ch.ymin)) * (B - T); };
  s += `<text x="4" y="${T - 12}" font-size="${fs}" fill="#4a4a4a">Loss (log scale)</text>`;
  for (let e = ch.ymin; e <= ch.ymax; e += ch.ystep) { s += `<line x1="${L}" x2="${W - R}" y1="${cy(10 ** e)}" y2="${cy(10 ** e)}" stroke="#e4e4e4"/><text x="${L - 4}" y="${cy(10 ** e) + 3.5}" font-size="${fs - 1}" text-anchor="end" fill="#555">10${String(e).split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"["0123456789".indexOf(c)] || (c === "-" ? "⁻" : c)).join("")}</text>`; }
  for (const t of ch.xticks) s += `<text x="${cx(t)}" y="${B + 13}" font-size="${fs - 1}" text-anchor="middle" fill="#555">${t}</text>`;
  s += `<text x="${W - R + 16}" y="${B + 13}" font-size="${fs - 1}" fill="#555">Step</text>`;
  s += `<line x1="${L}" x2="${W - R}" y1="${B}" y2="${B}" stroke="#555"/>`;
  if (ch.target) s += `<line x1="${L}" x2="${W - R}" y1="${cy(ch.target)}" y2="${cy(ch.target)}" stroke="#111" stroke-dasharray="5 4"/><text x="${W - R + 4}" y="${cy(ch.target) + 4}" font-size="${fs}" fill="#111">Target 0.01</text>`;
  for (const se of ch.series || []) {
    const d = se.vals.map((y, t) => `${t ? "L" : "M"}${cx(t).toFixed(1)} ${cy(y).toFixed(1)}`).join("");
    s += `<path d="${d}" fill="none" stroke="#111" stroke-width="2" ${se.dash ? `stroke-dasharray="${se.dash}"` : ""}/>`;
    const last = se.vals.length - 1;
    s += `<text x="${cx(last) + 5}" y="${cy(se.vals[last]) + (se.ldy || 4)}" font-size="${fs}" font-weight="600" fill="#111">${se.label}</text>`;
  }
  if (ch.empty) s += `<text x="${(L + W - R) / 2}" y="${(T + B) / 2 + 4}" font-size="${fs + 1}" text-anchor="middle" fill="#4a4a4a">${ch.empty}</text>`;
  s += `</svg>`;
  return s;
}

function stageBoth(o) {
  const bar = (phone) => `<div class="stagebar">${C.seg(["Contour", "Surface (3D)"], 0)}<span>${phone ? "" : "Bowl, κ 50, rotation 0°"}</span></div>`;
  return `<div class="desk-only">${bar(false)}${stage({ ...o, id: o.id + "d", W: 640, H: 340, CH: 150, phone: false })}</div><div class="phone-only">${bar(true)}${stage({ ...o, id: o.id + "p", W: 375, H: 225, CH: 120, phone: true })}</div>`;
}

// ---------- controls
function controlsHtml(o) {
  return C.group("Surface", C.select("Surface", "Bowl") + C.slider("κ", "50", Math.log10(50) / 3) + C.slider("Rotation", "0°", 0))
    + C.group(o.runLabel || "Run A", C.select("Optimizer", o.opt || "Gradient descent") + C.slider("Learning rate η", o.lr || "0.05", o.lrPos ?? (Math.log10(0.05) + 4) / Math.log10(2e4)) + (o.beta ? C.slider("β", o.beta, +o.beta / 0.99) : ""))
    + `<div class="btnrow">${C.btn("Step")}${C.btn("Run 30 steps", "primary")}${C.btn("Add run")}${C.btn("More settings", "link")}</div>`;
}
const lrPos = lr => (Math.log10(lr) + 4) / Math.log10(2e4);

const predictOpts = ["Closer to the minimum", "Bouncing across the valley, farther from the minimum each time", "Still at the start", "At the minimum"];

// ---------- frame 1: predict
const f1stage = stageBoth({
  id: "f1", aria: "Contour plot of the bowl with the start point at (−4, 1). No path yet.", startLabel: true, runs: [],
  chart: { xmax: 10, ymin: -2, ymax: 6, ystep: 2, xticks: [0, 2, 4, 6, 8, 10], empty: "The loss curve appears after you lock in." }
});
const f1 = C.lab({
  title: "Optimizers on a loss surface", resetDisabled: true,
  stage: f1stage, locked: true, controlsHtml: controlsHtml({}),
  card: C.qcard({ head: "Before you start", dotsN: 5, dotsAt: 0, body: `<p class="setup">Bowl f = ½(u² + 50v²). Plain gradient descent from (−4, 1) with learning rate η = 0.05.</p><p class="q">After 10 steps, where is the point?</p>${C.opts(predictOpts, 0)}<div class="qacts">${C.btn("Lock in and run", "primary")}${C.btn("Skip to the controls", "link")}</div>` }),
  readoutsHtml: C.readouts("Readouts", [["Step", "0"], ["Loss", "33.0"], ["Position (u, v)", "(−4.00, 1.00)"], ["Curvature λmin, λmax", "1, 50"], ["Largest stable η", { hidden: "after you answer" }]]),
  challengesHtml: C.challenges([{ title: "Loss below 0.01 in 30 steps", status: "Not tried" }, { title: "The stability edge at κ = 200", status: "Not tried" }, { title: "Settle on Rosenbrock", status: "Not tried" }]),
  state: "Bowl, start (−4, 1), loss 33.0. Gradient descent, η 0.05, not run yet."
});

// ---------- frame 2: reveal (wrong)
const p05 = V.gd05;
const f2stage = stageBoth({
  id: "f2", aria: "The gradient-descent path bounces between the valley walls and leaves the view at step 4.",
  runs: [{ pts: p05, label: "GD, η 0.05", labelAt: p05[2], ldx: -12, ldy: 4, anchor: "end" }],
  off: { u: p05[4][0], v: 1, text: "Off the view from step 4 (v = 5.06)" },
  chart: { xmax: 10, ymin: -2, ymax: 6, ystep: 2, xticks: [0, 2, 4, 6, 8, 10], series: [{ vals: V.gd05f, label: "GD, η 0.05" }] }
});
const f2 = C.lab({
  title: "Optimizers on a loss surface",
  stage: f2stage, locked: false, controlsHtml: controlsHtml({}),
  card: C.qcard({ head: "Your prediction", dotsN: 5, dotsAt: 0, body: `<div class="cmp"><b>You said</b><span>Closer to the minimum</span><b>The lab</b><span>Loss at step 10: 83,134. It started at 33.</span></div><div class="fu"><div class="k">Follow-up</div><p class="q">Press Step three times and read v each time: 1, −1.5, then? Is it shrinking?</p>${C.numeric("", "v at step 2")}<div class="qacts">${C.btn("Check", "primary")}${C.btn("Show me", "link")}</div></div>` }),
  readoutsHtml: C.readouts("Readouts", [["Step", "10"], ["Loss", "83,134"], ["Position (u, v)", "(−2.39, 57.67)"], ["Curvature λmin, λmax", "1, 50"], ["Largest stable η", "0.040"]]),
  challengesHtml: C.challenges([{ title: "Loss below 0.01 in 30 steps", status: "Not tried" }, { title: "The stability edge at κ = 200", status: "Not tried" }, { title: "Settle on Rosenbrock", status: "Not tried" }]),
  state: "Gradient descent, η 0.05: step 10, loss 83,134. v changes sign every step and grows 1.5 times; off the view from step 4."
});

// ---------- frame 3: ask step 2 (find)
const a = V.gd039, b = V.gd041;
const f3stage = stageBoth({
  id: "f3", aria: "Two runs: η 0.039 zig-zags inward to (−0.55, 0.08) at step 50; η 0.041 zig-zags outward and leaves the view.",
  runs: [{ pts: b, color: "#555", dash: "5 3", square: true }, { pts: a }], legend: [{ label: "A: η 0.039" }, { label: "B: η 0.041", dash: "5 3", square: true, color: "#555" }],
  off: (() => { const k = b.findIndex(p => Math.abs(p[1]) > 3.6); return { u: b[k][0], v: b[k][1], text: `B off the view from step ${k}` }; })(),
  chart: { xmax: 50, ymin: -2, ymax: 4, ystep: 2, xticks: [0, 10, 20, 30, 40, 50], series: [{ vals: V.gd041f, label: "B: η 0.041", dash: "5 3" }, { vals: V.gd039f, label: "A: η 0.039" }] }
});
const f3 = C.lab({
  title: "Optimizers on a loss surface",
  stage: f3stage, locked: false,
  controlsHtml: controlsHtml({ runLabel: "Run B (selected)", lr: "0.041", lrPos: lrPos(0.041) }),
  card: C.qcard({ head: "Question 2 of 4", dotsN: 5, dotsAt: 2, body: `<div class="donestep">✓ 1. Each step multiplies v by −0.5.</div><p class="q">Find the largest learning rate that still converges on this bowl. Enter it to two significant figures.</p>${C.numeric("0.040", "", "η")}<div class="qacts">${C.btn("Check", "primary")}${C.btn("Show me", "link")}</div>` }),
  readoutsHtml: C.readouts("Readouts at step 50", [{ th: ["", "A: η 0.039", "B: η 0.041"] }, ["Loss", "0.298", "3,288"], ["u", "−0.55", "−0.49"], ["v", "0.077", "11.47"], ["|v| per step", "× 0.95", "× 1.05"]]),
  challengesHtml: C.challenges([{ title: "Loss below 0.01 in 30 steps", status: "Not tried" }, { title: "The stability edge at κ = 200", status: "Not tried" }, { title: "Settle on Rosenbrock", status: "Not tried" }]),
  state: "Two runs at step 50. A, η 0.039: loss 0.298, still shrinking. B, η 0.041: loss 3,288, growing."
});

// ---------- frame 4: state + challenges
const m = V.mom;
const f4stage = stageBoth({
  id: "f4", aria: "Momentum path crosses the valley floor six times in ten steps and reaches the minimum; the gradient-descent path at η 0.0385 is still far along the valley at step 30.",
  runs: [{ pts: gd0385_30, color: "#555", dash: "5 3", square: true }, { pts: m }], legend: [{ label: "Momentum, β 0.7, η 0.045" }, { label: "GD, η 0.0385", dash: "5 3", square: true, color: "#555" }],
  chart: { xmax: 30, ymin: -4, ymax: 2, ystep: 2, xticks: [0, 5, 10, 15, 20, 25, 30], target: 0.01, series: [{ vals: gd0385_30.map(f), label: "GD", dash: "5 3", ldy: -4 }, { vals: V.momf, label: "Momentum" }] }
});
const f4 = C.lab({
  title: "Optimizers on a loss surface",
  stage: f4stage, locked: false,
  controlsHtml: controlsHtml({ opt: "Momentum", lr: "0.045", lrPos: lrPos(0.045), beta: "0.7" }),
  card: C.qcard({ head: "What this shows", dotsN: 5, dotsAt: 5, body: `<p class="insight">A learning rate that is safe in the steepest direction is too small for the shallowest, so plain gradient descent zig-zags down a narrow valley.</p><ul><li>Above η = 2/50 = 0.040 the steep coordinate grows every step.</li><li>At its best η, gradient descent needs 86 steps to reach loss 0.01; momentum (β 0.7, η 0.045) needs 20.</li><li>Rotate the valley: gradient descent and momentum do not change. Adam does.</li></ul>` }),
  readoutsHtml: C.readouts("Readouts at step 30", [{ th: ["", "Momentum", "GD"] }, ["Loss", "0.00029", sig(f(gd0385_30[30]), 3)], ["Position u", fx(m[30][0], 3), fx(gd0385_30[30][0], 2)], ["Valley crossings, steps 1–10", "6", "10"]]),
  challengesHtml: C.challenges([
    { title: "Loss below 0.01 in 30 steps", status: "Passed", line: "Loss 0.00029 at step 30 with momentum, β 0.7, η 0.045." },
    { title: "The stability edge at κ = 200", status: "Failed", line: "You said 0.020. Needed: 0.010, within 5%." },
    { title: "Settle on Rosenbrock", status: "Not tried", line: "Keep f below 0.001 from step 480 to 500." }]),
  state: "Momentum, η 0.045, β 0.7: step 30 of 30, loss 0.00029, crossed the valley floor 6 times in the first 10 steps. Challenge passed."
});

// ---------- state strips
function surfacePoster(W, H, note) {
  // isometric wireframe of f clipped at 60 over u in [-6,6], v in [-1.5,1.5]
  const nu = 24, nv = 12, zmax = 60;
  const P = (u, v) => { const z = Math.min(f([u, v]), zmax); const x = W / 2 + (u * 0.9 - v * 2.2) * (W / 16); const y = H * 0.78 - (u * 0.25 + v * 1.0) * (H / 14) - (z / zmax) * H * 0.5; return [x, y]; };
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${note}" font-family="system-ui,sans-serif"><rect width="${W}" height="${H}" fill="#fafafa"/>`;
  for (let i = 0; i <= nu; i++) { const u = -6 + 12 * i / nu; let d = ""; for (let j = 0; j <= nv; j++) { const v = -1.5 + 3 * j / nv; const [x, y] = P(u, v); d += `${j ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; } s += `<path d="${d}" fill="none" stroke="#a8a8a8" stroke-width="0.7"/>`; }
  for (let j = 0; j <= nv; j++) { const v = -1.5 + 3 * j / nv; let d = ""; for (let i = 0; i <= nu; i++) { const u = -6 + 12 * i / nu; const [x, y] = P(u, v); d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; } s += `<path d="${d}" fill="none" stroke="#a8a8a8" stroke-width="0.7"/>`; }
  s += `<rect x="${W / 2 - 120}" y="${H / 2 - 20}" width="240" height="40" rx="6" fill="#fff" stroke="#111"/><text x="${W / 2}" y="${H / 2 + 5}" font-size="13" text-anchor="middle" fill="#111">${note}</text></svg>`;
  return s;
}
function divergedStrip(W, H) {
  const pts = V.gdDiv; const U = [-6.4, 6.4], Vr = [-3.6, 3.6];
  const sx = u => ((u - U[0]) / (U[1] - U[0])) * W, sy = v => H - ((v - Vr[0]) / (Vr[1] - Vr[0])) * H;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Path leaves the view; marker reads diverged at step 10." font-family="system-ui,sans-serif"><defs><clipPath id="dv"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#dv)"><rect width="${W}" height="${H}" fill="#f4f4f4"/>`;
  for (const c of [100, 30, 10, 3, 1, 0.3]) s += `<ellipse cx="${sx(0)}" cy="${sy(0)}" rx="${Math.sqrt(2 * c) * W / 12.8}" ry="${Math.sqrt(2 * c / 50) * H / 7.2}" fill="none" stroke="#9a9a9a" stroke-width="0.6"/>`;
  s += `<path d="${pts.slice(0, 3).map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join("")}" fill="none" stroke="#111" stroke-width="2"/>`;
  s += `<circle cx="${sx(-4)}" cy="${sy(1)}" r="7" fill="#fff" stroke="#111" stroke-width="2"/></g>`;
  s += `<rect x="${W - 228}" y="8" width="220" height="26" rx="4" fill="#111"/><text x="${W - 118}" y="25" font-size="12" text-anchor="middle" fill="#fff">Diverged at step 10: loss ${sci(V.gdDivF)}</text></svg>`;
  return s;
}
const strips = `<div class="strips">
<div class="strip"><div class="sh">Surface view loading</div>${surfacePoster(480, 220, "Loading the 3D view (150 KB)")}<div class="sb">The contour view stays usable while the 3D chunk loads. On phones the mesh is 64 × 64.</div></div>
<div class="strip"><div class="sh">Diverged</div>${divergedStrip(480, 220)}<div class="sb">Gradient descent, η 0.1: v is multiplied by −4 each step. The run stops when a coordinate passes 10⁶.</div></div>
<div class="strip"><div class="sh">3D view failed to load</div><div class="sb" style="display:grid;gap:10px"><div class="lockline" style="border-style:solid">The 3D view did not load: the network request failed. The contour view shows the same runs.</div><div class="btnrow">${C.btn("Try again")}${C.btn("Stay on contour", "link")}</div></div></div>
</div>`;

const lesson = `<div class="lesson"><p>On this bowl the loss is ½(u² + 50v²): fifty times steeper across the valley than along it. A step that suits one direction will not suit the other.</p></div>`;

const body =
  C.frame(1, "Predict: before any control is touched", [
    "Setup on screen: surface, start point, the run's settings as text. No path, no loss curve, no stability bound: anything that gives the answer stays hidden until Lock in.",
    "Controls are visible and inert (aria-disabled). Reset is disabled because there is nothing to reset yet.",
    "Phone (375 px): question card first, then the stage at full width, then controls with 44 px targets. Keys is hidden on touch screens."
  ], lesson + f1) +
  C.frame(2, "Reveal: a wrong prediction gets a follow-up, not a correction", [
    "The lab runs exactly the described run. The card puts the committed answer beside the result.",
    "The follow-up is answered with the lab (Step three times). The explanation (each step multiplies v by 1 − 50η = −1.5) appears only after the follow-up is answered.",
    "Controls are now live; Reset returns to this post-reveal setup, never to the prediction."
  ], f2) +
  C.frame(3, "Ask: Socratic step 2 of 4, answered by using the lab", [
    "A find step: the learner bisects with two runs; the card takes a number, checked against 2/λmax = 0.040 within 5%.",
    "Answered steps collapse to one line above the current question."
  ], f3) +
  C.frame(4, "State and challenges", [
    "The insight appears only here, after the path or Show me.",
    "Pass and fail lines state values. A failed challenge can be tried again at any time; the controls never lock again.",
    "Special states below: 3D loading, a diverged run, and the 3D chunk failing to load."
  ], f4, strips);

module.exports = C.page({ crumb: "learn/design/labs · gradient-descent-3d · tier 1 · wireframe", title: "Optimizers on a loss surface", intro: "Grayscale wireframe of the lab shell, the predict step, the reveal, one Socratic step and the challenges. Layout and copy only; color comes from the lab palette roles. Every number is computed from the lab's math.", body });
