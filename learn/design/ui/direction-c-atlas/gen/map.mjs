// The atlas renderer. Pure: curriculum + learner state in, SVG strings out.
// Everything visual is a class; colours come from tokens.css so light/dark switch without re-rendering.
import * as D from "./data.mjs";
import { grid, contours, chaikin, simplify, pathD, distSeg, distRect, bez, esc, f1, polyLength } from "./geom.mjs";

const { LESSONS, byId, TRACKS, WORLD } = D;

// ---------- positions (columns meander a little so the field reads as terrain, not a table) ----------
const colOf = (x) => Math.round((x - 40) / 122);
export const P = {};
for (const l of LESSONS) {
  const c = colOf(l.x);
  P[l.id] = [l.x + 7 * Math.sin(l.y / 64 + c * 1.7), l.y];
}

// ---------- label metrics (Archivo at wdth 84, 11px; measured average advance ~5.1px) ----------
export const LABEL_FS = 11;
export const labelW = (s, fs = LABEL_FS) => [...s].reduce((w, ch) => w + (/[A-Z]/.test(ch) ? 0.6 : /[mwMW]/.test(ch) ? 0.72 : /[il.,' ]/.test(ch) ? 0.26 : 0.47), 0) * fs;
const labelBox = (id) => { const [x, y] = P[id]; return [x + 8, y - 7, x + 10 + labelW(byId[id].label), y + 5]; };

// ---------- elevation = prerequisite depth, smoothed by region ----------
const median = (a) => { const s = [...a].sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
const trackMed = Object.fromEntries(TRACKS.map((t) => [t.id, median(D.trackLessons(t.id).map((l) => l.depth))]));
export const elev = Object.fromEntries(LESSONS.map((l) => [l.id, 0.45 * l.depth + 0.55 * trackMed[l.track]]));

const SIG = 46, SIGB = 190;
export function heightAt(x, y) {
  let sw = 0, swh = 0, bw = 0, bwh = 0;
  for (const l of LESSONS) {
    const [lx, ly] = P[l.id];
    const d2 = (x - lx) ** 2 + (y - ly) ** 2;
    const w = Math.exp(-d2 / (2 * SIG * SIG)), W = Math.exp(-d2 / (2 * SIGB * SIGB));
    sw += w; swh += w * elev[l.id]; bw += W; bwh += W * elev[l.id];
  }
  const lam = 0.06;
  const h = (swh + lam * bwh) / (sw + lam * bw + 1e-9);
  // gentle fall-off toward the outer edge of the sheet
  const edge = Math.min(x, y, WORLD.w - x, WORLD.h - y);
  return h * Math.min(1, 0.55 + edge / 160);
}

const CELL = 5;
let _terrain;
export function terrain() {
  if (_terrain) return _terrain;
  const g = grid(WORLD.w, WORLD.h, CELL, heightAt);
  const max = Math.max(...g.v);
  const lines = [];
  for (let lv = 1; lv <= Math.floor(max); lv++) {
    for (const c of contours(g, lv)) {
      if (c.pts.length < 6) continue;
      const pts = simplify(chaikin(c.pts, c.closed, 2), 0.35, c.closed);
      lines.push({ level: lv, pts, closed: c.closed, len: polyLength(pts) });
    }
  }
  _terrain = { g, lines, max };
  return _terrain;
}

// ---------- regions: Voronoi-like partition around each track's places, roads and labels ----------
let _regions;
export function regions() {
  if (_regions) return _regions;
  const geo = {};
  for (const t of TRACKS) {
    const ls = D.trackLessons(t.id);
    const segs = [], rects = [];
    for (const l of ls) {
      for (const p of l.prereqs) if (byId[p].track === t.id) segs.push([...P[p], ...P[l.id]]);
      const [x, y] = P[l.id];
      segs.push([x, y, x, y]);
      rects.push(labelBox(l.id));
    }
    // exam point
    const last = ls[ls.length - 1];
    if (t.id !== "start") { const [ex, ey] = examPos(t.id); segs.push([ex, ey, ex + 16, ey]); }
    geo[t.id] = { segs, rects };
  }
  const dist = (t, x, y) => {
    let m = 1e9;
    for (const s of geo[t].segs) m = Math.min(m, distSeg(x, y, ...s));
    for (const r of geo[t].rects) m = Math.min(m, distRect(x, y, ...r) + 3);
    return m;
  };
  const C2 = 4;
  const nx = Math.ceil(WORLD.w / C2) + 1, ny = Math.ceil(WORLD.h / C2) + 1;
  const D2 = {};
  for (const t of TRACKS) { D2[t.id] = new Float64Array(nx * ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const t of TRACKS) D2[t.id][j * nx + i] = dist(t.id, i * C2, j * C2);
  const out = {};
  const RAD = 16;
  for (const t of TRACKS) {
    const v = new Float64Array(nx * ny);
    for (let k = 0; k < v.length; k++) {
      const ft = D2[t.id][k];
      let fo = 1e9; for (const s of TRACKS) if (s.id !== t.id) fo = Math.min(fo, D2[s.id][k]);
      // inside if closer to t than to others, and within RAD of t's geometry. Negative = inside.
      v[k] = -Math.max(ft - RAD, (ft - fo) / 2 + 2);
    }
    const g = { nx, ny, cell: C2, v };
    const area = (p) => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2);
    const polys = contours(g, 0).filter((c) => c.closed && c.pts.length > 10).map((c) => simplify(chaikin(c.pts, true, 3), 0.3, true));
    polys.sort((a, b) => area(b) - area(a));
    out[t.id] = polys.slice(0, 1);
  }
  _regions = out;
  return out;
}

export function examPos(tid) {
  if (tid === "math") { const [x, y] = P["math.kl"]; return [x, y + 34]; }
  const ls = D.trackLessons(tid);
  const maxY = Math.max(...ls.map((l) => l.y));
  const base = ls.find((l) => l.y === maxY);
  const [x] = P[ls[0].id];
  return [x + (base.x - ls[0].x) * 0 , maxY + 32];
}

// ---------- roads ----------
// Roads are the way through, not the prerequisite graph. Each track is a valley with a road down
// it: the spine places sit on the road (red where both ends are spine), elite and elective places
// sit just off it on side roads. A few connectors join valleys, chosen from real prerequisites
// where one is short, or as a continuation where two tracks share a valley. Prerequisites are
// drawn separately, for the selected place only.
const tierOf = (a, b) => {
  const ta = byId[a].tier, tb = byId[b].tier;
  if (ta === "spine" && tb === "spine") return "spine";
  if (ta === "elective" || tb === "elective") return "elective";
  return "elite";
};
function curve(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  if (Math.abs(dx) < 34 && Math.abs(dy) <= 130) return [a, b];
  if (Math.abs(dx) < 34) {
    const bulge = -Math.min(46, 14 + Math.abs(dy) * 0.12);
    return bez(a, [a[0] + bulge, a[1] + dy * 0.25], [b[0] + bulge, b[1] - dy * 0.25], b, 28);
  }
  const k = Math.min(Math.abs(dx) * 0.55, 90);
  return bez(a, [a[0] + Math.sign(dx) * k, a[1]], [b[0] - Math.sign(dx) * k, b[1]], b, 32);
}
const CONNECT = [
  ["start.method", "math.vectors"], ["math.gradients", "code.numpy"], ["math.derivatives", "math.mle"],
  ["math.entropy", "ml.softmax"], ["ml.generalization", "dl.training-diagnostics"], ["dl.mlp", "tf.embeddings"],
  ["tf.kv-cache", "rl.mdp"], ["rl.policy-gradient", "llm.rlhf"], ["tf.kv-cache", "llm.inference"],
  ["llm.inference", "eng.prompting"], ["eng.prompting", "evals.why"], ["llm.pretraining", "sys.distributed"],
  ["sys.mlops", "evals.why"], ["evals.statistics", "career.roles"],
  ["dl.training-diagnostics", "gen.autoencoders"], ["rl.ppo", "mm.vit"], ["llm.rlhf", "safety.alignment"],
  ["safety.red-teaming", "research.reading"], ["math.kl", "math.probability"],
];
export const EDGES = [];
const colKey = (l) => `${l.track}:${colOf(l.x)}`;
const seen = new Set();
const add = (from, to, kind, tier) => {
  const k = from + ">" + to; if (seen.has(k)) return; seen.add(k);
  EDGES.push({ from, to, tier: tier || tierOf(from, to), kind, pts: curve(P[from], P[to]) });
};
// valley roads
const groups = {};
for (const l of LESSONS) (groups[colKey(l)] ||= []).push(l);
for (const ls of Object.values(groups)) {
  ls.sort((a, b) => a.y - b.y);
  const main = ls.filter((l) => l.x % 122 === 40 % 122 || l.tier === "spine" || l.x === ls[0].x);
  const onRoad = ls.filter((l) => l.x === ls[0].x);
  for (let i = 1; i < onRoad.length; i++) add(onRoad[i - 1].id, onRoad[i].id, "road");
  for (const l of ls.filter((l) => l.x !== ls[0].x)) {
    const above = onRoad.filter((r) => r.y < l.y).pop() || onRoad[0];
    add(above.id, l.id, "side");
  }
}
for (const [a, b] of CONNECT) if (a !== "math.kl") add(a, b, "connector");
// prerequisite edges, drawn only for a selected place
export const PREREQS = [];
for (const l of LESSONS) for (const p of l.prereqs) PREREQS.push({ from: p, to: l.id, pts: curve(P[p], P[l.id]) });

// ---------- spine milestones (cumulative study hours along the recommended route) ----------
export function spineOrder() { return D.topo((l) => l.tier === "spine"); }
export function milestones() {
  const order = spineOrder();
  let h = 0; const out = []; let next = 25;
  for (const id of order) {
    h += D.studyMin(byId[id]) / 60;
    const cap = D.CAPSTONES.find((c) => c.after === id && c.phase !== 6 && c.phase !== 8);
    if (cap) h += cap.hours;
    while (h >= next) { out.push({ id, h: next }); next += 25; }
  }
  while (out.length && h - out[out.length - 1].h < 10) out.pop();
  out.push({ id: "career.interviews", h: Math.round(h), last: true });
  return { list: out, total: Math.round(h) };
}

// ---------- forgetting: FSRS-style power curve, R(t) = (1 + t / (9 S))^-1 ----------
export const stab = (id) => 8 + (id.length * 7) % 31; // deterministic per-lesson stability for the mockup
export function Rat(id, days) {
  const r0 = D.R(id); if (r0 === null) return null;
  const S = stab(id);
  const t0 = 9 * S * (1 / r0 - 1);
  return 1 / (1 + (t0 + days) / (9 * S));
}

// ---------- symbols ----------
function nodeSym(id, st, r, extra = "") {
  const [x, y] = P[id];
  const c = `m-node s-${st} ${extra}`;
  const X = f1(x), Y = f1(y);
  if (st === "progress") return `<g class="${c}"><circle cx="${X}" cy="${Y}" r="${r}"/><path class="m-node-half" d="M${X} ${f1(y - r)}A${r} ${r} 0 0 0 ${X} ${f1(y + r)}Z"/></g>`;
  if (st === "learned") return `<g class="${c}"><circle cx="${X}" cy="${Y}" r="${r}"/><circle class="m-node-dot" cx="${X}" cy="${Y}" r="${f1(r * 0.42)}"/></g>`;
  return `<circle class="${c}" cx="${X}" cy="${Y}" r="${r}"/>`;
}

export function shield(code, x, y, cls = "") {
  const w = 6 + code.length * 6.2;
  return `<g class="m-shield ${cls}" transform="translate(${f1(x)} ${f1(y)})"><rect x="0" y="-7" width="${f1(w)}" height="13" rx="2.5"/><text x="${f1(w / 2)}" y="2.9">${code}</text></g>`;
}
const shieldW = (code) => 6 + code.length * 6.2;

const RLX = { safety: -36 }, RLY = { safety: -16 };
export const MAPNAME = {
  start: "Start", math: "Math for ML", code: "Numerical/programming", ml: "Learning/from data", dl: "Neural/networks",
  tf: "Transformers", llm: "Training/LLMs", eng: "Building/with models", evals: "Evaluation", gen: "Generative/models",
  mm: "Vision and/multimodal", rl: "Reinforcement/learning", sys: "ML systems", safety: "Safety and/interpretability",
  research: "Research/skills", career: "Getting/hired",
};

// ---------- the field ----------
// opts: { id, view:[x,y,w,h], labels:'all'|'focus'|'none', focus:Set, selected, here, route:[ids],
//         washDays, contours, wash, frame, regionLabels, milestones, nodeR, exams, cls, title, desc }
export function renderField(o = {}) {
  const id = o.id || "fld";
  const view = o.view || [-26, -26, WORLD.w + 52, WORLD.h + 52];
  const labels = o.labels ?? "all";
  const nodeR = o.nodeR ?? 4.3;
  const focus = o.focus || null;
  const dim = (ids) => (focus && !ids.some((i) => focus.has(i)) ? " is-dim" : "");
  const dimE = (e) => (focus && !(focus.has(e.from) && focus.has(e.to)) ? " is-dim" : focus ? " is-focus" : "");
  const T = terrain(), RG = regions();
  const out = [];
  out.push(`<svg class="atlas ${o.cls || ""}" viewBox="${view.join(" ")}" role="img" aria-labelledby="${id}-t ${id}-d" preserveAspectRatio="xMidYMid meet">`);
  out.push(`<title id="${id}-t">${esc(o.title || "The field: every lesson as a place on the map")}</title><desc id="${id}-d">${esc(o.desc || "Regions are tracks, contour lines show prerequisite depth, the red road is the spine, green areas are lessons you have mastered.")}</desc>`);
  out.push(`<defs>
    <filter id="${id}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
    <clipPath id="${id}-sheet"><rect x="0" y="0" width="${WORLD.w}" height="${WORLD.h}"/></clipPath>
    ${TRACKS.map((t) => `<clipPath id="${id}-r-${t.id}">${RG[t.id].map((p) => `<path d="${pathD(p, true)}"/>`).join("")}</clipPath>`).join("")}
    <radialGradient id="${id}-wash"><stop class="m-ws" offset="0"/><stop class="m-ws" offset=".55"/><stop class="m-ws m-ws-0" offset="1"/></radialGradient>
    <pattern id="${id}-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="m-hatch-bg" width="5" height="5"/><line class="m-hatch-line" x1="0" y1="0" x2="0" y2="5"/></pattern>
    <pattern id="${id}-unch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="6" class="m-unch-line"/></pattern>
    <linearGradient id="${id}-unchfade" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity="1"/></linearGradient>
    <mask id="${id}-unchmask"><rect x="960" y="430" width="200" height="440" fill="url(#${id}-unchfade)"/></mask>
    <mask id="${id}-terrmask"><rect x="-30" y="-30" width="${WORLD.w + 60}" height="${WORLD.h + 60}" fill="#fff"/><rect x="960" y="430" width="200" height="440" fill="url(#${id}-unchfade)" style="fill:#000;opacity:.9"/></mask>
  </defs>`);

  // paper + uncharted
  out.push(`<rect class="m-paper" x="${view[0]}" y="${view[1]}" width="${view[2]}" height="${view[3]}"/>`);
  out.push(`<g clip-path="url(#${id}-sheet)">`);
  if (o.uncharted !== false) out.push(`<rect class="m-uncharted" x="960" y="430" width="200" height="440" fill="url(#${id}-unch)" mask="url(#${id}-unchmask)"/>`);

  // contours
  if (o.contours !== false) {
    out.push(`<g class="m-contours" mask="url(#${id}-terrmask)">`);
    for (const c of T.lines) out.push(`<path class="m-contour${c.level % 5 === 0 ? " is-index" : ""}" d="${pathD(c.pts, c.closed)}"/>`);
    out.push(`</g>`);
    if (o.contourLabels !== false) out.push(contourLabels(T, id));
  }

  // wash (your knowledge)
  if (o.wash !== false) {
    const groups = { full: [], mid: [], low: [], faint: [], hatch: [] };
    for (const l of LESSONS) {
      const st = D.state(l.id);
      if (!D.CHARTED.has(st)) continue;
      const r = o.washDays ? Rat(l.id, o.washDays) : D.R(l.id);
      const g = st === "learned" && !o.washDays ? "hatch" : r >= 0.9 ? "full" : r >= 0.84 ? "mid" : r >= 0.7 ? "low" : "faint";
      groups[g].push(l);
    }
    out.push(`<g class="m-wash">`);
    for (const [g, ls] of Object.entries(groups)) {
      if (!ls.length) continue;
      out.push(`<g class="m-wash-${g}">`);
      const byT = {};
      ls.forEach((l) => (byT[l.track] ||= []).push(l));
      for (const [t, tl] of Object.entries(byT)) {
        out.push(`<g clip-path="url(#${id}-r-${t})"><g filter="url(#${id}-soft)">`);
        for (const l of tl) { const [x, y] = P[l.id]; out.push(`<rect x="${f1(x - 70)}" y="${f1(y - 21)}" width="210" height="42" fill="${g === "hatch" ? `url(#${id}-hatch)` : "currentColor"}"/>`); }
        out.push(`</g></g>`);
      }
      out.push(`</g>`);
    }
    out.push(`</g>`);
  }

  // region borders
  out.push(`<g class="m-regions">`);
  for (const t of TRACKS) for (const p of RG[t.id]) out.push(`<path class="m-region${dim(D.trackLessons(t.id).map((l) => l.id))}" d="${pathD(p, true)}"/>`);
  out.push(`</g>`);
  out.push(`</g>`); // sheet clip

  // route halo
  if (o.route && o.route.length > 1) {
    out.push(`<g class="m-route">`);
    for (let i = 1; i < o.route.length; i++) {
      const e = EDGES.find((e) => e.from === o.route[i - 1] && e.to === o.route[i]);
      if (e) out.push(`<path d="${pathD(e.pts)}"/>`);
    }
    out.push(`</g>`);
  }

  // roads
  out.push(`<g class="m-roads">`);
  for (const tier of ["elective", "elite"]) for (const e of EDGES.filter((e) => e.tier === tier)) out.push(`<path class="m-road t-${tier}${dimE(e)}" d="${pathD(e.pts)}"/>`);
  const sp = EDGES.filter((e) => e.tier === "spine");
  out.push(`<g class="m-spine-casing">${sp.map((e) => `<path class="${dimE(e)}" d="${pathD(e.pts)}"/>`).join("")}</g>`);
  out.push(`<g class="m-spine">${sp.map((e) => `<path class="${dimE(e)}" d="${pathD(e.pts)}"/>`).join("")}</g>`);
  out.push(`</g>`);
  // prerequisites of the selected place
  if (o.prereqsOf) {
    const sel = o.prereqsOf;
    out.push(`<g class="m-prereqs">`);
    for (const e of PREREQS.filter((e) => e.to === sel || e.from === sel)) out.push(`<path class="${e.to === sel ? "is-in" : "is-out"}" d="${pathD(e.pts)}"/>`);
    out.push(`</g>`);
  }

  // exams + capstones
  if (o.exams !== false) {
    out.push(`<g class="m-exams">`);
    for (const t of TRACKS) {
      if (t.id === "start") continue;
      const [x, y] = examPos(t.id);
      const last = D.trackLessons(t.id).reduce((a, b) => (b.y > a.y ? b : a));
      out.push(`<line class="m-exam-lead${dim([last.id])}" x1="${f1(x)}" y1="${f1(last.y + 5)}" x2="${f1(x)}" y2="${f1(y - 6)}"/>`);
      out.push(`<path class="m-exam${dim([last.id])}" d="M${f1(x)} ${f1(y - 5.5)}L${f1(x + 5.6)} ${f1(y + 4)}L${f1(x - 5.6)} ${f1(y + 4)}Z"/><circle class="m-exam-dot${dim([last.id])}" cx="${f1(x)}" cy="${f1(y + 1)}" r="1.1"/>`);
      const cap = D.CAPSTONES.find((c) => byId[c.after]?.track === t.id);
      if (cap) out.push(`<rect class="m-capstone${dim([last.id])}" x="${f1(x + 10)}" y="${f1(y - 3.5)}" width="8" height="8"/>`);
    }
    out.push(`</g>`);
  }

  // milestones
  if (o.milestones !== false) {
    const M = milestones();
    out.push(`<g class="m-miles">`);
    for (const m of M.list) {
      const [x, y] = P[m.id];
      const txt = m.last ? `Job-ready · ${m.h} h` : `${m.h} h`;
      const w = txt.length * 5.35 + 10;
      let mx = x - w - 10, my = y - 16;
      if (m.last) { mx = x + 25; my = y + 32; }
      out.push(`<g class="m-mile${dim([m.id])}${m.last ? " is-last" : ""}">${m.last ? "" : `<line x1="${f1(x - 4)}" y1="${f1(y - 3)}" x2="${f1(mx + w)}" y2="${f1(my + 2)}"/>`}<rect x="${f1(mx)}" y="${f1(my - 5.5)}" width="${f1(w)}" height="13" rx="1.5"/><text x="${f1(mx + w / 2)}" y="${f1(my + 3.6)}">${txt}</text></g>`);
    }
    out.push(`</g>`);
  }

  // nodes
  out.push(`<g class="m-nodes">`);
  for (const l of LESSONS) {
    let st = D.state(l.id);
    let extra = dim([l.id]);
    if (o.washDays && D.CHARTED.has(st)) { const r = Rat(l.id, o.washDays); if (r < 0.9) extra += " is-due"; }
    else if (!o.washDays && D.DUE.includes(l.id)) extra += " is-due";
    if (D.DUE.includes(l.id) || extra.includes("is-due")) { const [x, y] = P[l.id]; out.push(`<circle class="m-due-ring${dim([l.id])}" cx="${f1(x)}" cy="${f1(y)}" r="${f1(nodeR + 2.9)}"/>`); }
    out.push(nodeSym(l.id, st, nodeR, extra + (l.tier === "spine" ? " is-spine" : "")));
  }
  out.push(`</g>`);

  // labels
  if (labels !== "none") {
    out.push(`<g class="m-labels">`);
    for (const l of LESSONS) {
      if (labels === "focus" && !(focus && focus.has(l.id))) continue;
      if (Array.isArray(labels) && !labels.includes(l.id)) continue;
      const [x, y] = P[l.id];
      const st = D.state(l.id);
      const cls = ["m-lbl", `s-${st}`, l.id === o.selected ? "is-selected" : "", l.id === o.here ? "is-here" : "", dim([l.id])].join(" ");
      const off = l.id === o.here ? 17 : l.id === o.selected ? 13 : 9;
      out.push(`<text class="${cls}" x="${f1(x + off)}" y="${f1(y + 3.8)}">${esc(l.label)}</text>`);
    }
    out.push(`</g>`);
  }

  // region names
  if (o.regionLabels !== false) {
    out.push(`<g class="m-rlabels">`);
    for (const t of TRACKS) {
      const ls = D.trackLessons(t.id);
      const first = ls.reduce((a, b) => (b.y < a.y ? b : a));
      let [x, y] = P[first.id];
      if (t.id === "math") x = P["math.vectors"][0];
      x += RLX[t.id] || 0;
      const lines = (MAPNAME[t.id] || t.short).toUpperCase().split("/");
      const top = y - 17.2 - (lines.length - 1) * 11 + (RLY[t.id] || 0);
      out.push(`<g class="m-rlabel${dim(ls.map((l) => l.id))}">${shield(t.code, x - 7, top - 3.8)}${lines.map((ln, i) => `<text x="${f1(x - 1 + shieldW(t.code))}" y="${f1(top + i * 11)}">${esc(ln.trim())}</text>`).join("")}</g>`);
    }
    out.push(`</g>`);
  }

  // here + selected
  if (o.here) {
    const [x, y] = P[o.here];
    out.push(`<g class="m-here" transform="translate(${f1(x)} ${f1(y)})"><circle r="10.5"/><path d="M0 -15V-12M0 12V15M-15 0H-12M12 0H15"/></g>`);
  }
  if (o.selected) {
    const [x, y] = P[o.selected];
    out.push(`<circle class="m-selected" cx="${f1(x)}" cy="${f1(y)}" r="8.5"/>`);
  }

  // uncharted note
  if (o.uncharted !== false && o.uncNote !== false) {
    const uy = o.uncY || 640;
    out.push(`<g class="m-unc-note">${["Uncharted.", "Places are surveyed", "as the research settles."].map((t, i) => `<text x="1108" y="${uy + i * 13}" text-anchor="end">${t}</text>`).join("")}</g>`);
  }

  // frame
  if (o.frame !== false) out.push(frame(o));
  out.push(`</svg>`);
  return out.join("\n");
}

function contourLabels(T, id) {
  const out = [`<g class="m-clabels">`];
  for (const c of T.lines) {
    if (c.level % 5 !== 0 || c.len < 160) continue;
    for (const frac of c.len > 700 ? [0.3, 0.72] : [0.5]) {
      let acc = 0, target = c.len * frac;
      for (let i = 1; i < c.pts.length; i++) {
        const [ax, ay] = c.pts[i - 1], [bx, by] = c.pts[i];
        const s = Math.hypot(bx - ax, by - ay);
        if (acc + s >= target) {
          let ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
          if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
          const x = ax, y = ay;
          if (x > 950 && y > 420) break;
          out.push(`<text class="m-clabel" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(ang)})" y="3">${c.level}</text>`);
          break;
        }
        acc += s;
      }
    }
  }
  out.push(`</g>`);
  return out.join("");
}

function frame(o) {
  const W = WORLD.w, H = WORLD.h;
  const out = [`<g class="m-frame">`, `<rect class="m-neat" x="0" y="0" width="${W}" height="${H}"/>`, `<rect class="m-neat-outer" x="-6" y="-6" width="${W + 12}" height="${H + 12}"/>`];
  const cols = "ABCDEFGHIJKLMN";
  for (let i = 0; i <= W; i += 80) {
    out.push(`<line x1="${i}" y1="-6" x2="${i}" y2="0"/><line x1="${i}" y1="${H}" x2="${i}" y2="${H + 6}"/>`);
    if (i < W) out.push(`<text x="${i + 40}" y="-11">${cols[i / 80]}</text><text x="${i + 40}" y="${H + 18}">${cols[i / 80]}</text>`);
  }
  for (let j = 0, n = 1; j <= H; j += 85, n++) {
    out.push(`<line x1="-6" y1="${j}" x2="0" y2="${j}"/><line x1="${W}" y1="${j}" x2="${W + 6}" y2="${j}"/>`);
    if (j < H) out.push(`<text x="-14" y="${j + 46}">${n}</text><text x="${W + 14}" y="${j + 46}">${n}</text>`);
  }
  out.push(`</g>`);
  return out.join("");
}

export const gridRef = (id) => { const [x, y] = P[id]; return "ABCDEFGHIJKLMN"[Math.floor(x / 80)] + (Math.floor(y / 85) + 1); };

// ---------- collision report (dev aid) ----------
export function collisions() {
  const boxes = [];
  for (const l of LESSONS) { const [x, y] = P[l.id]; boxes.push({ k: "n:" + l.id, b: [x - 5, y - 5, x + 5, y + 5] }); boxes.push({ k: "l:" + l.id, b: labelBox(l.id) }); }
  for (const t of TRACKS) {
    const ls = D.trackLessons(t.id); const first = ls.reduce((a, b) => (b.y < a.y ? b : a));
    let [x, y] = P[first.id]; if (t.id === "math") x = P["math.vectors"][0];
    const lines = (MAPNAME[t.id] || t.short).split("/");
    const w = shieldW(t.code) + 4 + Math.max(...lines.map((l) => l.length)) * 7.3;
    boxes.push({ k: "r:" + t.id, b: [x - 7, y - 28 - (lines.length - 1) * 11, x - 7 + w, y - 14] });
  }
  const hits = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].b, b = boxes[j].b;
    if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) {
      const ka = boxes[i].k.slice(2), kb = boxes[j].k.slice(2);
      if (ka === kb) continue;
      hits.push(boxes[i].k + " x " + boxes[j].k);
    }
  }
  return hits;
}

// ---------- relief (2.5D): oblique ridgelines over the same heightfield ----------
// Each ridge is one row of the heightfield, drawn back to front; paper-filled so nearer rows
// hide farther ones. Where you know the ground, the line is drawn in the knowledge colour.
export function renderRelief(o = {}) {
  const T = terrain();
  const id = o.id || "rel";
  const ky = o.ky ?? 0.5, kh = o.kh ?? 10, top = o.top ?? 190, step = o.step ?? 9;
  const sample = (x, y) => {
    const { g } = T; const fx = x / CELL, fy = y / CELL;
    const i = Math.max(0, Math.min(g.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(g.ny - 2, Math.floor(fy)));
    const tx = fx - i, ty = fy - j;
    const a = g.at(i, j), b = g.at(i + 1, j), c = g.at(i, j + 1), d = g.at(i + 1, j + 1);
    return a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty;
  };
  const Y = (x, y) => top + y * ky - sample(x, y) * kh;
  const charted = LESSONS.filter((l) => D.CHARTED.has(D.state(l.id)));
  const wash = (x, y) => {
    let m = 0;
    for (const l of charted) {
      const [lx, ly] = P[l.id];
      const dx = (x - lx - 28) / 82, dy = (y - ly) / 21;
      const d = dx * dx + dy * dy;
      if (d < 1) m = Math.max(m, (D.R(l.id) ?? 0.9) * (1 - d));
    }
    return m;
  };
  const W = WORLD.w, H = Math.ceil(top + WORLD.h * ky + 30);
  const out = [`<svg class="atlas relief ${o.cls || ""}" viewBox="${o.view ? o.view.join(" ") : `0 0 ${W} ${H}`}" role="img" aria-labelledby="${id}-t"><title id="${id}-t">${esc(o.title || "The field in relief. Height is prerequisite depth: the further a topic sits from the start, the higher it stands.")}</title>`];
  out.push(`<rect class="m-paper" x="-200" y="-200" width="${W + 400}" height="${H + 400}"/>`);
  // bucket roads and nodes by row
  const rows = [];
  for (let y = 0; y <= WORLD.h; y += step) rows.push(y);
  const bucket = (y) => Math.min(rows.length - 1, Math.max(0, Math.ceil(y / step)));
  const roadBuckets = rows.map(() => []), nodeBuckets = rows.map(() => []);
  const showRoads = EDGES.filter((e) => e.tier === "spine" || o.allRoads);
  for (const e of showRoads) for (let i = 1; i < e.pts.length; i++) {
    const [ax, ay] = e.pts[i - 1], [bx, by] = e.pts[i];
    roadBuckets[bucket(Math.max(ay, by))].push([ax, Y(ax, ay), bx, Y(bx, by), e.tier]);
  }
  for (const l of LESSONS) { const [x, y] = P[l.id]; nodeBuckets[bucket(y)].push(l); }
  rows.forEach((y, k) => {
    const pts = [];
    for (let x = 0; x <= W; x += 6) pts.push([x, Y(x, y)]);
    const d = pathD(pts);
    out.push(`<path class="r-fill" d="${d}L${W} ${H + 40}L0 ${H + 40}Z"/>`);
    out.push(`<path class="r-line${k % 5 === 0 ? " is-index" : ""}" d="${d}"/>`);
    // knowledge runs
    let run = [];
    const flush = () => { if (run.length > 1) out.push(`<path class="r-know" d="${pathD(run)}"/>`); run = []; };
    for (let x = 0; x <= W; x += 6) { if (wash(x, y) > 0.25) run.push([x, Y(x, y)]); else flush(); }
    flush();
    for (const [ax, ay, bx, by, tier] of roadBuckets[k]) out.push(`<path class="r-road t-${tier}" d="M${f1(ax)} ${f1(ay)}L${f1(bx)} ${f1(by)}"/>`);
    for (const l of nodeBuckets[k]) {
      const [x, yy] = P[l.id]; const sy = Y(x, yy); const st = D.state(l.id);
      const r = l.id === o.here ? 4.6 : 3.2;
      out.push(`<line class="r-pin" x1="${f1(x)}" y1="${f1(sy)}" x2="${f1(x)}" y2="${f1(sy - 9)}"/><circle class="m-node s-${st}${l.tier === "spine" ? " is-spine" : ""}" cx="${f1(x)}" cy="${f1(sy - 9)}" r="${r}"/>`);
    }
  });
  // labels on top
  if (o.labels !== false) {
    out.push(`<g class="r-labels">`);
    for (const t of TRACKS) {
      const ls = D.trackLessons(t.id); const first = ls.reduce((a, b) => (b.y < a.y ? b : a));
      let [x, y] = P[first.id]; if (t.id === "math") x = P["math.vectors"][0];
      if (o.regionSet && !o.regionSet.includes(t.id)) continue;
      const lines = (MAPNAME[t.id] || t.short).toUpperCase().split("/");
      const by = Y(x, y) - 24 - (lines.length - 1) * 11;
      out.push(`<text class="r-rlabel" x="${f1(x - 6 + (RLX[t.id] || 0))}" y="${f1(by)}">${lines.map((ln, i) => `<tspan x="${f1(x - 6 + (RLX[t.id] || 0))}" dy="${i ? 11 : 0}">${esc(ln.trim())}</tspan>`).join("")}</text>`);
    }
    for (const lid of o.lessonLabels || []) {
      const [x, y] = P[lid];
      out.push(`<text class="r-llabel${lid === o.here ? " is-here" : ""}" x="${f1(x + 8)}" y="${f1(Y(x, y) - 6)}">${esc(lid === o.here ? "You are here: " + byId[lid].label : byId[lid].label)}</text>`);
    }
    out.push(`</g>`);
  }
  if (o.here) { const [x, y] = P[o.here]; const sy = Y(x, y) - 9; out.push(`<g class="m-here" transform="translate(${f1(x)} ${f1(sy)})"><circle r="9"/><path d="M0 -13V-10.5M0 10.5V13M-13 0H-10.5M10.5 0H13"/></g>`); }
  out.push(`</svg>`);
  return out.join("\n");
}

// ---------- neighbourhood (zoom 3): the place, what it needs, what it opens ----------
export function renderNeighbourhood(lid, o = {}) {
  const W = o.w || 320, Hh = o.h || 210;
  const L0 = byId[lid];
  const ins = L0.prereqs.map((p) => byId[p]);
  const outs = LESSONS.filter((l) => l.prereqs.includes(lid));
  const cx = W / 2, cy = Hh / 2 + 4;
  const place = (list, x) => list.map((l, i) => [l, x, list.length === 1 ? cy : 34 + i * ((Hh - 58) / Math.max(1, list.length - 1))]);
  const nx = Math.round(Math.min(W * 0.34, 128)), L = place(ins, nx), Rr = place(outs, W - 112);
  const out = [`<svg class="atlas nbh" viewBox="0 0 ${W} ${Hh}" role="img" aria-labelledby="nb-${lid}"><title id="nb-${lid}">${esc(`${L0.title} needs ${ins.map((l) => l.title).join(", ")}; it opens ${outs.map((l) => l.title).join(", ")}.`)}</title>`];
  out.push(`<rect class="m-paper" width="${W}" height="${Hh}"/>`);
  // faint contour rings around the place
  for (let r = 26; r < 150; r += 18) out.push(`<ellipse class="m-contour" cx="${cx}" cy="${cy}" rx="${r * 1.5}" ry="${r}"/>`);
  const road = (ax, ay, bx, by, cls) => out.push(`<path class="${cls}" d="M${ax} ${ay}C${(ax + bx) / 2} ${ay} ${(ax + bx) / 2} ${by} ${bx} ${by}"/>`);
  for (const [l, x, y] of L) road(x + 5, y, cx - 7, cy, `nb-road${l.tier === "spine" && L0.tier === "spine" ? " is-spine" : ""}`);
  for (const [l, x, y] of Rr) road(cx + 7, cy, x - 5, y, `nb-road${l.tier === "spine" && L0.tier === "spine" ? " is-spine" : ""}`);
  const nodeAt = (l, x, y, anchor) => {
    const st = D.state(l.id);
    const due = D.DUE.includes(l.id);
    out.push(`${due ? `<circle class="m-due-ring" cx="${x}" cy="${y}" r="7.2"/>` : ""}${st === "learned" ? `<circle class="m-node s-learned-ring" cx="${x}" cy="${y}" r="4.4"/><circle class="m-node-dot" cx="${x}" cy="${y}" r="1.8"/>` : st === "progress" ? `<g class="m-node s-progress"><circle cx="${x}" cy="${y}" r="4.4"/><path class="m-node-half" d="M${x} ${y - 4.4}A4.4 4.4 0 0 0 ${x} ${y + 4.4}Z"/></g>` : `<circle class="m-node s-${st}" cx="${x}" cy="${y}" r="4.4"/>`}`);
    const tx = anchor === "start" ? x + 10 : x - 10;
    const shown = l.label.length > 15 ? l.label.slice(0, 14) + "…" : l.label;
    out.push(`<text class="nb-lbl" x="${tx}" y="${y - 1}" text-anchor="${anchor}">${esc(shown)}</text><text class="nb-sub" x="${tx}" y="${y + 10}" text-anchor="${anchor}">${esc(D.trackOf(l.id).short)}</text>`);
  };
  for (const [l, x, y] of L) nodeAt(l, x, y, "end");
  for (const [l, x, y] of Rr) nodeAt(l, x, y, "start");
  out.push(`<circle class="nb-center-ring" cx="${cx}" cy="${cy}" r="11"/>`);
  const st0 = D.state(lid);
  out.push(st0 === "progress" ? `<g class="m-node s-progress"><circle cx="${cx}" cy="${cy}" r="5.5"/><path class="m-node-half" d="M${cx} ${cy - 5.5}A5.5 5.5 0 0 0 ${cx} ${cy + 5.5}Z"/></g>` : `<circle class="m-node s-${st0}" cx="${cx}" cy="${cy}" r="5.5"/>`);
  out.push(`<text class="nb-center" x="${cx}" y="${cy + 26}" text-anchor="middle">${esc(L0.label)}</text>`);
  out.push(`<text class="nb-head" x="${nx}" y="14" text-anchor="end">NEEDS</text><text class="nb-head" x="${W - 112}" y="14">OPENS</text>`);
  out.push(`</svg>`);
  return out.join("");
}

// ---------- track profile (zoom 2): a stage profile, distance = study time, height = depth ----------
export function renderTrackProfile(tid, o = {}) {
  const ls = D.trackLessons(tid);
  const W = o.w || 1000, Hh = o.h || 300;
  const padL = 46, padR = 150, base = Hh - 46, topY = 96;
  const total = ls.reduce((s, l) => s + D.studyMin(l), 0);
  let acc = 0;
  const xs = ls.map((l) => { const x0 = acc; acc += D.studyMin(l); return x0 + D.studyMin(l) / 2; });
  const X = (m) => padL + (m / total) * (W - padL - padR);
  const dmin = Math.min(...ls.map((l) => l.depth)) - 2, dmax = Math.max(...ls.map((l) => l.depth)) + 1;
  const Yd = (d) => base - ((d - dmin) / (dmax - dmin)) * (base - topY);
  const pts = ls.map((l, i) => [X(xs[i]), Yd(l.depth)]);
  const out = [`<svg class="atlas profile" viewBox="0 0 ${W} ${Hh}" role="img" aria-labelledby="pf-${tid}"><title id="pf-${tid}">${esc(`Route profile of ${D.TRACKS.find((t) => t.id === tid).name}: each place in order, spaced by study time, raised by prerequisite depth.`)}</title>`];
  out.push(`<defs><pattern id="pf-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="pf-hatch" x1="0" y1="0" x2="0" y2="4"/></pattern></defs>`);
  // ground
  const ground = [[padL, base], [padL, Yd(ls[0].depth) + 10], ...pts, [X(total), pts[pts.length - 1][1] - 6], [W - padR + 40, Yd(dmax - 0.5)], [W - padR + 40, base]];
  const smooth = chaikin(ground.slice(1, -1), false, 3);
  out.push(`<path class="pf-ground" d="${pathD([[padL, base], ...smooth, [W - padR + 40, base]], true)}"/>`);
  out.push(`<path class="pf-ground-hatch" d="${pathD([[padL, base], ...smooth, [W - padR + 40, base]], true)}" fill="url(#pf-hatch)"/>`);
  out.push(`<path class="pf-skyline" d="${pathD(smooth)}"/>`);
  // depth gridlines
  for (let d = Math.ceil(dmin); d <= dmax; d += 2) out.push(`<line class="pf-grid" x1="${padL}" x2="${W - padR + 40}" y1="${f1(Yd(d))}" y2="${f1(Yd(d))}"/><text class="pf-axis" x="${padL - 8}" y="${f1(Yd(d) + 3)}" text-anchor="end">${d}</text>`);
  out.push(`<text class="pf-axis-t" x="${padL - 8}" y="${topY - 22}" text-anchor="end">depth</text>`);
  // time axis
  for (let m = 0; m <= total; m += 60) out.push(`<line class="pf-tick" x1="${f1(X(m))}" x2="${f1(X(m))}" y1="${base}" y2="${base + 5}"/><text class="pf-axis" x="${f1(X(m))}" y="${base + 18}" text-anchor="middle">${m / 60} h</text>`);
  // the road along the top
  out.push(`<path class="pf-road-case" d="${pathD(pts)}"/><path class="pf-road" d="${pathD(pts)}"/>`);
  // stations
  ls.forEach((l, i) => {
    const [x, y] = pts[i]; const st = D.state(l.id);
    out.push(`<line class="pf-stem" x1="${f1(x)}" x2="${f1(x)}" y1="${f1(y + 6)}" y2="${base}"/>`);
    out.push(st === "progress" ? `<g class="m-node s-progress"><circle cx="${f1(x)}" cy="${f1(y)}" r="6"/><path class="m-node-half" d="M${f1(x)} ${f1(y - 6)}A6 6 0 0 0 ${f1(x)} ${f1(y + 6)}Z"/></g>` : `<circle class="m-node s-${st}" cx="${f1(x)}" cy="${f1(y)}" r="6"/>`);
    out.push(`<text class="pf-num" x="${f1(x)}" y="${f1(y - 46)}" text-anchor="middle">${i + 1}</text><text class="pf-lbl" x="${f1(x)}" y="${f1(y - 32)}" text-anchor="middle">${esc(l.label)}</text><text class="pf-min" x="${f1(x)}" y="${f1(y - 18)}" text-anchor="middle">${l.core} min${l.lab ? " · lab" : ""}</text>`);
    if (l.id === o.here) out.push(`<g class="m-here" transform="translate(${f1(x)} ${f1(y)})"><circle r="11.5"/><path d="M0 -16V-13M0 13V16M-16 0H-13M13 0H16"/></g>`);
  });
  // summit: exam, then build
  const ex = W - padR + 40, ey = Yd(dmax - 0.5);
  out.push(`<path class="pf-road-case" d="M${f1(pts[pts.length - 1][0])} ${f1(pts[pts.length - 1][1])}L${f1(ex)} ${f1(ey)}"/><path class="pf-road is-ahead" d="M${f1(pts[pts.length - 1][0])} ${f1(pts[pts.length - 1][1])}L${f1(ex)} ${f1(ey)}"/>`);
  out.push(`<path class="m-exam" d="M${f1(ex)} ${f1(ey - 10)}L${f1(ex + 10)} ${f1(ey + 7)}L${f1(ex - 10)} ${f1(ey + 7)}Z"/><circle class="m-exam-dot" cx="${f1(ex)}" cy="${f1(ey + 1.5)}" r="1.8"/>`);
  out.push(`<text class="pf-lbl" x="${f1(ex)}" y="${f1(ey - 32)}" text-anchor="middle">Boss exam</text><text class="pf-min" x="${f1(ex)}" y="${f1(ey - 18)}" text-anchor="middle">45 min · 18 items</text>`);
  out.push(`<rect class="m-capstone" x="${f1(ex + 52)}" y="${f1(ey - 2)}" width="14" height="14"/><text class="pf-lbl" x="${f1(ex + 59)}" y="${f1(ey + 32)}" text-anchor="middle">Build</text><text class="pf-min" x="${f1(ex + 59)}" y="${f1(ey + 46)}" text-anchor="middle">after Training LLMs</text>`);
  out.push(`<line class="pf-stem" x1="${f1(ex)}" x2="${f1(ex)}" y1="${f1(ey + 8)}" y2="${base}"/>`);
  out.push(`</svg>`);
  return out.join("");
}
