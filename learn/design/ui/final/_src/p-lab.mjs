// The full-screen lab: gradient-descent-3d (labs.md §4.1) drawn as a Margin plate. Top view, 3D view, lab states.
import { head, page, icon, NAME, md, momentNote, tex } from "./lib.mjs";
import { L } from "./data.mjs";
import { contourView, gdNumbers as G, fader, surface3d, runGD, fBowl, BOWL } from "./figs.mjs";

const LES = L["ml.gradient-descent"];
const css = `
.labpage { max-width: 88rem; margin: 0 auto; padding: var(--s4) var(--gutter) var(--s6); }
.labpage h1 { font-size: var(--fs-h3); }
.labpage .plate__body { grid-template-columns: minmax(0, 1fr) 19rem; }
.stagebox { overflow-x: auto; }
.stagebox svg { max-width: none; }
.contour, .surface { display: block; }
.viewseg { margin-left: var(--s2); }
.poster { position: relative; }
.poster__msg { position: absolute; left: var(--s3); bottom: var(--s3); right: var(--s3); max-width: 26rem; background: var(--paper); border: var(--hair) solid var(--rule-strong); padding: var(--s2) var(--s3); font-size: var(--fs-caption); line-height: var(--lh-note); }
.loadbar { height: 4px; background: var(--paper-sunk); box-shadow: inset 0 0 0 1px var(--rule); margin-top: var(--s1); position: relative; }
.loadbar i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--pen); }
@media (max-width: 1023px) { .labpage .plate__body { grid-template-columns: minmax(0, 1fr); } }
`;

const f3 = (x) => x.toFixed(3).replace("-", "−"), f2 = (x) => x.toFixed(2).replace("-", "−");
const best = G.best, last = best.pts[30];
const gdState = `Plain gradient descent, η 0.0376: step 30 of 30, loss ${f2(G.f30best)}, at (${f2(last[0])}, ${f2(last[1])}). Each step keeps ${f3(1 - 0.0376)} of u and multiplies v by ${f2(1 - 50 * 0.0376)}.`;
const momState = `Momentum, η 0.045, β 0.7: step 30 of 30, loss ${G.f30mom.toPrecision(2)}, at (${f3(G.mom.pts[30][0])}, ${f3(G.mom.pts[30][1])}).`;

const plateHead = (view = "top", full = true, h = "h1") => `<div class="plate__head"><span class="label">Lab</span><${h}>Gradient descent on a narrow valley</${h}>
  <div class="seg viewseg" role="radiogroup" aria-label="View"><label><input type="radio" name="view"${view === "top" ? " checked" : ""}>Top view</label><label><input type="radio" name="view"${view === "3d" ? " checked" : ""}>3D</label></div>
  <span class="tools"><a class="btn btn--quiet" href="lesson.html">${icon("back")}<span class="hide-sm">Back to the lesson</span></a><a class="btn btn--quiet" href="keys.html" aria-label="Keys">?</a></span></div>`;
const insight = () => `<div class="plate__insight"><div><span class="label">The idea</span>A learning rate that is safe in the steepest direction is too small for the shallowest, so plain gradient descent zig-zags down a narrow valley. ${tex("f = \\tfrac12(u^2 + 50v^2)")}, start ${tex("(-4, 1)")}.</div>
  <div><span class="label">Your prediction</span>After 10 steps at ${tex("\\eta = 0.035")}, where is the point? You placed your mark at <span class="pen">(${f2(G.mark[0])}, ${f2(G.mark[1])})</span> on the top view.</div></div>`;

const readouts = (mom = false) => {
  const p = mom ? G.mom.pts[30] : last, loss = mom ? G.f30mom : G.f30best;
  const g = Math.hypot(p[0], 50 * p[1]);
  return `<div class="channels" aria-label="Readouts">
  <div class="channel" data-focus><span class="channel__name"><svg viewBox="0 0 30 10" aria-hidden="true"><path d="M0 5h30" class="ln-pen"/></svg>${mom ? "Momentum" : "Plain gradient descent"}</span><span class="channel__v"><span class="k">loss</span> ${mom ? loss.toPrecision(2) : f2(loss)} <span class="k">at step</span> 30</span><span class="channel__v"><span class="k">‖∇f‖</span> ${f3(g)}</span></div>
  <div class="channel"><span class="channel__name"><svg viewBox="0 0 30 10" aria-hidden="true"><path d="M0 5h30" class="ln-ink2"/></svg>Your prediction run</span><span class="channel__v"><span class="k">η</span> 0.035 <span class="k">steps</span> 10</span><span class="channel__v"><span class="k">loss</span> ${f2(G.fTruth)}</span></div>
  <div class="channel"><span class="channel__name">The surface</span><span class="channel__v"><span class="k">λ</span> 1 and 50 <span class="k">κ</span> 50</span><span class="channel__v"><span class="k">edge 2/λmax</span> 0.04</span></div></div>`;
};

const pvm = () => `<div class="pvm"><span class="label">Prediction against measurement</span>
  <dl><dt>Your mark</dt><dd class="you">(${f2(G.mark[0])}, ${f2(G.mark[1])})</dd><dt>Step 10</dt><dd>(${f2(G.truth[0])}, ${f2(G.truth[1])})</dd><dt>Loss there</dt><dd>${f2(G.fMark)} · ${f2(G.fTruth)}</dd></dl>
  Of the ${f2(G.fMark - G.fTruth)} gap in loss, ${f2(G.missV)} is in v and ${f2(G.missU)} in u. Across the valley each step multiplies v by ${tex("1 - 50 \\times 0.035 = -0.75")}; ten steps leave ${f2(Math.pow(0.75, 10))} of it.</div>`;

const transport = (mom = false) => `<div class="transport"><div class="transport__btns" role="group" aria-label="Run">
    <button class="btn" type="button" aria-label="Reset (R)">${icon("reset")}</button><button class="btn" type="button" aria-label="Play (Space)">${icon("play")}</button><button class="btn" type="button" aria-label="Step (S)">${icon("step")}</button><button class="btn btn--pen" type="button">Run 30 steps</button></div>
  <div class="transport__read"><span><span class="label">Step</span><b>30</b> of 30</span><span><span class="label">Loss</span><b>${mom ? G.f30mom.toPrecision(2) : f2(G.f30best)}</b></span><span><span class="label">Optimizer</span><b>${mom ? "momentum" : "plain"}</b></span></div>
  <div class="transport__keys" aria-hidden="true"><span><kbd>S</kbd> step</span><span><kbd>Space</kbd> play</span><span><kbd>[</kbd> <kbd>]</kbd> η</span><span><kbd>R</kbd> reset</span><span><kbd>F</kbd> full screen</span><span><kbd>?</kbd> keys</span></div></div>`;

const challenge = (passed = false) => `<div class="challenge" aria-labelledby="ch-h">
  <div><span class="label" id="ch-h">Challenge · thirty steps</span><p class="small">Get the loss below 0.01 at step 30, from ${tex("(-4, 1)")}, with any optimizer.</p>
    <div class="ctl-row" style="margin-top:var(--s2)"><div class="seg seg--mono" role="radiogroup" aria-label="Optimizer"><label><input type="radio" name="opt"${passed ? "" : " checked"}>SGD</label><label><input type="radio" name="opt"${passed ? " checked" : ""}>Momentum</label><label><input type="radio" name="opt">Adam</label></div>${passed ? `<span class="small">β <span class="mono">0.7</span></span>` : ""}</div>
    <div style="margin-top:var(--s3);max-width:26rem">${fader({ value: passed ? 0.045 : 0.0376 })}</div></div>
  <div class="challenge__try" aria-live="polite">
    ${passed ? `<div class="challenge__res" data-tone="right">${icon("check")}<div><span class="challenge__t">✓ Passed: loss ${G.f30mom.toPrecision(2)} at step 30</span><p>Momentum, η 0.045, β 0.7. Recorded as evidence that you can use momentum on an ill-conditioned loss. Any β of 0.7 passes for η from 0.026 to 0.067.</p></div></div>`
    : `<div class="challenge__res" data-tone="wrong">${icon("cross")}<div><span class="challenge__t">✕ Loss ${f2(G.f30best)} at step 30</span><p>Plain gradient descent, η 0.0376, a little under the edge of 0.04. Along the valley u shrinks by ${f3(1 - 0.0376)} a step: thirty steps leave ${Math.round(G.uLeft * 100)}% of it. Across, |1 − 50 × 0.0376| = ${f2(G.vFactor)}.</p></div></div>
    <div class="challenge__res" data-tone="wrong">${icon("cross")}<div><span class="challenge__t">✕ Diverged at step 7</span><p>η 0.05, past the hatched edge: v is multiplied by −1.5 each step.</p></div></div>
    <p class="caption">No single learning rate passes with plain descent. Try another optimizer.</p>`}
  </div></div>`;

export function labPage() {
  const body = `
${head({ focus: true, crumbs: [{ t: "Map", href: "map.html" }, { t: md(LES.title), href: "lesson.html" }, { t: "Lab" }], right: `<a class="btn btn--quiet" href="lesson.html">Exit full screen <kbd>F</kbd></a>` })}
<main class="labpage" id="main">
  <figure class="plate" aria-labelledby="lab-cap">
    ${plateHead("top")}
    ${insight()}
    <div class="plate__body">
      <div class="plate__stage"><div class="stagebox">${contourView({ id: "gd1", runs: [{ pts: G.run.pts.slice(0, 11), cls: "ln-ink2", dots: false, label: "η 0.035, your question", labelAt: 10, labelPos: [-2.1, -1.32] }, { pts: best.pts, cls: "ln-pen", dots: true, label: "η 0.0376, step 30" }], mark: G.mark, truth: G.truth, caption: `Top view of the bowl. Your prediction run: 10 steps at η 0.035, ending at (${f2(G.truth[0])}, ${f2(G.truth[1])}); your mark at (${f2(G.mark[0])}, ${f2(G.mark[1])}). Current run: 30 steps at η 0.0376, ending at loss ${f2(G.f30best)}.` })}</div>
        ${readouts()}</div>
      <div class="plate__side">${pvm()}<div><span class="label">What to notice</span>The path crosses the valley at every step and creeps along it. The learning rate that would hurry u along is past the edge for v.</div></div>
    </div>
    ${transport()}
    ${challenge(false)}
    <div class="stateline"><p aria-live="polite">${gdState}</p><details class="astable"><summary>Show as table</summary><table class="tbl"><thead><tr><th class="r">Step</th><th class="r">u</th><th class="r">v</th><th class="r">Loss</th></tr></thead><tbody>${[0, 1, 2, 3, 5, 10, 20, 30].map((k) => `<tr><td class="r">${k}</td><td class="r">${f3(best.pts[k][0])}</td><td class="r">${f3(best.pts[k][1])}</td><td class="r">${f3(best.loss[k])}</td></tr>`).join("")}</tbody></table></details></div>
    <figcaption class="fig__cap" id="lab-cap"><span class="label">Lab</span>Loss surface ${tex("f = \\tfrac12(u^2 + 50v^2)")}: ellipses of equal loss, shaded more strongly toward the minimum; × marks the minimum. Pen blue is yours: your mark, your runs.</figcaption>
  </figure>
</main>`;
  return page({ title: `Lab: gradient descent · ${NAME}`, body, css, live: "Run finished. Loss 0.81 at step 30. Challenge not passed." });
}

export function lab3dPage() {
  const body = `
${head({ focus: true, crumbs: [{ t: "Map", href: "map.html" }, { t: md(LES.title), href: "lesson.html" }, { t: "Lab, 3D" }], right: `<a class="btn btn--quiet" href="lesson.html">Exit full screen <kbd>F</kbd></a>` })}
<main class="labpage" id="main">
  <figure class="plate" aria-labelledby="lab3-cap">
    ${plateHead("3d")}
    <div class="plate__body">
      <div class="plate__stage"><div class="stagebox">${surface3d({ path: G.mom.pts })}</div>
        <p class="caption">Drag to turn the surface, or use the arrow keys; Shift with an arrow tilts it. The same runs as the top view, lifted onto the surface.</p>
        ${readouts(true)}</div>
      <div class="plate__side"><div><span class="label">Why 3D here</span>From the side you see the valley’s walls: steep across v, almost flat along u. Plain descent bounces between the walls; momentum carries speed along the floor.</div>
        <div><span class="label">This view</span>three.js, loaded when you chose 3D: 0.15 MB, once. The top view needs none of it.</div></div>
    </div>
    ${transport(true)}
    ${challenge(true)}
    <div class="stateline"><p aria-live="polite">${momState}</p><details class="astable"><summary>Show as table</summary><table class="tbl"><thead><tr><th class="r">Step</th><th class="r">u</th><th class="r">v</th><th class="r">Loss</th></tr></thead><tbody>${[0, 5, 10, 15, 20, 25, 30].map((k) => `<tr><td class="r">${k}</td><td class="r">${f3(G.mom.pts[k][0])}</td><td class="r">${f3(G.mom.pts[k][1])}</td><td class="r">${G.mom.loss[k].toPrecision(3)}</td></tr>`).join("")}</tbody></table></details></div>
    <figcaption class="fig__cap" id="lab3-cap"><span class="label">Lab, 3D</span>The bowl as a surface, in the ink ramp; the momentum run in pen blue, one dot per step.</figcaption>
  </figure>
</main>`;
  return page({ title: `Lab, 3D · ${NAME}`, body, css, live: "Challenge passed. Loss 0.00029 at step 30." });
}

export function labStatesPage() {
  const small = contourView({ id: "gds", runs: [], caption: "Top view of the bowl with the start point; no path until you answer." });
  const body = `
${head({ crumbs: [{ t: "Map", href: "map.html" }, { t: "Lab states" }] })}
<main class="labpage" id="main">
  <header style="padding-top:var(--s5)"><p class="kicker"><span class="label">States</span></p><h1 class="h1" style="font-size:var(--fs-h1)">Lab states</h1>
    <p class="lead" style="margin-top:var(--s3);max-width:40rem">Before the prediction, while 3D loads, on a phone, without WebGL, and when the lab fails.</p></header>
  <div style="display:grid;gap:var(--s7);margin-top:var(--s6)">
    <section aria-labelledby="ls1"><h2 id="ls1" class="h3">Predict first: the controls wait</h2>
      <div class="plate" style="margin-top:var(--s2)"><div class="plate__head"><span class="label">Lab</span><span class="caption">After 10 steps at η = 0.035, where is the point? Place your mark on the map or type it.</span></div>
        <div class="plate__body"><div class="plate__stage poster"><div class="stagebox">${contourView({ id: "gdp", runs: [], mark: G.mark, caption: "Top view with your mark placed at (−2.60, 0.32); no path until you lock in." })}</div></div>
          <div class="plate__side"><div class="field"><label for="mu">Your mark: u, v</label><div style="display:flex;gap:var(--s1)"><input class="input input--mono" id="mu" value="−2.60" style="max-width:6rem" aria-label="u"><input class="input input--mono" value="0.32" style="max-width:6rem" aria-label="v"></div><p class="field__help">Arrow keys move the mark by 0.1; Shift moves it by 0.01. Enter locks it in.</p></div>
            <div class="actions"><button class="btn btn--pen" type="button">Lock in and run<span class="k">↵</span></button></div>
            <p class="lab-inert">Answer the question to use the controls. <button class="linkbtn" type="button">Skip to the controls</button></p></div></div>
        <div style="margin-top:var(--s3);max-width:26rem" aria-disabled="true" class="ctl">${fader({ value: 0.035, disabled: true, id: "lr0" })}</div></div></section>

    <section aria-labelledby="ls2"><h2 id="ls2" class="h3">3D loading</h2>
      <div class="plate" style="margin-top:var(--s2)">${plateHead("3d", true, "h3")}<div class="plate__stage poster"><div class="stagebox" style="opacity:.55">${surface3d({ id: "s3l" })}</div>
        <div class="poster__msg" role="status">Loading the 3D view: 0.09 of 0.15 MB.<div class="loadbar"><i style="width:60%"></i></div><span style="display:block;margin-top:var(--s1)">This drawing is a still of the surface. The top view works now: <button class="linkbtn" type="button">use the top view</button>.</span></div></div></div></section>

    <section aria-labelledby="ls3"><h2 id="ls3" class="h3">On a phone: 2D first</h2>
      <div class="banner" style="margin-top:var(--s2);max-width:40rem">${icon("info")}<div><p>On small screens the lab opens in the top view. The 3D view is an extra download.</p><div class="actions"><button class="btn" type="button">Show in 3D (0.15 MB)</button></div></div></div></section>

    <section aria-labelledby="ls4"><h2 id="ls4" class="h3">No WebGL</h2>
      <div class="banner" style="margin-top:var(--s2);max-width:40rem">${icon("info")}<div><p>3D needs WebGL, which this browser has turned off. The top view shows the same runs, and every question and challenge works in it.</p></div></div></section>

    <section aria-labelledby="ls5"><h2 id="ls5" class="h3">The lab failed to load</h2>
      <div class="banner" data-tone="wrong" style="margin-top:var(--s2);max-width:40rem" role="alert">${icon("warn")}<div><p><b>The lab did not load.</b> Its question still works: answer it from the picture and the numbers in the text, and the reveal will say what the lab would have shown.</p><div class="actions"><button class="btn" type="button">Try again</button></div></div></div></section>
  </div>
</main>`;
  return page({ title: `Lab states · ${NAME}`, body, css });
}

export const PAGES = { lab: labPage, "lab-3d": lab3dPage, "states-lab": labStatesPage };
