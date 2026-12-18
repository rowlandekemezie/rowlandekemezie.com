import { tex, eq, icon, kbd, page, statusbar } from './lib.mjs'
import { labPanel, labCss } from './lab.mjs'

const S = String.raw
const m = s => tex(s)
const lock = icon('lock', 'lock')

// --- Layout CSS ------------------------------------------------------------
const css = S`
.ruler-band { position: sticky; top: var(--appbar-h); z-index: 9; background: var(--bg); border-bottom: 1px solid var(--line); }
.ruler-in { max-width: 1296px; margin: 0 auto; padding: 0 var(--page-pad); display: grid; grid-template-columns: var(--rail) 1fr; gap: 56px; align-items: center; height: 52px; }
.crumb { font: 400 12px/16px var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.crumb b { color: var(--ink-1); font-weight: 500; }
.ruler { position: relative; height: 34px; }
.ruler { --rr: 150px; }
.ruler .base { position: absolute; left: 0; right: var(--rr); top: 19px; height: 1px; background: var(--line-control); }
.ruler .fill { position: absolute; left: 0; top: 18px; height: 3px; background: var(--ink-1); }
.ruler .tk { position: absolute; top: 20px; width: 1px; height: 4px; background: var(--ink-4); }
.ruler .tk.maj { height: 8px; background: var(--ink-3); }
.ruler .tl { position: absolute; top: 24px; margin-left: 6px; font: 400 9.5px/12px var(--font-mono); color: var(--ink-4); transform: translateX(-50%); }
.ruler .q { position: absolute; top: 3px; margin-left: -5px; display: flex; align-items: center; gap: 4px; font: 500 10px/10px var(--font-mono); color: var(--ink-3); }
.ruler .q i { width: 9px; height: 9px; border: 1.5px solid var(--ink-1); border-radius: 1px; display: block; background: var(--bg); }
.ruler .q[data-s="correct"] i { background: var(--ink-1); }
.ruler .q[data-s="branch"] i { background: linear-gradient(135deg, var(--ink-1) 50%, var(--bg) 50%); }
.ruler .q[data-s="shown"] i { background: repeating-linear-gradient(135deg, var(--ink-2) 0 1.2px, var(--bg) 1.2px 3px); border-color: var(--ink-2); }
.ruler .q[data-s="open"] i { box-shadow: 0 0 0 2px var(--bg), 0 0 0 3px var(--ink-1); }
.ruler .q[data-s="sealed"] i { border-color: var(--line-control); }
.ruler .q[data-s="open"] { color: var(--ink-1); }
.ruler .now { position: absolute; right: 0; top: 10px; font: 500 12px/16px var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-1); text-align: right; }
.ruler .now span { color: var(--ink-3); font-weight: 400; }

.lw { max-width: 1296px; margin: 0 auto; padding: 0 var(--page-pad); display: grid; grid-template-columns: var(--rail) 56px var(--prose) 48px var(--margin-col); }
.rail { grid-column: 1; position: sticky; top: calc(var(--appbar-h) + 52px); align-self: start; padding: 40px 0 40px; display: grid; gap: 28px; }
.rail h4 { display: flex; justify-content: space-between; margin-bottom: 10px; }
.chain li { display: grid; grid-template-columns: 14px 26px 1fr auto; gap: 6px; align-items: start; padding: 5px 0; font-size: 13px; line-height: 18px; color: var(--ink-2); }
.chain li .n { font: 500 11px/18px var(--font-mono); color: var(--ink-3); }
.chain li .v { font: 400 11px/18px var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-3); white-space: nowrap; }
.chain li i { width: 10px; height: 10px; margin-top: 4px; border: 1.5px solid var(--ink-1); border-radius: 1px; display: block; }
.chain li[data-s="correct"] i { background: var(--ink-1); }
.chain li[data-s="branch"] i { background: linear-gradient(135deg, var(--ink-1) 50%, transparent 50%); }
.chain li[data-s="shown"] i { background: repeating-linear-gradient(135deg, var(--ink-2) 0 1.2px, transparent 1.2px 3px); border-color: var(--ink-2); }
.chain li[data-s="open"] { color: var(--ink-1); font-weight: 500; }
.chain li[data-s="open"] i { box-shadow: 0 0 0 2px var(--bg), 0 0 0 3px var(--ink-1); }
.chain li[data-s="open"] .v { color: var(--ink-1); }
.chain li[data-s="sealed"] { color: var(--ink-3); }
.chain li[data-s="sealed"] i { border-color: var(--line-control); }
.secs li { display: grid; grid-template-columns: 26px 1fr; padding: 4px 0; font-size: 13px; line-height: 18px; color: var(--ink-3); }
.secs li .n { font: 400 11px/18px var(--font-mono); color: var(--ink-3); }
.secs li.cur { color: var(--ink-1); }
.secs li.locked { color: var(--ink-4); }
.objs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin: 14px 0 6px; }
.objs li { display: grid; grid-template-columns: 16px 26px 1fr; padding: 0; font-size: 13px; line-height: 18px; color: var(--ink-2); }
.objs li .n { font: 400 11px/18px var(--font-mono); color: var(--ink-3); }
.objs li i { width: 10px; height: 10px; margin-top: 4px; border: 1px solid var(--line-control); border-radius: 1px; }
.objs li.done i { background: var(--ink-1); border-color: var(--ink-1); }
.objs li.done { color: var(--ink-3); }
.tutor-btn { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 10px; border: 1px solid var(--line-2); border-radius: var(--r-2); font-size: 13px; color: var(--ink-2); }
.tutor-btn .kbd { margin-left: auto; }

.main { grid-column: 3; padding: 40px 0 120px; min-width: 0; }
.kicker { display: flex; gap: 10px; align-items: center; margin-bottom: 14px; }
.lesson-h1 { font: 600 44px/48px var(--font-ui); letter-spacing: -0.028em; color: var(--ink-1); margin-bottom: 20px; text-wrap: balance; }
.meta { display: flex; gap: 28px; padding: 12px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); margin-bottom: 14px; }
.meta .ro-v { font-size: 15px; line-height: 20px; letter-spacing: 0; }
.prereq { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; font-size: 13px; color: var(--ink-3); margin-bottom: 8px; }
.prereq span.p { display: inline-flex; gap: 6px; align-items: center; font: 400 12px/1 var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-2); }
.wide { width: calc(var(--prose) + 48px + var(--margin-col)); clear: both; margin: 28px 0 8px; }
.qmark { display: inline-grid; grid-template-columns: auto auto; gap: 12px; align-items: center; }
.tutor.sn-like { float: right; clear: right; width: var(--margin-col); margin-right: calc(-1 * (var(--margin-col) + 48px)); margin-top: 6px; }
.ahead { margin-top: 26px; border-top: 1px solid var(--line); }
.ahead li { display: grid; grid-template-columns: 26px 1fr auto; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); font: 400 14px/20px var(--font-ui); color: var(--ink-3); align-items: center; }
.ahead li .n { font: 400 11px/20px var(--font-mono); color: var(--ink-3); }
.ahead li .lock { width: 12px; height: 12px; stroke: var(--ink-4); fill: none; stroke-width: 1.5; }
.inset { border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--plot-bg); padding: 6px 8px 2px; max-width: 520px; }
.inset .cap { display: flex; justify-content: space-between; font: 400 10.5px/16px var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-3); padding: 2px 2px 0; }
.out { font: 400 12px/18px var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-3); padding: 8px 14px 10px 54px; border-top: 1px solid var(--line); }
.out b { color: var(--ink-1); font-weight: 500; }
${labCss}
/* lesson-end blocks */
.record { border: 1px solid var(--line); border-radius: var(--r-2); background: var(--surface); margin: 0 0 10px; }
.record .rh { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--line); }
.record .rh .right { margin-left: auto; }
.record table { width: 100%; border-collapse: collapse; font-size: 13px; }
.record td { padding: 8px 14px; border-bottom: 1px solid var(--line); vertical-align: middle; color: var(--ink-2); }
.record tr:last-child td { border-bottom: 0; }
.record td.mono { font: 400 11.5px/18px var(--font-mono); font-stretch: var(--mono-stretch); color: var(--ink-3); white-space: nowrap; }
.record td .q { font: 500 11px/18px var(--font-mono); color: var(--ink-1); }
.smalls { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 20px 0 8px; }
.smalls figure { border: 1px solid var(--line); border-radius: var(--r-2); background: var(--plot-bg); padding: 10px 10px 8px; }
.smalls figcaption { font: 400 13px/18px var(--font-ui); color: var(--ink-2); margin-top: 6px; }
.smalls figcaption b { color: var(--ink-1); font-weight: 600; display: block; }
.practice-h { display: flex; align-items: baseline; gap: 14px; margin: 64px 0 6px; }
.item { border-top: 1px solid var(--line-2); padding: 22px 0 26px; position: relative; }
.item-h { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
.item-q { font: 500 18px/28px var(--font-text); color: var(--ink-1); margin-bottom: 14px; }
.item-rows li { display: grid; grid-template-columns: 44px 110px 1fr auto; gap: 10px; align-items: center; padding: 10px 0; border-top: 1px solid var(--line); font-size: 14px; color: var(--ink-2); }
.item-rows li .n { font: 400 11px/1 var(--font-mono); color: var(--ink-3); white-space: nowrap; }
.item-rows li .k { font: 500 10.5px/1 var(--font-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); }
.cards { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 14px; }
.rcard { border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--surface); padding: 12px 14px; display: grid; gap: 8px; align-content: start; }
.rcard .top { display: flex; align-items: center; gap: 8px; }
.rcard .top .right { margin-left: auto; }
.rcard .f { font: 500 15px/22px var(--font-text); color: var(--ink-1); }
.rcard .b { font: 400 14px/21px var(--font-text); color: var(--ink-3); border-top: 1px dashed var(--line-2); padding-top: 8px; }
.rcard.mistake { border-color: var(--sig-wrong); }
.sources li { display: grid; grid-template-columns: 26px 1fr; gap: 6px; padding: 8px 0; border-top: 1px solid var(--line); font: 400 14.5px/22px var(--font-text); color: var(--ink-2); }
.sources li .n { font: 400 11px/22px var(--font-mono); color: var(--ink-3); }
.sources li .id { display: inline; }
.next { display: grid; grid-template-columns: 1fr auto; gap: 20px; align-items: center; margin-top: 40px; padding: 18px 20px; border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--surface); }

@media (max-width: 1279px) { .lw { grid-template-columns: 0 0 minmax(0, var(--prose)) 32px minmax(0, 1fr); } .rail { display: none; } .ruler-in { grid-template-columns: 1fr; } .ruler-in .crumb { display: none; } }
@media (max-width: 640px) {
  .ruler-in { height: 44px; } .ruler .now { font-size: 11px; } .ruler { --rr: 92px; }
  .lw { display: block; padding: 0 16px 0 26px; }
  .main { padding-top: 24px; }
  .lesson-h1 { font-size: 30px; line-height: 35px; }
  .meta { gap: 16px; flex-wrap: wrap; }
  .wide { width: auto; margin-left: -26px; margin-right: -16px; }
  .wide.panel { border-left: 0; border-right: 0; border-radius: 0; }
  .tutor.sn-like { float: none; width: auto; margin: 14px 0; }
  .smalls, .cards { grid-template-columns: 1fr; }
  .item-rows li { grid-template-columns: 40px 1fr auto; } .item-rows li .k { display: none; }
  .chain-mobile { display: block; }
  .ruler .q { font-size: 0; gap: 0; } .ruler .q[data-s="open"] { font-size: 10px; gap: 4px; }
  .kicker { display: block; } .kicker .faint { margin: 0 6px; }
  .objs { grid-template-columns: 1fr; }
  .smalls.wide { width: auto !important; margin-left: 0; margin-right: 0; }
  .lab.reg::before, .wide.reg::before { display: none; }
}
`

// --- Ruler (minute scale + question markers) -------------------------------
function ruler({ at, done, states, endLabel }) {
  const total = 24, W = (x) => `calc(${(x / total) * 100}% * var(--rw))`
  const ticks = Array.from({ length: total + 1 }, (_, i) => `<i class="tk${i % 5 === 0 ? ' maj' : ''}" style="left:calc((100% - var(--rr)) * ${i / total})"></i>${i % 5 === 0 ? `<span class="tl" style="left:calc((100% - var(--rr)) * ${i / total})">${i}</span>` : ''}`).join('')
  const qs = [['Q1', 0.6], ['Q2', 3.2], ['Q3', 8.2], ['Q4', 11.4], ['Q5', 15.6], ['P', 19.5]]
  const marks = qs.map(([n, t], i) => `<span class="q" data-s="${states[i]}" style="left:calc((100% - var(--rr)) * ${t / total})"><i></i>${n}</span>`).join('')
  return `<div class="ruler" aria-label="Lesson position: minute ${at} of 24">
    <div class="base"></div><div class="fill" style="width:calc((100% - var(--rr)) * ${Math.min(1, at / total)})"></div>${ticks}${marks}
    <div class="now">${endLabel}</div></div>`
}

// --- Rail ------------------------------------------------------------------
function rail({ chain, secs, objs }) {
  return `<aside class="rail" aria-label="Lesson outline">
  <section><h4 class="label"><span>Chain</span><span class="muted">${chain.filter(c => ['correct', 'branch', 'shown'].includes(c[0])).length} / 5</span></h4>
    <ol class="chain">${chain.map(([s, n, t, v]) => `<li data-s="${s}"><i></i><span class="n">${n}</span><span>${t}</span><span class="v">${v}</span></li>`).join('')}</ol></section>
  <section><h4 class="label"><span>Sections</span></h4><ol class="secs">${secs.map(([n, t, c]) => `<li class="${c || ''}"><span class="n">${n}</span><span>${t}</span></li>`).join('')}</ol></section>
  <button class="tutor-btn" type="button">${icon('tutor')}<span>Tutor</span>${kbd('T')}</button>
</aside>`
}

const headerTpl = (objList) => `
  <div class="kicker"><span class="id">ml.gradient-descent</span><span class="faint">·</span><span class="id">Learning from data · lesson 2 of 10</span></div>
  <h1 class="lesson-h1">Gradient descent and the learning rate</h1>
  <div class="meta">
    <div class="ro"><span class="label">Core</span><span class="ro-v">24<span class="ro-u">min</span></span></div>
    <div class="ro"><span class="label">Questions</span><span class="ro-v">5</span></div>
    <div class="ro"><span class="label">Lab</span><span class="ro-v">1</span></div>
    <div class="ro"><span class="label">Practice</span><span class="ro-v">6<span class="ro-u">items</span></span></div>
    <div class="ro"><span class="label">Cards</span><span class="ro-v">4</span></div>
  </div>
  <div class="prereq"><span>Builds on</span>
    <span class="p"><i class="st st-mastered"></i>math.gradients</span><span class="p"><i class="st st-mastered"></i>math.eigen</span><span class="p"><i class="st st-learned"></i>ml.linear-regression</span>
  </div>
  <ol class="objs" aria-label="Objectives">${objList.map(([n, t, c]) => `<li class="${c || ''}"><i></i><span class="n">${n}</span><span>${t}</span></li>`).join('')}</ol>`

// --- Probes ------------------------------------------------------------------
const q1 = `
<div class="probe">
  <i class="node" data-s="correct"></i>
  <div class="probe-head"><span class="hang">Q1</span><span class="label">Before reading on</span></div>
  <p class="probe-q">${m('L(\\theta)=\\theta^2')} has its minimum at ${m('\\theta = 0')}. You stand at ${m('\\theta = 3')}, where the slope ${m("L'(\\theta) = 2\\theta")} is 6. You move against the slope: ${m('\\theta \\leftarrow \\theta - \\eta \\cdot 6')}. With ${m('\\eta = 0.5')}, where do you land?</p>
  <div class="probe-ans">
    <span class="reading">${lock}<span class="t">θ =</span><span class="v">0</span></span>
    <span class="mark-ok">${icon('check', 'gl')} first try</span><span class="id">committed 10:31</span>
  </div>
</div>`

const opening = `
<aside class="sn"><span class="fn">1</span>Cauchy proposed the method in 1847, for solving systems of equations by hand.<span class="src">Cauchy, Comptes rendus 25 (1847)</span></aside>
<p>One step, straight to the minimum. That is the whole method: measure the slope, step against it, repeat. ${m('\\eta')}, the <strong>learning rate</strong>, scales the step. On this bowl 0.5 happens to be perfect; on a real loss no single value is, and this lesson is about what goes wrong.<span class="fn">1</span></p>
<p>Least squares has a closed form, but nobody can afford it at scale. For a model with 10<sup>9</sup> parameters the closed form inverts a ${m('10^9 \\times 10^9')} matrix: 4 exabytes in fp32 and about 10<sup>27</sup> floating-point operations, roughly 30,000 years at 10<sup>15</sup> per second. One gradient step costs one pass over the data.</p>`

const q2 = `
<div class="probe">
  <i class="node" data-s="branch"></i>
  <div class="probe-head"><span class="hang">Q2</span><span class="label">Before reading on</span></div>
  <p class="probe-q">If ${m('\\eta = 0.5')} lands exactly on the minimum, what does a larger step, ${m('\\eta = 1.5')}, do from ${m('\\theta = 3')}?</p>
  <div class="choices" role="radiogroup" aria-label="Q2 answers">
    <div class="choice" data-state="committed" role="radio" aria-checked="true"><span class="key">A</span><span>It reaches 0 sooner: a bigger step covers more ground.</span><span class="verdict">your answer ${lock}</span></div>
    <div class="choice" data-state="dim" role="radio" aria-checked="false"><span class="key">B</span><span>It lands at ${m('\\theta=-6')}, farther from 0 than where it started.</span><span></span></div>
    <div class="choice" data-state="dim" role="radio" aria-checked="false"><span class="key">C</span><span>It lands on 0 again: the slope still points at the minimum.</span><span></span></div>
    <div class="choice" data-state="dim" role="radio" aria-checked="false"><span class="key">D</span><span>It lands at ${m('\\theta=-3')}, the same distance on the other side.</span><span></span></div>
  </div>
  <div class="branch">
    <div class="probe-head"><span class="label">${icon('branch', 'icon')} </span><span class="label">Follow-up</span></div>
    <p class="probe-q">Work out the step. The slope at ${m('\\theta=3')} is 6, so ${m('\\eta = 1.5')} moves you ${m('1.5 \\times 6 = 9')} to the left. Where do you land, and is that closer to 0 than 3 was?</p>
    <div class="probe-ans">
      <span class="reading">${lock}<span class="t">θ =</span><span class="v">−6</span></span>
      <span class="reading">${lock}<span class="v" style="font-family:var(--font-ui);font-size:14px">farther</span></span>
      <span class="mark-ok">${icon('check', 'gl')} both</span><span class="id">Q2 recorded: A, then follow-up</span>
    </div>
  </div>
</div>
<div class="plain">
  <span class="label">Stated plainly</span>
  <p>A step overshoots when it is longer than the distance to the minimum. On ${m('L=\\theta^2')} the gradient is ${m('2\\theta')}, so every step multiplies ${m('\\theta')} by the same factor:</p>
  ${eq('\\theta_{t+1} \\;=\\; \\theta_t - \\eta\\cdot 2\\theta_t \\;=\\; (1-2\\eta)\\,\\theta_t', 1)}
  <p>At ${m('\\eta = 0.5')} the factor is 0 and one step lands exactly. At ${m('\\eta = 1.5')} it is ${m('-2')}: you land on the far side, twice as far out, and each later step doubles again. The error shrinks only while ${m('|1-2\\eta| < 1')}, which on this bowl means ${m('0 < \\eta < 1')}.</p>
</div>
<p>The method in code. With <code>lr=1.5</code> the doubling is the output:</p>
<figure class="code" aria-label="Python code">
  <div class="code-head"><span class="id" style="color:var(--ink-2)">descend.py</span><div class="right"><span class="id">Python 3 · NumPy</span><button class="btn btn-ghost btn-sm" type="button">${icon('copy')}Copy</button></div></div>
  <pre><span class="l"><span class="k">def</span> <span class="f">descend</span>(grad, theta, lr, steps):</span><span class="l">    <span class="k">for</span> _ <span class="k">in</span> range(steps):</span><span class="l hl">        theta = theta <span class="o">-</span> lr <span class="o">*</span> grad(theta)</span><span class="l">    <span class="k">return</span> theta</span><span class="l"> </span><span class="l">descend(<span class="k">lambda</span> t: <span class="n">2</span> <span class="o">*</span> t, theta=<span class="n">3.0</span>, lr=<span class="n">1.5</span>, steps=<span class="n">4</span>)</span></pre>
  <div class="out">→ <b>48.0</b> &nbsp;<span class="muted"># 3 → −6 → 12 → −24 → 48</span></div>
</figure>`

const sec2 = `
<h2><span class="hang">§2</span>Every direction gets its own factor</h2>
<aside class="sn"><span class="fn">2</span>2 and 20 are the eigenvalues of the Hessian ${m('\\nabla^2 L')}. For any quadratic, rotate into the Hessian’s eigenvectors and the coordinates separate the same way. See <span class="id">math.eigen</span>.</aside>
<p>A real loss is steep in some directions and flat in others. Take ${m('L(\\theta) = \\theta_1^2 + 10\\,\\theta_2^2')}: a valley ten times steeper across than along. Its gradient is ${m('(2\\theta_1,\\; 20\\theta_2)')}, so the coordinates never mix and each gets its own factor:<span class="fn">2</span></p>
${eq('\\theta_1 \\leftarrow (1-2\\eta)\\,\\theta_1 \\qquad \\theta_2 \\leftarrow (1-20\\eta)\\,\\theta_2', 2)}
<p>At ${m('\\eta = 0.09')} the factors are 0.82 along the valley and ${m('-0.80')} across it.</p>`

// top-view contour map for the Q3 prediction, with the committed mark
function predictInset() {
  const W = 504, H = 176, px = 30, py = 14, w = W - px - 14, h = H - py - 26
  const X = t => px + ((t + 6) / 12) * w, Y = t => py + (1 - (t + 2) / 4) * h
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Top view of the valley with your committed mark at (−3.3, 0.6)">`
  for (let t = -6; t <= 6; t++) s += `<line class="ax-grid${t === 0 ? ' ax-grid-0' : ''}" x1="${X(t)}" x2="${X(t)}" y1="${py}" y2="${py + h}"/>`
  for (let t = -2; t <= 2; t += 0.5) s += `<line class="ax-grid${t === 0 ? ' ax-grid-0' : ''}" x1="${px}" x2="${px + w}" y1="${Y(t)}" y2="${Y(t)}"/>`
  for (let c = 1; c <= 6; c++) {
    let d = ''
    for (let k = 0; k <= 120; k++) { const a = (k / 120) * Math.PI * 2; const t1 = c * Math.cos(a), t2 = (c / Math.sqrt(10)) * Math.sin(a); d += (k ? 'L' : 'M') + X(t1).toFixed(1) + ' ' + Y(t2).toFixed(1) }
    s += `<path class="ax-contour" d="${d}"/>`
  }
  s += `<rect x="${px}" y="${py}" width="${w}" height="${h}" fill="none" stroke="var(--plot-grid-strong)"/>`
  for (const t of [-6, -4, -2, 0, 2, 4, 6]) s += `<text class="ax-tick" x="${X(t)}" y="${py + h + 14}" text-anchor="middle">${t < 0 ? '−' + -t : t}</text>`
  for (const t of [-2, 0, 2]) s += `<text class="ax-tick" x="${px - 6}" y="${Y(t) + 3.5}" text-anchor="end">${t < 0 ? '−' + -t : t}</text>`
  s += `<circle class="mk-start" cx="${X(-5.2)}" cy="${Y(1.5)}" r="4.5"/><text class="lbl-t" x="${X(-5.2) + 9}" y="${Y(1.5) + 4}">θ₀</text>`
  const mx = X(-3.3), my = Y(0.6)
  s += `<g class="pred"><circle class="pred-ring" cx="${mx}" cy="${my}" r="10"/><line x1="${mx - 5}" y1="${my - 5}" x2="${mx + 5}" y2="${my + 5}"/><line x1="${mx - 5}" y1="${my + 5}" x2="${mx + 5}" y2="${my - 5}"/></g>`
  s += `<text class="lbl-t" x="${mx + 15}" y="${my - 8}">your mark</text>`
  s += `</svg>`
  return `<div class="inset">${s}<div class="cap"><span>top view · <span class="sym">θ</span>₁ across, <span class="sym">θ</span>₂ up</span><span>click to place · arrows nudge · ↵ commit</span></div></div>`
}

const q3 = `
<div class="probe">
  <i class="node" data-s="correct" style="background:var(--ink-1)"></i>
  <div class="probe-head"><span class="hang">Q3</span><span class="label">Predict before you touch the lab</span></div>
  <p class="probe-q">The ball starts at ${m('\\theta_0 = (-5.2,\\ 1.5)')} on this valley, with ${m('\\eta = 0.09')}. Where is it after 3 steps? Place your mark on the map or type it.</p>
  ${predictInset()}
  <div class="probe-ans" style="margin-top:12px">
    <span class="reading">${lock}<span class="t">θ₁ =</span><span class="v">−3.30</span></span>
    <span class="reading">${lock}<span class="t">θ₂ =</span><span class="v">0.60</span></span>
    <span class="id">committed 10:38 · the lab below measured it</span>
  </div>
</div>`

const lab = `<div class="wide">${labPanel({ width: 700, upto: 37, q3: true, id: 'surf', head: '<span class="chip">opened by Q3</span>' })}</div>`

const tutor = `
<aside class="tutor sn-like" aria-label="Tutor">
  <div class="tutor-head">${icon('tutor')}<span class="label" style="color:var(--ink-1)">Tutor</span><div class="right"><span class="id">${kbd('T')} toggle</span></div></div>
  <div class="tutor-ctx">Asks before it tells. Sees §1–§2 and your answers to Q1–Q3. Q4 is open, so it will not give Q4’s answer.</div>
  <div class="turns">
    <div class="turn me"><div class="who">You</div><div class="body">Why does −1 matter? Isn’t any negative factor already bad?</div></div>
    <div class="turn tu"><div class="who">Tutor</div><div class="body">Try one. Start at ${m('\\theta_2 = 1')} with a factor of ${m('-0.5')} and write the next three values. Is ${m('\\theta_2')} heading toward 0 or away from it?</div><div class="cite">↳ uses eq. (1), §1</div></div>
  </div>
  <div class="tutor-in"><span>Reply or ask</span>${kbd('↵')}</div>
  <div class="tutor-foot">Optional, off by default. Runs on your own API key from Settings; the request goes from this browser to your provider.</div>
</aside>`

const q4 = (state) => `
${state === 'open' ? tutor : ''}
<div class="probe" id="q4">
  <i class="node" data-s="open"></i>
  <div class="probe-head"><span class="hang">Q4</span><span class="label" style="color:var(--ink-1)">Before reading on · now</span></div>
  <p class="probe-q">Raise ${m('\\eta')} slowly from 0. Which factor reaches ${m('-1')} first, and at what ${m('\\eta')}?</p>
  <div class="choices" role="radiogroup" aria-label="Q4 which factor" style="max-width:520px">
    <div class="choice" role="radio" aria-checked="false"><span class="key">1</span><span>${m('1-2\\eta')}, along the valley</span><span></span></div>
    <div class="choice" data-state="selected" role="radio" aria-checked="true"><span class="key">2</span><span>${m('1-20\\eta')}, across the valley</span><span></span></div>
  </div>
  <div class="probe-ans" style="margin-top:10px">
    <div class="field is-focus"><span class="pre">at&nbsp;<span class="sym">η</span>&nbsp;=</span><span class="in">0.1<span class="caret"></span></span></div>
  </div>
  <div class="probe-ctl">
    <button class="btn btn-primary btn-sm" type="button">Commit answer ${kbd('↵')}</button>
    <button class="showme" type="button">${icon('eye')}Show me ${kbd('⇧', 'S')}</button>
    <span class="note">Show me costs nothing. It is recorded in your chain.</span>
  </div>
</div>
<div class="sealed" role="region" aria-label="Sealed until Q4 is committed">
  <span class="label tag" style="color:var(--ink-1)">${icon('lock', 'icon')} Sealed until you commit Q4</span>
  <span class="what tag">2 paragraphs · 1 equation · 1 side note · about 2 min</span>
</div>`

const ahead = `
<ol class="ahead" aria-label="Still sealed">
  <li><span class="n">Q5</span><span>How many steps does the flat direction need?</span><svg class="lock" viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg></li>
  <li><span class="n">§3</span><span>Why the flattest direction sets the speed</span><svg class="lock" viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg></li>
  <li><span class="n">§4</span><span>Linear regression, with its limit computed</span><svg class="lock" viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg></li>
  <li><span class="n">§5</span><span>Reading the learning rate off a loss curve</span><svg class="lock" viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg></li>
  <li><span class="n">P</span><span>Practice · 6 items, then 4 cards enter review</span><svg class="lock" viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg></li>
</ol>`

const chainOpen = [
  ['correct', 'Q1', 'One step from θ = 3', '✓'], ['branch', 'Q2', 'A larger step, η = 1.5', 'A→✓'], ['correct', 'Q3', 'Predict 3 steps', 'Δ1.43'],
  ['open', 'Q4', 'Which factor hits −1', 'now'], ['sealed', 'Q5', 'How slow is the flat way', '—'],
]
const secsOpen = [['§1', 'One step on a bowl'], ['§2', 'Every direction gets its own factor', 'cur'], ['§3', 'The flattest direction sets the speed', 'locked'], ['§4', 'Linear regression, limit computed', 'locked'], ['§5', 'Reading η off a loss curve', 'locked'], ['P', 'Practice', 'locked']]
const objs = (done) => [
  ['O1', 'Derive the update from a first-order Taylor expansion', done >= 1 ? 'done' : ''],
  ['O2', 'Compute the largest stable η from the Hessian', done >= 2 ? 'done' : ''],
  ['O3', 'Predict η’s regime from a loss curve', done >= 3 ? 'done' : ''],
  ['O4', 'Implement batch gradient descent for linear regression', done >= 4 ? 'done' : ''],
]

export function lessonOpen() {
  const body = `
<div class="ruler-band"><div class="ruler-in">
  <div class="crumb"><a href="track.html" style="color:inherit;text-decoration:none">ml</a> / <b>ml.gradient-descent</b></div>
  ${ruler({ at: 11.4, states: ['correct', 'branch', 'correct', 'open', 'sealed', 'sealed'], endLabel: '11<span>/24 min</span>' })}
</div></div>
<div class="lw">
  ${rail({ chain: chainOpen, secs: secsOpen, objs: objs(0) })}
  <article class="main" aria-labelledby="t">
    <header>${headerTpl(objs(0)).replace('<h1 class="lesson-h1">', '<h1 class="lesson-h1" id="t">')}</header>
    <div class="prose spine-host" style="margin-top:28px">
      ${q1}
      ${opening}
      ${q2}
      ${sec2}
      ${q3}
      ${lab}
      ${q4('open')}
      ${ahead}
    </div>
  </article>
</div>`
  return page('Gradient descent and the learning rate · Derive', 'map', body, { extraHead: `<style>${css}</style>`,
    status: statusbar([`<span>lesson <b>ml.gradient-descent</b> · Q4 open</span>`], [`<span class="hide-sm">${kbd('J')} ${kbd('K')} next / previous question</span>`]) })
}

// --- Second half of the lesson, after the chain is complete -----------------
const recordBlock = `
<div class="record">
  <div class="rh"><span class="label" style="color:var(--ink-1)">Your chain in this lesson</span><span class="right id">kept with your progress · feeds review</span></div>
  <table>
    <tr><td style="width:44px"><span class="q">Q1</span></td><td>Where one step of ${m('\\eta=0.5')} lands from ${m('\\theta=3')}</td><td class="mono">0 · first try</td></tr>
    <tr><td><span class="q">Q2</span></td><td>What a larger step does</td><td class="mono">A · follow-up −6 ✓</td></tr>
    <tr><td><span class="q">Q3</span></td><td>Position after 3 steps at ${m('\\eta = 0.09')}</td><td class="mono">off by 1.43 (sign of θ₂)</td></tr>
    <tr><td><span class="q">Q4</span></td><td>Which factor reaches ${m('-1')} first</td><td class="mono">shown · recorded</td></tr>
    <tr><td><span class="q">Q5</span></td><td>Steps for the flat direction at ${m('\\kappa = 1000')}</td><td class="mono">2,300 · first try</td></tr>
  </table>
</div>`

const q5 = `
<div class="probe">
  <i class="node" data-s="correct"></i>
  <div class="probe-head"><span class="hang">Q5</span><span class="label">Before reading on</span></div>
  <p class="probe-q">Just under the limit, at ${m('\\eta \\approx 2/\\lambda_{\\max}')}, the flat direction shrinks by ${m('1 - 2\\lambda_{\\min}/\\lambda_{\\max}')} per step. If the valley were 1,000 times steeper across than along, about how many steps would the flat direction need to shrink 100×? Use ${m('(1-x)^n \\approx e^{-nx}')}.</p>
  <div class="probe-ans">
    <span class="reading">${lock}<span class="t">n ≈</span><span class="v">2,300</span><span class="t">steps</span></span>
    <span class="mark-ok">${icon('check', 'gl')} within 10%</span><span class="id">${m('n = \\ln 100 \\,/\\, 0.002 \\approx 2{,}303')}</span>
  </div>
</div>`

const idea = `
<div class="plain" style="margin-top:28px">
  <span class="label">Stated plainly · the idea of this lesson</span>
  <p>Gradient descent multiplies the error along each eigenvector of the Hessian by ${m('1-\\eta\\lambda_i')} per step. The steepest direction sets stability: the method converges only if</p>
  ${eq('0 \\;<\\; \\eta \\;<\\; \\frac{2}{\\lambda_{\\max}}', 3)}
  <p>The flattest direction sets speed. At the best fixed step, ${m('\\eta^* = 2/(\\lambda_{\\min}+\\lambda_{\\max})')}, the slowest error shrinks by ${m('(\\kappa-1)/(\\kappa+1)')} per step, where ${m('\\kappa = \\lambda_{\\max}/\\lambda_{\\min}')} is the <strong>condition number</strong>.</p>
</div>`

const sec3 = `
<h2><span class="hang">§3</span>Why the flattest direction sets the speed</h2>
<aside class="sn"><span class="fn">3</span>On neural networks the curvature is not fixed. Full-batch gradient descent drives ${m('\\lambda_{\\max}')} up until it hovers near ${m('2/\\eta')}, and training keeps making progress anyway. Why this works is not settled.<span class="src">Cohen, Kaur, Li, Kolter, Talwalkar. ICLR 2021. arXiv:2103.00065</span></aside>
<p>On the lab surface ${m('\\kappa = 10')} and the best factor is ${m('9/11 \\approx 0.82')}: 23 steps to shrink the error 100×. At ${m('\\kappa = 1000')} the factor is 0.998 and the same reduction takes about 2,300 steps. Nothing about the minimum changed; only the ratio of curvatures.<span class="fn">3</span></p>
<p>This is the reason to standardise input features for linear models: unequal feature scales are unequal curvatures. Adaptive optimizers attack the same problem one parameter at a time; that is <span class="id">dl.optimizers</span>.</p>`

const sec4 = `
<h2><span class="hang">§4</span>Linear regression, with its limit computed</h2>
<aside class="sn"><span class="fn">4</span>The range test: train briefly at learning rates spaced 3× apart and watch where the loss turns upward.<span class="src">Smith. WACV 2017. arXiv:1506.01186</span></aside>
<p>For mean squared error ${m('L(w) = \\tfrac{1}{n}\\lVert Xw - y\\rVert^2')} the Hessian is the constant ${m('\\tfrac{2}{n}X^\\top X')}, so the stable range is known before training starts:</p>
<figure class="code" aria-label="Python code">
  <div class="code-head"><span class="id" style="color:var(--ink-2)">fit.py</span><div class="right"><span class="id">Python 3 · NumPy</span><button class="btn btn-ghost btn-sm" type="button">${icon('copy')}Copy</button></div></div>
  <pre><span class="l"><span class="k">import</span> numpy <span class="k">as</span> np</span><span class="l"> </span><span class="l"><span class="k">def</span> <span class="f">fit</span>(X, y, lr, steps=<span class="n">500</span>):</span><span class="l">    n, d = X.shape</span><span class="l">    H = (<span class="n">2</span> <span class="o">/</span> n) <span class="o">*</span> X.T <span class="o">@</span> X                 <span class="c"># Hessian of MSE: constant</span></span><span class="l hl">    lam_max = np.linalg.eigvalsh(H)[<span class="o">-</span><span class="n">1</span>]   <span class="c"># steepest curvature</span></span><span class="l hl">    <span class="k">assert</span> lr <span class="o">&lt;</span> <span class="n">2</span> <span class="o">/</span> lam_max, <span class="s">f"lr must be &lt; {2 / lam_max:.4f}"</span></span><span class="l"> </span><span class="l">    w = np.zeros(d)</span><span class="l">    <span class="k">for</span> _ <span class="k">in</span> range(steps):</span><span class="l">        w <span class="o">-=</span> lr <span class="o">*</span> (<span class="n">2</span> <span class="o">/</span> n) <span class="o">*</span> X.T <span class="o">@</span> (X <span class="o">@</span> w <span class="o">-</span> y)</span><span class="l">    <span class="k">return</span> w</span></pre>
</figure>
<p style="margin-top:18px">Computing ${m('\\lambda_{\\max}')} costs about as much as solving least squares directly, so on large models nobody does. You find the edge by experiment: raise ${m('\\eta')} 3× per short run until the loss diverges, then back off.<span class="fn">4</span></p>`

function small(title, sub, vals, cls, ymax = 1e8, ymin = 1e-6) {
  const W = 220, H = 96, pl = 34, pt = 6, w = W - pl - 6, h = H - pt - 16
  const Y = v => pt + (1 - (Math.log10(Math.max(v, ymin)) - Math.log10(ymin)) / (Math.log10(ymax) - Math.log10(ymin))) * h
  const pts = vals.map((v, i) => `${(pl + (i / 80) * w).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')
  let g = ''
  for (const e of [-6, -2, 2, 6]) g += `<line class="gr" x1="${pl}" x2="${pl + w}" y1="${Y(10 ** e)}" y2="${Y(10 ** e)}" stroke="var(--plot-grid)"/><text class="ax-tick" x="${pl - 4}" y="${Y(10 ** e) + 3}" text-anchor="end">10${String(e).replace('-', '⁻').replace('6', '⁶').replace('2', '²')}</text>`
  return `<figure><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${g}<polyline class="lt ${cls}" points="${pts}"/><text class="ax-tick" x="${pl}" y="${H - 3}">0</text><text class="ax-tick" x="${pl + w}" y="${H - 3}" text-anchor="end">80 steps</text></svg><figcaption><b>${title}</b>${sub}</figcaption></figure>`
}

export function lessonEnd({ L, gd }) {
  const t0 = [-5.2, 1.5]
  const loss = lr => gd(t0, lr, 80).map(([a, b]) => L(a, b))
  const sec5 = `
<h2><span class="hang">§5</span>Reading the learning rate off a loss curve</h2>
<p>You rarely see the surface. You see the loss, on a log scale, and its shape tells you which side of the limit you are on. Same valley, same start, three values of <span style="white-space:nowrap">${m('\\eta')}:</span></p>
<div class="smalls wide" style="width:var(--prose);margin:16px 0 12px">
  ${small('η = 0.005: too small', 'A straight, shallow line. Still at L = 12.9 after 37 steps.', loss(0.005), '')}
  ${small('η = 0.09: near the best', 'Falls 10⁶× in 37 steps, with a small sawtooth from θ₂ flipping.', loss(0.09), '')}
  ${small('η = 0.105: past 2/λmax', 'Falls for two steps, then climbs to 10⁸ by step 80.', loss(0.105), '')}
</div>`

  const practice = `
<div class="practice-h"><span class="hang" style="position:static;font-size:12px;color:var(--ink-4)">P</span><h2 class="h2" style="margin:0">Practice</h2><span class="id">6 items · about 8 min · your results set the review schedule</span></div>
<div class="item">
  <div class="item-h"><span class="label" style="color:var(--ink-1)">1 / 6 · numeric</span><span class="chip">objective 2</span></div>
  <p class="item-q">The Hessian of a quadratic loss has eigenvalues 0.5, 3 and 40. What is the largest learning rate for which gradient descent converges from every starting point?</p>
  <div class="probe-ans"><div class="field is-correct"><span class="pre"><span class="sym">η</span>&nbsp;&lt;</span><span class="in">0.05</span></div><span class="mark-ok">${icon('check', 'gl')} correct</span></div>
  <div class="fb ok" style="margin-top:12px">${icon('check', 'gl')}<div>${m('2/\\lambda_{\\max} = 2/40 = 0.05')}. The other eigenvalues do not limit stability. The smallest sets the speed: at ${m('\\eta = 0.049')} the 0.5 direction shrinks by only ${m('1 - 0.049\\times 0.5 \\approx 0.976')} per step.</div></div>
</div>
<div class="item">
  <div class="item-h"><span class="label" style="color:var(--ink-1)">2 / 6 · diagnose</span><span class="chip">objective 3</span></div>
  <p class="item-q">A run’s training loss falls from 2.31 to 0.84 over 1,800 steps, then jumps to NaN within 40 steps. What is the most likely cause?</p>
  <div class="choices">
    <div class="choice" data-state="wrong"><span class="key">A</span><span>Overfitting: the model has memorised the training set.</span><span class="verdict">your answer ✕</span>
      <div class="why"><b>Misconception: “NaN means overfitting.”</b> Overfitting shows as validation loss rising while training loss keeps falling. It does not make the training loss explode.</div></div>
    <div class="choice" data-state="correct"><span class="key">B</span><span>Curvature grew until ${m('\\eta\\lambda_{\\max}')} passed 2; lower ${m('\\eta')} or add warmup.</span><span class="verdict">answer ✓</span>
      <div class="why">Training sharpens the loss as it goes (side note 3). Once ${m('\\eta\\lambda_{\\max} > 2')} the steepest direction grows geometrically and overflows within tens of steps.</div></div>
    <div class="choice" data-state="dim"><span class="key">C</span><span>The model converged and the updates have nothing left to do.</span><span class="verdict">misconception</span>
      <div class="why">“Convergence can blow up.” Near a minimum the gradient is small, so updates shrink.</div></div>
    <div class="choice" data-state="dim"><span class="key">D</span><span>${m('\\eta')} is too small to escape a saddle point.</span><span class="verdict">misconception</span>
      <div class="why">“Small steps diverge.” A small ${m('\\eta')} stalls a run; it cannot make the loss jump.</div></div>
  </div>
</div>
<ol class="item-rows" style="border-bottom:1px solid var(--line)">
  <li><span class="n">3 / 6</span><span class="k">find the bug</span><span><code>fit()</code> diverges on unscaled features</span><span class="mark-ok">${icon('check', 'gl')}</span></li>
  <li><span class="n">4 / 6</span><span class="k">derive</span><span>The first-order decrease ${m('\\eta\\lVert\\nabla L\\rVert^2')}</span><span class="id">self-graded: good</span></li>
  <li><span class="n">5 / 6</span><span class="k">predict</span><span>Which loss curve was run at ${m('\\eta = 0.2')}?</span><span class="mark-ok">${icon('check', 'gl')}</span></li>
  <li><span class="n">6 / 6</span><span class="k">numeric</span><span>Steps to shrink the flat direction 100× at ${m('\\kappa = 50')}</span><span class="mark-no">${icon('cross', 'gl')} 230 (≈ 58)</span></li>
</ol>`

  const cards = `
<h2 style="margin-top:56px"><span class="hang">R</span>Entering your review queue</h2>
<p style="margin-bottom:6px">Five cards: four from this lesson and one from your mistake on item 2. Item 6 comes back tomorrow as a new numeric item with different numbers. First due Friday 18 December; your answers today set the intervals.</p>
<div class="cards">
  <div class="rcard"><div class="top"><span class="label">What is</span><span class="right id">due Fri 18 Dec</span></div><div class="f">Gradient descent on a quadratic converges only if ${m('\\eta')} is below what?</div><div class="b">${m('2/\\lambda_{\\max}')}</div></div>
  <div class="rcard"><div class="top"><span class="label">Why</span><span class="right id">due Sat 19 Dec</span></div><div class="f">Why does a large condition number slow gradient descent even at the best fixed ${m('\\eta')}?</div><div class="b">The steepest direction caps ${m('\\eta')}, so the flattest one shrinks by only ${m('(\\kappa-1)/(\\kappa+1)')} per step.</div></div>
  <div class="rcard"><div class="top"><span class="label">What would happen if</span><span class="right id">due Fri 18 Dec</span></div><div class="f">A run is stable at ${m('\\eta\\lambda_{\\max} = 1.2')}. What happens if you double ${m('\\eta')}?</div><div class="b">${m('\\eta\\lambda_{\\max} = 2.4')}: the steepest direction grows 1.4× per step and the loss diverges.</div></div>
  <div class="rcard"><div class="top"><span class="label">Implement</span><span class="right id">due Sun 20 Dec</span></div><div class="f">Write the gradient of ${m('\\tfrac1n\\lVert Xw-y\\rVert^2')}.</div><div class="b">${m('\\tfrac2n X^\\top(Xw-y)')}</div></div>
  <div class="rcard mistake"><div class="top"><span class="label c-wrong">From your mistake</span><span class="right id">due Fri 18 Dec</span></div><div class="f">Training loss falls for 1,800 steps, then NaN within 40. Overfitting or instability, and what tells you?</div><div class="b">Instability. Overfitting raises validation loss; it never makes training loss explode.</div></div>
</div>`

  const sources = `
<h2 style="margin-top:56px"><span class="hang">S</span>Sources</h2>
<ol class="sources">
  <li><span class="n">1</span><span>A.-L. Cauchy (1847). Méthode générale pour la résolution des systèmes d’équations simultanées. <i>Comptes rendus de l’Académie des sciences</i> 25.</span></li>
  <li><span class="n">2</span><span>B. T. Polyak (1964). Some methods of speeding up the convergence of iteration methods. <i>USSR Computational Mathematics and Mathematical Physics</i> 4(5).</span></li>
  <li><span class="n">3</span><span>S. Boyd, L. Vandenberghe (2004). <i>Convex Optimization</i>, §9.3. Cambridge University Press.</span></li>
  <li><span class="n">4</span><span>G. Goh (2017). Why momentum really works. <i>Distill</i>.</span></li>
  <li><span class="n">5</span><span>L. N. Smith (2017). Cyclical learning rates for training neural networks. WACV. <span class="id">arXiv:1506.01186</span></span></li>
  <li><span class="n">6</span><span>D. P. Kingma, J. Ba (2015). Adam: a method for stochastic optimization. ICLR. <span class="id">arXiv:1412.6980</span></span></li>
  <li><span class="n">7</span><span>J. Cohen, S. Kaur, Y. Li, J. Z. Kolter, A. Talwalkar (2021). Gradient descent on neural networks typically occurs at the edge of stability. ICLR. <span class="id">arXiv:2103.00065</span></span></li>
</ol>
<div class="next">
  <div><span class="label">Next on the spine</span><div class="h3" style="margin-top:4px">Mini-batches and noise</div><div class="id" style="margin-top:2px">ml.sgd · 22 min · 5 questions · lab sgd-noise</div></div>
  <a class="btn btn-primary" href="#">Start ml.sgd ${kbd('N')}</a>
</div>`

  const chainDone = [
    ['correct', 'Q1', 'One step from θ = 3', '✓'], ['branch', 'Q2', 'A larger step, η = 1.5', 'A→✓'], ['correct', 'Q3', 'Predict 3 steps', 'Δ1.43'],
    ['shown', 'Q4', 'Which factor hits −1', 'shown'], ['correct', 'Q5', 'How slow is the flat way', '✓'],
  ]
  const secsDone = [['§1', 'One step on a bowl'], ['§2', 'Every direction gets its own factor'], ['§3', 'The flattest direction sets the speed'], ['§4', 'Linear regression, limit computed'], ['§5', 'Reading η off a loss curve'], ['P', 'Practice · 5 of 6', 'cur']]
  const body = `
<div class="ruler-band"><div class="ruler-in">
  <div class="crumb"><a href="track.html" style="color:inherit;text-decoration:none">ml</a> / <b>ml.gradient-descent</b></div>
  ${ruler({ at: 24, states: ['correct', 'branch', 'correct', 'shown', 'correct', 'correct'], endLabel: '26<span>/24 min · done</span>' })}
</div></div>
<div class="lw">
  ${rail({ chain: chainDone, secs: secsDone, objs: objs(4) })}
  <article class="main">
    <div class="prose">
      <p class="id" style="margin-bottom:12px">↑ §1–§2, Q1–Q4 and the lab are above. This view starts after Q4.</p>
      ${recordBlock}
    </div>
    <div class="prose spine-host" style="margin-top:20px">
      ${q5}
      ${idea}
      ${sec3}
      ${sec4}
      ${sec5}
      ${practice}
      ${cards}
      ${sources}
    </div>
  </article>
</div>`
  return page('Gradient descent and the learning rate, end · Derive', 'map', body, { extraHead: `<style>${css}</style>`,
    status: statusbar([`<span>lesson <b>ml.gradient-descent</b> · complete · 5 cards queued</span>`]) })
}
