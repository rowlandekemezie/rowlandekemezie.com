const C = require("./common.js");
const V = require("./values.js");
const { fx, sig, sci, minus } = C;

const nf = V.nf, nb = V.nb, nn = V.nudge;
const f5 = x => fx(x, 5), f3 = x => fx(x, 3);

// node definitions: id, op symbol, label
const NODES = {
  x: { op: "in", name: "x" }, w: { op: "in", name: "w" }, b: { op: "in", name: "b" }, y: { op: "in", name: "y (target)" },
  u: { op: "×", name: "u = w·x" }, z: { op: "+", name: "z = u + b" }, a: { op: "σ", name: "a = σ(z)" }, d: { op: "−", name: "d = a − y" }, L: { op: "²", name: "L = d²" }
};
const EDGES = [["x", "u"], ["w", "u"], ["u", "z"], ["b", "z"], ["z", "a"], ["a", "d"], ["y", "d"], ["d", "L"]];

function layout(phone) {
  if (!phone) {
    const W = 640, H = 300, nw = 94, nh = 64, col = i => 10 + i * 105;
    return { W, H, nw, nh, pos: { x: [col(0), 30], w: [col(0), 150], u: [col(1), 90], b: [col(1), 214], z: [col(2), 90], a: [col(3), 90], y: [col(3), 214], d: [col(4), 90], L: [col(5), 90] } };
  }
  const W = 375, H = 520, nw = 160, nh = 64, L = 14, R = 201, row = i => 12 + i * 84;
  return { W, H, nw, nh, pos: { x: [L, row(0)], w: [R, row(0)], u: [L, row(1)], b: [R, row(1)], z: [L, row(2)], a: [L, row(3)], y: [R, row(3)], d: [L, row(4)], L: [L, row(5)] } };
}

function graphSvg(o, phone) {
  const G = layout(phone); const fs = phone ? 12 : 11;
  let s = `<svg viewBox="0 0 ${G.W} ${G.H}" role="img" aria-label="${o.aria}" font-family="system-ui,sans-serif"><defs>
<marker id="ar${o.id}${phone ? "p" : "d"}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#9a9a9a"/></marker>
<marker id="ab${o.id}${phone ? "p" : "d"}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#111"/></marker></defs>`;
  s += `<rect width="${G.W}" height="${G.H}" fill="#fff"/>`;
  const c = id => { const [x, y] = G.pos[id]; return { x, y, cx: x + G.nw / 2, cy: y + G.nh / 2 }; };
  // edge anchor points: forward from source to target
  const ends = (a, b) => {
    const A = c(a), B = c(b);
    if (!phone) { // horizontal flow
      if (Math.abs(A.cy - B.cy) < 1) return [A.x + G.nw, A.cy, B.x, B.cy];
      if (A.cx < B.x) return [A.x + G.nw, A.cy, B.x, B.cy + (A.cy < B.cy ? -14 : 14)];
      return [A.cx, A.y, B.cx + (A.cx < B.cx ? -20 : 20), B.y + G.nh];
    }
    if (Math.abs(A.cx - B.cx) < 1) return [A.cx, A.y + G.nh, B.cx, B.y];
    if (Math.abs(A.cy - B.cy) < 1) return [A.x, A.cy, B.x + G.nw, B.cy];
    return [A.x + 20, A.y + G.nh, B.x + G.nw - 20, B.y];
  };
  for (const [a, b] of EDGES) {
    const [x1, y1, x2, y2] = ends(a, b);
    const cur = o.current && o.current[0] === a && o.current[1] === b;
    if (cur) {
      s += `<line x1="${x2}" y1="${y2}" x2="${x1}" y2="${y1}" stroke="#111" stroke-width="3" marker-end="url(#ab${o.id}${phone ? "p" : "d"})"/>`;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const lx = phone ? mx + 100 : mx, ly = phone ? my : my - 62; s += `<rect x="${lx - 62}" y="${ly - 10}" width="124" height="20" rx="4" fill="#111"/><text x="${lx}" y="${ly + 4}" font-size="${fs}" text-anchor="middle" fill="#fff">× σ′(z) = 0.222</text>`;
    } else s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#9a9a9a" stroke-width="1.5" marker-end="url(#ar${o.id}${phone ? "p" : "d"})"/>`;
  }
  for (const id of Object.keys(NODES)) {
    const n = NODES[id], p = c(id), st = o.nodes[id] || {};
    const isIn = n.op === "in";
    s += `<rect x="${p.x}" y="${p.y}" width="${G.nw}" height="${G.nh}" rx="8" fill="${isIn ? "#f3f3f3" : "#fff"}" stroke="#111" stroke-width="${st.focus ? 3 : 1.25}" ${st.changed ? 'stroke-dasharray="4 3"' : ""}/>`;
    const opTxt = isIn ? "" : `<tspan font-weight="700">${n.op}</tspan>  `;
    s += `<text x="${p.x + 8}" y="${p.y + 16}" font-size="${fs}" fill="#111">${opTxt}<tspan font-weight="600">${n.name}</tspan></text>`;
    s += `<text x="${p.x + 8}" y="${p.y + 34}" font-size="${fs}" fill="#4a4a4a">value <tspan fill="#111" font-weight="600">${st.v ?? ""}</tspan></text>`;
    if (st.was) { s += `<text x="${p.x + 8}" y="${p.y + 53}" font-size="${fs}" fill="#4a4a4a">was ${st.was}</text>`; continue; }
    if (st.constant) { s += `<text x="${p.x + 8}" y="${p.y + 53}" font-size="${fs}" fill="#4a4a4a">constant</text>`; continue; }
    if (st.input) {
      s += `<text x="${p.x + 8}" y="${p.y + 53}" font-size="${fs}" fill="#4a4a4a">grad</text><rect x="${p.x + 38}" y="${p.y + 40}" width="${G.nw - 46}" height="18" rx="3" fill="#fff" stroke="#111" stroke-width="1.5"/><text x="${p.x + 42}" y="${p.y + 53}" font-size="${fs}" fill="#111">${st.input}</text>`;
    } else if (st.g !== undefined) {
      s += `<text x="${p.x + 8}" y="${p.y + 53}" font-size="${fs}" fill="#4a4a4a">grad <tspan fill="#111" font-weight="600">${st.g}</tspan></text>`;
    }
  }
  if (o.badge) { const p = c(o.badge.at); s += `<rect x="${p.x}" y="${p.y - 26}" width="${G.nw}" height="20" rx="4" fill="#fff" stroke="#111"/><text x="${p.cx}" y="${p.y - 12}" font-size="${fs}" text-anchor="middle" fill="#111">${o.badge.text}</text>`; }
  s += `</svg>`;
  return s;
}
const graphBoth = o => `<div class="desk-only">${graphSvg(o, false)}</div><div class="phone-only">${graphSvg(o, true)}</div>`;

const fwd = { x: { v: "1.5" }, w: { v: "0.8" }, b: { v: "−0.5" }, y: { v: "1", constant: true }, u: { v: "1.2" }, z: { v: "0.7" }, a: { v: f5(nf.a) }, d: { v: f5(nf.d) }, L: { v: f5(nf.L) } };
const dash = id => ({ ...fwd[id], g: "—" });
const nodes1 = Object.fromEntries(Object.keys(fwd).map(k => [k, dash(k)]));

function ctrls() {
  return C.group("Graph", C.select("Preset", "neuron") + `<div class="btnrow">${C.btn("Step forward")}${C.btn("Step back", "primary")}${C.btn("Run forward")}${C.btn("Run backward")}${C.btn("Nudge w")}</div>`)
    + C.group("Inputs", `<div class="btnrow">${["x 1.5", "w 0.8", "b −0.5", "y 1"].map(t => `<span class="field" style="min-width:76px;justify-content:space-between;gap:10px"><span style="color:#4a4a4a">${t.split(" ")[0]}</span>${t.split(" ")[1]}</span>`).join("")}</div>`)
    + `<div class="toggles">${C.toggle("Predict each gradient", true)}${C.toggle("Gradient check", false)}</div>`;
}
const ch0 = [{ title: "Fill in all nine gradients (two-layer)", status: "Not tried" }, { title: "Find the broken node", status: "Not tried" }, { title: "Softmax gradient", status: "Not tried" }];

// frame 1
const f1 = C.lab({
  title: "Backprop, one edge at a time", resetDisabled: true,
  stage: `<div class="stagebar">Preset: neuron · forward pass done</div>` + graphBoth({ id: "1", aria: "Graph of one neuron after the forward pass. Values filled, gradients empty.", nodes: nodes1 }),
  locked: true, controlsHtml: ctrls(),
  card: C.qcard({ head: "Before you start", dotsN: 5, dotsAt: 0, body: `<p class="setup">One neuron after the forward pass: x = 1.5, w = 0.8, b = −0.5, target y = 1, loss L = 0.110.</p><p class="q">If w goes from 0.8 to 0.801, does L go up or down, and by about how much?</p>${C.opts(["Up by about 0.0002", "Down by about 0.0002", "Down by about 0.002", "It does not change"], 0)}<div class="qacts">${C.btn("Lock in and run", "primary")}${C.btn("Skip to the controls", "link")}</div>` }),
  readoutsHtml: C.readouts("Readouts", [["Loss L", "0.11010"], ["Backward step", "0 of 7"], ["Gradients", { hidden: "after you answer" }]]),
  challengesHtml: C.challenges(ch0),
  state: "Forward pass done: L = 0.110. No gradients computed yet."
});

// frame 2: reveal after nudge
const nodes2 = { ...nodes1, w: { v: "0.801", was: "0.8", changed: true }, u: { v: "1.2015", was: "1.2", changed: true }, z: { v: "0.7015", was: "0.7", changed: true }, a: { v: f5(nn.a), was: phoneSafe(f5(nf.a)), changed: true, g: "—" }, d: { v: f5(nn.d), was: f5(nf.d), changed: true }, L: { v: f5(nn.L), was: phoneSafe(f5(nf.L)), changed: true, g: "—", focus: true } };
function phoneSafe(x) { return x; }
const f2 = C.lab({
  title: "Backprop, one edge at a time",
  stage: `<div class="stagebar">Preset: neuron · w nudged to 0.801 (changed values dashed)</div>` + graphBoth({ id: "2", aria: "Same graph with w = 0.801. a rose to 0.66852 and L fell to 0.10988.", nodes: nodes2 }),
  locked: false, controlsHtml: ctrls(),
  card: C.qcard({ head: "Your prediction", dotsN: 5, dotsAt: 0, body: `<div class="cmp"><b>You said</b><span>Up by about 0.0002</span><b>The lab</b><span>At w = 0.801, L = 0.10988: down by 0.00022.</span></div><div class="fu"><div class="k">Follow-up</div><p class="q">a = 0.668 and the target is 1. Does a larger w push a toward 1 or away from it? Press Nudge w and watch a.</p>${C.opts(["Toward 1", "Away from 1"])}<div class="qacts">${C.btn("Check", "primary")}${C.btn("Show me", "link")}</div></div>` }),
  readoutsHtml: C.readouts("Readouts", [{ th: ["", "w = 0.8", "w = 0.801"] }, ["a", f5(nf.a), f5(nn.a)], ["L", f5(nf.L), f5(nn.L)], ["Change in L", "", "−0.00022"]]),
  challengesHtml: C.challenges(ch0),
  state: "w nudged from 0.8 to 0.801: a rose from 0.66819 to 0.66852, L fell from 0.11010 to 0.10988."
});

// frame 3: backward step 3 of 7, z gradient awaiting input
const nodes3 = { ...Object.fromEntries(Object.keys(fwd).map(k => [k, { ...fwd[k], g: "—" }])), L: { ...fwd.L, g: "1" }, d: { ...fwd.d, g: f3(nb.dL_dd) }, a: { ...fwd.a, g: f3(nb.dL_da) }, z: { ...fwd.z, input: "−0.147", focus: true } };
const f3f = C.lab({
  title: "Backprop, one edge at a time",
  stage: `<div class="stagebar">Backward step 3 of 7 · edge a → z</div>` + graphBoth({ id: "3", aria: "Backward pass at step 3: gradients filled at L, d and a; the edge from a to z is highlighted and z's gradient is an input.", nodes: nodes3, current: ["z", "a"] }),
  locked: false, controlsHtml: ctrls(),
  card: C.qcard({ head: "Question 1 of 4", dotsN: 5, dotsAt: 1, body: `<p class="q">Press Step back. The loss node hands back ∂L/∂a = −0.664. σ′(z) at z = 0.7 is 0.222. What gradient reaches z?</p>${C.numeric("−0.147", "", "∂L/∂z")}<div class="qacts">${C.btn("Check", "primary")}${C.btn("Show me", "link")}</div>` }),
  readoutsHtml: C.readouts("Readouts", [["Loss L", "0.11010"], ["Backward step", "3 of 7"], ["Gradient at a", f5(nb.dL_da)], ["Local derivative σ′(z)", f5(nb.sp)]]),
  challengesHtml: C.challenges(ch0),
  state: "Backward step 3 of 7: gradient −0.664 at a. Next edge: a to z, local derivative σ′(z) = 0.222. Enter the gradient at z, or press Step back to see it."
});

// frame 4: done + gradient check
const nodes4 = { x: { ...fwd.x, g: f3(nb.dL_dx) }, w: { ...fwd.w, g: f3(nb.dL_dw) }, b: { ...fwd.b, g: f3(nb.dL_db) }, y: { ...fwd.y }, u: { ...fwd.u, g: f3(nb.dL_du) }, z: { ...fwd.z, g: f3(nb.dL_dz) }, a: { ...fwd.a, g: f3(nb.dL_da) }, d: { ...fwd.d, g: f3(nb.dL_dd) }, L: { ...fwd.L, g: "1" } };
const rel = x => sci(x, 1);
const f4 = C.lab({
  title: "Backprop, one edge at a time",
  stage: `<div class="stagebar">Backward pass done · gradient check on</div>` + graphBoth({ id: "4", aria: "Complete backward pass: every node shows its gradient.", nodes: nodes4 }),
  locked: false, controlsHtml: ctrls().replace(C.toggle("Gradient check", false), C.toggle("Gradient check", true)),
  card: C.qcard({ head: "What this shows", dotsN: 5, dotsAt: 5, body: `<p class="insight">Backprop finds every gradient in one backward sweep: each node multiplies the gradient arriving from above by its own local derivative and passes it down.</p><ul><li>The + node passes the gradient unchanged to both inputs; the × node sends each input the gradient times the other input.</li><li>Where one value feeds two nodes, the gradients coming back add: for f = (x + y)·x at x = 2, y = −3, ∂f/∂x = −1 + 2 = 1.</li><li>A finite-difference check on each parameter finds a wrong local derivative.</li></ul>` }),
  readoutsHtml: C.readouts("Gradient check", [{ th: ["", "Backprop", "Finite diff.", "Rel. error"] }, ["w", f5(nb.dL_dw), f5(V.fd.w), rel(V.fdRel.w)], ["b", f5(nb.dL_db), f5(V.fd.b), rel(V.fdRel.b)], ["x", f5(nb.dL_dx), f5(V.fd.x), rel(V.fdRel.x)]]),
  challengesHtml: C.challenges([
    { title: "Fill in all nine gradients (two-layer)", status: "Not tried" },
    { title: "Find the broken node", status: "Failed", line: "You flagged the + node; its local derivative is right. One flag left." },
    { title: "Softmax gradient", status: "Passed", line: `∂L/∂z = (${V.smg.map(v => fx(v, 3)).join(", ")}) for logits (1, 3, 0), class 2.` }]),
  state: `Backward pass done. ∂L/∂w ${fx(nb.dL_dw, 4)}, ∂L/∂b ${fx(nb.dL_db, 4)}, ∂L/∂x ${fx(nb.dL_dx, 4)}. Gradient check: all three match within 10⁻¹⁰.`
});

// strips
function fanoutStrip() {
  const W = 480, H = 190;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Fan-out graph: x feeds both the + node and the × node; x's gradient is −1 + 2 = 1." font-family="system-ui,sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>`;
  const box = (x, y, t1, t2, t3, bold) => `<rect x="${x}" y="${y}" width="104" height="58" rx="8" fill="#fff" stroke="#111" stroke-width="${bold ? 3 : 1.25}"/><text x="${x + 8}" y="${y + 17}" font-size="12" font-weight="600" fill="#111">${t1}</text><text x="${x + 8}" y="${y + 34}" font-size="12" fill="#4a4a4a">value <tspan fill="#111" font-weight="600">${t2}</tspan></text><text x="${x + 8}" y="${y + 50}" font-size="12" fill="#4a4a4a">grad <tspan fill="#111" font-weight="600">${t3}</tspan></text>`;
  s += box(16, 30, "x", "2", "1", true) + box(16, 120, "y", "−3", "2") + box(186, 120, "+  s = x + y", "−1", "2") + box(356, 66, "×  f = s·x", "−2", "1");
  s += `<line x1="120" y1="59" x2="356" y2="88" stroke="#111" stroke-width="2.5"/><line x1="120" y1="149" x2="186" y2="149" stroke="#9a9a9a" stroke-width="1.5"/><line x1="290" y1="149" x2="356" y2="110" stroke="#9a9a9a" stroke-width="1.5"/><path d="M120 70 Q160 110 186 135" fill="none" stroke="#111" stroke-width="2.5"/>`;
  s += `<text x="236" y="66" font-size="12" fill="#111" text-anchor="middle">from ×: s = −1</text><text x="150" y="112" font-size="12" fill="#111">from +: 2</text>`;
  s += `<rect x="16" y="4" width="150" height="20" rx="4" fill="#111"/><text x="91" y="18" font-size="12" fill="#fff" text-anchor="middle">x adds: −1 + 2 = 1</text></svg>`;
  return s;
}
const bugRows = (() => {
  const dz = nb.dL_da * nf.a; // bug: σ′ computed as σ(z)
  const rows = [["L", "1", "1", "match"], ["d", f3(nb.dL_dd), f3(nb.dL_dd), "match"], ["a", f3(nb.dL_da), f3(nb.dL_da), "match"], ["z", f3(dz), f3(nb.dL_dz), "off"], ["w", f3(dz * 1.5), f3(nb.dL_dw), "off"]];
  return rows;
})();
const strips = `<div class="strips">
<div class="strip"><div class="sh">Fan-out: two gradients add</div>${fanoutStrip()}<div class="sb">Preset fan-out after Run backward. The accumulator badge lists the terms, so the sum is visible, not only its result.</div></div>
<div class="strip"><div class="sh">Gradient check failing</div><div class="sb"><table class="ro"><tr><th>Node</th><th class="v">Backprop</th><th class="v">Finite diff.</th><th class="v">Check</th></tr>${bugRows.map(r => `<tr><td>${r[0]}</td><td class="v">${r[1]}</td><td class="v">${r[2]}</td><td class="v">${r[3] === "match" ? "matches" : "<b>off by 3.0×</b>"}</td></tr>`).join("")}</table><p style="margin:8px 0 0">Illustration on <span class="mono">neuron</span> with σ′(z) coded as σ(z). Gradients match down to a and are wrong from z on, so the broken local derivative sits between them. The <span class="mono">bug-*</span> presets do the same on the two-layer graph.</p></div></div>
</div>`;

const lesson = `<div class="lesson"><p>A neuron computes a = σ(w·x + b) and pays L = (a − y)². To train it you need ∂L/∂w, ∂L/∂b and, for the layer below, ∂L/∂x.</p></div>`;
const body =
  C.frame(1, "Predict: before any control is touched", [
    "Forward values are shown because the question depends on them; gradient fields show a dash. Nothing on screen gives the sign of ∂L/∂w.",
    "Controls are inert until Lock in. Skip to the controls is recorded and gives no credit.",
    "Phone: the graph is laid out top to bottom (inputs at the top, loss at the bottom) so node boxes keep a readable width."
  ], lesson + f1) +
  C.frame(2, "Reveal: a wrong prediction gets a follow-up, not a correction", [
    "The lab runs the forward pass at w = 0.801. Changed values are dashed and show the old value.",
    "The follow-up asks for a direction the learner can see by pressing Nudge w. The explanation (∂L/∂w · Δw = −0.2207 × 0.001) comes after."
  ], f2) +
  C.frame(3, "Ask: Socratic step 1 of 4, answered by using the lab", [
    "Predict-each-gradient mode: z's gradient is an input until the learner commits a value or presses Step back again.",
    "The edge being processed is drawn heavy with its local derivative; other local derivatives appear on hover or focus."
  ], f3f) +
  C.frame(4, "State and challenges", [
    "Gradient check compares backprop with central differences (h = 10⁻⁵); relative errors near 10⁻¹¹ are what float64 gives here.",
    "Special states below: fan-out accumulation and a failing gradient check."
  ], f4, strips);

module.exports = C.page({ crumb: "learn/design/labs · backprop-stepper · tier 1 · wireframe", title: "Backprop, one edge at a time", intro: "Grayscale wireframe of the lab shell, the predict step, the reveal, one Socratic step and the challenges. Every value is computed from the neuron preset (x = 1.5, w = 0.8, b = −0.5, y = 1).", body });
