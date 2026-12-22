// Figures. Every number is computed here from the lab definitions in labs.md and from data.mjs.
// Pure kernels; the same functions would run in the islands.
import { TRACKS, T, L, S, trackState, trackEdges, forecast, WEEK, K } from "./data.mjs";
import { lgInner, esc, icon } from "./lib.mjs";

const f2 = (x) => x.toFixed(2).replace("-", "−");
const r1 = (x) => Math.round(x * 10) / 10;

/* ======================= attention-lab, Toy mode (labs.md §4.6) ======================= */
export const TOY = {
  tokens: ["the", "cat", "sat", "on", "the", "mat"],
  keys: [[-1.0, 0.2], [0.9, 0.9], [0.2, -1.0], [-0.6, -0.6], [-0.9, 0.4], [0.3, 0.2]],
  values: [[-0.8, 0.5], [0.9, 0.7], [0.6, -0.8], [-0.5, -0.7], [-0.7, 0.6], [0.2, 0.1]],
};
export function attend(q, { scale = true } = {}) {
  const s = TOY.keys.map((k) => (q[0] * k[0] + q[1] * k[1]) * (scale ? 1 / Math.SQRT2 : 1));
  const m = Math.max(...s), e = s.map((x) => Math.exp(x - m)), z = e.reduce((a, b) => a + b, 0);
  const w = e.map((x) => x / z);
  const out = [0, 1].map((d) => w.reduce((a, wi, i) => a + wi * TOY.values[i][d], 0));
  const raw = TOY.keys.map((k) => q[0] * k[0] + q[1] * k[1]);
  return { scores: s, raw, w, out };
}
const tokLabel = (i) => (TOY.tokens[i] === "the" ? (i === 0 ? "the₁" : "the₂") : TOY.tokens[i]);
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const x of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], x) <= 0) lo.pop(); lo.push(x); }
  for (const x of [...p].reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], x) <= 0) up.pop(); up.push(x); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// Plane: −1.5..1.5 in both axes, 300 px square, 1 unit = 86 px.
const PW = 300, PC = 150, PU = 86;
const P = ([x, y]) => [PC + x * PU, PC - y * PU];
const axes = () => `<line class="gridl" x1="10" y1="${PC}" x2="${PW - 10}" y2="${PC}"/><line class="gridl" x1="${PC}" y1="10" x2="${PC}" y2="${PW - 10}"/>
  <text class="t-tick" x="${P([1, 0])[0]}" y="${PC + 16}" text-anchor="middle">1</text><text class="t-tick" x="${P([-1, 0])[0]}" y="${PC + 16}" text-anchor="middle">−1</text>
  <text class="t-tick" x="${PC - 6}" y="${P([0, 1])[1] + 4}" text-anchor="end">1</text><text class="t-tick" x="${PC - 6}" y="${P([0, -1])[1] + 4}" text-anchor="end">−1</text>`;
const LBL_OFF = [[-8, 14, "end"], [8, -10, "start"], [8, 10, "start"], [-8, 12, "end"], [-8, -20, "end"], [10, 18, "start"]];

export function keyPlane({ q = [0.5, 0.3], mark = null, showScores = false, id = "kp" } = {}) {
  const r = attend(q);
  let s = `<svg class="plane" viewBox="0 0 ${PW} ${PW}" width="${PW}" height="${PW}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">Keys and the query. ${TOY.keys.map((k, i) => `${tokLabel(i)} at (${k[0]}, ${k[1]})`).join("; ")}. Query at (${q[0]}, ${q[1]}).</title>`;
  s += `<defs><marker id="${id}-ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--ink-2)"/></marker><marker id="${id}-aq" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--pen)"/></marker></defs>`;
  s += axes();
  TOY.keys.forEach((k, i) => {
    const [x, y] = P(k), [dx, dy, a] = LBL_OFF[i];
    s += `<line x1="${PC}" y1="${PC}" x2="${x}" y2="${y}" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#${id}-ah)"/>`;
    s += `<text class="t-ink" x="${x + dx}" y="${y + dy}" text-anchor="${a}">${tokLabel(i)}${showScores ? `<tspan class="t-mono" x="${x + dx}" dy="14" style="fill:var(--ink-2)">${r.raw[i].toFixed(2)}</tspan>` : ""}</text>`;
  });
  const [qx, qy] = P(q);
  s += `<line x1="${PC}" y1="${PC}" x2="${qx}" y2="${qy}" stroke="var(--pen)" stroke-width="2.4" marker-end="url(#${id}-aq)"/><circle class="ring-pen" cx="${qx}" cy="${qy}" r="6"/>`;
  s += `<text class="t-pen" x="${qx + 6}" y="${qy - 12}">q</text>`;
  if (mark != null) { const [mx, my] = P(TOY.keys[mark]); s += `<circle cx="${mx}" cy="${my}" r="11" fill="none" stroke="var(--pen)" stroke-width="1.6" stroke-dasharray="3 2"/>`; }
  return s + `</svg>`;
}
export function valuePlane({ q = [0.5, 0.3], id = "vp", revealed = true } = {}) {
  const r = attend(q), h = hull(TOY.values).map(P);
  let s = `<svg class="plane" viewBox="0 0 ${PW} ${PW}" width="${PW}" height="${PW}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">Values, their hull, and the output. ${revealed ? `Output at (${f2(r.out[0])}, ${f2(r.out[1])}).` : "Output hidden until you answer."}</title>`;
  s += axes();
  s += `<polygon class="hull" points="${h.map((p) => p.join(",")).join(" ")}"/>`;
  TOY.values.forEach((v, i) => {
    const [x, y] = P(v), [ox, oy] = P(r.out);
    if (revealed) s += `<line x1="${x}" y1="${y}" x2="${ox}" y2="${oy}" stroke="var(--ink-2)" stroke-width="${(0.6 + r.w[i] * 7).toFixed(2)}" stroke-opacity=".55"/>`;
    const [dx, dy, an] = [[-8, 16, "end"], [8, -7, "start"], [8, 16, "start"], [-8, 16, "end"], [-8, -8, "end"], [8, 18, "start"]][i];
    s += `<circle class="dot-ink" cx="${x}" cy="${y}" r="3.6"/><text class="t-lbl" x="${x + dx}" y="${y + dy}" text-anchor="${an}">${tokLabel(i)}</text>`;
  });
  if (revealed) { const [ox, oy] = P(r.out); s += `<circle class="ring-pen" cx="${ox}" cy="${oy}" r="6.5"/><text class="t-pen" x="${ox - 10}" y="${oy - 10}" text-anchor="end">output</text>`; }
  return s + `</svg>`;
}
// Weights strip: HTML so its labels stay at text size on every screen.
export function weightStrip({ q = [0.5, 0.3], predicted = null, revealed = true } = {}) {
  const r = attend(q), mx = Math.max(...r.w);
  return `<ol class="wstrip" aria-label="Attention weights">${TOY.tokens.map((t, i) => `<li${predicted === i ? " data-pred" : ""}${revealed && r.w[i] === mx ? " data-max" : ""}><span class="wstrip__bar"><i style="height:${revealed ? (r.w[i] / 0.6) * 100 : 0}%"></i></span><b>${revealed ? f2(r.w[i]) : "?"}</b><span class="wstrip__t">${tokLabel(i)}</span>${predicted === i ? `<span class="wstrip__you">your first answer</span>` : ""}</li>`).join("")}</ol>`;
}
export const attnStateLine = (q) => {
  const r = attend(q), order = r.w.map((w, i) => [w, i]).sort((a, b) => b[0] - a[0]);
  const len = Math.hypot(q[0], q[1]);
  return `Query (${f2(q[0])}, ${f2(q[1])}), length ${f2(len)}. Most attention: ${tokLabel(order[0][1])} ${Math.round(order[0][0] * 100)}%, ${tokLabel(order[1][1])} ${Math.round(order[1][0] * 100)}%. Output (${f2(r.out[0])}, ${f2(r.out[1])}), inside the value hull.`;
};

/* ======================= gradient-descent-3d (labs.md §4.1) ======================= */
export const BOWL = { kappa: 50, start: [-4, 1] };
export const fBowl = ([u, v]) => 0.5 * (u * u + BOWL.kappa * v * v);
export function runGD({ lr, beta = 0, steps = 30, p0 = BOWL.start }) {
  let p = [...p0], vel = [0, 0];
  const pts = [p.slice()], loss = [fBowl(p)];
  for (let t = 0; t < steps; t++) {
    const g = [p[0], BOWL.kappa * p[1]];
    vel = [beta * vel[0] + g[0], beta * vel[1] + g[1]];
    p = [p[0] - lr * vel[0], p[1] - lr * vel[1]];
    pts.push(p.slice()); loss.push(fBowl(p));
    if (!isFinite(loss[loss.length - 1]) || Math.abs(p[1]) > 1e6) break;
  }
  return { pts, loss };
}
// Contour view: u ∈ [−5, 5], v ∈ [−1.5, 1.5]; 60 px per unit of u, 100 px per unit of v.
const GW = 640, GH = 320, GX = (u) => 20 + (u + 5) * 60, GY = (v) => 160 - v * 100;
export function contourView({ runs = [], mark = null, truth = null, id = "gd", caption = "", showUnstable = false } = {}) {
  let s = `<svg class="contour" viewBox="-16 0 ${GW + 56} ${GH + 30}" width="${GW + 56}" height="${GH + 30}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">${esc(caption || "Top view of the bowl f = ½(u² + 50v²): ellipses of equal loss, minimum at the centre.")}</title>`;
  // log-spaced levels of f, darker is lower (single-hue ink ramp)
  const levels = [64, 32, 16, 8, 4, 2, 1, 0.5, 0.25, 0.12, 0.06];
  s += `<rect x="20" y="10" width="${GW - 20 + 20}" height="${GH - 20}" fill="var(--lab-seq-0)"/>`;
  s += `<clipPath id="${id}-c"><rect x="20" y="10" width="${GW}" height="${GH - 20}"/></clipPath><g clip-path="url(#${id}-c)">`;
  levels.forEach((c, i) => {
    const a = Math.sqrt(2 * c), b = Math.sqrt((2 * c) / BOWL.kappa);
    const w = (i + 1) / (levels.length + 3);
    s += `<ellipse cx="${GX(0)}" cy="${GY(0)}" rx="${a * 60}" ry="${b * 100}" class="seq" style="--w:${w.toFixed(3)}" stroke="var(--paper)" stroke-width=".8"/>`;
  });
  s += `</g>`;
  s += `<line class="ax" x1="20" y1="${GH - 10}" x2="${GW + 20}" y2="${GH - 10}"/>`;
  for (let u = -5; u <= 5; u++) s += `<text class="t-tick${u % 2 ? " t-tick--minor" : ""}" x="${GX(u)}" y="${GH + 6}" text-anchor="middle">${u < 0 ? "−" + -u : u}</text>`;
  s += `<text class="t-tick" x="${GW + 24}" y="${GH + 6}">u</text>`;
  for (const v of [-1, 0, 1]) s += `<text class="t-tick" x="14" y="${GY(v) + 4}" text-anchor="end">${v < 0 ? "−1" : v}</text>`;
  s += `<text class="t-tick" x="14" y="22" text-anchor="end">v</text>`;
  s += `<path d="M${GX(0) - 5} ${GY(0) - 5}l10 10M${GX(0) + 5} ${GY(0) - 5}l-10 10" stroke="var(--paper)" stroke-width="3"/><path d="M${GX(0) - 5} ${GY(0) - 5}l10 10M${GX(0) + 5} ${GY(0) - 5}l-10 10" stroke="var(--ink)" stroke-width="1.5"/>`;
  runs.forEach((r, k) => {
    const pts = r.pts.filter((p) => Math.abs(p[1]) < 1.6).map(([u, v]) => `${GX(u).toFixed(1)},${GY(v).toFixed(1)}`);
    s += `<polyline class="${r.cls || "ln-pen"}" points="${pts.join(" ")}"${r.dash ? ` stroke-dasharray="${r.dash}"` : ""}/>`;
    if (r.dots) r.pts.slice(1, 31).forEach(([u, v]) => { if (Math.abs(v) < 1.6) s += `<circle cx="${GX(u).toFixed(1)}" cy="${GY(v).toFixed(1)}" r="2.2" fill="${r.cls === "ln-ink" ? "var(--ink)" : "var(--pen)"}"/>`; });
    if (r.label) {
      const [u, v] = r.pts[Math.min(r.labelAt || r.pts.length - 1, r.pts.length - 1)];
      const tcls = r.cls === "ln-pen" ? "t-pen" : "t-ink";
      if (r.labelPos) { const [lu, lv] = r.labelPos; s += `<line class="t-run" x1="${GX(u).toFixed(1)}" y1="${GY(v).toFixed(1)}" x2="${GX(lu) - 4}" y2="${GY(lv) - 5}" stroke="var(--ink-3)" stroke-width="1"/><text class="${tcls} t-run" x="${GX(lu)}" y="${GY(lv)}" paint-order="stroke" stroke="var(--paper)" stroke-width="4">${r.label}</text>`; }
      else s += `<text class="${tcls} t-run" x="${GX(u) + 8}" y="${GY(v) - 10}" paint-order="stroke" stroke="var(--paper)" stroke-width="4">${r.label}</text>`;
    }
  });
  s += `<circle class="ring-ink" cx="${GX(BOWL.start[0])}" cy="${GY(BOWL.start[1])}" r="5.5"/><text class="t-ink" x="${GX(BOWL.start[0]) + 9}" y="${GY(BOWL.start[1]) - 7}" paint-order="stroke" stroke="var(--paper)" stroke-width="4">start (−4, 1)</text>`;
  if (truth) s += `<circle class="dot-ink" cx="${GX(truth[0])}" cy="${GY(truth[1])}" r="5"/>`;
  if (mark) {
    const [mx, my] = [GX(mark[0]), GY(mark[1])];
    s += `<path d="M${mx - 7} ${my}h14M${mx} ${my - 7}v14" stroke="var(--pen)" stroke-width="2"/><circle cx="${mx}" cy="${my}" r="9" fill="none" stroke="var(--pen)" stroke-width="1.5"/>`;
    const [lx, ly] = [GX(-1.9), GY(1.3)];
    s += `<line x1="${mx + 7}" y1="${my - 7}" x2="${lx - 4}" y2="${ly + 4}" stroke="var(--pen)" stroke-width="1"/><text class="t-pen" x="${lx}" y="${ly}">your mark</text>`;
    if (truth) s += `<line x1="${mx}" y1="${my}" x2="${GX(truth[0])}" y2="${GY(truth[1])}" stroke="var(--pen)" stroke-width="1" stroke-dasharray="2 2"/>`;
  }
  return s + `</svg>`;
}
export const gdNumbers = (() => {
  const eta = 0.035, steps = 10;
  const run = runGD({ lr: eta, steps });
  const truth = run.pts[steps];
  const mark = [-2.6, 0.32];
  const du = mark[0] - truth[0], dv = mark[1] - truth[1];
  // Miss in loss terms: how much of f(mark) − f(truth) comes from each coordinate.
  const missU = 0.5 * (mark[0] ** 2 - truth[0] ** 2), missV = 0.5 * BOWL.kappa * (mark[1] ** 2 - truth[1] ** 2);
  const best = runGD({ lr: 0.0376, steps: 30 });
  const mom = runGD({ lr: 0.045, beta: 0.7, steps: 30 });
  return { eta, steps, truth, mark, du, dv, missU, missV, fMark: fBowl(mark), fTruth: fBowl(truth), run, best, mom,
    f30best: best.loss[30], f30mom: mom.loss[30], vFactor: Math.abs(1 - BOWL.kappa * 0.0376), uLeft: Math.pow(1 - 0.0376, 30) };
})();
// Learning-rate fader with the unstable range (η > 2/κ) hatched.
export function fader({ value = 0.0376, id = "lr", disabled = false, min = 0, max = 0.06 } = {}) {
  const pct = (x) => ((x - min) / (max - min)) * 100;
  const edge = 2 / BOWL.kappa;
  return `<div class="fader">
    <div class="fader__top"><label class="label" for="${id}">Learning rate η</label><output for="${id}" id="${id}-o">${value.toFixed(4)}</output></div>
    <div class="fader__track"><span class="fader__rail"></span><span class="fader__unstable" style="left:${pct(edge)}%;right:0" title="Unstable: η above 2/50"></span><span class="fader__thumb" style="left:${pct(value)}%"></span>
      <input type="range" id="${id}" min="${min}" max="${max}" step="0.0001" value="${value}" aria-valuetext="${value.toFixed(4)}${value > edge ? ", unstable" : ""}"${disabled ? ' aria-disabled="true"' : ""}></div>
    <div class="fader__ticks"><span>0</span><span>0.02</span><span class="un">0.04 edge</span><span class="un">0.06</span></div>
  </div>`;
}

// 3D poster of the bowl: an orthographic view of a 25 × 25 mesh, in the ink ramp. The live view is three.js.
export function surface3d({ id = "s3", path = null, width = 640, height = 380 } = {}) {
  const n = 24, zmax = 50;
  const proj = (u, v, z) => { const a = -0.62, ca = Math.cos(a), sa = Math.sin(a); const x = u * ca - v * 3.2 * sa, y = u * sa + v * 3.2 * ca; return [width / 2 + x * 52, height * 0.8 - y * 15 - Math.min(z, zmax) * 4.9]; };
  let s = `<svg class="surface" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">The bowl f = ½(u² + 50v²) as a surface. The valley is narrow across v and long along u.${path ? " The momentum path drops into the valley and runs along its floor." : ""}</title>`;
  const U = (i) => -5 + (10 * i) / n, V = (j) => -1.5 + (3 * j) / n;
  const lines = [];
  for (let j = 0; j <= n; j++) { const pts = []; for (let i = 0; i <= n; i++) { const u = U(i), v = V(j); pts.push([proj(u, v, fBowl([u, v])), fBowl([u, v])]); } lines.push(pts); }
  for (let i = 0; i <= n; i++) { const pts = []; for (let j = 0; j <= n; j++) { const u = U(i), v = V(j); pts.push([proj(u, v, fBowl([u, v])), fBowl([u, v])]); } lines.push(pts); }
  for (const pts of lines) {
    for (let k = 1; k < pts.length; k++) {
      const z = (pts[k][1] + pts[k - 1][1]) / 2;
      if (z > zmax) continue;
      const w = 0.25 + 0.75 * (1 - z / zmax);
      s += `<line x1="${pts[k - 1][0][0].toFixed(1)}" y1="${pts[k - 1][0][1].toFixed(1)}" x2="${pts[k][0][0].toFixed(1)}" y2="${pts[k][0][1].toFixed(1)}" stroke="var(--ink)" stroke-opacity="${(0.12 + 0.5 * w).toFixed(2)}" stroke-width=".8"/>`;
    }
  }
  if (path) {
    const pts = path.filter(([u, v]) => Math.abs(v) <= 1.5).map(([u, v]) => proj(u, v, fBowl([u, v]) + 0.4));
    s += `<polyline class="ln-pen" points="${pts.map((p) => p.map((x) => x.toFixed(1)).join(",")).join(" ")}"/>`;
    pts.forEach((p) => (s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2" fill="var(--pen)"/>`));
  }
  const [mx, my] = proj(0, 0, 0);
  s += `<text class="t-ink" x="${mx}" y="${my + 22}" text-anchor="middle">minimum</text>`;
  return s + `</svg>`;
}

/* ======================= Arc map (track level) ======================= */
// Transitive reduction keeps the drawing readable: an arc A→C is dropped when A→B→C exists.
const order = TRACKS.map((t) => t.id);
const reduced = (() => {
  const adj = Object.fromEntries(order.map((id) => [id, new Set()]));
  const fwd = trackEdges.filter(([a, b]) => order.indexOf(a) < order.indexOf(b)); // eng and evals interleave; draw forward arcs only
  for (const [a, b] of fwd) adj[a].add(b);
  const reach = (a, b, skip) => { const st = [...adj[a]].filter((x) => !(a === skip[0] && x === skip[1])); const seen = new Set(); while (st.length) { const x = st.pop(); if (x === b) return true; if (seen.has(x)) continue; seen.add(x); st.push(...adj[x]); } return false; };
  return fwd.filter(([a, b]) => !reach(a, b, [a, b]));
})();
export const ARC_EDGES = reduced;

const trackGlyph = (cx, cy, r, tid) => {
  const ts = trackState(tid);
  const k = r / 6.5;
  return `<g transform="translate(${cx - 8 * k} ${cy - 8 * k}) scale(${k})" class="lg"${ts.fading ? " data-fading" : ""}>${lgInner(ts.state === "unseen" && tid === "tf" ? "next" : ts.state, ts.fading)}</g>`;
};
const lessonState = (l) => { const s = S[l.id]; return s.proved && s.state === "learned" ? "proved" : s.state; };

// A column is 66 px wide with 18 tracks: two short names lose a word here only. The title keeps the full name.
const MAP_LABEL = { dl: "Nets", mm: "Vision" };
export function arcMap({ width = 1184, idp = "am", lessons = true } = {}) {
  const n = TRACKS.length, colW = width / n, X = (i) => colW * i + colW / 2;
  const base = 170, nameY = base + 34, dotY0 = nameY + 34, gap = 15;
  const maxL = Math.max(...TRACKS.map((t) => t.lessons.length));
  const H = lessons ? dotY0 + (maxL - 1) * gap + 30 : nameY + 22;
  let s = `<svg class="arcmap" viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" role="img" aria-labelledby="${idp}-t ${idp}-d"><title id="${idp}-t">Map of the school</title><desc id="${idp}-d">${n} tracks in study order. Arcs join a track to the later tracks that need it.${lessons ? " Below each track, one mark per lesson in its state." : ""} The same map as a list of links follows the drawing.</desc>`;
  // phase bands
  let prev = -1, start = 0;
  TRACKS.forEach((t, i) => {
    if (t.phase !== prev) { start = i; prev = t.phase; }
    const last = i === n - 1 || TRACKS[i + 1].phase !== t.phase;
    if (last) {
      if (t.phase % 2 === 1) s += `<rect x="${colW * start}" y="0" width="${colW * (i - start + 1)}" height="${H}" fill="var(--paper-sunk)"/>`;
      s += `<text class="t-part" x="${colW * start + 6}" y="16">phase ${t.phase}</text>`;
    }
  });
  for (const [a, b] of [...reduced].sort((x, y) => (order.indexOf(y[1]) - order.indexOf(y[0])) - (order.indexOf(x[1]) - order.indexOf(x[0])))) {
    const x1 = X(order.indexOf(a)), x2 = X(order.indexOf(b)), rx = (x2 - x1) / 2, ry = Math.min(rx * 0.42, base - 40);
    const live = trackState(b).done > 0 || b === "tf";
    s += `<path d="M${x1} ${base - 16} A ${rx} ${ry} 0 0 1 ${x2} ${base - 16}" fill="none" stroke="${live ? "var(--ink-2)" : "var(--rule-strong)"}" stroke-width="${live ? 1.3 : 1}"><title>${T[a].name} before ${T[b].name}</title></path>`;
  }
  TRACKS.forEach((t, i) => {
    const x = X(i), ts = trackState(t.id), cur = t.id === "tf";
    if (cur) s += `<circle cx="${x}" cy="${base}" r="19" fill="none" stroke="var(--pen)" stroke-width="1.5"/>`;
    s += trackGlyph(x, base, 13, t.id);
    s += `<text class="${cur ? "t-pen" : "t-ink"}" x="${x}" y="${nameY}" text-anchor="middle"${cur ? ' style="font-style:normal;font-weight:600"' : ""}><title>${t.name}</title>${MAP_LABEL[t.id] ?? t.short}</text>`;
    s += `<text class="t-tick" x="${x}" y="${nameY + 16}" text-anchor="middle">${ts.done} of ${ts.of}</text>`;
    if (lessons) t.lessons.forEach((l, k) => {
      const cy = dotY0 + 14 + k * gap, st = lessonState(l), r = l.path === "spine" ? 1 : 0.78;
      s += `<g transform="translate(${x - 8 * r * 0.7} ${cy - 8 * r * 0.7}) scale(${0.7 * r})" class="lg"${S[l.id].fading ? " data-fading" : ""}${l.path === "elective" ? ' stroke-dasharray="2 2"' : ""}><title>${esc(l.title)} (${l.path}): ${st}${S[l.id].fading ? ", fading" : ""}</title>${lgInner(st, S[l.id].fading)}</g>`;
    });
  });
  return s + `</svg>`;
}
// Phone: the same arcs drawn top to bottom, names to the right at text size.
export function arcMapV({ idp = "amv" } = {}) {
  const n = TRACKS.length, rowH = 40, axis = 86, W = 330;
  const Y = (i) => 22 + i * rowH, H = Y(n - 1) + 24;
  let s = `<svg class="arcmap arcmap--v" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="${idp}-t"><title id="${idp}-t">Map of the school: ${n} tracks top to bottom, arcs join a track to later tracks that need it. The list of links follows.</title>`;
  for (const [a, b] of reduced) {
    const y1 = Y(order.indexOf(a)), y2 = Y(order.indexOf(b)), ry = (y2 - y1) / 2, rx = Math.min(ry * 0.4, axis - 14);
    const live = trackState(b).done > 0 || b === "tf";
    s += `<path d="M${axis - 15} ${y1} A ${rx} ${ry} 0 0 0 ${axis - 15} ${y2}" fill="none" stroke="${live ? "var(--ink-2)" : "var(--rule-strong)"}" stroke-width="1"/>`;
  }
  TRACKS.forEach((t, i) => {
    const y = Y(i), ts = trackState(t.id), cur = t.id === "tf";
    if (cur) s += `<circle cx="${axis}" cy="${y}" r="16" fill="none" stroke="var(--pen)" stroke-width="1.5"/>`;
    s += trackGlyph(axis, y, 11, t.id);
    s += `<text class="${cur ? "t-pen" : "t-ink"}" x="${axis + 24}" y="${y + 4.5}"${cur ? ' style="font-style:normal;font-weight:600"' : ""}>${t.short}</text><text class="t-tick" x="${W - 4}" y="${y + 4.5}" text-anchor="end">${ts.done} of ${ts.of}</text>`;
  });
  return s + `</svg>`;
}

// "If you stopped reviewing today": four multiples on the same arcs. Track glyph = share of its learned
// spine lessons still at or above 70% recall.
export function forecastMultiples() {
  const width = 660, n = TRACKS.length, colW = (width - 20) / n, X = (i) => 10 + colW * i + colW / 2;
  const rowH = 62;
  const H = forecast.length * rowH + 96;
  let s = `<svg class="multiples" viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" role="img" aria-labelledby="fm-t"><title id="fm-t">If you stopped reviewing today. ${forecast.map((f) => `${f.label}: ${f.held} of ${f.of} learned lessons above 70% recall`).join(". ")}.</title>`;
  forecast.forEach((f, r) => {
    const y = 34 + r * rowH;
    s += `<text class="t-ink" x="10" y="${y - 14}">${f.label}<tspan class="t-tick" dx="8">${f.held} of ${f.of} held</tspan></text>`;
    for (const [a, b] of reduced) {
      const x1 = X(order.indexOf(a)), x2 = X(order.indexOf(b)), rx = (x2 - x1) / 2;
      s += `<path d="M${x1} ${y + 9} A ${rx} ${Math.min(rx * 0.25, 16)} 0 0 0 ${x2} ${y + 9}" fill="none" stroke="var(--rule)" stroke-width="1"/>`;
    }
    TRACKS.forEach((t, i) => {
      const p = f.per[t.id], x = X(i);
      if (!p.of) { s += `<circle cx="${x}" cy="${y}" r="7" fill="var(--paper)" stroke="var(--rule-strong)" stroke-width="1"/>`; return; }
      const frac = p.held / p.of, a = frac * 2 * Math.PI, R = 7.5;
      s += `<circle cx="${x}" cy="${y}" r="${R}" fill="var(--paper)" stroke="var(--pen)" stroke-width="1.2"/>`;
      if (frac >= 0.999) s += `<circle cx="${x}" cy="${y}" r="${R}" fill="var(--pen)"/>`;
      else if (frac > 0) s += `<path d="M${x} ${y} L${x} ${y - R} A${R} ${R} 0 ${a > Math.PI ? 1 : 0} 1 ${(x + R * Math.sin(a)).toFixed(2)} ${(y - R * Math.cos(a)).toFixed(2)} Z" fill="var(--pen)"/>`;
      if (frac < 0.999) s += `<circle cx="${x}" cy="${y}" r="${R + 3}" fill="none" stroke="var(--ink-2)" stroke-width="1.1" stroke-dasharray="1.6 1.6"/>`;
    });
  });
  const yl = 34 + forecast.length * rowH - 26;
  TRACKS.forEach((t, i) => (s += `<text class="t-tick" transform="translate(${X(i) + 3} ${yl}) rotate(-50)" text-anchor="end">${t.short}</text>`));
  return s + `</svg>`;
}

// Seven-day review load, bars with numbers on them.
export function weekBars({ week = WEEK, id = "wk", width = 300 } = {}) {
  const max = Math.max(...week.map((d) => d[1])), H = 120, bw = (width - 20) / week.length;
  let s = `<svg class="weekbars" viewBox="0 0 ${width} ${H + 24}" width="${width}" height="${H + 24}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">Cards due each day for seven days: ${week.map((d) => `${d[0]} ${d[1]}`).join(", ")}.</title>`;
  s += `<line class="ax" x1="0" x2="${width}" y1="${H}" y2="${H}"/>`;
  week.forEach(([d, n], i) => {
    const h = (n / max) * (H - 26), x = 10 + i * bw + 5;
    s += `<rect class="${i === 0 ? "bar-pen" : "bar-soft"}" x="${x}" y="${H - h}" width="${bw - 10}" height="${h}"/>`;
    s += `<text class="t-ink" x="${x + (bw - 10) / 2}" y="${H - h - 6}" text-anchor="middle">${n}</text>`;
    s += `<text class="t-tick" x="${x + (bw - 10) / 2}" y="${H + 17}" text-anchor="middle">${i === 0 ? "Today" : d}</text>`;
  });
  return s + `</svg>`;
}
// Recall bar used by "This card refreshes".
export const refreshBar = (now, after) => `<div class="refresh"><span>Recall now <b class="num">${f2(now)}</b></span><span class="refresh__bar" aria-hidden="true"><i style="width:${now * 100}%"></i><b style="left:${after * 100}%"></b></span><span>after Good <b class="num">${f2(after)}</b></span></div>`;
export { f2, r1 };
