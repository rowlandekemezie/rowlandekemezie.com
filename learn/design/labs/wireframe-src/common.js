// Shared wireframe shell: CSS, LabShell regions, controls, question card, challenges.
const CSS = `
:root{--ink:#111;--ink2:#4a4a4a;--ink3:#858585;--line:#c4c4c4;--line2:#e1e1e1;--fill:#f3f3f3;--fill2:#e8e8e8;--paper:#fff;--page:#ebebeb}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--ink);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.page{max-width:1040px;margin:0 auto;padding:28px 0 64px}
.doc-head{border-bottom:1px solid var(--line);padding-bottom:16px;margin-bottom:8px}
.doc-head .crumb{font:600 12px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink2)}
.doc-head h1{font-size:24px;line-height:1.25;margin:6px 0 6px}
.doc-head p{margin:0;max-width:760px;color:var(--ink2);font-size:14px}
.frame{margin:36px 0 0}
.frame-label{display:flex;align-items:baseline;gap:10px;margin:0 0 10px}
.frame-label .n{flex:none;display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--ink);color:#fff;font:700 13px/1 system-ui}
.frame-label h2{font-size:17px;margin:0}
.notes{margin:10px 0 0;padding:0 0 0 18px;color:var(--ink2);font-size:13px}
.notes li{margin:2px 0}
.lesson{max-width:680px;margin:0 auto 16px;font:17px/1.6 Georgia,"Times New Roman",serif;color:#222}
.lesson p{margin:0 0 10px}
.lab{background:var(--paper);border:1px solid var(--line);border-radius:10px;overflow:hidden}
.lab-h{display:flex;align-items:center;gap:10px;padding:8px 12px 8px 16px;border-bottom:1px solid var(--line2)}
.tag{font:700 11px/1 system-ui;letter-spacing:.08em;text-transform:uppercase;color:var(--ink2);border:1px solid var(--ink3);border-radius:4px;padding:4px 6px}
.lab-h h3{font-size:16px;margin:0;flex:1;min-width:0}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;font:500 14px/1 system-ui;border:1px solid var(--ink3);background:var(--paper);color:var(--ink);border-radius:6px;padding:0 12px;height:36px;white-space:nowrap}
.btn.sm{height:32px;font-size:13px;padding:0 10px}
.btn.primary{background:var(--ink);border-color:var(--ink);color:#fff}
.btn.link{border-color:transparent;background:transparent;text-decoration:underline;text-underline-offset:3px;padding:0 4px;color:var(--ink2)}
.btn[aria-disabled=true]{color:#9a9a9a;border-color:var(--line2);background:var(--fill)}
.btn.primary[aria-disabled=true]{background:#bdbdbd;border-color:#bdbdbd;color:#fff}
.lab-body{display:grid;grid-template-columns:640px 1fr}
.left{display:flex;flex-direction:column;border-right:1px solid var(--line2);min-width:0}
.rail{display:flex;flex-direction:column;min-width:0}
.stage{position:relative;background:#fff}
.stage svg{display:block;width:100%;height:auto}
.stagebar{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--line2);font-size:13px;color:var(--ink2)}
.seg{display:inline-flex;border:1px solid var(--ink3);border-radius:6px;overflow:hidden}
.seg span{padding:0 10px;height:30px;display:inline-flex;align-items:center;font-size:13px;border-left:1px solid var(--ink3);background:#fff}
.seg span:first-child{border-left:0}
.seg span.on{background:var(--ink);color:#fff}
.controls{padding:12px 16px 14px;border-top:1px solid var(--line2);display:grid;gap:12px}
.controls.locked .ctl,.controls.locked .btnrow{opacity:.5}
.lockline{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--ink);background:var(--fill);border:1px dashed var(--ink3);border-radius:6px;padding:8px 10px}
.lockline svg{flex:none}
.cgroup{display:grid;gap:8px}
.glabel{font:600 12px/1.2 system-ui;color:var(--ink2);text-transform:uppercase;letter-spacing:.04em}
.ctl{display:grid;grid-template-columns:128px 1fr 76px;align-items:center;gap:10px;min-height:32px;font-size:14px}
.ctl .lab{border:0;background:none}
.track{position:relative;height:4px;background:var(--line);border-radius:2px}
.track .fillbar{position:absolute;left:0;top:0;bottom:0;background:var(--ink2);border-radius:2px}
.track .thumb{position:absolute;top:-9px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#fff;border:2px solid var(--ink)}
.field{border:1px solid var(--ink3);border-radius:6px;height:32px;display:flex;align-items:center;justify-content:flex-end;padding:0 8px;font-variant-numeric:tabular-nums;background:#fff;font-size:14px}
.field.wide{justify-content:flex-start}
.selectbox{border:1px solid var(--ink3);border-radius:6px;height:32px;display:flex;align-items:center;justify-content:space-between;padding:0 8px;background:#fff;font-size:14px;grid-column:2 / span 2}
.toggle{display:flex;align-items:center;gap:8px;font-size:14px;min-height:32px}
.sw{width:34px;height:20px;border-radius:10px;border:2px solid var(--ink2);position:relative;background:#fff;flex:none}
.sw::after{content:"";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:var(--ink2)}
.sw.on{background:var(--ink);border-color:var(--ink)}
.sw.on::after{left:16px;background:#fff}
.btnrow{display:flex;flex-wrap:wrap;gap:8px}
.toggles{display:flex;flex-wrap:wrap;gap:6px 18px}
.qcard{padding:14px 16px 16px;background:var(--fill);border-bottom:1px solid var(--line2)}
.qhead{display:flex;justify-content:space-between;align-items:center;font:600 12px/1.2 system-ui;color:var(--ink2);text-transform:uppercase;letter-spacing:.04em}
.dots{display:flex;gap:5px}
.dots i{width:9px;height:9px;border-radius:50%;border:1.5px solid var(--ink2);display:block}
.dots i.done{background:var(--ink2)}
.dots i.now{background:var(--ink);border-color:var(--ink);box-shadow:0 0 0 2px #fff,0 0 0 3px var(--ink)}
.setup{font-size:13px;color:var(--ink2);margin:10px 0 0}
.q{font-size:16px;font-weight:650;line-height:1.35;margin:8px 0 12px}
.opts{display:grid;gap:6px;margin-bottom:12px}
.opt{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:#fff;min-height:44px;font-size:14px}
.opt .r{flex:none;width:18px;height:18px;border-radius:50%;border:2px solid var(--ink2);margin-top:1px;background:#fff}
.opt.sel{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.opt.sel .r{border-color:var(--ink);background:radial-gradient(circle,var(--ink) 0 4px,#fff 5px)}
.opt.wrong{border-style:dashed}
.numrow{display:flex;gap:8px;align-items:center;margin-bottom:12px}
.numrow .field{flex:1;justify-content:flex-start;height:40px;font-size:15px}
.numrow .unit{font-size:13px;color:var(--ink2)}
.qacts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.cmp{display:grid;grid-template-columns:84px 1fr;gap:6px 10px;font-size:14px;background:#fff;border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin:10px 0 12px}
.cmp b{font-weight:600;color:var(--ink2);font-size:12px;text-transform:uppercase;letter-spacing:.04em;padding-top:2px}
.fu{border-top:1px solid var(--line);padding-top:10px;margin-top:4px}
.fu .k{font:600 12px/1.2 system-ui;color:var(--ink2);text-transform:uppercase;letter-spacing:.04em}
.donestep{font-size:13px;color:var(--ink2);display:flex;gap:6px;margin:6px 0 0}
.insight{font-size:15px;font-weight:600;line-height:1.4;margin:8px 0 8px}
.qcard ul{margin:0 0 4px;padding-left:18px;font-size:13px}
.qcard ul li{margin:3px 0}
.readouts{padding:12px 16px;border-bottom:1px solid var(--line2)}
.rtitle{font:600 12px/1.2 system-ui;color:var(--ink2);text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px}
table.ro{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
table.ro td,table.ro th{padding:3px 0;border-bottom:1px solid var(--line2);text-align:left;font-weight:400}
table.ro th{color:var(--ink2);font-size:12px}
table.ro td.v,table.ro th.v{text-align:right}
table.ro td.hid{text-align:right;color:var(--ink3);font-style:italic}
.challenges{padding:12px 16px 14px}
.ch{display:grid;grid-template-columns:22px 1fr;gap:8px;padding:8px 0;border-top:1px solid var(--line2);font-size:13px}
.ch:first-of-type{border-top:0}
.ch .t{font-weight:600;font-size:14px}
.ch .s{color:var(--ink2)}
.ch .st{font:700 11px/1 system-ui;text-transform:uppercase;letter-spacing:.04em}
.ico{width:18px;height:18px;border-radius:50%;border:2px solid var(--ink3);margin-top:1px}
.ico.pass{border-color:var(--ink);background:var(--ink);position:relative}
.ico.pass::after{content:"";position:absolute;left:4px;top:1px;width:5px;height:9px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}
.ico.fail{border-radius:3px;border-color:var(--ink);position:relative}
.ico.fail::before,.ico.fail::after{content:"";position:absolute;left:6px;top:1px;width:2px;height:12px;background:var(--ink);transform:rotate(45deg)}
.ico.fail::after{transform:rotate(-45deg)}
.stateline{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 16px;border-top:1px solid var(--line2);font-size:13px;color:var(--ink2);background:#fcfcfc}
.stateline .live{display:flex;gap:8px;align-items:flex-start}
.stateline .live::before{content:"Live";flex:none;font:700 10px/1 system-ui;letter-spacing:.06em;text-transform:uppercase;border:1px solid var(--ink3);border-radius:3px;padding:3px 4px;color:var(--ink2);margin-top:1px}
.strips{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-top:14px}
.strip{background:#fff;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.strip .sh{font:600 12px/1.2 system-ui;color:var(--ink2);text-transform:uppercase;letter-spacing:.04em;padding:8px 12px;border-bottom:1px solid var(--line2)}
.strip .sb{padding:10px 12px;font-size:13px}
.strip svg{display:block;width:100%;height:auto}
.phone-only{display:none}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
@media (max-width:1100px){.page{padding:16px 12px 48px}}
@media (max-width:760px){
  .page{padding:12px 0 40px}
  .doc-head,.frame-label,.lesson{padding-left:12px;padding-right:12px}
  .notes{padding-left:30px;padding-right:12px}
  .doc-head h1{font-size:20px}
  .lesson{font-size:16px}
  .lab{border-radius:0;border-left:0;border-right:0}
  .lab-h h3{font-size:15px}
  .lab-h .desk-btn{display:none}
  .lab-body{display:flex;flex-direction:column}
  .left,.rail{display:contents}
  .qcard{order:1}
  .stage{order:2;border-bottom:1px solid var(--line2)}
  .controls{order:3;border-top:0}
  .readouts{order:4;border-top:1px solid var(--line2)}
  .challenges{order:5;border-top:1px solid var(--line2)}
  .ctl{grid-template-columns:104px 1fr 68px;min-height:44px}
  .field,.selectbox{height:40px}
  .btn{height:44px}
  .btn.sm{height:40px}
  .seg span{height:40px}
  .desk-only{display:none}
  .phone-only{display:block}
  .strips{grid-template-columns:1fr;padding:0 12px}
  .stateline{flex-direction:column;align-items:flex-start}
}
`;

const lockIcon = `<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><rect x="1.5" y="7" width="11" height="8" rx="1.5" fill="none" stroke="#111" stroke-width="1.5"/><path d="M4 7V4.8a3 3 0 0 1 6 0V7" fill="none" stroke="#111" stroke-width="1.5"/></svg>`;

const btn = (label, cls = "", disabled = false) => `<span class="btn ${cls}"${disabled ? ' aria-disabled="true"' : ""}>${label}</span>`;
const slider = (label, value, pos) => `<div class="ctl"><span>${label}</span><div class="track"><div class="fillbar" style="width:${(pos * 100).toFixed(1)}%"></div><div class="thumb" style="left:${(pos * 100).toFixed(1)}%"></div></div><span class="field">${value}</span></div>`;
const select = (label, value) => `<div class="ctl"><span>${label}</span><span class="selectbox">${value}<svg width="10" height="6" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" fill="none" stroke="#111" stroke-width="1.5"/></svg></span></div>`;
const field = (label, value) => `<div class="ctl"><span>${label}</span><span></span><span class="field">${value}</span></div>`;
const toggle = (label, on) => `<span class="toggle"><span class="sw${on ? " on" : ""}"></span>${label}</span>`;
const seg = (opts, on) => `<span class="seg">${opts.map((o, i) => `<span class="${i === on ? "on" : ""}">${o}</span>`).join("")}</span>`;
const group = (label, inner) => `<div class="cgroup"><div class="glabel">${label}</div>${inner}</div>`;

function controls(inner, locked) {
  return `<div class="controls${locked ? " locked" : ""}"${locked ? ' aria-disabled="true"' : ""}>${locked ? `<div class="lockline">${lockIcon}Answer the question to use the controls.</div>` : ""}${inner}</div>`;
}

function dots(n, now) {
  // n questions including the predict question at index 0
  let s = "";
  for (let i = 0; i < n; i++) s += `<i class="${i < now ? "done" : i === now ? "now" : ""}"></i>`;
  return `<span class="dots" aria-hidden="true">${s}</span>`;
}

const opts = (list, sel = -1, wrongStyle = false) => `<div class="opts" role="radiogroup">${list.map((o, i) => `<div class="opt${i === sel ? " sel" : ""}${i === sel && wrongStyle ? " wrong" : ""}"><span class="r"></span><span>${o}</span></div>`).join("")}</div>`;
const numeric = (value, placeholder, unit = "") => `<div class="numrow"><span class="field" style="${value ? "" : "color:#8a8a8a"}">${value || placeholder}</span>${unit ? `<span class="unit">${unit}</span>` : ""}</div>`;

function qcard({ head, dotsN, dotsAt, body }) {
  return `<div class="qcard"><div class="qhead"><span>${head}</span>${dotsN ? dots(dotsN, dotsAt) : ""}</div>${body}</div>`;
}

function readouts(title, rows, extra = "") {
  return `<div class="readouts"><div class="rtitle">${title}</div><table class="ro">${rows.map(r => r.th ? `<tr>${r.th.map((h, i) => `<th class="${i ? "v" : ""}">${h}</th>`).join("")}</tr>` : `<tr><td>${r[0]}</td>${r.slice(1).map(c => c && c.hidden ? `<td class="hid">${c.hidden}</td>` : `<td class="v">${c}</td>`).join("")}</tr>`).join("")}</table>${extra}</div>`;
}

function challenges(list) {
  return `<div class="challenges"><div class="rtitle">Challenges</div>${list.map(c => `<div class="ch"><span class="ico ${c.status === "Passed" ? "pass" : c.status === "Failed" ? "fail" : ""}"></span><div><div class="t">${c.title}</div><div class="s"><span class="st">${c.status}</span>${c.line ? ` · ${c.line}` : ""}</div></div></div>`).join("")}</div>`;
}

function lab({ title, stage, controlsHtml, locked, card, readoutsHtml, challengesHtml, state, resetDisabled }) {
  return `<section class="lab" aria-label="Lab: ${title}">
<header class="lab-h"><span class="tag">Lab</span><h3>${title}</h3>${btn("Reset", "sm", !!resetDisabled)}${btn("Full screen", "sm")}${btn("Keys", "sm desk-btn")}</header>
<div class="lab-body">
<div class="left"><div class="stage">${stage}</div>${controls(controlsHtml, locked)}</div>
<aside class="rail">${card}${readoutsHtml}${challengesHtml}</aside>
</div>
<footer class="stateline"><span class="live">${state}</span>${btn("Show as table", "sm")}</footer>
</section>`;
}

function frame(n, title, notes, html, after = "") {
  return `<section class="frame"><div class="frame-label"><span class="n">${n}</span><h2>${title}</h2></div>${html}${after}${notes && notes.length ? `<ul class="notes">${notes.map(x => `<li>${x}</li>`).join("")}</ul>` : ""}</section>`;
}

function page({ crumb, title, intro, body }) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><style>${CSS}</style></head>
<body><main class="page">
<div class="doc-head"><div class="crumb">${crumb}</div><h1>${title}</h1><p>${intro}</p></div>
${body}
</main></body></html>`;
}

// number formatting
const minus = s => String(s).replace(/^-/, "−").replace(/ -/g, " −").replace(/\(-/g, "(−").replace(/, -/g, ", −");
const fx = (x, d) => minus(x.toFixed(d));
const sig = (x, s) => minus(Number(x.toPrecision(s)).toString());
const thou = x => minus(Math.round(x).toLocaleString("en-US"));
const sci = (x, d = 1) => { const e = Math.floor(Math.log10(Math.abs(x))); const m = x / 10 ** e; const sup = String(e).split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"["0123456789".indexOf(c)] || (c === "-" ? "⁻" : c)).join(""); return `${minus(m.toFixed(d))} × 10${sup}`; };

module.exports = { CSS, btn, slider, select, field, toggle, seg, group, controls, dots, opts, numeric, qcard, readouts, challenges, lab, frame, page, fx, sig, thou, sci, minus };
