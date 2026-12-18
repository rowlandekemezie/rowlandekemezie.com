// The gradient-descent-3d lab panel, in its states. Shared by lesson, landing and full-screen lab.
import { renderSurface, renderTrace } from './surface.mjs'
import { gd, momentum, adam, losses } from './optim.mjs'
import { icon, kbd, sym, tex } from './lib.mjs'

const t0 = [-5.2, 1.5]
export const G = gd(t0, 0.09, 80), M = momentum(t0, 0.02, 0.9, 80), A = adam(t0, 0.3, 0.9, 0.999, 80)
export const MARK = [-3.3, 0.6]

const lr2p = lr => (Math.log10(lr) + 3) / (Math.log10(0.2) + 3)
const pct = v => (v * 100).toFixed(2) + '%'

export function fader({ lr = 0.09, label = true, locked = false } = {}) {
  const ticks = [0.001, 0.002, 0.003, 0.005, 0.01, 0.02, 0.03, 0.05, 0.1, 0.2]
  const maj = new Set([0.001, 0.01, 0.1])
  return `<div class="fader"${locked ? ' data-locked' : ''}>
  ${label ? `<div class="fader-top"><span class="label">Learning rate <span class="sym">η</span></span><span class="ro-v sm">${lr.toFixed(3)}</span></div>` : ''}
  <div class="fader-track" role="slider" aria-label="Learning rate η" aria-valuemin="0.001" aria-valuemax="0.2" aria-valuenow="${lr}" aria-valuetext="${lr.toFixed(3)}, 0.90 of the stability limit" tabindex="0">
    <div class="fader-zone" style="left:${pct(lr2p(0.1))};right:0" title="diverges"></div>
    <div class="fader-fill" style="width:${pct(lr2p(lr))}"></div>
    <div class="fader-thumb" style="left:${pct(lr2p(lr))}"></div>
  </div>
  <div class="fader-scale">${ticks.map(t => `<i class="${maj.has(t) ? 'maj' : ''}" style="left:${pct(lr2p(t))}"></i>`).join('')}
    <span style="left:0%;transform:none">0.001</span><span style="left:${pct(lr2p(0.01))}">0.01</span><span class="mark" style="left:${pct(lr2p(0.1))};transform:translateX(-50%)">0.1</span><span class="mark" style="left:100%;transform:translateX(-100%);top:9px;display:none"></span>
  </div>
</div>`
}

export function stability({ ratio = 1.8 } = {}) {
  return `<div class="ro" style="gap:6px">
  <div class="fader-top"><span class="label">Stability <span class="sym">η</span><span class="sym">λ</span><sub>max</sub></span><span class="ro-v sm">${ratio.toFixed(2)}<span class="ro-u">/ 2.00</span></span></div>
  <div class="meter" aria-hidden="true"><i style="width:${(ratio / 2.5) * 100}%"></i><span class="zone" style="left:80%;right:0"></span><span class="thr" style="left:80%"></span></div>
  <div class="ro-sub" style="display:flex;justify-content:space-between"><span>0</span><span>converges below 2</span><span>2.5</span></div>
</div>`
}

export function viewport({ width = 700, height = 420, upto = 37, q3 = true, id = 'surf' } = {}) {
  const traces = [
    { pts: G, upto, cls: 'ch1', marker: 'circle' },
    { pts: M, upto, cls: 'ch2', marker: 'square', dim: 1 },
    { pts: A, upto, cls: 'ch3', marker: 'triangle', dim: 1 },
  ]
  const annotations = q3 ? [
    { type: 'resid', from: MARK, to: G[3] },
    { type: 'pred', at: MARK, label: 'your mark · Q3', dx: 16, dy: -12 },
    { type: 'step', at: G[3], label: 'step 3', dx: -12, dy: 20, anchor: 'end' },
  ] : []
  return renderSurface({ width, height, traces, annotations, gradientAt: q3 ? G[3] : null, id,
    desc: 'A long, narrow valley along θ1. Gradient descent at η = 0.09 zig-zags across the valley floor, flipping the sign of θ2 every step, and reaches the minimum near step 27. Momentum overshoots and loops; Adam takes a diagonal path.' })
}

export function trace({ width = 1000, height = 132, upto = 37 } = {}) {
  return renderTrace({ width, height, steps: 80, cursor: upto, ymin: 1e-6, ymax: 1e2, series: [
    { values: losses(G), cls: 'ch1', upto }, { values: losses(M), cls: 'ch2', upto }, { values: losses(A), cls: 'ch3', upto }] })
}

const chRow = (ch, name, params, Lv, g, on, cls) => `<tr${on === 'focus' ? ' class="focus"' : ''}>
  <td><span class="chk${on ? ' on' : ''}"></span></td>
  <td><span class="lsw ${cls}"></span></td>
  <td><span class="mono ink1">${ch}</span> ${name}<div class="ro-sub">${params}</div></td>
  <td class="r mono">${Lv}</td><td class="r mono">${g}</td></tr>`

export function channels() {
  return `<table class="chan">
  <thead><tr><th></th><th></th><th>Channel</th><th class="r"><span class="sym-up">L</span> @ 37</th><th class="r">‖∇<span class="sym-up">L</span>‖</th></tr></thead>
  <tbody>
  ${chRow('CH1', 'Gradient descent', 'η 0.090', '1.29e-5', '0.010', 'focus', 'ch1')}
  ${chRow('CH2', 'Momentum', 'η 0.020 · β 0.90', '0.587', '3.99', true, 'ch2')}
  ${chRow('CH3', 'Adam', 'η 0.30 · β 0.9 / 0.999', '0.714', '3.55', true, 'ch3')}
  </tbody></table>`
}

export function strips() {
  const st = (ch, name, params, Lv, g, cls, focus) => `<div class="strip${focus ? ' focus' : ''}">
    <span class="chk on" role="checkbox" aria-checked="true" aria-label="${ch} visible"></span>
    <div><div class="sn1"><span class="mono">${ch}</span><span class="lsw ${cls}"></span><span>${name}</span></div><div class="ro-sub">${params}</div></div>
    <div class="rr"><div class="ro r"><span class="ro-sub"><span class="sym-up">L</span></span><span class="ro-v sm">${Lv}</span></div>
    <div class="ro r"><span class="ro-sub">‖∇<span class="sym-up">L</span>‖</span><span class="ro-v sm">${g}</span></div></div></div>`
  return st('CH1', 'Gradient descent', 'η 0.090 · focused', '1.29e−5', '0.010', 'ch1', true)
    + st('CH2', 'Momentum', 'η 0.020 · β 0.90', '0.587', '3.99', 'ch2')
    + st('CH3', 'Adam', 'η 0.30 · β 0.9 / 0.999', '0.714', '3.55', 'ch3')
}

export function transport({ step = 37 } = {}) {
  return `<div class="transport">
  <div class="tp-btns" role="group" aria-label="Playback">
    <button class="icon-btn" aria-label="Reset (0)">${icon('reset')}</button>
    <button class="icon-btn" aria-label="Step back (,)">${icon('back')}</button>
    <button class="tp-play" aria-label="Play (Space)">${icon('play')}</button>
    <button class="icon-btn" aria-label="Step (.)">${icon('step')}</button>
  </div>
  <div class="ro"><span class="label">Step</span><span class="ro-v sm">${String(step).padStart(3, '0')}<span class="ro-u">/ 080</span></span></div>
  <div class="ro"><span class="label">Rate</span><span class="ro-v sm">30<span class="ro-u">steps/s</span></span></div>
  <div class="tp-keys">${kbd('Space')} play ${kbd(',')} ${kbd('.')} step ${kbd('[')} ${kbd(']')} <span class="sym">η</span> ×0.9 / ×1.1 ${kbd('←')} ${kbd('→')} orbit</div>
</div>`
}

export function challenge() {
  return `<div class="challenge">
  <div class="ch-q"><span class="label">Challenge</span><p>Find the largest <span class="sym">η</span> that takes CH1 from <span class="sym">θ</span><sub>0</sub> to <span class="sym-up">L</span> &lt; 10<sup>−3</sup> in fewer than 40 steps.</p></div>
  <div class="ch-a">
    <div class="field is-wrong"><span class="pre"><span class="sym">η</span>&nbsp;=</span><span class="in">0.098</span></div>
    <div class="ch-res"><span class="mark-no">${icon('cross', 'gl')} 123 steps</span><span class="muted">Across-valley factor |1 − 20 × 0.098| = 0.96: <span class="sym">θ</span><sub>2</sub> barely shrinks.</span></div>
    <div class="ch-log mono">attempt 2 · best 0.092 → 30 steps</div>
  </div>
</div>`
}

export const labCss = `
.lab { background: var(--surface); }
.lab-head { display: flex; align-items: center; gap: 12px; padding: 0 8px 0 16px; height: 44px; border-bottom: 1px solid var(--line); }
.lab-head .right { margin-left: auto; display: flex; align-items: center; gap: 4px; }
.lab-insight { display: grid; grid-template-columns: 1fr 1.3fr; gap: 24px; padding: 12px 16px; border-bottom: 1px solid var(--line); }
.lab-insight p { font: 400 14px/21px var(--font-ui); color: var(--ink-2); margin-top: 2px; }
.lab-insight p b { color: var(--ink-1); font-weight: 600; }
.lab-body { display: grid; grid-template-columns: minmax(0, 1fr) 300px; }
.lab-view { position: relative; background: var(--plot-bg); border-right: 1px solid var(--line); min-width: 0; }
.lab-view .legend { position: absolute; top: 12px; right: 14px; display: grid; gap: 6px; font: 400 11px/14px var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-3); background: color-mix(in oklab, var(--plot-bg) 88%, transparent); padding: 8px 10px; border: 1px solid var(--line); border-radius: var(--r-2); }
.lab-view .legend div { display: flex; align-items: center; gap: 8px; }
.lab-view .legend .lsw { width: 22px; }
.lab-view .orbit { position: absolute; left: 14px; bottom: 10px; font: 400 10.5px/14px var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-3); }
.lab-ctl { display: grid; align-content: start; gap: 18px; padding: 14px 16px 16px; }
.q3res { border: 1px solid var(--line-2); border-radius: var(--r-2); padding: 10px 12px; display: grid; gap: 8px; background: var(--surface); }
.q3res .row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.q3res p { font: 400 13.5px/20px var(--font-text); color: var(--ink-2); }
.chan { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.chan th { font: 500 10px/14px var(--font-mono); color: var(--ink-3); text-align: left; padding: 0 4px 6px; border-bottom: 1px solid var(--line-2); letter-spacing: .04em; }
.chan td { padding: 7px 4px; border-bottom: 1px solid var(--line); vertical-align: top; color: var(--ink-2); line-height: 16px; }
.chan .r { text-align: right; } .chan td.mono { font-size: 11.5px; color: var(--ink-1); }
.chan tr.focus td { background: var(--surface-2); } .chan tr.focus td:first-child { box-shadow: inset 2px 0 0 var(--ink-1); }
.chan .lsw { width: 18px; margin-top: 7px; }
.chan .ink1 { color: var(--ink-1); font-size: 11px; }
.chk { display: inline-block; width: 12px; height: 12px; border: 1px solid var(--line-control); border-radius: 2px; margin-top: 2px; }
.chk.on { background: var(--ink-1); border-color: var(--ink-1); box-shadow: inset 0 0 0 2px var(--surface); }
.kv { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 0; font: 400 12.5px/18px var(--font-mono); font-stretch: var(--mono-stretch); }
.kv dt { color: var(--ink-3); } .kv dd { color: var(--ink-1); text-align: right; margin: 0; }
.strips { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid var(--line); }
.strip { display: grid; grid-template-columns: 14px minmax(0, 1fr); gap: 8px 14px; align-items: start; padding: 10px 14px 12px; border-right: 1px solid var(--line); }
.strip .rr { grid-column: 2; display: flex; gap: 28px; }
.strip .rr .ro { display: flex; align-items: baseline; gap: 8px; }
.strip .ro-v.sm { white-space: nowrap; }
.strip:last-child { border-right: 0; }
.strip.focus { background: var(--surface-2); box-shadow: inset 0 2px 0 var(--ink-1); }
.strip .sn1 { display: flex; align-items: center; gap: 8px; font: 500 13px/18px var(--font-ui); color: var(--ink-1); line-height: 18px; white-space: nowrap; min-width: 0; overflow: hidden; }
.strip .sn1 .mono { font-size: 11px; color: var(--ink-3); }
.strip .lsw { width: 20px; }
.strip .r { text-align: left; }
.strip .chk { margin-top: 3px; }
.lab-trace { padding: 6px 8px 0 0; border-top: 1px solid var(--line); background: var(--plot-bg); }
.lab-foot { display: flex; align-items: center; gap: 16px; padding: 8px 16px; border-top: 1px solid var(--line); }
.transport { display: flex; align-items: center; gap: 22px; width: 100%; }
.tp-btns { display: flex; align-items: center; gap: 2px; }
.tp-play { width: 36px; height: 32px; display: grid; place-items: center; border-radius: var(--r-2); background: var(--ink-1); color: var(--ink-inverse); margin: 0 4px; }
.tp-keys { margin-left: auto; display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ink-3); flex-wrap: wrap; justify-content: flex-end; }
.challenge { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px; align-items: center; padding: 12px 16px; border-top: 1px solid var(--line); }
.challenge .ch-q p { font: 400 15px/22px var(--font-text); color: var(--ink-1); margin-top: 2px; }
.ch-a { display: grid; grid-template-columns: auto auto; gap: 4px 14px; align-items: center; }
.ch-res { display: grid; gap: 2px; font-size: 13px; line-height: 18px; max-width: 290px; }
.ch-log { grid-column: 1 / 3; font-size: 11px; color: var(--ink-3); }
.lab .field .in { min-width: 76px; }
@media (max-width: 640px) {
  .strips { grid-template-columns: 1fr; } .strip { border-right: 0; border-bottom: 1px solid var(--line); }
  .lab-insight { grid-template-columns: 1fr; gap: 10px; }
  .lab-body { grid-template-columns: 1fr; }
  .lab-view { border-right: 0; border-bottom: 1px solid var(--line); }
  .lab-view .legend { position: static; margin: 0 12px 10px; grid-auto-flow: row; grid-template-columns: 1fr 1fr; justify-content: start; gap: 6px 16px; }
  .lab-trace { overflow-x: auto; } .lab-trace svg { min-width: 640px; }
  .lab-view .orbit { display: none; }
  .tp-keys { display: none; }
  .challenge { grid-template-columns: 1fr; }
  .lab-head .hide-sm { display: none; }
}
`

export function labPanel({ width = 700, upto = 37, q3 = true, id = 'surf', head = '' } = {}) {
  return `<section class="lab panel reg" aria-labelledby="${id}-title">
  <div class="lab-head">
    <span class="label" id="${id}-title">Lab</span><span class="id" style="color:var(--ink-1)">gradient-descent-3d</span>
    ${head}
    <div class="right">
      <span class="xs muted hide-sm">${kbd('F')} full screen</span>
      <button class="icon-btn" aria-label="Full screen (F)">${icon('expand')}</button>
    </div>
  </div>
  <div class="lab-insight">
    <div><span class="label">Insight</span><p><b>Stability is set by the steepest direction; speed by the flattest.</b></p></div>
    <div><span class="label">Notice</span><p>At <span class="sym">η</span> = 0.09, <span class="sym">θ</span><sub>2</sub> changes sign every step while <span class="sym">θ</span><sub>1</sub> creeps. Push <span class="sym">η</span> past 0.100 and the zig-zag grows.</p></div>
  </div>
  <div class="lab-body">
    <div class="lab-view">
      ${viewport({ width, upto, q3, id })}
      <div class="legend" aria-hidden="true">
        <div><span class="lsw"></span>CH1 gradient descent</div>
        <div><span class="lsw ch2" style="opacity:.7"></span>CH2 momentum</div>
        <div><span class="lsw ch3" style="opacity:.7"></span>CH3 Adam</div>
        <div><span class="lsw" style="background:var(--sig-grad)"></span><span class="sym" style="color:var(--sig-grad)">−∇L</span>&nbsp;at step 3</div>
      </div>
      <div class="orbit">az −24° · el 29° · drag to orbit</div>
    </div>
    <div class="lab-ctl">
      ${q3 ? `<div class="q3res">
        <div class="probe-head" style="margin:0"><span class="label">Q3 · prediction vs measurement</span></div>
        <dl class="kv"><dt>your mark</dt><dd>(−3.30, 0.60)</dd><dt>step 3</dt><dd>(−2.87, −0.77)</dd><dt>miss</dt><dd>1.43</dd></dl>
        <p>1.37 of the miss is in <span class="sym">θ</span><sub>2</sub>. The ball crossed the valley floor three times; your mark stayed on the starting side.</p>
      </div>` : ''}
      ${fader()}
      ${stability()}
    </div>
  </div>
  <div class="strips">${strips()}</div>
  <div class="lab-trace">${trace({ width: 1000, upto })}</div>
  <div class="lab-foot">${transport({ step: upto })}</div>
  ${challenge()}
</section>`
}

// Predict-before-you-touch: the lab is sealed until a prediction is committed.
export function labPredict({ width = 620, height = 330, id = 'surfp' } = {}) {
  const sv = renderSurface({ width, height, traces: [{ pts: G, upto: 0, cls: 'ch1' }], id, minLabel: false,
    desc: 'The valley before any steps: only the start point θ0 = (−5.2, 1.5) is shown.' })
  return `<section class="lab panel reg labp" aria-labelledby="${id}-title">
  <div class="lab-head"><span class="label" id="${id}-title">Lab</span><span class="id" style="color:var(--ink-1)">gradient-descent-3d</span><span class="id hide-sm">from ml.gradient-descent, minute 8</span>
    <div class="right"><span class="chip">${icon('lock', 'icon')} controls sealed</span></div></div>
  <div class="labp-q">
    <span class="label">Predict before you touch</span>
    <p class="probe-q" style="margin:6px 0 4px">The ball starts at ${tex('\\theta_0 = (-5.2,\\ 1.5)')} on ${tex('L = \\theta_1^2 + 10\\,\\theta_2^2')} with ${tex('\\eta = 0.09')}. Each step multiplies ${tex('\\theta_1')} by ${tex('1-2\\eta')} and ${tex('\\theta_2')} by ${tex('1-20\\eta')}. Where is it after 3 steps?</p>
  </div>
  <div class="labp-body">
    <div class="lab-view">${sv}<div class="orbit">click the floor to place your mark</div></div>
    <div class="labp-ctl">
      <div class="probe-ans" style="gap:8px">
        <div class="field is-focus"><span class="pre"><span class="sym">θ</span>₁&nbsp;=</span><span class="in ph"><span class="caret" style="margin:0 2px 0 0"></span>−0.00</span></div>
        <div class="field"><span class="pre"><span class="sym">θ</span>₂&nbsp;=</span><span class="in ph">0.00</span></div>
      </div>
      <div class="probe-ctl" style="margin-top:4px">
        <button class="btn btn-primary btn-sm" type="button">Commit prediction ${kbd('↵')}</button>
        <button class="showme" type="button">${icon('eye')}Show me ${kbd('⇧', 'S')}</button>
      </div>
      <div class="sealed sealed-ctl">
        <span class="label tag" style="color:var(--ink-1)">${icon('lock', 'icon')} Unseals when you commit</span>
        <span class="what tag">learning-rate fader · 3 optimizer channels · loss trace · step 3 vs your mark</span>
      </div>
    </div>
  </div>
</section>`
}
export const labPredictCss = `
.labp-q { padding: 14px 16px 6px; border-bottom: 1px solid var(--line); }
.labp-q .probe-q { font-size: 17px; line-height: 26px; }
.labp-body { display: grid; grid-template-columns: minmax(0, 1fr); }
.labp-body .lab-view { border-right: 0; border-bottom: 1px solid var(--line); }
.labp-ctl { padding: 14px 16px 16px; display: grid; gap: 12px; }
.labp .field .in { min-width: 88px; }
.sealed-ctl { min-height: 74px; padding: 12px 14px; }
`
