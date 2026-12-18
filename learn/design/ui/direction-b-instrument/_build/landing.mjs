import { head, icon, kbd, mark, tex, statusbar } from './lib.mjs'
import { labPredict, labPredictCss, labCss } from './lab.mjs'
import { phases, tracks, counts } from './data.mjs'
const m = s => tex(s)

const css = `
.lbar { display: flex; align-items: center; gap: 24px; height: 56px; padding: 0 var(--page-pad); border-bottom: 1px solid var(--line); }
.lbar nav { display: flex; gap: 22px; margin-left: 12px; font-weight: 500; }
.lbar nav a { color: var(--ink-3); text-decoration: none; } .lbar nav a:hover { color: var(--ink-1); }
.lbar .tools { margin-left: auto; display: flex; gap: 8px; align-items: center; }
.wrap { max-width: 1376px; margin: 0 auto; padding: 0 var(--page-pad); }
.hero { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 56px; padding: 56px 0 64px; align-items: start; }
.display { font: 600 58px/60px var(--font-ui); letter-spacing: -0.035em; color: var(--ink-1); margin: 18px 0 24px; text-wrap: balance; }
.deck { font: 400 19px/30px var(--font-text); color: var(--ink-2); max-width: 34em; }
.deck b { color: var(--ink-1); font-weight: 600; }
.ctas { display: flex; gap: 10px; margin-top: 30px; flex-wrap: wrap; }
.facts { display: grid; grid-template-columns: repeat(4, auto); justify-content: start; gap: 28px; margin-top: 36px; padding-top: 18px; border-top: 1px solid var(--line); }
.sec { padding: 64px 0; border-top: 1px solid var(--line); }
.sec-h { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 56px; margin-bottom: 28px; align-items: end; }
.sec-h p { font: 400 17px/27px var(--font-text); color: var(--ink-2); max-width: 36em; }
.sec-n { font: 500 11px/1 var(--font-mono); color: var(--ink-3); margin-bottom: 10px; display: block; }
.timing { width: 100%; height: auto; }
.timing .row-l { font: 500 10.5px/1 var(--font-mono); fill: var(--ink-3); letter-spacing: .06em; }
.timing .base { stroke: var(--line-2); }
.timing .sig { fill: none; stroke: var(--ink-1); stroke-width: 1.5; }
.timing .sig-dim { fill: none; stroke: var(--ink-3); stroke-width: 1.5; }
.timing .blk { fill: var(--surface-2); stroke: var(--line-2); }
.timing .blk-seal { fill: url(#th); stroke: var(--line-control); stroke-dasharray: 3 2; }
.timing .t { font: 400 10.5px/1 var(--font-mono); fill: var(--ink-2); }
.timing .tq { font: 500 10.5px/1 var(--font-mono); fill: var(--ink-1); }
.timing .tick { stroke: var(--ink-4); }
.timing .tt { font: 400 10px/1 var(--font-mono); fill: var(--ink-3); }
.timing .ann { font: 400 12px/1 var(--font-ui); fill: var(--ink-3); }
.timing .rv { fill: var(--ink-2); }
.phase-strip { display: grid; grid-template-columns: 0.7fr repeat(9, 1fr); border: 1px solid var(--line-2); border-radius: var(--r-2); overflow: hidden; }
.phase-strip > div { padding: 12px 12px 14px; border-right: 1px solid var(--line); display: grid; gap: 8px; align-content: start; min-height: 168px; background: var(--surface); }
.phase-strip > div:last-child { border-right: 0; }
.phase-strip .pn { font: 500 11px/1 var(--font-mono); color: var(--ink-1); }
.phase-strip .pt { font: 600 13px/17px var(--font-ui); color: var(--ink-1); }
.phase-strip .tr { font: 400 11.5px/16px var(--font-mono); font-stretch: 87.5%; color: var(--ink-2); display: flex; justify-content: space-between; gap: 6px; }
.phase-strip .tr span:last-child { color: var(--ink-3); }
.phase-strip .ph { margin-top: auto; font: 400 10.5px/1 var(--font-mono); color: var(--ink-3); }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.qcard { border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--surface); padding: 18px 20px; }
.ds { width: 100%; border-collapse: collapse; }
.ds td { padding: 11px 0; border-bottom: 1px solid var(--line); font-size: 14px; vertical-align: baseline; }
.ds td:first-child { width: 46%; color: var(--ink-3); font: 500 11px/1 var(--font-mono); letter-spacing: .07em; text-transform: uppercase; }
.ds td:last-child { font: 500 14px/20px var(--font-mono); font-stretch: 87.5%; color: var(--ink-1); }
.ds td small { font: 400 12px/1 var(--font-ui); color: var(--ink-3); margin-left: 8px; }
.start { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; }
.start .opt { border: 1px solid var(--line-2); border-radius: var(--r-2); padding: 18px 20px; display: grid; gap: 10px; align-content: start; background: var(--surface); }
.start .opt.pri { border-color: var(--ink-1); }
.start .opt p { font: 400 15px/23px var(--font-text); color: var(--ink-2); }
.term { font: 400 12.5px/20px var(--font-mono); font-stretch: 87.5%; color: var(--ink-1); background: var(--bg-sunken); border: 1px solid var(--line); border-radius: var(--r-2); padding: 10px 12px; }
.term .p { color: var(--ink-4); }
.lfoot { padding: 28px 0 40px; border-top: 1px solid var(--line); display: flex; gap: 24px; font: 400 12px/1 var(--font-mono); color: var(--ink-3); }
${labCss}
${labPredictCss}
@media (max-width: 1023px) { .hero, .sec-h, .two, .start { grid-template-columns: 1fr; } .phase-strip { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 640px) { .display { font-size: 38px; line-height: 42px; } .facts { grid-template-columns: repeat(2, auto); } .lbar nav { display: none; } }
`

function timing() {
  const W = 1376, x0 = 150, x1 = W - 20, H = 250
  const X = t => x0 + (t / 26) * (x1 - x0 - 220)
  const rows = [['QUESTIONS', 30], ['READING', 82], ['LAB', 132], ['PRACTICE', 172], ['REVIEW', 212]]
  let s = `<svg class="timing" viewBox="0 0 ${W} ${H}" role="img" aria-label="Timing diagram of one lesson and the reviews after it"><defs><pattern id="th" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1" height="5" fill="var(--hatch)"/></pattern></defs>`
  for (const [l, y] of rows) s += `<text class="row-l" x="0" y="${y + 4}">${l}</text><line class="base" x1="${x0}" x2="${x1}" y1="${y + 12}" y2="${y + 12}"/>`
  // minute ticks
  for (let t = 0; t <= 26; t += 2) s += `<line class="tick" x1="${X(t)}" x2="${X(t)}" y1="${H - 18}" y2="${H - 12}"/><text class="tt" x="${X(t)}" y="${H - 2}" text-anchor="middle">${t}</text>`
  s += `<text class="tt" x="${X(26) + 12}" y="${H - 2}">min</text>`
  // question pulses: commit → unseal
  const qs = [[0.2, 'Q1'], [2.6, 'Q2'], [7.4, 'Q3'], [11, 'Q4'], [15, 'Q5']]
  let d = `M${x0} 42`
  for (const [t] of qs) d += `H${X(t)}V22H${X(t) + 18}V42`
  d += `H${X(26)}`
  s += `<path class="sig" d="${d}"/>`
  for (const [t, n] of qs) s += `<text class="tq" x="${X(t) + 2}" y="15">${n}</text>`
  // follow-up branch on Q2
  s += `<path class="sig-dim" d="M${X(2.6) + 18} 42 V30 H${X(2.6) + 34} V42"/><text class="t" x="${X(2.6) + 38}" y="34">follow-up</text>`
  // reading blocks, each unsealed by the question before it
  const rd = [[0.6, 2.4], [3.6, 7.2], [11.8, 14.6], [15.6, 18.6]]
  for (const [a, b] of rd) s += `<rect class="blk" x="${X(a)}" y="78" width="${X(b) - X(a)}" height="16" rx="2"/>`
  s += `<rect class="blk-seal" x="${X(11.8)}" y="98" width="${X(14.6) - X(11.8)}" height="0"/>`
  s += `<text class="t" x="${X(0.6) + 6}" y="90">§1</text><text class="t" x="${X(3.6) + 6}" y="90">stated plainly · §2</text><text class="t" x="${X(11.8) + 6}" y="90">§3 · §4</text><text class="t" x="${X(15.6) + 6}" y="90">the idea · §5</text>`
  s += `<rect class="blk" x="${X(7.6)}" y="128" width="${X(10.8) - X(7.6)}" height="16" rx="2"/><text class="t" x="${X(7.6) + 6}" y="140">predict → run</text>`
  s += `<rect class="blk" x="${X(19)}" y="168" width="${X(26) - X(19)}" height="16" rx="2"/><text class="t" x="${X(19) + 6}" y="180">6 items · misconceptions named</text>`
  // reviews: later days, off the minute axis
  const rx = X(26) + 34
  s += `<line class="base" x1="${X(26)}" x2="${x1}" y1="224" y2="224" stroke-dasharray="2 3"/>`
  ;[['+1 d', 0], ['+3 d', 1], ['+8 d', 2], ['+21 d', 3]].forEach(([l, i]) => { const x = rx + i * 48; s += `<rect class="rv" x="${x}" y="212" width="6" height="12"/><text class="t" x="${x + 10}" y="222">${l}</text>` })
  s += `<text class="ann" x="${X(19)}" y="216" text-anchor="start">4–5 cards, spaced by FSRS</text>`
  s += `</svg>`
  return s
}

export function landingPage() {
  const strip = phases.map(ph => {
    const ts = tracks.filter(t => t.phase === ph.n)
    const mins = ts.flatMap(t => t.lessons).filter(l => !l.e).reduce((s, l) => s + l.min, 0)
    return `<div><span class="pn">${ph.n}</span><span class="pt">${ph.name}</span>${ts.map(t => `<span class="tr"><span>${t.id}</span><span>${t.lessons.length}</span></span>`).join('')}<span class="ph">${(mins / 60).toFixed(1)} h</span></div>`
  }).join('')
  return `${head('Derive · an open-source school for AI', `<style>${css}</style>`)}
<body>
<header class="lbar">
  <a class="brand" href="landing.html">${mark}<span>Derive</span></a>
  <nav aria-label="Main"><a href="map.html">Map</a><a href="#method">Method</a><a href="#placement">Placement test</a><a href="#source">Source</a></nav>
  <div class="tools"><button class="icon-btn" aria-label="Switch theme">${icon('theme')}</button><a class="btn btn-secondary btn-sm" href="today.html">Start lesson 1</a></div>
</header>
<main class="wrap">
  <section class="hero">
    <div>
      <span class="label">Open-source school for AI · no account · runs offline</span>
      <h1 class="display">A school for AI where you answer before you read.</h1>
      <p class="deck">Derive takes a programmer with no machine learning to the level of the people who train and ship frontier models. Every lesson is a chain of questions you can reason out from what you already know; <b>each answer you commit unseals the text that explains it</b>. Wrong answers get a follow-up question, not a correction.</p>
      <div class="ctas">
        <a class="btn btn-primary btn-lg" href="lesson.html">Start at lesson 1 ${kbd('↵')}</a>
        <a class="btn btn-secondary btn-lg" href="#placement">Take the placement test · 40 min</a>
      </div>
      <div class="facts">
        <div class="ro"><span class="label">Lessons</span><span class="ro-v">${counts.total}</span></div>
        <div class="ro"><span class="label">Tracks</span><span class="ro-v">16</span></div>
        <div class="ro"><span class="label">Labs</span><span class="ro-v">25</span></div>
        <div class="ro"><span class="label">Spine</span><span class="ro-v">190<span class="ro-u">h</span></span></div>
      </div>
    </div>
    <div>${labPredict({ width: 760, height: 360 })}</div>
  </section>

  <section class="sec" id="method">
    <div class="sec-h"><div><span class="sec-n">01</span><h2 class="h2">One lesson, on a timing diagram</h2></div>
      <p>The first thing in every lesson is a question. The text that answers it stays sealed until you commit an answer or press Show me, which is free and recorded. A lab asks for a prediction before it lets you touch it. Review cards come back on the days your memory needs them.</p></div>
    ${timing()}
  </section>

  <section class="sec">
    <div class="sec-h"><div><span class="sec-n">02</span><h2 class="h2">The path, from vectors to interviews</h2></div>
      <p>Ten phases, sixteen tracks; hours are core reading on the spine. The spine is the shortest route to a job as an ML or AI engineer; electives fill gaps. Prove a track on the placement test and it is marked done.</p></div>
    <div class="phase-strip">${strip}</div>
    <p style="margin-top:14px"><a href="map.html">Open the full map with prerequisites →</a></p>
  </section>

  <section class="sec">
    <div class="sec-h"><div><span class="sec-n">03</span><h2 class="h2">What a wrong answer gets you</h2></div>
      <p>Not a red cross. A second question that makes the flaw visible, then the explanation. This is Q2 of <span class="id">ml.gradient-descent</span>, as a learner who picked A saw it.</p></div>
    <div class="two">
      <div class="qcard">
        <span class="label">Q2 · before reading on</span>
        <p class="probe-q" style="margin-top:8px">${m('L=\\theta^2')}, you stand at ${m('\\theta = 3')} where the slope is 6, and ${m('\\eta = 0.5')} landed exactly on the minimum. What does a larger step, ${m('\\eta = 1.5')}, do?</p>
        <div class="choices">
          <div class="choice" data-state="committed"><span class="key">A</span><span>It reaches 0 sooner: a bigger step covers more ground.</span><span class="verdict">your answer</span></div>
          <div class="choice" data-state="dim"><span class="key">B</span><span>It lands at ${m('\\theta=-6')}, farther from 0 than where it started.</span><span></span></div>
        </div>
      </div>
      <div class="qcard">
        <span class="label">${icon('branch', 'icon')} Follow-up, instead of a correction</span>
        <p class="probe-q" style="margin-top:8px">Work out the step. The slope at ${m('\\theta = 3')} is 6, so ${m('\\eta = 1.5')} moves you ${m('1.5\\times 6 = 9')} to the left. Where do you land, and is that closer to 0 than 3 was?</p>
        <div class="probe-ans"><span class="reading"><span class="t">θ =</span><span class="v">−6</span></span><span class="reading"><span class="v" style="font-family:var(--font-ui);font-size:14px">farther</span></span><span class="mark-ok">${icon('check', 'gl')} then the text unseals</span></div>
      </div>
    </div>
  </section>

  <section class="sec">
    <div class="sec-h"><div><span class="sec-n">04</span><h2 class="h2">Datasheet</h2></div><p>What you get, measured. Numbers are for the first release.</p></div>
    <div class="two">
      <table class="ds"><tbody>
        <tr><td>Lessons · tracks · phases</td><td>${counts.total} · 16 · 10</td></tr>
        <tr><td>Questions before explanations</td><td>3–7 per lesson<small>≈ 560 in all</small></td></tr>
        <tr><td>Labs</td><td>25<small>one insight each, keyboard operable</small></td></tr>
        <tr><td>Practice items</td><td>≈ 1,300<small>over half numeric, derive, debug or predict</small></td></tr>
        <tr><td>Review</td><td>FSRS · target recall 0.90<small>≈ 15 min a day</small></td></tr>
        <tr><td>Spine · elite path</td><td>≈ 190 h · ≈ 320 h<small>capstones included</small></td></tr>
      </tbody></table>
      <table class="ds"><tbody>
        <tr><td>Account</td><td>none<small>progress stays in your browser</small></td></tr>
        <tr><td>Trackers · cookies</td><td>0 · 0</td></tr>
        <tr><td>Sync</td><td>optional · random key<small>server stores a hash and your progress</small></td></tr>
        <tr><td>Tutor</td><td>optional · your API key<small>asks before it tells</small></td></tr>
        <tr><td>JavaScript per lesson</td><td>&lt; 60 KB gzip<small>labs load when you reach them</small></td></tr>
        <tr><td>License</td><td>code MIT · content CC BY-SA 4.0</td></tr>
      </tbody></table>
    </div>
  </section>

  <section class="sec" id="placement">
    <div class="start">
      <div class="opt pri"><span class="label">New to ML</span><div class="h3">Start at lesson 1</div><p><span class="id">start.method</span>, 12 minutes. It opens with a question, like every lesson after it.</p><a class="btn btn-primary" href="lesson.html">Start lesson 1 ${kbd('↵')}</a></div>
      <div class="opt"><span class="label">Already working in ML</span><div class="h3">Take the placement test</div><p>40 minutes across 9 tracks. Each track you pass is marked proved and drops out of your path.</p><a class="btn btn-secondary" href="exam.html">Begin placement test</a></div>
      <div class="opt" id="source"><span class="label">Your own copy</span><div class="h3">Clone and run it</div><div class="term"><span class="p">$</span> git clone …/derive &amp;&amp; cd derive<br><span class="p">$</span> pnpm i &amp;&amp; pnpm dev</div><p style="font-size:14px">No Cloudflare account needed to run it locally.</p></div>
    </div>
  </section>
  <footer class="lfoot"><span>Derive v0.1.0</span><span>MIT · CC BY-SA 4.0</span><span>No cookies. No trackers.</span></footer>
</main>
</body></html>`
}
