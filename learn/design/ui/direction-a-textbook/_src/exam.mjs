import { tex, head, foot, page, icon, st } from "./lib.mjs";

export function examPage() {
  const objs = [
    ["Implement an MLP forward pass", "4.1", [1, 1, 1]],
    ["Backpropagate through a graph by hand", "4.2", [1, 0, 1, 0]],
    ["Choose an initialization for an activation", "4.3", [1, 1]],
    ["Predict what momentum and Adam do in a ravine", "4.4", [1, 1, 1]],
    ["Explain why normalization and residuals make depth trainable", "4.5, 4.6", [1, 1, 1]],
    ["Diagnose a broken run from its loss curve", "4.7", [1, 1, 1, 1]],
    ["From earlier chapters: chain rule, cross-entropy, regularization, broadcasting", "1.4, 1.10, 3.5, 2.2", [1, 1, 0, 1, 1]],
  ];
  const times = [1.2, 0.9, 1.6, 2.4, 1.1, 2.0, 4.8, 1.0, 1.4, 0.8, 1.9, 1.3, 2.2, 1.7, 1.1, 0.9, 1.5, 2.6, 1.2, 1.0, 1.8, 0.7, 1.4, 1.1];
  const right = objs.flatMap((o) => o[2]);
  const W = 620, H = 120, bw = (W - 40) / 24, maxT = 5;
  let chart = `<svg viewBox="0 0 ${W} ${H + 24}" width="${W}" height="${H + 24}" role="img" aria-label="Minutes spent on each of 24 items. Item 7 took longest, 4.8 minutes. Wrong items: 5, 7 and 22.">`;
  [0, 2.5, 5].forEach((v) => { const y = H - (v / maxT) * (H - 8); chart += `<line class="grid" x1="34" x2="${W}" y1="${y}" y2="${y}"/><text class="tick-t" x="26" y="${y + 4}" text-anchor="end">${v}</text>`; });
  times.forEach((t, i) => {
    const h = (t / maxT) * (H - 8), x = 40 + i * bw;
    chart += `<rect class="${right[i] ? "bar-ink" : "bar-wrong"}" x="${x + 2}" y="${H - h}" width="${bw - 4}" height="${h}" rx="1.5"><title>Item ${i + 1}: ${t} min, ${right[i] ? "right" : "wrong"}</title></rect>`;
    if (!right[i]) chart += `<text class="wrong-t" x="${x + bw / 2}" y="${H - h - 5}" text-anchor="middle">✗</text>`;
    if (i % 4 === 0 || i === 23) chart += `<text class="tick-t" x="${x + bw / 2}" y="${H + 16}" text-anchor="middle">${i + 1}</text>`;
  });
  chart += `<line class="ax" x1="34" x2="${W}" y1="${H}" y2="${H}"/></svg>`;

  const css = `
.ex__head2 { grid-row: 1; padding-top: var(--s7); }
.ex__head2 h1 { margin-top: var(--s2); }
.ex__head2 .lead { margin-top: var(--s3); }
.score { grid-row: 1; padding-top: calc(var(--s7) + 0.3rem); align-self: start; }
.score__big { font-size: calc(var(--fs-h1) * 1.25); line-height: 1; font-weight: 300; font-variant-numeric: lining-nums; letter-spacing: -0.02em; }
.score__big small { font-size: var(--fs-h3); color: var(--ink-3); }
.meter { position: relative; height: 6px; background: var(--paper-sunk); margin-top: var(--s3); }
.meter i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--pen); }
.meter b { position: absolute; top: -5px; bottom: -5px; width: 1.5px; background: var(--ink); }
.meter-l { display: flex; justify-content: space-between; font-size: var(--fs-caption); color: var(--ink-3); margin-top: var(--s1); font-variant-numeric: lining-nums; }
.score dl { display: grid; grid-template-columns: 1fr auto; gap: 0.35em 0; margin: var(--s4) 0 0; font-size: var(--fs-small); border-top: var(--hair) solid var(--rule); padding-top: var(--s2); }
.score dd { margin: 0; text-align: right; font-variant-numeric: lining-nums tabular-nums; color: var(--ink-2); }
.verdict { display: inline-flex; align-items: center; gap: 0.4em; color: var(--right); font-weight: 650; }
.verdict svg { width: 1rem; height: 1rem; stroke-width: 2.2; }
.objs { margin-top: var(--s6); }
.objs td.dots { white-space: nowrap; }
.objs .dot { display: inline-block; width: 0.6rem; height: 0.6rem; border-radius: 50%; margin-right: 3px; background: var(--ink); vertical-align: 0.05em; }
.objs .dot[data-w] { background: transparent; box-shadow: inset 0 0 0 1.5px var(--wrong); }
.objs .short { color: var(--wrong); font-weight: 600; }
.objs .les { color: var(--ink-3); font-size: var(--fs-caption); display: block; }
.objs tr[data-short] td:first-child { box-shadow: inset 2px 0 0 var(--wrong); padding-left: var(--s2); }
.bar-wrong { fill: var(--wrong); }
.wrong-t { fill: var(--wrong); font-size: 11px; font-family: var(--font-text); }
.timefig { margin-top: var(--s6); }
.timefig .label { display: block; margin-bottom: var(--s2); }
.missed { margin-top: var(--s7); }
.missed h2 { font-size: var(--fs-h2); padding-bottom: var(--s2); border-bottom: var(--rule-heavy) solid var(--ink); }
.mi { display: grid; grid-template-columns: minmax(0, var(--measure)) var(--margin); column-gap: var(--margin-gap); padding: var(--s4) 0; border-bottom: var(--hair) solid var(--rule); }
.mi__q { font-size: var(--fs-body); }
.mi__head { display: flex; gap: var(--s2); align-items: baseline; margin-bottom: var(--s1); flex-wrap: wrap; }
.mi__head b { font-variant-numeric: lining-nums; }
.mi .qa { margin-top: var(--s3) !important; margin-bottom: 0 !important; }
.mi .blank { width: 14ch; text-align: left; }
.mi .qa__commit { padding-top: 0; }
.mi__side { font-size: var(--fs-caption); color: var(--ink-2); line-height: var(--lh-note); padding-top: var(--s4); }
.mi__side .label { display: block; margin-bottom: 0.2em; }
.miscon { font-variant-caps: all-small-caps; letter-spacing: var(--track-caps); font-weight: 600; color: var(--wrong); }
.next { margin-top: var(--s6); display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: var(--rule-heavy) solid var(--ink); }
.next > div { padding: var(--s3) var(--s4) var(--s3) 0; font-size: var(--fs-small); color: var(--ink-2); line-height: 1.5; }
.next > div + div { padding-left: var(--s4); border-left: var(--hair) solid var(--rule); }
.next b { display: block; color: var(--ink); font-size: var(--fs-body); margin-bottom: 0.2em; }
@media (max-width: 1023px) {
  .score { grid-row: auto; padding-top: var(--s4); }
  .ex__head2 { padding-top: var(--s5); }
  .mi, .next { grid-template-columns: minmax(0, 1fr); }
  .next > div + div { border-left: 0; padding-left: 0; border-top: var(--hair) solid var(--rule); }
  .timefig svg { width: 100%; height: auto; }
}
`;
  const missed = [
    { n: 5, obj: "4.2", done: { a: tex("3 \\times 4"), at: "today 09:31" }, q: `${tex("z = Wx")} with ${tex("W")} of shape ${tex("3 \\times 4")}. What is the shape of ${tex("\\partial L / \\partial W")}?`, yours: tex("4 \\times 3"), mis: "Gradient shapes are transposed", fu: `A gradient step is ${tex("W \\leftarrow W - \\eta\\, \\partial L/\\partial W")}. <span class="qa__ask">What shape must ${tex("\\partial L/\\partial W")} have for that subtraction to work?</span>`, after: "The gradient of a scalar with respect to a matrix always has the matrix’s shape." },
    { n: 7, obj: "4.2", field: { ph: "a number", label: "Change in the ReLU output" }, q: `The gradient arriving at a ReLU is ${tex("(0.5, -1.2, 2.0)")}. Its inputs were ${tex("(1.3, -0.2, 0.7)")}. What gradient flows to the inputs?`, yours: tex("(0.5, -1.2, 2.0)"), mis: "The gradient passes through ReLU unchanged", fu: `Nudge the second input from −0.20 to −0.19. <span class="qa__ask">By how much does the ReLU’s output change?</span>`, after: "Zero, so the local slope is zero and that component is blocked: the answer is (0.5, 0, 2.0)." },
    { n: 22, obj: "1.10", field: { ph: "a number", label: "Natural log of 0.01" }, q: `A classifier gives the true class probability 0.01. What is the cross-entropy loss, in nats?`, yours: "2", mis: "Base-10 logarithm", fu: `Nats are defined with the natural logarithm. <span class="qa__ask">What is ${tex("\\ln 0.01")}?</span>`, after: `${tex("-\\ln 0.01 = 4.61")} nats. Your 2 is ${tex("-\\log_{10} 0.01")}.` },
  ];
  const body = `
${head({ crumbs: [{ t: "Contents", href: "map.html" }, { t: "4 Neural networks", href: "#" }, { t: "Chapter exam" }] })}
<main class="book">
  <header class="ex__head2 span-all" style="grid-column: rail-start / main-end">
    <p class="kicker"><span class="label">Chapter 4 exam · Monday 14 December</span><span class="id">dl.exam · attempt 1</span></p>
    <h1>Passed, with one objective short</h1>
    <p class="lead">You answered 21 of 24. Backpropagation by hand was 2 of 4, below the 80% each objective needs to count as shown. Its cards are now in your review, and the three items you missed come back below as questions.</p>
  </header>
  <aside class="score in-margin" aria-label="Score">
    <div class="score__big">21<small> / 24</small></div>
    <div class="verdict">${icon("check")} Passed · 88%</div>
    <div class="meter" aria-hidden="true"><i style="width:87.5%"></i><b style="left:80%"></b></div>
    <div class="meter-l"><span>0</span><span style="margin-left:auto;margin-right:16%">pass 80%</span><span>24</span></div>
    <dl><dt>Time used</dt><dd>38:40 of 45:00</dd><dt>From chapter 4</dt><dd>17 of 19</dd><dt>From earlier chapters</dt><dd>4 of 5</dd><dt>Changed answers</dt><dd>3, all to right</dd></dl>
  </aside>
  <section class="objs span-wide" aria-labelledby="obj-h">
    <h2 id="obj-h" class="vh">Result by objective</h2>
    <table class="tbl"><thead><tr><th>Objective</th><th>Items</th><th class="r">Score</th><th class="r">Shown?</th></tr></thead><tbody>
    ${objs.map(([t, l, r]) => { const k = r.filter(Boolean).length, short = k / r.length < 0.8; return `<tr${short ? " data-short" : ""}><td>${t}<span class="les">${l}</span></td><td class="dots">${r.map((x) => `<span class="dot"${x ? "" : " data-w"}></span>`).join("")}</td><td class="r">${k} of ${r.length}</td><td class="r">${short ? `<span class="short">no</span>` : "yes"}</td></tr>`; }).join("")}
    </tbody></table>
    <div class="timefig"><span class="label">Minutes per item · wrong items in red</span>${chart}</div>
  </section>
  <section class="missed span-wide" aria-labelledby="missed-h">
    <h2 id="missed-h">The three you missed, as questions</h2>
    ${missed.map((m) => `<div class="mi"><div>
      <div class="mi__head"><b>Item ${m.n}</b><span class="label">from ${m.obj}</span></div>
      <p class="mi__q">${m.q}</p>
      <section class="qa" data-state="${m.done ? "resolved" : "followup"}"${m.done ? "" : ` aria-label="Follow-up to item ${m.n}"`}>
        <div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>${m.yours}<span class="qa__meta">in the exam</span></p></div>
        <div class="qa__turn"><span class="qa__mark">Then</span><p>${m.fu}</p></div>
        ${m.done
          ? `<div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><p>${m.done.a}<span class="qa__ok">✓</span><span class="qa__meta">${m.done.at}</span></p></div>
        <div class="qa__turn"><p>${m.after}</p></div>`
          : `<div class="qa__turn qa__turn--you"><span class="qa__mark">You</span><div class="qa__commit"><span class="field-blank"><input class="blank" placeholder="${m.field.ph}" aria-label="${m.field.label}"></span><button class="btn btn--pen">Commit <span class="k">↵</span></button><button class="btn btn--quiet">Show me</button></div></div>`}
      </section>
    </div><aside class="mi__side"><span class="miscon">${m.mis}</span><br>This misconception is now tagged on your ${m.obj} cards, so their follow-up questions target it.${m.done ? "" : " The explanation opens when you commit an answer."}</aside></div>`).join("")}
  </section>
  <div class="next span-wide">
    <div><b>Rework 4.2 §3</b>Backprop through a two-layer network, by hand. 6 minutes, then three new cards.</div>
    <div><b>No retake needed</b>You passed. Proving the backpropagation objective happens in review over the next two weeks.</div>
    <div><b>Chapter 5 is open</b>You are two lessons in. <a href="track.html">Continue with 5.4</a>.</div>
  </div>
</main>
${foot()}`;
  return page({ title: "Chapter 4 exam · Margin", body, css });
}
