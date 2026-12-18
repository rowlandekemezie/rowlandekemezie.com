// Today, Track, Review, Exam, Progress
import { page, icon, kbd, tex, statusbar } from './lib.mjs'
import { tracks, phases, byId, counts } from './data.mjs'
const m = s => tex(s)
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

// ---------------------------------------------------------------------------
// Shared chart bits
function sparkRecall({ W = 360, H = 96, days = 30 } = {}) {
  const r = rng(7), vals = Array.from({ length: days }, (_, i) => Math.min(0.99, 0.86 + r() * 0.1 + (i > 20 ? 0.01 : 0)))
  const pl = 30, pr = 6, pt = 8, pb = 18, w = W - pl - pr, h = H - pt - pb
  const Y = v => pt + (1 - (v - 0.7) / 0.3) * h, X = i => pl + (i / (days - 1)) * w
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Daily recall over 30 days, mostly between 0.86 and 0.96, against a target of 0.90">`
  for (const v of [0.7, 0.8, 0.9, 1.0]) s += `<line class="gr" x1="${pl}" x2="${pl + w}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax-tick" x="${pl - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v.toFixed(1)}</text>`
  s += `<line class="tgt" x1="${pl}" x2="${pl + w}" y1="${Y(0.9)}" y2="${Y(0.9)}"/>`
  s += `<polyline class="pl" points="${vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`
  s += `<circle class="pd" cx="${X(days - 1)}" cy="${Y(vals[days - 1])}" r="3"/>`
  s += `<text class="ax-tick" x="${pl}" y="${H - 3}">18 Nov</text><text class="ax-tick" x="${pl + w}" y="${H - 3}" text-anchor="end">today</text></svg>`
  return s
}
function workload({ W = 360, H = 110, counts = [18, 11, 14, 9, 16, 12, 8, 13, 10, 15, 9, 11, 7, 12] } = {}) {
  const pl = 22, pt = 14, pb = 18, w = W - pl, h = H - pt - pb, bw = w / counts.length
  const days = ['T', 'F', 'S', 'S', 'M', 'T', 'W', 'T', 'F', 'S', 'S', 'M', 'T', 'W']
  const Y = v => pt + (1 - v / 30) * h
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Reviews due over the next 14 days, between 7 and 18 a day">`
  for (const v of [0, 15, 30]) s += `<line class="gr" x1="${pl}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax-tick" x="${pl - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v}</text>`
  counts.forEach((c, i) => {
    const x = pl + i * bw + 3
    s += `<rect class="${i === 0 ? 'bar0' : 'bar'}" x="${x.toFixed(1)}" y="${Y(c).toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${(Y(0) - Y(c)).toFixed(1)}"/>`
    s += `<text class="ax-tick${i === 0 ? ' strong-t' : ''}" x="${(x + (bw - 6) / 2).toFixed(1)}" y="${(Y(c) - 4).toFixed(1)}" text-anchor="middle">${c}</text>`
    s += `<text class="ax-tick" x="${(x + (bw - 6) / 2).toFixed(1)}" y="${H - 3}" text-anchor="middle">${days[i]}</text>`
  })
  return s + '</svg>'
}
const chartCss = `
.chart { width: 100%; height: auto; overflow: visible; }
.chart .gr { stroke: var(--plot-grid); }
.chart .tgt { stroke: var(--ink-3); stroke-dasharray: 3 3; }
.chart .pl { fill: none; stroke: var(--sig-prob); stroke-width: 1.75; stroke-linejoin: round; }
.chart .pl2 { fill: none; stroke: var(--sig-prob); stroke-width: 1.5; stroke-dasharray: 5 4; }
.chart .pd { fill: var(--sig-prob); }
.chart .bar { fill: var(--ink-3); } .chart .bar0 { fill: var(--ink-1); }
.chart .strong-t { fill: var(--ink-1); }
.chart .band { fill: color-mix(in oklab, var(--sig-prob) 12%, transparent); }
.card-p { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-2); }
.card-p .hd { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 12px 16px 0; }
.card-p .hd .label { white-space: nowrap; }
.card-p .hd .id { text-align: right; }
.card-p .bd { padding: 10px 16px 16px; }
`

// ---------------------------------------------------------------------------
export function todayPage() {
  const css = `${chartCss}
.today { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 40px; }
.th { display: flex; align-items: flex-end; gap: 36px; margin-bottom: 28px; }
.th .sum { display: flex; gap: 28px; margin-left: auto; }
.plan { position: relative; align-self: start; }
.left { display: grid; gap: 28px; align-content: start; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding-left: 52px; }
.plan::before { content: ""; position: absolute; left: 15px; top: 20px; bottom: 30px; width: 1px; background: var(--line-2); }
.step { position: relative; display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 20px; margin-bottom: 18px; }
.step .no { width: 31px; height: 31px; display: grid; place-items: center; border: 1.5px solid var(--ink-1); background: var(--bg); border-radius: 2px; font: 500 12px/1 var(--font-mono); color: var(--ink-1); z-index: 1; }
.step.now .no { background: var(--ink-1); color: var(--ink-inverse); }
.step.later .no { border-color: var(--line-control); color: var(--ink-3); }
.sp { background: var(--surface); border: 1px solid var(--line-2); border-radius: var(--r-2); }
.step.now .sp { border-color: var(--ink-1); }
.sp-h { display: flex; align-items: center; gap: 14px; padding: 14px 18px; }
.sp-h .t { font: 600 18px/24px var(--font-ui); color: var(--ink-1); }
.sp-h .act { margin-left: auto; display: flex; align-items: center; gap: 10px; }
.sp-b { padding: 0 18px 16px; display: grid; gap: 12px; }
.mix { display: flex; gap: 3px; flex-wrap: wrap; }
.mix i { height: 20px; padding: 0 5px; border-radius: 2px; border: 1px solid var(--line-control); display: grid; place-items: center; font: 400 10.5px/1 var(--font-mono); font-stretch: 87.5%; font-style: normal; color: var(--ink-2); }
.mix i.w { background: var(--ink-1); border-color: var(--ink-1); color: var(--ink-inverse); }
.mixleg { display: flex; flex-wrap: wrap; gap: 6px 16px; font: 400 11.5px/16px var(--font-mono); font-stretch: 87.5%; color: var(--ink-3); }
.mixleg b { color: var(--ink-1); font-weight: 500; }
.waiting { border-top: 1px dashed var(--line-2); padding-top: 12px; }
.waiting .probe-q { font-size: 17px; line-height: 26px; margin: 6px 0 0; }
.endnode { display: grid; grid-template-columns: 32px 1fr; gap: 20px; align-items: center; color: var(--ink-3); font-size: 14px; }
.endnode i { width: 31px; height: 31px; border: 1.5px dashed var(--line-control); border-radius: 2px; display: block; background: var(--bg); z-index: 1; position: relative; }
.side { display: grid; gap: 16px; align-content: start; }
.weak li { display: grid; grid-template-columns: 1fr 64px 40px; gap: 10px; align-items: center; padding: 8px 0; border-top: 1px solid var(--line); font-size: 13px; }
.weak li .id { color: var(--ink-1); }
.pbar { height: 4px; background: var(--surface-3); position: relative; } .pbar i { position: absolute; inset: 0 auto 0 0; background: var(--sig-prob); }
.pbar .t90 { position: absolute; left: 90%; top: -3px; bottom: -3px; width: 1px; background: var(--ink-2); }
.wherebar { display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px; margin: 10px 0 8px; }
.wherebar div { height: 26px; border: 1px solid var(--line-2); border-radius: 2px; position: relative; overflow: hidden; display: grid; place-items: center; font: 500 10px/1 var(--font-mono); color: var(--ink-3); }
.wherebar div i { position: absolute; inset: auto 0 0 0; background: var(--ink-3); opacity: .55; }
.wherebar div.cur { border-color: var(--ink-1); color: var(--ink-1); }
.wherebar div span { position: relative; }
.ledger-mini { display: grid; grid-template-columns: repeat(12, 1fr); gap: 3px; margin: 10px 0 8px; }
.ledger-mini i { height: 14px; border-radius: 1px; border: 1px solid var(--ink-2); }
.ledger-mini i.ok { background: var(--ink-1); border-color: var(--ink-1); }
.ledger-mini i.br { background: linear-gradient(135deg, var(--ink-1) 50%, transparent 50%); }
.ledger-mini i.sh { background: repeating-linear-gradient(135deg, var(--ink-2) 0 1.2px, transparent 1.2px 3px); }
@media (max-width: 640px) {
  .today { grid-template-columns: 1fr; gap: 24px; } .pair { grid-template-columns: 1fr; padding-left: 0; } .th { flex-direction: column; align-items: flex-start; gap: 16px; } .th .sum { margin-left: 0; gap: 20px; }
  .sp-h { flex-wrap: wrap; } .sp-h .act { margin-left: 0; width: 100%; } .sp-h .act .btn { flex: 1; } .step { gap: 12px; } .mix i { width: 14px; height: 14px; font-size: 0; }
}`
  const mix = ['math', 'ml', 'code', 'math', 'start', 'ml', 'math', 'code', 'ml', 'math', 'math', 'code', 'ml', 'math', 'math', 'ml', 'math', 'math']
  const why = new Set([2, 6, 11, 15])
  const body = `<main class="page" style="padding-top:36px">
  <div class="th">
    <div><span class="label">Thursday 17 December</span><h1 class="h1" style="margin-top:4px">Today</h1></div>
    <div class="sum">
      <div class="ro"><span class="label">Session</span><span class="ro-v">≈ 41<span class="ro-u">min</span></span></div>
      <div class="ro"><span class="label">Reviews</span><span class="ro-v">18</span></div>
      <div class="ro"><span class="label">Lesson</span><span class="ro-v">13<span class="ro-u">min left</span></span></div>
      <div class="ro"><span class="label">Practice</span><span class="ro-v">6<span class="ro-u">items</span></span></div>
    </div>
  </div>
  <div class="today">
    <div class="left"><div class="plan">
      <div class="step now"><span class="no">1</span><div class="sp">
        <div class="sp-h"><span class="t">Review</span><span class="id">18 cards · ≈ 9 min · 6 tracks interleaved</span><div class="act"><a class="btn btn-primary" href="review.html">Start review (18 cards) ${kbd('R')}</a></div></div>
        <div class="sp-b">
          <div class="mix" aria-label="Order of the 18 cards">${mix.map((t, i) => `<i class="${why.has(i) ? 'w' : ''}">${t}</i>`).join('')}</div>
          <div class="mixleg"><span><b>8</b> math</span><span><b>5</b> ml</span><span><b>3</b> code</span><span><b>1</b> start</span><span><b>4</b> filled: why · what would happen if</span><span>oldest due: math.kl, 2 days</span></div>
        </div></div></div>
      <div class="step"><span class="no">2</span><div class="sp">
        <div class="sp-h"><span class="t">Continue lesson</span><span class="id">ml.gradient-descent · Q4 of 5 · 13 min left</span><div class="act"><a class="btn btn-secondary" href="lesson.html">Continue at Q4 ${kbd('L')}</a></div></div>
        <div class="sp-b"><div class="waiting"><span class="label">Waiting for your answer</span><p class="probe-q">Raise ${m('\\eta')} slowly from 0. On ${m('L=\\theta_1^2+10\\,\\theta_2^2')}, which factor reaches ${m('-1')} first, ${m('1-2\\eta')} or ${m('1-20\\eta')}, and at what ${m('\\eta')}?</p></div></div>
      </div></div>
      <div class="step later"><span class="no">3</span><div class="sp">
        <div class="sp-h"><span class="t">Practice</span><span class="id">6 items at the end of the lesson · ≈ 8 min · then 4 cards enter review</span></div>
      </div></div>
      <div class="endnode"><i></i><span>Then you are done for today. Tomorrow: 11 reviews, about 6 minutes.</span></div>
    </div>
    <div class="pair">
      <section class="card-p"><div class="hd"><span class="label">Recall, 30 days</span><span class="ro-v sm c-prob">0.914</span></div><div class="bd">${sparkRecall()}<div class="xs muted" style="margin-top:6px">412 reviews against a target of 0.90 (dashed). Above it, cards are spaced further apart.</div></div></section>
      <section class="card-p"><div class="hd"><span class="label">Due, next 14 days</span><span class="id">new cards ≤ 12 a day</span></div><div class="bd">${workload()}</div></section>
    </div></div>
    <aside class="side">
      <section class="card-p"><div class="hd"><span class="label">Where you are</span><span class="id">phase 2 of 10</span></div><div class="bd">
        <div class="wherebar">${phases.map(ph => { const ls = tracks.filter(t => t.phase === ph.n).flatMap(t => t.lessons); const f = ls.filter(l => ['m', 'l', 'x'].includes(l.s)).length / ls.length; return `<div class="${ph.n === 2 ? 'cur' : ''}"><i style="height:${(f * 100).toFixed(0)}%"></i><span>${ph.n}</span></div>` }).join('')}</div>
        <div class="sm"><b class="strong">ml</b> · Learning from data, lesson 2 of 10. Spine: <span class="mono strong">23 / 97</span> lessons, about <span class="mono strong">46 / 190</span> hours.</div>
      </div></section>
      <section class="card-p"><div class="hd"><span class="label">Your answers this week</span><span class="id">12 questions</span></div><div class="bd">
        <div class="ledger-mini">${['ok', 'ok', 'br', 'ok', 'ok', 'sh', 'ok', 'br', 'ok', 'ok', 'ok', ''].map(c => `<i class="${c}"></i>`).join('')}</div>
        <div class="sm">8 first try, 2 after a follow-up, 1 shown, 1 open. Largest miss: Q3 in <span class="id">ml.gradient-descent</span>, the sign of <span class="sym">θ</span>₂.</div></div></section>
      <section class="card-p"><div class="hd"><span class="label">Weak spots</span><a class="btn btn-ghost btn-sm" href="progress.html">Drill 6 items</a></div><div class="bd" style="padding-top:4px">
        <ol class="weak">
          <li><span><span class="id">math.kl</span><br><span class="xs muted">KL as extra bits</span></span><span class="pbar"><i style="width:71%"></i><span class="t90"></span></span><span class="mono xs strong">0.71</span></li>
          <li><span><span class="id">math.bayes</span><br><span class="xs muted">posterior from likelihood</span></span><span class="pbar"><i style="width:78%"></i><span class="t90"></span></span><span class="mono xs strong">0.78</span></li>
          <li><span><span class="id">code.broadcasting</span><br><span class="xs muted">shape rules</span></span><span class="pbar"><i style="width:83%"></i><span class="t90"></span></span><span class="mono xs strong">0.83</span></li>
        </ol></div></section>
    </aside>
  </div>
</main>`
  return page('Today · Derive', 'today', body, { extraHead: `<style>${css}</style>` })
}

// ---------------------------------------------------------------------------
export function trackPage() {
  const t = tracks.find(t => t.id === 'ml')
  const extra = { 'ml.linear-regression': [4, 'regression-fit'], 'ml.gradient-descent': [5, 'gradient-descent-3d'], 'ml.sgd': [5, 'sgd-noise'], 'ml.logistic-regression': [6, 'decision-boundary'], 'ml.regularization': [4, '—'], 'ml.generalization': [5, 'validation-curve'], 'ml.evaluation': [5, 'threshold-roc'], 'ml.trees': [4, 'tree-split'], 'ml.pca': [5, 'pca-3d'], 'ml.clustering': [3, '—'] }
  const css = `
.trk { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 48px; }
.trk-h { padding-bottom: 22px; margin-bottom: 8px; border-bottom: 1px solid var(--line); }
.trk-h .sum { display: flex; gap: 28px; margin-top: 18px; flex-wrap: wrap; }
.ls { position: relative; }
.ls::before { content: ""; position: absolute; left: 62.5px; top: 24px; bottom: 24px; width: 1px; background: var(--line-2); }
.lr { position: relative; display: grid; grid-template-columns: 30px 30px minmax(0, 1fr) 40px 150px 56px 120px; gap: 0 14px; align-items: center; padding: 13px 10px; border-bottom: 1px solid var(--line); font-size: 14px; }
.lr .n { font: 400 11px/1 var(--font-mono); color: var(--ink-3); text-align: right; }
.lr .st { z-index: 1; width: 12px; height: 12px; margin-left: 3px; background-color: var(--bg); }
.lr .st-mastered, .lr .st-learned { background-color: var(--ink-3); }
.lr .tt { color: var(--ink-1); font-weight: 500; }
.lr .tt .id { display: block; margin-top: 2px; font-weight: 400; }
.lr .c { font: 400 12px/1 var(--font-mono); font-stretch: 87.5%; color: var(--ink-3); white-space: nowrap; }
.lr .q1 { display: block; margin-top: 7px; font: 400 15px/22px var(--font-text); color: var(--ink-2); max-width: 36em; }
.lr .q1 .qn { font: 500 10px/1 var(--font-mono); color: var(--ink-3); margin-right: 8px; letter-spacing: .04em; }
.lr { align-items: start; } .lr > .n, .lr > .c, .lr > .go { margin-top: 4px; }
.lr .st { margin-top: 6px; }
.eltag { margin-left: 8px; font: 400 10px/1 var(--font-mono); color: var(--ink-3); border: 1px dashed var(--line-control); padding: 2px 4px; border-radius: 2px; vertical-align: 2px; }
.lr.cur { background: var(--surface); box-shadow: inset 2px 0 0 var(--ink-1); }
.lr.el .tt { color: var(--ink-2); font-weight: 400; }
.lr .go { justify-self: end; }
.lr-h { padding: 8px 10px; border-bottom: 1px solid var(--line-2); }
.lr-h span { font: 500 10.5px/1 var(--font-mono); color: var(--ink-3); letter-spacing: .06em; text-transform: uppercase; }
.boss { display: grid; grid-template-columns: 30px 30px minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 18px 10px; border-bottom: 1px solid var(--line-2); }
.boss .dm { width: 14px; height: 14px; border: 1.5px solid var(--ink-1); transform: rotate(45deg); margin-left: 2px; z-index: 1; background: var(--bg); }
.mixbar { display: flex; height: 8px; gap: 2px; margin-top: 8px; max-width: 420px; }
.mixbar i { background: var(--ink-1); } .mixbar i.b { background: var(--ink-3); } .mixbar i.c { background: var(--ink-4); }
.capst { margin-top: 36px; }
.rub { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
.rub th { text-align: left; font: 500 10.5px/14px var(--font-mono); color: var(--ink-3); letter-spacing: .06em; text-transform: uppercase; padding: 8px 10px; border-bottom: 1px solid var(--line-2); }
.rub td { padding: 10px; border-bottom: 1px solid var(--line); vertical-align: top; color: var(--ink-2); line-height: 19px; }
.rub td:first-child { color: var(--ink-1); font-weight: 500; width: 22%; }
.rub td.w { font: 400 12px/19px var(--font-mono); color: var(--ink-3); width: 56px; }
.aside { display: grid; gap: 16px; align-content: start; }
.aside p { font: 400 14.5px/22px var(--font-text); color: var(--ink-2); }
.aside ul.dash li { position: relative; padding-left: 16px; font: 400 14px/21px var(--font-text); color: var(--ink-2); margin-bottom: 8px; }
.aside ul.dash li::before { content: "–"; position: absolute; left: 0; color: var(--ink-4); }
@media (max-width: 1023px) { .trk { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) {
  .lr, .boss { grid-template-columns: 24px 20px minmax(0, 1fr); gap: 4px 10px; }
  .lr > .c, .lr-h { display: none; } .lr .go { grid-column: 3; justify-self: start; margin-top: 6px; }
  .boss > a { grid-column: 3; justify-self: start; }
  .ls::before { left: 53px; }
  .rub { display: block; overflow-x: auto; }
}
`
  const q1 = {
    'ml.linear-regression': 'Points (0, 1), (1, 2) and (2, 2) are not on one line. Draw the line you would call closest. What is its slope?',
    'ml.gradient-descent': 'You stand at θ = 3 on L = θ², where the slope is 6, and step against it with η = 0.5. Where do you land?',
    'ml.sgd': 'You estimate the mean height of 60,000 people from 32 of them. Is the estimate right on average? Is it right every time?',
    'ml.logistic-regression': 'A spam filter says 0.9 for an email that is not spam. How much worse is that than saying 0.6?',
    'ml.regularization': 'Two models fit the training set equally well. One has weights near 0.5, the other near 400. Which do you trust on new data?',
    'ml.generalization': 'A model scores 99% on the data you tuned it on. What does that tell you about its score next month?',
    'ml.evaluation': '1 transaction in 1,000 is fraud. A model that always answers “not fraud” has what accuracy?',
    'ml.trees': 'You may ask one yes-or-no question about a house before guessing its price. Which question do you ask?',
    'ml.pca': 'A cloud of 2D points lies along a diagonal. If you could keep one number per point, which number would you keep?',
    'ml.clustering': 'Place two centres for the points 1, 2, 3, 10, 11, 12. Where do they go?',
  }
  const rows = t.lessons.map((l, i) => {
    const [q, lab] = extra[l.id]
    const st = { m: 'st-mastered', l: 'st-learned', p: 'st-prog' }[l.s] ?? ''
    const state = l.s === 'l' ? '<span class="c">learned 14 Dec</span>' : l.s === 'p' ? '<a class="btn btn-primary btn-sm" href="lesson.html">Continue at Q4</a>' : '<span class="c">—</span>'
    return `<div class="lr${l.here ? ' cur' : ''}${l.e ? ' el' : ''}"><span class="n">${String(i + 1).padStart(2, '0')}</span><i class="st ${st}${l.e ? ' st-elective' : ''}"></i><span class="tt">${l.title}${l.e ? '<span class="eltag">elective</span>' : ''}<span class="id">${l.id}</span><span class="q1"><span class="qn">OPENS WITH</span>${q1[l.id].replace(/θ/g, '<span class="sym">θ</span>').replace(/η/g, '<span class="sym">η</span>')}</span></span><span class="c">${q}</span><span class="c">${lab}</span><span class="c">${l.min} min</span><span class="go">${state}</span></div>`
  }).join('')
  const body = `<main class="page" style="padding-top:36px">
  <div class="trk-h">
    <div class="id"><a href="map.html" style="color:inherit">Map</a> / phase 2 · Machine learning</div>
    <h1 class="h1" style="margin-top:8px">Learning from data <span class="id" style="font-size:16px;margin-left:8px">ml</span></h1>
    <div class="sum">
      <div class="ro"><span class="label">Lessons</span><span class="ro-v">10<span class="ro-u">9 spine · 1 elective</span></span></div>
      <div class="ro"><span class="label">Core</span><span class="ro-v">3.8<span class="ro-u">h</span></span></div>
      <div class="ro"><span class="label">With practice</span><span class="ro-v">≈ 9<span class="ro-u">h</span></span></div>
      <div class="ro"><span class="label">Questions</span><span class="ro-v">46</span></div>
      <div class="ro"><span class="label">Labs</span><span class="ro-v">8</span></div>
      <div class="ro"><span class="label">Done</span><span class="ro-v">1<span class="ro-u">/ 10</span></span></div>
    </div>
  </div>
  <div class="trk">
    <div>
      <div class="lr lr-h"><span></span><span></span><span>Lesson · the question it opens with</span><span>Qs</span><span>Lab</span><span>Core</span><span></span></div>
      <div class="ls">${rows}
        <div class="boss"><span class="n mono xs muted" style="text-align:right">B</span><i class="dm"></i>
          <div><div class="tt strong" style="font-weight:600">Boss exam · ml</div><div class="id">24 items · 45 min · opens after the 9 spine lessons · pass mark 75%</div>
            <div class="mixbar" aria-label="18 ml items, 4 math, 2 code"><i style="flex:18"></i><i class="b" style="flex:4"></i><i class="c" style="flex:2"></i></div>
            <div class="xs muted" style="margin-top:6px">18 from ml · 4 from math · 2 from code. Earlier tracks come back so nothing decays unseen.</div></div>
          <a class="btn btn-secondary btn-sm" href="exam.html" aria-disabled="true">Opens after lesson 9</a></div>
      </div>
      <section class="capst">
        <span class="label">Capstone 2 · phase 2 · ≈ 12 h</span>
        <h2 class="h2" style="margin:6px 0 8px">A classifier you can defend</h2>
        <p style="font: 400 16px/26px var(--font-text);color:var(--ink-2);max-width:46em">Pick a public tabular dataset with a real decision behind it. Train logistic regression from scratch with your own gradient descent, compare it with gradient-boosted trees, and write one page on which metric you chose and what threshold you would ship. A reviewer applies this rubric:</p>
        <table class="rub">
          <thead><tr><th>Criterion</th><th>0 · missing</th><th>2 · adequate</th><th>3 · strong</th><th>Weight</th></tr></thead>
          <tbody>
            <tr><td>From-scratch training</td><td>Library fit only</td><td>Own GD loop; converges</td><td>Own GD with a learning-rate range test and a stability check</td><td class="w">25%</td></tr>
            <tr><td>Validation</td><td>Test set used for tuning</td><td>Train / validation / test split</td><td>Split that matches deployment (time or group); leakage audit written up</td><td class="w">25%</td></tr>
            <tr><td>Metric and threshold</td><td>Accuracy only</td><td>Metric matches the cost of errors</td><td>Threshold chosen from a stated cost; calibration plot</td><td class="w">30%</td></tr>
            <tr><td>Baseline and comparison</td><td>No baseline</td><td>Majority-class baseline</td><td>Baseline, logistic and boosted trees with error bars</td><td class="w">20%</td></tr>
          </tbody></table>
      </section>
    </div>
    <aside class="aside">
      <section class="card-p"><div class="hd"><span class="label">Needs</span></div><div class="bd">
        <ul class="rel" style="display:grid;gap:6px">${['math', 'code'].map(id => `<li style="display:flex;gap:8px;align-items:center;font-size:13px"><i class="st st-mastered"></i><span class="id" style="color:var(--ink-1)">${id}</span><span class="muted" style="margin-left:auto">${id === 'code' ? 'proved by placement' : '14 of 14'}</span></li>`).join('')}</ul></div></section>
      <section class="card-p"><div class="hd"><span class="label">After this track you can</span></div><div class="bd"><ul class="dash">
        <li>Fit linear and logistic regression from scratch with gradient descent.</li>
        <li>Pick a metric for a problem and defend it.</li>
        <li>Spot leakage and overfitting from a validation curve.</li></ul></div></section>
      <section class="card-p"><div class="hd"><span class="label">Left out, on purpose</span></div><div class="bd"><ul class="dash">
        <li><b class="strong">SVMs and kernels.</b> Rarely the right tool now; the margin idea returns in <span class="id">ml.logistic-regression</span>.</li>
        <li><b class="strong">Naive Bayes.</b> Covered as an exercise in <span class="id">math.bayes</span>.</li>
        <li><b class="strong">AutoML tools.</b> They hide the decisions this track exists to teach.</li></ul></div></section>
    </aside>
  </div>
</main>`
  return page('ml · Learning from data · Derive', 'map', body, { extraHead: `<style>${chartCss}${css}</style>` })
}

// ---------------------------------------------------------------------------
export function reviewPage() {
  const css = `
.rv { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 40px; max-width: 1180px; margin: 0 auto; }
.rv-top { display: flex; align-items: center; gap: 24px; margin-bottom: 18px; }
.rv-top .sum { margin-left: auto; display: flex; gap: 24px; }
.qbar { display: grid; grid-template-columns: repeat(18, 1fr); gap: 3px; margin-bottom: 28px; }
.qbar i { height: 6px; background: var(--surface-3); }
.qbar i.ok { background: var(--ink-1); } .qbar i.ag { background: var(--sig-wrong); } .qbar i.cur { background: var(--ink-1); outline: 2px solid var(--ink-1); outline-offset: 2px; }
.card { border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--surface); }
.card-h { display: flex; align-items: center; gap: 10px; padding: 12px 20px; border-bottom: 1px solid var(--line); }
.card-h .right { margin-left: auto; display: flex; gap: 10px; align-items: center; }
.card-q { padding: 24px 28px 8px; font: 500 22px/33px var(--font-text); color: var(--ink-1); max-width: 40em; }
.card-a { padding: 8px 28px 22px; }
.yours { display: grid; gap: 6px; margin: 10px 0 18px; }
.yours .box { border: 1px solid var(--line-2); border-radius: var(--r-2); padding: 10px 14px; background: var(--bg-sunken); font: 400 16px/25px var(--font-text); color: var(--ink-2); }
.ans { border-top: 1px dashed var(--line-2); padding-top: 18px; }
.ans p { font: 400 17px/28px var(--font-text); color: var(--ink-2); margin-top: 6px; max-width: 40em; }
.ans p b { color: var(--ink-1); font-weight: 600; }
.grades { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 16px 20px 20px; border-top: 1px solid var(--line); }
.grade { display: grid; gap: 6px; justify-items: start; padding: 12px 14px; border: 1px solid var(--line-control); border-radius: var(--r-2); background: var(--surface); text-align: left; }
.grade .gt { display: flex; gap: 8px; align-items: center; font: 600 15px/1 var(--font-ui); color: var(--ink-1); }
.grade .iv { font: 500 13px/1 var(--font-mono); font-stretch: 87.5%; color: var(--ink-2); }
.grade .gd { font: 400 12px/16px var(--font-ui); color: var(--ink-3); }
.grade.focus { border-color: var(--ink-1); box-shadow: inset 0 0 0 1px var(--ink-1); }
.grade.again .gt { color: var(--sig-wrong); }
.hist li { display: grid; grid-template-columns: 22px 1fr auto; gap: 10px; padding: 9px 0; border-top: 1px solid var(--line); font-size: 13px; align-items: start; }
.hist li .n { font: 400 11px/18px var(--font-mono); color: var(--ink-3); }
.hist li .ri { width: 11px; height: 11px; vertical-align: -1px; }
.hist li .r { white-space: nowrap; font: 500 11px/18px var(--font-mono); letter-spacing: .04em; text-transform: uppercase; }
.hist li .k { display: block; font: 400 11px/16px var(--font-mono); font-stretch: 87.5%; color: var(--ink-3); margin-top: 1px; }
.ifagain { display: grid; grid-template-columns: 180px 1fr; gap: 16px; margin: 0 20px; padding: 14px 0; border-top: 1px solid var(--line); font: 400 14px/21px var(--font-ui); color: var(--ink-2); }
.ifagain .label { padding-top: 3px; }
.nextc { border: 1px dashed var(--line-2); border-radius: var(--r-2); padding: 10px 12px; font-size: 13px; color: var(--ink-3); }
.rv-side { display: grid; gap: 16px; align-content: start; }
@media (max-width: 640px) { .card-h { flex-wrap: wrap; } .card-h .right { display: none; } .hist li .r { white-space: nowrap; } .ifagain { grid-template-columns: 1fr; gap: 4px; margin: 0 14px; } .rv { grid-template-columns: 1fr; } .rv-top .sum { display: none; } .card-q { padding: 18px 16px 6px; font-size: 19px; line-height: 29px; } .card-a { padding: 6px 16px 18px; } .grades { grid-template-columns: repeat(2, 1fr); padding: 12px; } .card-h { padding: 10px 14px; } .qbar { margin-bottom: 18px; } }
`
  const qb = Array.from({ length: 18 }, (_, i) => i < 6 ? (i === 3 ? 'ag' : 'ok') : i === 6 ? 'cur' : '')
  const body = `<main class="page" style="padding-top:28px">
  <div class="rv">
    <div>
      <div class="rv-top"><span class="label" style="color:var(--ink-1)">Review</span><span class="id">card 7 of 18 · interleaved</span>
        <div class="sum"><div class="ro"><span class="label">Recalled</span><span class="ro-v sm">5<span class="ro-u">/ 6</span></span></div><div class="ro"><span class="label">Elapsed</span><span class="ro-v sm">3:41</span></div><div class="ro"><span class="label">Left</span><span class="ro-v sm">≈ 5<span class="ro-u">min</span></span></div></div></div>
      <div class="qbar" aria-label="Queue: 5 recalled, 1 again, card 7 current, 11 to go">${qb.map(c => `<i class="${c}"></i>`).join('')}</div>
      <article class="card">
        <div class="card-h"><span class="chip">ml.gradient-descent</span><span class="label" style="color:var(--ink-1)">What would happen if</span><span class="right"><span class="id">free recall · self-graded · seen twice</span></span></div>
        <p class="card-q">A run is stable with ${m('\\eta\\lambda_{\\max} = 1.2')}. A colleague doubles the learning rate. What happens along the steepest direction, and why?</p>
        <div class="card-a">
          <div class="yours"><span class="label">What you wrote before revealing</span><div class="box">it starts to oscillate and blows up because the step is too big for the curvature</div></div>
          <div class="ans"><span class="label">Answer</span>
            <p>${m('\\eta\\lambda_{\\max}')} becomes 2.4, past the limit of 2. Each step multiplies the error along that direction by ${m('1 - 2.4 = -1.4')}: it flips sign and grows 1.4× per step, so the loss diverges within tens of steps. <b>Why:</b> stability needs ${m('|1-\\eta\\lambda_i| < 1')} for every eigenvalue, and the largest one fails first.</p>
            <div class="id" style="margin-top:12px">from ml.gradient-descent · eq. (3) · <a href="lesson.html">open lesson</a></div>
          </div>
        </div>
        <div class="ifagain"><span class="label">If you grade Again</span><span>The card does not simply repeat. Its follow-up comes first, in 10 minutes: “With ${m('\\eta\\lambda_{\\max} = 2.4')}, what is ${m('1-\\eta\\lambda_{\\max}')}? Start an error at 1 and write the next three values.”</span></div>
        <div class="grades" role="group" aria-label="How well did you recall it?">
          <button class="grade again"><span class="gt">${kbd('1')} Again</span><span class="iv">&lt; 10 min</span><span class="gd">Missed the mechanism</span></button>
          <button class="grade"><span class="gt">${kbd('2')} Hard</span><span class="iv">2 d</span><span class="gd">Got it with effort</span></button>
          <button class="grade focus"><span class="gt">${kbd('3')} Good</span><span class="iv">6 d</span><span class="gd">Right, missed the 1.4</span></button>
          <button class="grade"><span class="gt">${kbd('4')} Easy</span><span class="iv">15 d</span><span class="gd">Instant and complete</span></button>
        </div>
      </article>
      <p class="xs muted" style="margin-top:12px">${kbd('Space')} reveal · ${kbd('1')}–${kbd('4')} grade · ${kbd('E')} edit card · ${kbd('Z')} undo last grade. Intervals come from FSRS at target recall 0.90.</p>
    </div>
    <aside class="rv-side">
      <section class="card-p"><div class="hd"><span class="label">This session</span><span class="id">6 done</span></div><div class="bd" style="padding-top:4px">
        <ol class="hist">
          <li><span class="n">6</span><span>Shape of (3,1) + (1,4)<span class="k">code.broadcasting · numeric</span></span><span class="r c-correct">${icon('check', 'icon ri')} (3, 4)</span></li>
          <li><span class="n">5</span><span>Why does KL use the log of a ratio?<span class="k">math.kl · why</span></span><span class="r">good</span></li>
          <li><span class="n">4</span><span>Posterior after two positive tests<span class="k">math.bayes · numeric · answer 0.68</span></span><span class="r c-wrong">${icon('cross', 'icon ri')} 0.50</span></li>
          <li><span class="n">3</span><span>Weights of a 7B model in bf16<span class="k">math.vectors · numeric</span></span><span class="r c-correct">${icon('check', 'icon ri')} 14 GB</span></li>
          <li><span class="n">2</span><span>What if every logit doubles?<span class="k">math.entropy · what if</span></span><span class="r">easy</span></li>
          <li><span class="n">1</span><span>Write the update rule of gradient descent<span class="k">ml.gradient-descent · recall</span></span><span class="r">good</span></li>
        </ol></div></section>
      <div class="nextc"><span class="label">Next</span><div style="margin-top:4px;color:var(--ink-2)">math.mle · derive · “Show that minimising cross-entropy is maximising likelihood.”</div></div>
      <div class="nextc">The session ends when the queue is empty. There are no extra cards after card 18.</div>
    </aside>
  </div>
</main>`
  return page('Review · Derive', 'review', body, { extraHead: `<style>${chartCss}${css}</style>`, status: statusbar([`<span>review <b>7 / 18</b></span>`]) })
}

// ---------------------------------------------------------------------------
export function examPage() {
  const css = `${chartCss}
.ex-state { display: flex; align-items: center; gap: 12px; margin: 0 0 14px; }
.ex-state .rule { flex: 1; height: 1px; background: var(--line); }
.ex { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 40px; }
.ex-top { display: flex; align-items: center; gap: 24px; padding: 14px 18px; border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--surface); margin-bottom: 18px; }
.timer { display: flex; align-items: baseline; gap: 8px; }
.timer .ro-v { font-size: 30px; line-height: 32px; }
.tbar { flex: 1; height: 4px; background: var(--surface-3); position: relative; } .tbar i { position: absolute; inset: 0 auto 0 0; background: var(--ink-1); }
.exq { border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--surface); padding: 22px 26px 24px; }
.exq .q { font: 500 21px/32px var(--font-text); color: var(--ink-1); margin: 10px 0 16px; max-width: 38em; }
.exq .ctl { display: flex; gap: 8px; margin-top: 22px; }
.nav-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
.nav-grid i { height: 34px; display: grid; place-items: center; border: 1px solid var(--line-control); border-radius: 2px; font: 500 11px/1 var(--font-mono); font-style: normal; color: var(--ink-2); position: relative; }
.nav-grid i.a { background: var(--ink-3); border-color: var(--ink-3); color: var(--ink-inverse); }
.nav-grid i.cur { border: 2px solid var(--ink-1); color: var(--ink-1); }
.nav-grid i.f::after { content: ""; position: absolute; top: 2px; right: 2px; border: 4px solid var(--ink-1); border-left-color: transparent; border-bottom-color: transparent; }
.res-h { display: grid; grid-template-columns: auto 1fr; gap: 40px; align-items: center; padding: 22px 24px; border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--surface); }
.score { font: 500 64px/64px var(--font-mono); font-stretch: 87.5%; letter-spacing: -0.03em; color: var(--ink-1); }
.score small { font-size: 22px; color: var(--ink-3); }
.pm { position: relative; height: 10px; background: var(--surface-3); margin: 12px 0 6px; }
.pm i { position: absolute; inset: 0 auto 0 0; background: var(--ink-1); }
.pm b { position: absolute; left: 75%; top: -6px; bottom: -6px; width: 1.5px; background: var(--sig-correct); }
.obj { width: 100%; border-collapse: collapse; margin-top: 18px; }
.obj th { text-align: left; font: 500 10.5px/14px var(--font-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); padding: 8px 10px; border-bottom: 1px solid var(--line-2); }
.obj td { padding: 11px 10px; border-bottom: 1px solid var(--line); font-size: 14px; vertical-align: middle; }
.obj td.o { color: var(--ink-1); }
.obj td .id { display: block; margin-top: 2px; }
.cells { display: flex; gap: 3px; }
.cells i { width: 14px; height: 14px; border-radius: 2px; display: grid; place-items: center; }
.cells i.y { background: var(--sig-correct); } .cells i.n { background: var(--sig-wrong); }
.obj td.r { text-align: right; font: 500 13px/1 var(--font-mono); color: var(--ink-1); }
.obj tr.weak td.o::before { content: "weak · "; color: var(--sig-wrong); font: 500 10.5px/1 var(--font-mono); text-transform: uppercase; letter-spacing: .05em; }
.after li { display: grid; grid-template-columns: 22px 1fr; gap: 8px; padding: 9px 0; border-top: 1px solid var(--line); font-size: 14px; color: var(--ink-2); line-height: 20px; }
.after li .n { font: 400 11px/20px var(--font-mono); color: var(--ink-3); }
@media (max-width: 1023px) { .ex { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) {
  .ex-top { flex-wrap: wrap; gap: 12px; } .tbar { order: 3; flex-basis: 100%; }
  .exq { padding: 16px; } .exq .ctl { flex-wrap: wrap; }
  .res-h { grid-template-columns: 1fr; gap: 12px; } .score { font-size: 48px; line-height: 48px; }
}
`
  const grid = Array.from({ length: 24 }, (_, i) => `<i class="${i < 8 ? 'a' : ''}${i === 8 ? ' cur' : ''}${[3, 6].includes(i) ? ' f' : ''}">${i + 1}</i>`).join('')
  const objRow = (o, id, res, weak) => `<tr class="${weak ? 'weak' : ''}"><td class="o">${o}<span class="id">${id}</span></td><td><span class="cells">${res.map(r => `<i class="${r ? 'y' : 'n'}"></i>`).join('')}</span></td><td class="r">${res.filter(Boolean).length}/${res.length}</td></tr>`
  const body = `<main class="page" style="padding-top:28px">
  <div class="ex-state"><span class="label" style="color:var(--ink-1)">State 1 of 2 · during the exam</span><span class="rule"></span></div>
  <div class="ex">
    <div>
      <div class="ex-top">
        <div><span class="label">Boss exam · ml</span><div class="h3">Learning from data</div></div>
        <div class="tbar" aria-hidden="true"><i style="width:30.6%"></i></div>
        <div class="timer"><span class="label">Left</span><span class="ro-v">31:12</span><span class="ro-u">of 45:00</span></div>
      </div>
      <article class="exq">
        <div style="display:flex;gap:10px;align-items:center"><span class="label" style="color:var(--ink-1)">Question 9 of 24 · numeric</span><span class="chip">from math.entropy</span></div>
        <p class="q">A logistic regression model gives ${m('p = 0.8')} to an example whose label is 1. What is its cross-entropy loss, in nats? Give three decimals.</p>
        <div class="probe-ans"><div class="field is-focus"><span class="pre">loss =</span><span class="in">0.22<span class="caret"></span></span><span class="unit">nats</span></div><span class="id">tolerance ±0.001 · no feedback until you submit</span></div>
        <div class="ctl"><button class="btn btn-secondary btn-sm">${kbd('←')} Previous</button><button class="btn btn-primary btn-sm">Next ${kbd('→')}</button><button class="btn btn-ghost btn-sm">${icon('flag')} Flag ${kbd('F')}</button><span style="margin-left:auto"></span><button class="btn btn-ghost btn-sm">Submit exam…</button></div>
      </article>
      <p class="xs muted" style="margin-top:10px">Tutor and Show me are off during exams. Closing the tab pauses the timer; your answers are saved locally after every keystroke.</p>
    </div>
    <aside>
      <section class="card-p"><div class="hd"><span class="label">Questions</span><span class="id">8 answered · 2 flagged</span></div><div class="bd"><div class="nav-grid">${grid}</div>
      <div class="xs muted" style="margin-top:10px">${kbd('G')} then a number jumps to a question.</div></div></section>
    </aside>
  </div>

  <div class="ex-state" style="margin-top:56px"><span class="label" style="color:var(--ink-1)">State 2 of 2 · result</span><span class="rule"></span></div>
  <div class="ex">
    <div>
      <div class="res-h">
        <div><span class="label">Score</span><div class="score">20<small> / 24</small></div></div>
        <div><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="h3">Passed. <span class="muted" style="font-weight:400">The track is complete.</span></span><span class="mono xs muted">83% · pass mark 75% · 38:20 used</span></div>
          <div class="pm"><i style="width:83.3%"></i><b></b></div>
          <div class="xs muted">Breakdown by objective below. Items from earlier tracks are marked by their lesson id.</div></div>
      </div>
      <table class="obj">
        <thead><tr><th>Objective</th><th>Items</th><th style="text-align:right">Score</th></tr></thead>
        <tbody>
          ${objRow('Fit linear regression from scratch with gradient descent', 'ml.linear-regression · ml.gradient-descent', [1, 1, 1, 1])}
          ${objRow('Compute the largest stable learning rate from curvature', 'ml.gradient-descent', [1, 1, 1])}
          ${objRow('Fit logistic regression and derive its gradient', 'ml.logistic-regression', [1, 1, 1])}
          ${objRow('Spot leakage and overfitting from a validation curve', 'ml.generalization', [1, 0, 0], true)}
          ${objRow('Pick a metric for a problem and defend it', 'ml.evaluation', [1, 1, 0])}
          ${objRow('Choose regularisation strength from a sweep', 'ml.regularization', [1, 1])}
          ${objRow('Cross-entropy from maximum likelihood', 'math.mle · math.entropy', [1, 1, 1, 1])}
          ${objRow('Vectorise without loops', 'code.numpy · code.broadcasting', [1, 0])}
        </tbody></table>
    </div>
    <aside>
      <section class="card-p"><div class="hd"><span class="label">What happens now</span></div><div class="bd" style="padding-top:4px"><ol class="after">
        <li><span class="n">1</span><span><span class="id" style="color:var(--ink-1)">ml</span> is marked complete on the map.</span></li>
        <li><span class="n">2</span><span>9 cards added for the 4 items you missed, first due tomorrow.</span></li>
        <li><span class="n">3</span><span>Re-read <span class="id">ml.generalization</span> Q3–Q4. The chain is replayed with your old answers hidden.</span></li>
        <li><span class="n">4</span><span>Capstone 2 is open: a classifier you can defend.</span></li>
      </ol></div></section>
      <div style="display:grid;gap:8px;margin-top:14px"><a class="btn btn-primary" href="track.html">Back to track ${kbd('↵')}</a><a class="btn btn-secondary" href="lesson.html">Replay ml.generalization Q3</a></div>
    </aside>
  </div>
</main>`
  return page('Boss exam · ml · Derive', 'map', body, { extraHead: `<style>${css}</style>`, status: statusbar([`<span>exam <b>ml</b> · saved locally</span>`]) })
}

// ---------------------------------------------------------------------------
export function progressPage() {
  const css = `${chartCss}
.pg-h { display: flex; align-items: flex-end; gap: 36px; margin-bottom: 26px; }
.pg-h .sum { margin-left: auto; display: flex; gap: 28px; }
.pg { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 20px; }
.grid-m { display: grid; gap: 5px; }
.gm { display: grid; grid-template-columns: 70px 1fr 48px; gap: 10px; align-items: center; }
.gm .id { color: var(--ink-1); }
.gm .cells { display: flex; gap: 3px; }
.gm .cells .st { width: 16px; height: 16px; }
.gm .f { font: 400 11px/1 var(--font-mono); color: var(--ink-3); text-align: right; }
.gm .ph { font: 500 10px/1 var(--font-mono); color: var(--ink-3); }
.fc { width: 100%; }
.tbl2 { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.tbl2 th { text-align: left; font: 500 10.5px/14px var(--font-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); padding: 6px 8px; border-bottom: 1px solid var(--line-2); }
.tbl2 td { padding: 10px 8px; border-bottom: 1px solid var(--line); vertical-align: middle; color: var(--ink-2); }
.tbl2 td .id { display: block; }
.tbl2 td.n { font: 500 12.5px/1 var(--font-mono); color: var(--ink-1); text-align: right; }
.pb2 { width: 90px; height: 6px; background: var(--surface-3); position: relative; display: inline-block; vertical-align: middle; }
.pb2 i { position: absolute; inset: 0 auto 0 0; background: var(--sig-prob); } .pb2 b { position: absolute; left: 90%; top: -3px; bottom: -3px; width: 1px; background: var(--ink-2); }
.chain-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 14px; }
.cal { display: grid; gap: 10px; }
.cal div { display: grid; grid-template-columns: 64px 1fr 96px; gap: 10px; align-items: center; font-size: 13px; }
.cal .b { height: 10px; background: var(--surface-3); position: relative; } .cal .b i { position: absolute; inset: 0 auto 0 0; background: var(--sig-prob); }
.cal .b b { position: absolute; left: 90%; top: -3px; bottom: -3px; width: 1px; background: var(--ink-2); }
.cal .v { font: 500 12px/1 var(--font-mono); color: var(--ink-1); text-align: right; }
.span2 { grid-column: 1 / -1; }
@media (max-width: 1023px) { .pg { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) {
  .pg-h { flex-direction: column; align-items: flex-start; gap: 16px; } .pg-h .sum { margin-left: 0; flex-wrap: wrap; gap: 14px 24px; }
  .gm { grid-template-columns: 56px 1fr 40px; } .gm .cells { flex-wrap: wrap; } .gm .cells .st { width: 12px; height: 12px; }
  .chain-stats { grid-template-columns: 1fr 1fr; } .cal div { grid-template-columns: 48px 1fr 84px; }
  .tbl2 th:nth-child(3), .tbl2 td:nth-child(3) { display: none; } .pb2 { width: 48px; } .tbl2 td { padding: 10px 4px; }
  .card-p .hd { flex-wrap: wrap; } .card-p .hd .id { text-align: left; }
}
`
  const stc = l => ({ m: 'st-mastered', l: 'st-learned', p: 'st-prog', x: 'st-proved' }[l.s] ?? '') + (l.e ? ' st-elective' : '') + (l.due ? ' st-due' : '')
  const mastery = tracks.map(t => `<div class="gm"><span class="id">${t.id}</span><span class="cells">${t.lessons.map(l => `<i class="st ${stc(l)}" title="${l.id}"></i>`).join('')}</span><span class="f">${t.lessons.filter(l => ['m', 'l', 'x'].includes(l.s)).length}/${t.lessons.length}</span></div>`).join('')
  // retention forecast
  const W = 640, H = 250, pl = 36, pr = 12, pt = 12, pb = 86, w = W - pl - pr, h = H - pt - pb
  const X = d => pl + (d / 30) * w, Y = v => pt + (1 - (v - 0.5) / 0.5) * h
  // FSRS forgetting curve R = (1 + F·t/S)^-0.5, F = 19/81, mean stability S ≈ 7 d
  const stop = Array.from({ length: 31 }, (_, d) => 0.915 * Math.pow(1 + (19 / 81) * d / 7, -0.5))
  const keep = Array.from({ length: 31 }, (_, d) => 0.915 + 0.02 * Math.sin(d / 2.3) * 0.6)
  let fc = `<svg class="chart fc" viewBox="0 0 ${W} ${H}" role="img" aria-label="Predicted recall over 30 days: about 0.91 if you keep reviewing, falling to about 0.65 if you stop today">`
  for (const v of [0.5, 0.6, 0.7, 0.8, 0.9, 1]) fc += `<line class="gr" x1="${pl}" x2="${pl + w}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax-tick" x="${pl - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v.toFixed(1)}</text>`
  fc += `<line class="tgt" x1="${pl}" x2="${pl + w}" y1="${Y(0.9)}" y2="${Y(0.9)}"/><text class="ax-tick" x="${X(13)}" y="${Y(0.9) + 13}">target 0.90</text>`
  fc += `<polyline class="pl" points="${keep.map((v, d) => `${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`
  fc += `<polyline class="pl2" points="${stop.map((v, d) => `${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`
  fc += `<text class="lbl-t" x="${X(30) - 4}" y="${Y(keep[30]) - 8}" text-anchor="end">keep reviewing · ${keep[30].toFixed(2)}</text>`
  fc += `<text class="lbl-t" x="${X(30) - 4}" y="${Y(stop[30]) + 16}" text-anchor="end">stop today · ${stop[30].toFixed(2)}</text>`
  const due = [18, 11, 14, 9, 16, 12, 8, 13, 10, 15, 9, 11, 7, 12, 10, 9, 13, 8, 11, 10, 7, 9, 12, 8, 10, 6, 9, 11, 8, 7, 9]
  const by = H - 22, bh = 40
  due.forEach((c, d) => { fc += `<rect class="${d === 0 ? 'bar0' : 'bar'}" x="${(X(d) - 6).toFixed(1)}" y="${(by - (c / 20) * bh).toFixed(1)}" width="12" height="${((c / 20) * bh).toFixed(1)}"/>` })
  fc += `<line class="gr" x1="${pl}" x2="${pl + w}" y1="${by}" y2="${by}"/><text class="ax-tick" x="${pl - 12}" y="${by - 2}" text-anchor="end">due</text>`
  for (const d of [0, 7, 14, 21, 28]) fc += `<text class="ax-tick" x="${X(d)}" y="${H - 6}" text-anchor="middle">${d === 0 ? 'today' : '+' + d + ' d'}</text>`
  fc += `</svg>`
  const body = `<main class="page" style="padding-top:36px">
  <div class="pg-h">
    <div><span class="label">Since 24 November</span><h1 class="h1" style="margin-top:4px">Progress</h1></div>
    <div class="sum">
      <div class="ro"><span class="label">Mastered</span><span class="ro-v">${counts.m}</span></div>
      <div class="ro"><span class="label">Learned</span><span class="ro-v">${counts.l}</span></div>
      <div class="ro"><span class="label">Proved</span><span class="ro-v">${counts.x}</span></div>
      <div class="ro"><span class="label">Recall · 30 d</span><span class="ro-v c-prob">0.914</span></div>
      <div class="ro"><span class="label">Cards</span><span class="ro-v">118</span></div>
      <div class="ro"><span class="label">Time</span><span class="ro-v">21.4<span class="ro-u">h</span></span></div>
    </div>
  </div>
  <div class="pg">
    <section class="card-p"><div class="hd"><span class="label">Mastery across the graph</span><span class="id">mastered = recalled ≥ 3 days after learning</span></div><div class="bd">
      <div class="grid-m">${mastery}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:14px;font-size:12px;color:var(--ink-3)"><span class="lg"><i class="st st-mastered"></i> mastered</span><span class="lg"><i class="st st-learned"></i> learned</span><span class="lg"><i class="st st-proved"></i> proved</span><span class="lg"><i class="st st-prog"></i> in progress</span><span class="lg"><i class="st st-elective"></i> elective</span><span class="lg"><i class="dotp"></i> recall below 0.90</span></div>
    </div></section>
    <div style="display:grid;gap:20px;align-content:start">
      <section class="card-p"><div class="hd"><span class="label">Retention forecast</span><span class="id">P(recall) averaged over your 118 cards</span></div><div class="bd">${fc}</div></section>
      <section class="card-p"><div class="hd"><span class="label">Your answers before reading</span><span class="id">41 questions in 9 lessons</span></div><div class="bd">
        <div class="chain-stats">
          <div class="ro"><span class="label">First try</span><span class="ro-v">29</span></div>
          <div class="ro"><span class="label">Follow-up</span><span class="ro-v">9</span></div>
          <div class="ro"><span class="label">Shown</span><span class="ro-v">3</span></div>
          <div class="ro"><span class="label">Predictions</span><span class="ro-v">7<span class="ro-u">/ 12 close</span></span></div>
        </div>
        <div class="xs muted">Questions you needed a follow-up for come back as “why” cards. Shown questions come back sooner.</div></div></section>
    </div>
    <section class="card-p"><div class="hd"><span class="label">Weak spots</span><span class="id">by objective · lowest predicted recall</span></div><div class="bd">
      <table class="tbl2"><thead><tr><th>Objective</th><th>Recall</th><th style="text-align:right">Lapses</th><th></th></tr></thead><tbody>
        <tr><td>Explain KL divergence as extra bits<span class="id">math.kl · objective 2</span></td><td><span class="pb2"><i style="width:71%"></i><b></b></span> <span class="mono xs strong">0.71</span></td><td class="n">3</td><td><button class="btn btn-ghost btn-sm">Drill</button></td></tr>
        <tr><td>Update a posterior from two tests<span class="id">math.bayes · objective 3</span></td><td><span class="pb2"><i style="width:78%"></i><b></b></span> <span class="mono xs strong">0.78</span></td><td class="n">2</td><td><button class="btn btn-ghost btn-sm">Drill</button></td></tr>
        <tr><td>Predict a broadcast shape<span class="id">code.broadcasting · objective 1</span></td><td><span class="pb2"><i style="width:83%"></i><b></b></span> <span class="mono xs strong">0.83</span></td><td class="n">2</td><td><button class="btn btn-ghost btn-sm">Drill</button></td></tr>
        <tr><td>Cross-entropy as average surprise<span class="id">math.entropy · objective 1</span></td><td><span class="pb2"><i style="width:86%"></i><b></b></span> <span class="mono xs strong">0.86</span></td><td class="n">1</td><td><button class="btn btn-ghost btn-sm">Drill</button></td></tr>
      </tbody></table></div></section>
    <section class="card-p"><div class="hd"><span class="label">Your grades against your recall</span><span class="id">next recall, by grade</span></div><div class="bd">
      <div class="cal">
        <div><span>Again</span><span class="b"><i style="width:64%"></i><b></b></span><span class="v">0.64 <span class="muted">n 31</span></span></div>
        <div><span>Hard</span><span class="b"><i style="width:79%"></i><b></b></span><span class="v">0.79 <span class="muted">n 44</span></span></div>
        <div><span>Good</span><span class="b"><i style="width:93%"></i><b></b></span><span class="v">0.93 <span class="muted">n 260</span></span></div>
        <div><span>Easy</span><span class="b"><i style="width:97%"></i><b></b></span><span class="v">0.97 <span class="muted">n 61</span></span></div>
      </div>
      <div class="xs muted" style="margin-top:12px">Each grade predicts the next recall about as well as it should. If “Good” fell below 0.90, the scheduler would shorten your intervals.</div></div></section>
  </div>
</main>`
  return page('Progress · Derive', 'progress', body, { extraHead: `<style>${css}.lg{display:inline-flex;align-items:center;gap:7px}.dotp{width:5px;height:5px;border-radius:50%;background:var(--sig-prob);display:inline-block}</style>` })
}
