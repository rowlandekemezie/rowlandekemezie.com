import { page, icon, kbd, statusbar } from './lib.mjs'
import { phases, tracks, edges, byId, counts } from './data.mjs'

const W = 1376, colGap = 14, col0 = 84, colW = (W - colGap * 9 - col0) / 9
const cx = n => n === 0 ? 0 : col0 + colGap + (n - 1) * (colW + colGap)
const cw = n => n === 0 ? col0 : colW
const top = 58, rowH = 17, headH = 50, modGap = 16, padB = 8
const SEL = 'ml.gradient-descent'

function layout() {
  const pos = {}, mods = []
  for (const ph of phases) {
    const x = cx(ph.n)
    let y = top
    for (const t of tracks.filter(t => t.phase === ph.n)) {
      const h = headH + t.lessons.length * rowH + rowH + padB
      mods.push({ t, x, y, h, w: cw(ph.n) })
      t.lessons.forEach((l, i) => { pos[l.id] = { x, y: y + headH + i * rowH + rowH / 2, mod: t.id, w: cw(ph.n) } })
      y += h + modGap
    }
    ph.bottom = y
  }
  return { pos, mods }
}

const short = id => id.split('.').slice(1).join('.')
const stCls = l => l.s === 'm' ? 'm' : l.s === 'l' ? 'l' : l.s === 'p' ? 'p' : l.s === 'x' ? 'x' : 'n'

export function mapPage() {
  const { pos, mods } = layout()
  const H = Math.max(...phases.map(p => p.bottom)) + 60
  const selPre = edges.filter(([a, b]) => b === SEL).map(e => e[0]).concat(['ml.linear-regression'])
  const selPost = edges.filter(([a]) => a === SEL).map(e => e[1]).concat(['ml.sgd'])
  let svg = `<svg class="schem" viewBox="0 -6 ${W} ${H}" role="img" aria-labelledby="map-t map-d">
<title id="map-t">Curriculum map: 10 phases, 16 tracks, 111 lessons</title>
<desc id="map-d">Tracks are modules arranged by phase from left to right. Each lesson is a pin; filled pins are learned or mastered. Wires are prerequisites between tracks. You are at ml.gradient-descent in phase 2.</desc>
<defs><pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.1" height="3" fill="var(--ink-2)"/></pattern></defs>`
  // phase headers + column rules
  for (const ph of phases) {
    const x = cx(ph.n), w = cw(ph.n)
    const mins = tracks.filter(t => t.phase === ph.n).flatMap(t => t.lessons).filter(l => !l.e).reduce((s, l) => s + l.min, 0)
    svg += `<text class="ph-n" x="${x}" y="12">${ph.n}</text><text class="ph-t" x="${x + 13}" y="12">${ph.n === 0 ? 'START' : ph.name.toUpperCase()}</text>`
    svg += `<text class="ph-h" x="${x}" y="30">${(mins / 60).toFixed(1)} h core</text>`
    svg += `<line class="ph-rule" x1="${x}" x2="${x + w}" y1="40" y2="40"/>`
  }
  // wires behind the modules (visible only in the gaps, like cables behind a rack)
  const wire = (a, b, cls) => {
    const A = pos[a], B = pos[b]
    const x1 = A.x + A.w, y1 = A.y, x2 = B.x, y2 = B.y
    if (x2 <= x1) { // same column: loop out to the right gap
      const gx = A.x + A.w + colGap / 2
      return `<path class="${cls}" d="M${x1} ${y1}H${gx}V${y2}H${B.x + B.w}"/>`
    }
    const gx = x1 + colGap / 2, gx2 = x2 - colGap / 2
    if (Math.abs(gx2 - gx) < 1) return `<path class="${cls}" d="M${x1} ${y1}H${gx}V${y2}H${x2}"/>`
    const k = (gx2 - gx) * 0.5
    return `<path class="${cls}" d="M${x1} ${y1}H${gx}C${gx + k} ${y1} ${gx2 - k} ${y2} ${gx2} ${y2}H${x2}"/>`
  }
  for (const [a, b] of edges) {
    const hi = b === SEL || a === SEL
    if (!hi) svg += wire(a, b, 'w')
  }
  // Long ids: drop to 9.5 px and fit the column exactly (Martian Mono at wdth 75 is ≈ 0.6 em per glyph).
  const fit = (str, avail) => { const est = str.length * 10.5 * 0.599; return est <= avail ? '' : ` style="font-size:9.5px" textLength="${avail.toFixed(1)}" lengthAdjust="spacingAndGlyphs"` }
  // modules
  for (const { t, x, y, h, w: colW } of mods) {
    const done = t.lessons.filter(l => ['m', 'l', 'x'].includes(l.s)).length
    const here = t.lessons.some(l => l.here)
    svg += `<g class="mod${here ? ' mod-here' : ''}"><rect class="mod-box" x="${x}" y="${y}" width="${colW}" height="${h}" rx="3"/>`
    svg += `<text class="mod-id" x="${x + 9}" y="${y + 17}">${t.id}</text><text class="mod-c" x="${x + colW - 9}" y="${y + 17}" text-anchor="end">${done}/${t.lessons.length}</text>`
    svg += `<text class="mod-name" x="${x + 9}" y="${y + 33}">${colW < 100 ? '' : t.name.length > 25 ? t.name.slice(0, 24) + '…' : t.name}</text>`
    // segment bar
    const sw = (colW - 18 - (t.lessons.length - 1) * 1.5) / t.lessons.length
    t.lessons.forEach((l, i) => { svg += `<rect class="seg seg-${stCls(l)}" x="${(x + 9 + i * (sw + 1.5)).toFixed(1)}" y="${y + 40}" width="${sw.toFixed(1)}" height="3"/>` })
    t.lessons.forEach((l, i) => {
      const yy = y + headH + i * rowH
      const c = stCls(l)
      if (l.here) svg += `<rect class="here-bg" x="${x + 2}" y="${yy}" width="${colW - 4}" height="${rowH}" rx="2"/>`
      svg += `<rect class="pin pin-${c}${l.e ? ' pin-e' : ''}" x="${x + 9}" y="${yy + 4}" width="9" height="9" rx="1"${c === 'x' ? ' fill="url(#hatch)"' : ''}/>`
      if (l.due) svg += `<circle class="due" cx="${x + 20}" cy="${yy + 4}" r="2.2"/>`
      svg += `<text class="pin-t${l.e ? ' pin-te' : ''}${l.here ? ' pin-here' : ''}${selPre.includes(l.id) || selPost.includes(l.id) ? ' pin-rel' : ''}" x="${x + 25}" y="${yy + 12.5}"${fit(short(l.id), colW - 25 - 6)}>${short(l.id)}</text>`
    })
    const by = y + headH + t.lessons.length * rowH
    if (t.id !== 'start') svg += `<path class="boss" d="M${x + 13.5} ${by + 4}l4.5 4.5-4.5 4.5-4.5-4.5z"/><text class="pin-t boss-t" x="${x + 25}" y="${by + 12.5}">boss exam</text>`
    svg += `</g>`
  }
  // highlighted wires for the selected lesson, on top
  for (const [a, b] of edges) if (b === SEL || a === SEL) svg += wire(a, b, b === SEL ? 'w w-in' : 'w w-out')
  // in-track sequence for the selection
  const p1 = pos['ml.linear-regression'], p2 = pos[SEL], p3 = pos['ml.sgd']
  svg += `<path class="w w-in" d="M${p1.x + 4} ${p1.y}H${p1.x + 1}V${p2.y}H${p1.x + 4}"/>`
  // you-are-here tag
  svg += `<path class="you-ptr" d="M${p2.x - 11} ${p2.y - 5}L${p2.x - 3} ${p2.y}L${p2.x - 11} ${p2.y + 5}Z"/>`
  // capstones per phase
  for (const ph of phases) {
    if (ph.n === 0) continue
    const x = cx(ph.n)
    svg += `<g class="cap"><rect x="${x}" y="${ph.bottom}" width="${colW}" height="24" rx="3"/><text x="${x + 9}" y="${ph.bottom + 15.5}">capstone ${ph.n}</text></g>`
  }
  svg += `</svg>`

  const inspector = `
<section class="insp panel" aria-label="Selected lesson">
  <div class="insp-a">
    <span class="label">Selected · you are here</span>
    <div class="h3" style="margin:6px 0 2px">Gradient descent and the learning rate</div>
    <div class="id">ml.gradient-descent · phase 2 · 24 min · 5 questions · 1 lab · in progress, Q4 of 5</div>
    <div style="display:flex;gap:8px;margin-top:14px"><a class="btn btn-primary btn-sm" href="lesson.html">Continue at Q4 ${kbd('↵')}</a><a class="btn btn-secondary btn-sm" href="track.html">Open track ml</a></div>
  </div>
  <div><span class="label">Needs</span><ul class="rel">${['math.gradients', 'math.eigen', 'ml.linear-regression'].map(id => `<li><i class="st st-${byId[id].s === 'm' ? 'mastered' : 'learned'}"></i><span class="id">${id}</span><span class="muted">${byId[id].s === 'm' ? 'mastered' : 'learned'}</span></li>`).join('')}</ul></div>
  <div><span class="label">Opens</span><ul class="rel">${['ml.sgd', 'dl.optimizers'].map(id => `<li><i class="st"></i><span class="id">${id}</span><span class="muted">${byId[id].min} min</span></li>`).join('')}</ul></div>
  <div><span class="label">Objectives</span><ol class="rel ob"><li>Derive the update from a Taylor expansion</li><li>Compute the largest stable η from the Hessian</li><li>Predict η’s regime from a loss curve</li><li>Implement batch gradient descent</li></ol></div>
</section>`

  const legend = `<div class="legend-row">
  <span class="lg"><i class="st st-mastered"></i>mastered</span><span class="lg"><i class="st st-learned"></i>learned</span><span class="lg"><i class="st st-prog"></i>in progress</span>
  <span class="lg"><i class="st st-proved"></i>proved by placement</span><span class="lg"><i class="st"></i>not started</span><span class="lg"><i class="st st-elective"></i>elective</span>
  <span class="lg"><i class="dotp"></i>recall below 0.90</span><span class="lg"><svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 0.5l4.5 4.5-4.5 4.5-4.5-4.5z" fill="none" stroke="var(--ink-2)"/></svg>boss exam</span>
  <span class="lg"><svg width="22" height="8"><path d="M0 4H22" stroke="var(--ink-1)" stroke-width="2"/></svg>needed by selection</span><span class="lg"><svg width="22" height="8"><path d="M0 4H22" stroke="var(--ink-1)" stroke-width="1.25" stroke-dasharray="4 3"/></svg>opened by selection</span><span class="lg"><svg width="8" height="10"><path d="M0 0L8 5L0 10Z" fill="var(--ink-1)"/></svg>you are here</span>
</div>`

  // phone: the same map as a vertical list of modules
  const phone = `<div class="map-phone">${phases.map(ph => `<section class="mp-ph"><div class="mp-h"><span class="ph-num">${ph.n}</span><span class="label" style="color:var(--ink-1)">${ph.name}</span></div>
    ${tracks.filter(t => t.phase === ph.n).map(t => `<div class="mp-t${t.lessons.some(l => l.here) ? ' here' : ''}"><div class="mp-th"><span class="id" style="color:var(--ink-1)">${t.id}</span><span class="mp-name">${t.name}</span><span class="id">${t.lessons.filter(l => ['m', 'l', 'x'].includes(l.s)).length}/${t.lessons.length}</span></div>
      <div class="mp-cells">${t.lessons.map(l => `<i class="st st-${{ m: 'mastered', l: 'learned', p: 'prog', x: 'proved' }[l.s] ?? 'none'}${l.e ? ' st-elective' : ''}${l.due ? ' st-due' : ''}" title="${l.id}"></i>`).join('')}</div>
      ${t.lessons.some(l => l.here) ? `<div class="mp-here"><span class="chip chip-solid">YOU</span><span class="id" style="color:var(--ink-1)">ml.gradient-descent</span><span class="muted xs">Q4 of 5</span></div>` : ''}</div>`).join('')}</section>`).join('')}</div>`

  const css = `
.map-head { display: flex; align-items: flex-end; gap: 32px; margin-bottom: 18px; }
.map-head .ctl { margin-left: auto; display: flex; gap: 12px; align-items: center; }
.sum { display: flex; gap: 28px; }
.legend-row { display: flex; flex-wrap: wrap; gap: 8px 20px; padding: 10px 0 14px; border-top: 1px solid var(--line); margin-bottom: 18px; font-size: 12px; color: var(--ink-3); }
.lg { display: inline-flex; align-items: center; gap: 7px; }
.dotp { width: 5px; height: 5px; border-radius: 50%; background: var(--sig-prob); display: inline-block; }
.schem { width: 100%; height: auto; overflow: visible; }
.ph-n { font: 500 11px/1 var(--font-mono); fill: var(--ink-1); }
.ph-t { font: 500 10.5px/1 var(--font-mono); font-variation-settings: "wdth" 75; fill: var(--ink-1); letter-spacing: .04em; }
.ph-h { font: 400 10.5px/1 var(--font-mono); font-stretch: 87.5%; fill: var(--ink-3); }
.ph-rule { stroke: var(--line-2); }
.w { fill: none; stroke: var(--ink-4); stroke-width: 1; opacity: .5; }
.w-in { stroke: var(--ink-1); stroke-width: 2; opacity: 1; }
.w-out { stroke: var(--ink-1); stroke-width: 1.25; stroke-dasharray: 4 3; opacity: 1; }
.mod-box { fill: var(--surface); stroke: var(--line-2); }
.mod-here .mod-box { stroke: var(--ink-1); }
.mod-id { font: 500 11px/1 var(--font-mono); font-stretch: 87.5%; fill: var(--ink-1); }
.mod-c { font: 400 10.5px/1 var(--font-mono); font-stretch: 87.5%; fill: var(--ink-3); }
.mod-name { font: 400 11.5px/1 var(--font-ui); font-variation-settings: "wdth" 82; fill: var(--ink-2); }
.seg { fill: var(--surface-3); } .seg-m { fill: var(--ink-1); } .seg-l { fill: var(--ink-3); } .seg-x { fill: var(--ink-3); opacity: .7; } .seg-p { fill: var(--ink-2); }
.pin { fill: none; stroke: var(--line-control); stroke-width: 1; }
.pin-m { fill: var(--ink-1); stroke: var(--ink-1); } .pin-l { fill: var(--ink-3); stroke: var(--ink-3); }
.pin-x { stroke: var(--ink-2); } .pin-p { fill: var(--ink-1); stroke: var(--ink-1); }
.pin-e { stroke-dasharray: 2 1.5; }
.pin-t { font: 400 10.5px/1 var(--font-mono); font-variation-settings: "wdth" 75; fill: var(--ink-2); }
.pin-te { fill: var(--ink-3); }
.pin-rel { fill: var(--ink-1); font-weight: 500; }
.here-bg { fill: var(--ink-1); }
.pin-here { fill: var(--ink-inverse); font-weight: 600; }
.mod-here .pin-p { fill: var(--ink-inverse); stroke: var(--ink-inverse); }
.due { fill: var(--sig-prob); }
.boss { fill: none; stroke: var(--ink-3); }
.boss-t { fill: var(--ink-3); }
.you-ptr { fill: var(--ink-1); }
.you rect { fill: var(--ink-1); } .you text { font: 600 9.5px/1 var(--font-mono); fill: var(--ink-inverse); letter-spacing: .06em; } .you path { stroke: var(--ink-1); stroke-width: 1.5; }
.cap rect { fill: none; stroke: var(--line-control); stroke-dasharray: 3 2; } .cap text { font: 400 10.5px/1 var(--font-mono); font-stretch: 87.5%; fill: var(--ink-3); }
.insp { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1.3fr; gap: 28px; padding: 18px 20px; margin-top: 22px; }
.rel { margin-top: 8px; display: grid; gap: 6px; }
.rel li { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.rel li .muted { margin-left: auto; font-size: 12px; }
.rel.ob { list-style: decimal; padding-left: 18px; } .rel.ob li { display: list-item; color: var(--ink-2); line-height: 18px; }
.map-phone { display: none; }
@media (max-width: 640px) {
  .schem, .legend-row, .insp, .map-head .ctl, .sum { display: none; }
  .map-phone { display: grid; gap: 18px; }
  .mp-h { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; }
  .ph-num { font: 500 11px/1 var(--font-mono); color: var(--ink-1); }
  .mp-t { border: 1px solid var(--line-2); border-radius: var(--r-2); padding: 10px 12px; margin-bottom: 8px; background: var(--surface); }
  .mp-t.here { border-color: var(--ink-1); }
  .mp-th { display: flex; gap: 8px; align-items: baseline; margin-bottom: 8px; }
  .mp-name { font-size: 13px; color: var(--ink-2); flex: 1; }
  .mp-cells { display: flex; flex-wrap: wrap; gap: 5px; }
  .mp-cells .st { width: 14px; height: 14px; }
  .mp-here { display: flex; gap: 8px; align-items: center; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); }
}
`
  const body = `<main class="page" style="max-width:1440px;padding-top:32px">
  <div class="map-head">
    <div><span class="label">Curriculum</span><h1 class="h1" style="margin-top:4px">Map</h1></div>
    <div class="sum">
      <div class="ro"><span class="label">Lessons</span><span class="ro-v">${counts.total}</span></div>
      <div class="ro"><span class="label">Spine</span><span class="ro-v">${counts.spine}<span class="ro-u">≈ 190 h</span></span></div>
      <div class="ro"><span class="label">Done</span><span class="ro-v">${counts.m + counts.l + counts.x}<span class="ro-u">/ ${counts.total}</span></span></div>
      <div class="ro"><span class="label">Mastered</span><span class="ro-v">${counts.m}</span></div>
    </div>
    <div class="ctl">
      <div class="seg" role="group" aria-label="Path"><button aria-pressed="true">Spine</button><button>Elite</button><button>All</button></div>
      <div class="seg" role="group" aria-label="Overlay"><button aria-pressed="true">Progress</button><button>Recall</button></div>
    </div>
  </div>
  ${legend}
  ${svg}
  ${phone}
  ${inspector}
</main>`
  return page('Map · Derive', 'map', body, { extraHead: `<style>${css}</style>`, status: statusbar([`<span>selected <b>ml.gradient-descent</b></span>`], [`<span class="hide-sm">${kbd('←')} ${kbd('→')} ${kbd('↑')} ${kbd('↓')} move · ${kbd('↵')} open</span>`]) })
}
