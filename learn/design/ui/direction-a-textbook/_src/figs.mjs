import { chapters, chapterEdges, parts, stateOf, lessonId, chapterProgress, byId } from "./data.mjs";

const f2 = (x) => x.toFixed(2);
const f1 = (x) => x.toFixed(1);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/* ---------------------------------------------------------------------------
 * Attention lab: the same random q, k scored two ways.
 * The kernel is a pure function; the same source runs at build time (static
 * SVG) and in the page (live controls).
 * ------------------------------------------------------------------------- */
export const kernelSrc = `
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(r){let u=0,v=0;while(u===0)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function attention(n,d,seed){
  const r=mulberry32(seed), Q=[], K=[];
  for(let i=0;i<n;i++){Q.push(Array.from({length:d},()=>gauss(r)));K.push(Array.from({length:d},()=>gauss(r)))}
  const raw=Q.map(q=>K.map(k=>q.reduce((a,x,m)=>a+x*k[m],0)));
  const panel=(scale)=>{
    const S=raw.map(row=>row.map(s=>s*scale));
    const W=S.map((row,i)=>{const m=Math.max(...row.slice(0,i+1));const e=row.map((s,j)=>j<=i?Math.exp(s-m):0);const z=e.reduce((a,b)=>a+b,0);return e.map(x=>x/z)});
    const vis=[];S.forEach((row,i)=>row.forEach((s,j)=>{if(j<=i)vis.push(s)}));
    const mu=vis.reduce((a,b)=>a+b,0)/vis.length;const sd=Math.sqrt(vis.reduce((a,b)=>a+(b-mu)**2,0)/vis.length);
    const H=W.slice(1).map(w=>-w.reduce((a,p)=>a+(p>0?p*Math.log2(p):0),0));
    return {W,sd,H:H.reduce((a,b)=>a+b,0)/H.length};
  };
  return {scaled:panel(1/Math.sqrt(d)),raw:panel(1)};
}`;
const kernel = new Function(`${kernelSrc}; return attention;`)();

export const TOKENS = ["The", "cat", "sat", "on", "the", "mat", "so", "it"];
const CELL = 34, LW = 38, TOP = 22;

function heatmap(P, sel, id, opts = {}) {
  const n = TOKENS.length;
  const w = LW + n * CELL, h = TOP + n * CELL;
  let s = `<svg class="hm" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="${id}-t">`;
  s += `<title id="${id}-t">${opts.title}</title>`;
  s += `<defs><pattern id="hatch-${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="hatch-line" x1="0" y1="0" x2="0" y2="5"/></pattern></defs>`;
  TOKENS.forEach((t, j) => (s += `<text class="tick-m" x="${LW + j * CELL + CELL / 2}" y="${TOP - 8}" text-anchor="middle">${t}</text>`));
  for (let i = 0; i < n; i++) {
    s += `<text class="${i === sel ? "lbl-sel" : "tick-m"}" x="${LW - 8}" y="${TOP + i * CELL + CELL / 2 + 4}" text-anchor="end">${TOKENS[i]}</text>`;
    for (let j = 0; j < n; j++) {
      const x = LW + j * CELL, y = TOP + i * CELL;
      if (j > i) s += `<rect x="${x + 0.5}" y="${y + 0.5}" width="${CELL - 1}" height="${CELL - 1}" fill="url(#hatch-${id})"/>`;
      else {
        const v = P.W[i][j];
        s += `<rect class="cell" data-i="${i}" data-j="${j}" x="${x + 0.5}" y="${y + 0.5}" width="${CELL - 1}" height="${CELL - 1}" style="--w:${f2(Math.pow(v, 0.8))}"><title>${TOKENS[i]} → ${TOKENS[j]}: ${f2(v)}</title></rect>`;
        if (i === sel) s += `<text class="cell-t" data-hi="${v > 0.45 ? 1 : 0}" data-j="${j}" x="${x + CELL / 2}" y="${y + CELL / 2 + 3.5}" text-anchor="middle">${v < 0.005 ? "0" : f2(v).replace(/^0/, "")}</text>`;
      }
    }
  }
  s += `<rect class="sel-row" x="${LW - 0.5}" y="${TOP + sel * CELL - 0.5}" width="${n * CELL + 1}" height="${CELL + 1}" rx="1"/>`;
  return s + `</svg>`;
}

function rowBars(P, sel, id, predicted) {
  const n = TOKENS.length, H = 70, w = LW + n * CELL;
  let s = `<svg class="bars" viewBox="0 0 ${w} ${H + 18}" width="${w}" height="${H + 18}" aria-hidden="true">`;
  s += `<line class="ax" x1="${LW}" x2="${w}" y1="${H}" y2="${H}"/>`;
  s += `<text class="tick-m" x="${LW - 8}" y="${H + 4}" text-anchor="end">0</text><text class="tick-m" x="${LW - 8}" y="10" text-anchor="end">1</text>`;
  s += `<line class="grid" x1="${LW}" x2="${w}" y1="6" y2="6"/>`;
  const row = P.W[sel];
  let mx = 0; row.forEach((v, j) => { if (v > row[mx]) mx = j; });
  row.forEach((v, j) => {
    const bh = Math.max(v * (H - 6), v > 0 ? 1 : 0);
    const x = LW + j * CELL + 7;
    s += `<rect class="bar-ink" data-j="${j}" x="${x}" y="${H - bh}" width="${CELL - 14}" height="${bh}" rx="1"/>`;
    if (j === mx) s += `<text class="tick-t val" x="${x + (CELL - 14) / 2}" y="${H - bh - 5}" text-anchor="middle">${f2(v)}</text>`;
  });
  if (predicted != null) {
    const y = H - predicted * (H - 6);
    s += `<line class="pred" x1="${LW}" x2="${w}" y1="${y}" y2="${y}"/><text class="pred-t" x="${LW + 2}" y="${y - 6}">you predicted ${predicted}</text>`;
  }
  return s + `</svg>`;
}

export function attentionLab({ d = 256, seed = 17, sel = 7, state = "revealed", predicted = 0.5, id = "lab", side = "", cover = "", full = false } = {}) {
  const R = kernel(TOKENS.length, d, seed);
  const dOpts = [4, 16, 64, 256, 1024];
  const locked = state === "predict";
  const panel = (P, which, title, formula) => `
    <div class="lab__panel" data-panel="${which}">
      <div class="lab__ptitle"><span class="label">${title}</span> <span class="formula">${formula}</span></div>
      <div class="lab__plot">${heatmap(P, sel, `${id}-${which}`, { title: `${title}: attention weights, ${TOKENS.length} queries by ${TOKENS.length} keys` })}
      ${rowBars(P, sel, `${id}-${which}`, which === "raw" && !locked ? predicted : null)}</div>
      <p class="readout" data-readout="${which}"><span class="k">score s.d.</span> <b data-k="sd">${f1(P.sd)}</b> <span class="k">· row entropy</span> <b data-k="H">${f2(P.H)}</b> <span class="k">bits</span></p>
    </div>`;
  return { R, html: `
  <div class="lab" id="${id}" data-lab="attention-lab" data-state="${state}" data-d="${d}" data-seed="${seed}" data-sel="${sel}">
    <div class="lab__bar">
      <span class="label">Lab</span><span class="id">attention-lab</span>
      <span class="insight">One insight: without the 1/√d, a wide head’s softmax collapses onto one key.</span>
      ${full ? "" : `<span class="tools"><button class="btn btn--quiet" aria-label="Open lab full screen">${'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>'}</button></span>`}
    </div>
    <div class="lab__panels">
      ${panel(R.scaled, "scaled", "Scaled", "softmax(qk/√d)")}
      <div class="lab__cover-wrap">${panel(R.raw, "raw", "Unscaled", "softmax(qk)")}${cover}</div>
      ${side ? `<div class="lab__side">${side}</div>` : ""}
    </div>
    <div class="lab__controls"${locked ? " data-disabled" : ""}>
      <div class="ctl"><span class="label" id="${id}-dl">Head dimension d</span>
        <div class="seg" role="radiogroup" aria-labelledby="${id}-dl">${dOpts.map((v) => `<button role="radio" aria-checked="${v === d}"${v === d ? " data-active" : ""} data-d="${v}"${locked ? " disabled" : ""}>${v}</button>`).join("")}</div></div>
      <div class="ctl"><span class="label">Query row</span><span class="readout"><b class="pen">${TOKENS[sel]}</b> <span class="k">(click a row)</span></span></div>
      <button class="btn btn--quiet" data-act="resample"${locked ? " disabled" : ""}><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg>Resample q and k</button>
    </div>
  </div>` };
}

export const labScript = `${kernelSrc}
document.querySelectorAll('[data-lab="attention-lab"]').forEach(function(lab){
  if(lab.dataset.state==='predict')return;
  var TOK=${JSON.stringify(TOKENS)};
  function render(){
    var d=+lab.dataset.d, seed=+lab.dataset.seed, sel=+lab.dataset.sel, R=attention(TOK.length,d,seed);
    ['scaled','raw'].forEach(function(k){
      var P=R[k], root=lab.querySelector('[data-panel="'+k+'"]');
      root.querySelectorAll('rect.cell').forEach(function(c){var v=P.W[+c.dataset.i][+c.dataset.j];c.style.setProperty('--w',Math.pow(v,.8).toFixed(3));c.firstChild.textContent=TOK[c.dataset.i]+' → '+TOK[c.dataset.j]+': '+v.toFixed(2)});
      root.querySelectorAll('text.cell-t').forEach(function(t){var v=P.W[sel][+t.dataset.j];t.textContent=v<.005?'0':v.toFixed(2).replace(/^0/,'');t.dataset.hi=v>.45?1:0});
      var row=P.W[sel],mx=0;row.forEach(function(v,j){if(v>row[mx])mx=j});
      root.querySelectorAll('rect.bar-ink').forEach(function(b){var v=row[+b.dataset.j],h=Math.max(v*64,v>0?1:0);b.setAttribute('y',70-h);b.setAttribute('height',h)});
      var val=root.querySelector('text.val');if(val){var bx=+root.querySelectorAll('rect.bar-ink')[mx].getAttribute('x');val.setAttribute('x',bx+10);val.setAttribute('y',70-row[mx]*64-5);val.textContent=row[mx].toFixed(2)}
      root.querySelector('[data-k="sd"]').textContent=P.sd.toFixed(1);root.querySelector('[data-k="H"]').textContent=P.H.toFixed(2);
    });
  }
  lab.querySelectorAll('.seg button').forEach(function(b){b.addEventListener('click',function(){lab.querySelectorAll('.seg button').forEach(function(x){x.removeAttribute('data-active');x.setAttribute('aria-checked','false')});b.setAttribute('data-active','');b.setAttribute('aria-checked','true');lab.dataset.d=b.dataset.d;render()})});
  var rs=lab.querySelector('[data-act="resample"]');if(rs)rs.addEventListener('click',function(){lab.dataset.seed=(+lab.dataset.seed+1);render()});
});`;

/* ---------------------------------------------------------------------------
 * The chapter map: an arc diagram. Chapters sit on one line in study order;
 * each arc is a prerequisite; below each chapter, one dot per lesson.
 * Ink fades as recall fades.
 * ------------------------------------------------------------------------- */
const dotState = (id, progress) => (progress ? stateOf(id) : { s: "new", r: 0 });

function dot(cx, cy, l, progress, extra = "") {
  const st = dotState(l.id, progress);
  const r = l.path === "s" ? 4.6 : 3.4;
  const dash = l.path === "x" ? ` stroke-dasharray="1.6 1.6"` : "";
  const t = `<title>${l.no} ${esc(l.title)}${l.path === "e" ? " (elite path)" : l.path === "x" ? " (elective)" : ""}</title>`;
  if (st.s === "mastered" || st.s === "due") {
    const fill = `color-mix(in oklab, var(--pen) ${Math.round(st.r * 100)}%, var(--paper))`;
    return `<g${extra}>${t}<circle cx="${cx}" cy="${cy}" r="${r}" style="fill:${fill}"/>${st.s === "due" ? `<circle class="due-ring" cx="${cx}" cy="${cy}" r="${r + 2.6}"/>` : ""}</g>`;
  }
  if (st.s === "learned") return `<g${extra}>${t}<circle class="d-learned" cx="${cx}" cy="${cy}" r="${r - 0.6}"/><circle class="d-pen" cx="${cx}" cy="${cy}" r="1.7"/></g>`;
  if (st.s === "current") return `<g${extra}>${t}<circle class="d-cur" cx="${cx}" cy="${cy}" r="${r - 0.6}"/><circle class="d-halo" cx="${cx}" cy="${cy}" r="${r + 3}"/></g>`;
  return `<g${extra}>${t}<circle class="d-new" cx="${cx}" cy="${cy}" r="${r - 0.6}"${dash}/></g>`;
}

export function arcMap({ width = 1344, progress = true, route = null, idp = "am", compact = false } = {}) {
  const n = chapters.length, colW = width / n;
  const X = (c) => colW * c + colW / 2;
  const arcTop = 12, base = compact ? 150 : 196, nameY = base + 36;
  const dotY0 = nameY + 30, dotGap = 13.5;
  const maxL = Math.max(...chapters.map((c) => c.lessons.length));
  const H = compact ? nameY + 14 : dotY0 + (maxL - 1) * dotGap + 44;
  const kArc = compact ? 0.34 : 0.43;
  let s = `<svg class="arcmap" viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" role="img" aria-labelledby="${idp}-t ${idp}-d">`;
  s += `<title id="${idp}-t">Chapter map</title><desc id="${idp}-d">Sixteen chapters in study order. Arcs join each chapter to the chapters it requires. ${compact ? "" : "Below each chapter, one dot per lesson; filled dots are mastered, and their ink fades as predicted recall falls."}</desc>`;
  // part bands
  parts.forEach((p, k) => {
    const c0 = p.chapters[0], c1 = p.chapters[p.chapters.length - 1];
    const x0 = colW * c0, x1 = colW * (c1 + 1);
    if (k % 2 === 1) s += `<rect class="band" x="${x0}" y="0" width="${x1 - x0}" height="${H}"/>`;
    if (!compact) s += `<text class="part-t" x="${(x0 + x1) / 2}" y="${H - 8}" text-anchor="middle">${p.roman ? p.roman + " " : ""}${p.chapters.length > 1 || p.name.length < 9 ? p.name : ""}</text>`;
  });
  // arcs
  const routeCh = route ? new Set(route.map((id) => byId[id].ch.n)) : new Set();
  const edges = [...chapterEdges].sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  for (const [a, b] of edges) {
    const x1 = X(a), x2 = X(b), rx = (x2 - x1) / 2, ry = Math.min(rx * kArc, base - arcTop - 8);
    const hot = route && routeCh.has(a) && routeCh.has(b);
    const done = progress && chapterProgress(chapters[b]).frac > 0;
    s += `<path class="arc${hot ? " arc--hot" : done ? " arc--done" : ""}" d="M${x1} ${base - 15} A ${rx} ${ry} 0 0 1 ${x2} ${base - 15}"><title>Chapter ${a} before chapter ${b}</title></path>`;
  }
  // nodes
  chapters.forEach((c) => {
    const x = X(c.n), pr = chapterProgress(c);
    const isCur = progress && c.lessons.some((l) => stateOf(lessonId(c, l)).s === "current");
    const full = progress && pr.done === pr.n - c.lessons.filter((l) => l.path !== "s" && !["mastered", "due"].includes(stateOf(lessonId(c, l)).s)).length && pr.done > 0;
    const R = 14, circ = 2 * Math.PI * R;
    s += `<g class="node${isCur ? " node--cur" : ""}">`;
    if (isCur) s += `<circle class="d-halo" cx="${x}" cy="${base}" r="${R + 4.5}"/>`;
    if (progress && full) s += `<circle class="node-full" cx="${x}" cy="${base}" r="${R}"/>`;
    else {
      s += `<circle class="node-o" cx="${x}" cy="${base}" r="${R}"/>`;
      if (progress && pr.frac > 0) s += `<circle class="node-prog" cx="${x}" cy="${base}" r="${R}" stroke-dasharray="${(pr.frac * circ).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${x} ${base})"/>`;
    }
    s += `<text class="node-n${progress && full ? " on" : ""}" x="${x}" y="${base + 4.5}" text-anchor="middle">${c.n}</text>`;
    s += `<text class="node-name${isCur ? " cur" : ""}" x="${x}" y="${nameY}" text-anchor="middle">${c.short}</text>`;
    s += `</g>`;
  });
  if (!compact) {
    // lesson dots
    const pos = {};
    chapters.forEach((c) => c.lessons.forEach((l, i) => {
      const L = byId[lessonId(c, l)];
      const cx = X(c.n), cy = dotY0 + i * dotGap;
      pos[L.id] = [cx, cy];
      s += dot(cx, cy, L, progress);
    }));
    if (route) {
      const pts = route.map((id) => pos[id]);
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        if (x0 === x1) d += ` L${x1} ${y1}`;
        else d += ` C${x0 + 30} ${y0}, ${x1 - 30} ${y1}, ${x1} ${y1}`;
      }
      s += `<path class="route" d="${d}"/>`;
      route.forEach((id, k) => { const [x, y] = pos[id]; s += `<circle class="route-dot" cx="${x}" cy="${y}" r="5.4"/><text class="route-n" x="${x + 10}" y="${y + 4}">${k + 1}</text>`; });
      const [tx, ty] = pos[route[route.length - 1]];
      s += `<circle class="route-target" cx="${tx}" cy="${ty}" r="9"/>`;
    }
  }
  return s + `</svg>`;
}

// Vertical arc map for phones.
export function arcMapV({ progress = true, idp = "amv" } = {}) {
  const n = chapters.length, rowH = 46, base = 96, W = 335;
  const Y = (c) => 18 + c * rowH;
  const H = Y(n - 1) + 30;
  let s = `<svg class="arcmap arcmap--v" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="${idp}-t"><title id="${idp}-t">Chapter map</title>`;
  const edges = [...chapterEdges].sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  for (const [a, b] of edges) {
    const y1 = Y(a), y2 = Y(b), ry = (y2 - y1) / 2, rx = Math.min(ry * 0.36, base - 16);
    const done = progress && chapterProgress(chapters[b]).frac > 0;
    s += `<path class="arc${done ? " arc--done" : ""}" d="M${base - 13} ${y1} A ${rx} ${ry} 0 0 0 ${base - 13} ${y2}"/>`;
  }
  chapters.forEach((c) => {
    const y = Y(c.n), pr = chapterProgress(c), R = 12, circ = 2 * Math.PI * R;
    const isCur = progress && c.lessons.some((l) => stateOf(lessonId(c, l)).s === "current");
    const full = progress && pr.done >= c.lessons.filter((l) => l.path === "s").length && pr.done > 0;
    if (isCur) s += `<circle class="d-halo" cx="${base}" cy="${y}" r="${R + 4}"/>`;
    if (full) s += `<circle class="node-full" cx="${base}" cy="${y}" r="${R}"/>`;
    else { s += `<circle class="node-o" cx="${base}" cy="${y}" r="${R}"/>`; if (pr.frac > 0) s += `<circle class="node-prog" cx="${base}" cy="${y}" r="${R}" stroke-dasharray="${(pr.frac * circ).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${base} ${y})"/>`; }
    s += `<text class="node-n${full ? " on" : ""}" x="${base}" y="${y + 4}" text-anchor="middle">${c.n}</text>`;
    s += `<text class="node-name${isCur ? " cur" : ""}" x="${base + 22}" y="${y - 3}">${c.name.length > 26 ? c.short : c.name}</text>`;
    c.lessons.forEach((l, i) => { s += dot(base + 26 + i * 12, y + 11, byId[lessonId(c, l)], progress); });
  });
  return s + `</svg>`;
}

/* ---------------------------------------------------------------------------
 * Small charts
 * ------------------------------------------------------------------------- */
const F = 19 / 81, C = -0.5;
const Rf = (t, S) => Math.pow(1 + (F * t) / S, C);

export function forgettingCurve({ w = 560, h = 190 } = {}) {
  // Reviews at days 1, 3, 8, 20, 45: stability grows each time.
  const reviews = [0, 1, 3.2, 8.5, 20, 45];
  const stab = [0.9, 2.6, 6.5, 15, 34, 80];
  const days = 60, px = (t) => 40 + (t / days) * (w - 56), py = (r) => 14 + (1 - r) * (h - 46) / 0.6;
  let d = "", pts = [];
  for (let k = 0; k < reviews.length; k++) {
    const t0 = reviews[k], t1 = k + 1 < reviews.length ? reviews[k + 1] : days;
    for (let t = t0; t <= t1 + 1e-9; t += 0.25) {
      const r = Math.max(0.4, Rf(t - t0, stab[k]));
      d += `${d ? "L" : "M"}${px(t).toFixed(1)} ${py(r).toFixed(1)}`;
    }
    if (k + 1 < reviews.length) pts.push([px(t1), py(Math.max(0.4, Rf(t1 - t0, stab[k])))]);
  }
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Predicted recall of one card over 60 days. Each review resets recall to 100 percent, and the next decline is slower.">`;
  [1, 0.9, 0.7].forEach((r) => { s += `<line class="grid" x1="40" x2="${w - 16}" y1="${py(r)}" y2="${py(r)}"/><text class="tick-t" x="32" y="${py(r) + 4}" text-anchor="end">${r === 1 ? "100%" : Math.round(r * 100) + "%"}</text>`; });
  s += `<line class="target" x1="40" x2="${w - 16}" y1="${py(0.9)}" y2="${py(0.9)}"/><text class="tick-t" x="${w - 16}" y="${py(0.9) - 6}" text-anchor="end">target 90%</text>`;
  s += `<line class="ax" x1="40" x2="${w - 16}" y1="${h - 32}" y2="${h - 32}"/>`;
  [0, 10, 20, 30, 40, 50, 60].forEach((t) => (s += `<text class="tick-t" x="${px(t)}" y="${h - 14}" text-anchor="middle">${t === 0 ? "day 0" : t}</text>`));
  s += `<path class="line-pen" d="${d}"/>`;
  pts.forEach(([x, y], k) => { s += `<line class="rev-tick" x1="${x}" x2="${x}" y1="${y}" y2="${py(1)}"/><circle class="dot-pen" cx="${x}" cy="${py(1)}" r="3.5"/>`; });
  s += `<text class="lbl-t" x="${pts[0][0] + 6}" y="${py(1) - 8}">reviews</text>`;
  return s + `</svg>`;
}

export function retentionForecast({ w = 620, h = 230 } = {}) {
  // 412 mastered cards; stabilities log-normal around 21 days; elapsed uniform within interval.
  let a = 9; const rnd = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  const cards = Array.from({ length: 412 }, () => { const S = Math.exp(Math.log(21) + 0.7 * (rnd() + rnd() + rnd() - 1.5) * 1.4); return { S, e: rnd() * S * 0.45 }; });
  const days = 60, px = (t) => 44 + (t / days) * (w - 150), py = (r) => 12 + ((1 - r) / 0.5) * (h - 44);
  const stop = [], keep = [];
  for (let t = 0; t <= days; t += 1) {
    stop.push([t, cards.reduce((acc, c) => acc + Rf(c.e + t, c.S), 0) / cards.length]);
    keep.push([t, 0.93 + 0.005 * Math.sin(t / 3.1)]);
  }
  const path = (arr) => arr.map(([t, r], i) => `${i ? "L" : "M"}${px(t).toFixed(1)} ${py(r).toFixed(1)}`).join("");
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Predicted average recall of 412 mastered cards over the next 60 days. Keep reviewing: about 93 percent throughout. Stop today: falls to ${Math.round(stop[60][1] * 100)} percent by day 60.">`;
  [1, 0.9, 0.8, 0.7, 0.6, 0.5].forEach((r) => { s += `<line class="grid" x1="44" x2="${w - 106}" y1="${py(r)}" y2="${py(r)}"/><text class="tick-t" x="36" y="${py(r) + 4}" text-anchor="end">${Math.round(r * 100)}%</text>`; });
  s += `<line class="ax" x1="44" x2="${w - 106}" y1="${py(0.5)}" y2="${py(0.5)}"/>`;
  [0, 15, 30, 45, 60].forEach((t) => (s += `<text class="tick-t" x="${px(t)}" y="${h - 12}" text-anchor="middle">${t === 0 ? "today" : "+" + t + " d"}</text>`));
  s += `<path class="line-pen" d="${path(keep)}"/><path class="line-pen dashed" d="${path(stop)}"/>`;
  const e1 = keep[60], e2 = stop[60];
  s += `<circle class="dot-pen" cx="${px(60)}" cy="${py(e1[1])}" r="3.5"/><text class="lbl-ink" x="${px(60) + 10}" y="${py(e1[1]) - 2}">${Math.round(e1[1] * 100)}%<tspan class="tick-t" x="${px(60) + 10}" dy="15">keep reviewing</tspan></text>`;
  s += `<circle class="dot-pen" cx="${px(60)}" cy="${py(e2[1])}" r="3.5"/><text class="lbl-ink" x="${px(60) + 10}" y="${py(e2[1]) - 2}">${Math.round(e2[1] * 100)}%<tspan class="tick-t" x="${px(60) + 10}" dy="15">stop today</tspan></text>`;
  s += `<circle class="dot-pen hollow" cx="${px(30)}" cy="${py(stop[30][1])}" r="3"/><text class="tick-t" x="${px(30) + 8}" y="${py(stop[30][1]) - 9}">${Math.round(stop[30][1] * 100)}% after 30 days</text>`;
  return { svg: s + `</svg>`, stop60: Math.round(stop[60][1] * 100), stop30: Math.round(stop[30][1] * 100) };
}

export function dueBars({ w = 620, h = 150 } = {}) {
  const vals = [14, 11, 13, 9, 15, 12, 10, 13, 12, 16, 11, 9, 14, 12, 13, 10, 12, 15, 11, 13, 12, 9, 14, 11, 12, 13, 10, 12, 14, 11];
  const n = vals.length, bw = (w - 150) / n, px = (i) => 44 + i * bw, py = (v) => 10 + (1 - v / 20) * (h - 40);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Reviews due per day for the next 30 days, between 9 and 16, average 12.">`;
  [0, 10, 20].forEach((v) => { s += `<line class="grid" x1="44" x2="${w - 106}" y1="${py(v)}" y2="${py(v)}"/><text class="tick-t" x="36" y="${py(v) + 4}" text-anchor="end">${v}</text>`; });
  vals.forEach((v, i) => { s += `<rect class="${i === 0 ? "bar" : "bar soft"}" x="${(px(i) + 1.5).toFixed(1)}" y="${py(v).toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${(py(0) - py(v)).toFixed(1)}" rx="1.5"><title>Day ${i + 1}: ${v} reviews</title></rect>`; });
  s += `<line class="ax" x1="44" x2="${w - 106}" y1="${py(0)}" y2="${py(0)}"/>`;
  s += `<line class="cap-line" x1="44" x2="${w - 106}" y1="${py(18)}" y2="${py(18)}"/><text class="tick-t" x="${w - 100}" y="${py(18) + 4}">cap · 15 min</text>`;
  s += `<text class="tick-t" x="${px(0) + bw / 2}" y="${h - 12}" text-anchor="middle">today</text><text class="tick-t" x="${px(29) + bw / 2}" y="${h - 12}" text-anchor="middle">+30 d</text>`;
  s += `<text class="lbl-ink" x="${w - 100}" y="${py(12) + 4}">avg 12 a day</text>`;
  return s + `</svg>`;
}
