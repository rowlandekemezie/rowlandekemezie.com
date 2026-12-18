import { head, sprite, ic, MARK, tex } from "../lib.mjs";

const OBJ = [
  ["Build and train an MLP", [1, 2, 3]],
  ["Derive and check gradients", [4, 5, 6]],
  ["Choose and tune an optimizer", [7, 8, 9]],
  ["Normalize and connect deep stacks", [10, 11, 12]],
  ["Diagnose a failing run", [13, 14, 15, 16]],
  ["Earlier regions, mixed in", [17, 18]],
];
const ST = { 1: "done", 2: "done", 3: "done", 4: "done", 5: "flag", 6: "done", 7: "now" };

export default function examPage() {
  const nav = OBJ.map(([name, items], g) => `<li class="xn-group"><p class="xn-obj"><span class="mono">${g + 1}</span>${name}</p><ol class="xn-items">${items.map((n) => `<li><a href="#" class="xn-item is-${ST[n] || "todo"}"${ST[n] === "now" ? ' aria-current="step"' : ""} aria-label="Item ${n}${ST[n] === "done" ? ", answered" : ST[n] === "flag" ? ", flagged" : ""}">${ST[n] === "flag" ? ic("flag", "sm") : n}</a></li>`).join("")}</ol></li>`).join("");
  return `${head("Boss exam · Neural networks")}
<body class="p-exam">
${sprite()}
<header class="xbar">
  <a class="wordmark" href="#">${MARK}Charted</a>
  <p class="xbar-title"><svg viewBox="-12 -12 24 24" class="atlas xtri"><path class="m-exam" d="M0 -9L9 7H-9Z"/><circle class="m-exam-dot" cx="0" cy="2" r="1.8"/></svg><b>Boss exam</b><span class="muted">Neural networks</span></p>
  <span class="spacer"></span>
  <p class="xbar-timer" role="timer" aria-label="31 minutes 12 seconds left">${ic("clock", "sm")}<b class="mono">31:12</b><span class="muted">left of 45:00</span></p>
  <a class="btn quiet sm" href="#">Leave</a>
</header>
<main class="exam-grid" id="main">
  <nav class="xnav" aria-label="Items">
    <p class="caps">The climb · 6 of 18 answered</p>
    <div class="xn-bar"><i style="width:${(6 / 18) * 100}%"></i></div>
    <ol class="xn">${nav}</ol>
    <div class="xn-key"><span><i class="xn-item is-done"></i>answered</span><span><i class="xn-item is-flag"></i>flagged</span><span><i class="xn-item is-todo"></i>not yet</span></div>
  </nav>

  <section class="xitem" aria-labelledby="xq">
    <p class="xitem-meta"><span class="mono">7 / 18</span><span class="item-type">Numeric</span><span class="muted">Objective 3 · Choose and tune an optimizer</span></p>
    <p class="rc-q" id="xq">You train a model with one billion parameters using Adam, all in 32-bit floats. How many gigabytes do the weights, their gradients and Adam's two running averages take together? Ignore activations.</p>
    <div class="numrow"><span class="numfield wide is-typed" role="textbox" aria-label="Your answer">16<span class="caret"></span></span><span class="unit">GB</span><span class="muted small">Within 5% counts. Use ${tex("1\\,\\text{GB} = 10^9")} bytes.</span></div>
    <div class="xitem-actions">
      <button class="btn lg">Save and go to item 8 ${ic("right")}</button>
      <button class="btn quiet">${ic("flag", "sm")}Flag for later</button>
      <span class="spacer"></span>
      <span class="muted small"><kbd>Enter</kbd> save · <kbd>F</kbd> flag</span>
    </div>
    <p class="xrule">${ic("key", "sm")}No Show me, no tutor and no marking until you finish. That is what lets a pass mean something. You can change any answer until time runs out.</p>
  </section>

  <aside class="xside" aria-label="Working">
    <label class="caps" for="scratch">Working · not marked</label>
    <div class="scratch" id="scratch" role="textbox" aria-multiline="true"><span>4 bytes per float</span><span>weights 4 GB</span><span>grads 4 GB</span><span>m and v: 8 GB</span><span>= 16</span></div>
    <p class="muted small">Your working is kept with the attempt. If an explanation item goes wrong, it is what the feedback reads first.</p>
    <div class="xcal">
      <p class="caps">Allowed</p>
      <p class="small">A calculator: <kbd>=</kbd> opens one. Nothing else.</p>
    </div>
  </aside>
</main>
</body></html>`;
}
