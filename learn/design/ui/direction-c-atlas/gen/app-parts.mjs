// Components shared by Today, Progress, Track and Landing.
import * as D from "./data.mjs";
import * as M from "./map.mjs";
import { esc, f1 } from "./geom.mjs";

// ---------- spine numbers (computed, so every screen agrees) ----------
const spine = D.LESSONS.filter((l) => l.tier === "spine");
const PH_SHORT = { 0: "Start", 1: "Foundations", 2: "Machine learning", 3: "Deep learning", 4: "Language models", 5: "AI engineering", 6: "Beyond text", 7: "Systems", 9: "Career" };
export const SPINE_PHASES = Object.keys(PH_SHORT).map(Number).map((n) => {
  const ls = spine.filter((l) => D.trackOf(l.id).phase === n);
  const lessonsH = ls.reduce((s, l) => s + D.studyMin(l), 0) / 60;
  const chartedH = ls.filter((l) => D.CHARTED.has(D.state(l.id))).reduce((s, l) => s + D.studyMin(l), 0) / 60;
  const cap = D.CAPSTONES.find((c) => c.phase === n);
  const capDone = n === 1 || n === 2;
  return { n, name: PH_SHORT[n], lessonsH, chartedH, cap, capDone, total: lessonsH + (cap ? cap.hours : 0) };
});
export const SPINE_TOTAL = SPINE_PHASES.reduce((s, p) => s + p.total, 0);
export const SPINE_DONE = SPINE_PHASES.reduce((s, p) => s + p.chartedH + (p.capDone ? p.cap.hours : 0), 0);

// ---------- the strip map: the spine as one road, after Ogilby's road strips ----------
// Phases are stages along the road; the green band is what you have charted; the square is the build.
export function stripMap(o = {}) {
  const W = o.w || 1000, H = o.h || 96, padL = 8, padR = 92, roadY = o.compact ? 40 : 46;
  const X = (h) => padL + (h / SPINE_TOTAL) * (W - padL - padR);
  const out = [`<svg class="atlas strip" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="strip-t${o.id || ""}"><title id="strip-t${o.id || ""}">${esc(`The spine to job-ready: ${Math.round(SPINE_TOTAL)} hours in ${SPINE_PHASES.length} stages. You have charted ${Math.round(SPINE_DONE)} hours. You are at Tokenization, the first place in Language models.`)}</title>`];
  let acc = 0;
  const herePh = SPINE_PHASES.find((p) => p.n === 4);
  const segs = SPINE_PHASES.map((p) => { const a = acc; acc += p.total; return { ...p, a, b: acc }; });
  // charted band
  for (const s of segs) {
    if (s.chartedH > 0) out.push(`<rect class="st-wash" x="${f1(X(s.a))}" y="${roadY - 11}" width="${f1(X(s.a + s.chartedH) - X(s.a))}" height="22"/>`);
    if (s.capDone) out.push(`<rect class="st-wash" x="${f1(X(s.b - s.cap.hours))}" y="${roadY - 11}" width="${f1(X(s.b) - X(s.b - s.cap.hours))}" height="22"/>`);
  }
  // road
  out.push(`<path class="st-case" d="M${X(0)} ${roadY}H${X(SPINE_TOTAL)}"/><path class="st-road" d="M${X(0)} ${roadY}H${X(SPINE_TOTAL)}"/>`);
  // stage boundaries, names, hours
  for (const s of segs) {
    const x0 = X(s.a), x1 = X(s.b), wpx = x1 - x0;
    out.push(`<line class="st-stage" x1="${f1(x0)}" x2="${f1(x0)}" y1="${roadY - 22}" y2="${roadY + 14}"/>`);
    const STRIP = { 1: "Foundations", 2: "ML", 3: "Deep learning", 4: "Language models", 5: "AI engineering", 7: "Systems", 9: "Career" };
    if (STRIP[s.n] && (!o.compact || wpx > 60)) out.push(`<text class="st-name" x="${f1(x0 + 5)}" y="${roadY - 26}">${esc(STRIP[s.n])} <tspan class="st-h">${Math.round(s.total)} h</tspan></text>`);
    // capstone square at end of stage, exam triangle before it
    if (s.cap) {
      const cx = X(s.b - s.cap.hours / 2);
      out.push(`<rect class="m-capstone${s.capDone ? " is-done" : ""}" x="${f1(cx - 5)}" y="${roadY - 5}" width="10" height="10"/>`);
      const ex = X(s.b - s.cap.hours);
      out.push(`<path class="m-exam${s.capDone ? " is-done" : ""}" d="M${f1(ex)} ${roadY - 7}L${f1(ex + 6.5)} ${roadY + 4.5}L${f1(ex - 6.5)} ${roadY + 4.5}Z"/>`);
    }
  }
  out.push(`<line class="st-stage" x1="${f1(X(SPINE_TOTAL))}" x2="${f1(X(SPINE_TOTAL))}" y1="${roadY - 22}" y2="${roadY + 14}"/>`);
  out.push(`<text class="st-end" x="${f1(X(SPINE_TOTAL) + 8)}" y="${roadY - 2}">Job-ready</text><text class="st-h" x="${f1(X(SPINE_TOTAL) + 8)}" y="${roadY + 12}">${Math.round(SPINE_TOTAL)} h</text>`);
  // milestones
  if (!o.compact) for (const m of [25, 50, 75, 100]) out.push(`<line class="st-ms" x1="${f1(X(m))}" x2="${f1(X(m))}" y1="${roadY + 9}" y2="${roadY + 16}"/><text class="st-ms-t" x="${f1(X(m))}" y="${roadY + 28}" text-anchor="middle">${m} h</text>`);
  // you are here
  const hx = X(segs.find((s) => s.n === 4).a + 0.2);
  out.push(`<g class="m-here" transform="translate(${f1(hx)} ${roadY})"><circle r="8.5"/><path d="M0 -12.5V-10M0 10V12.5M-12.5 0H-10M10 0H12.5"/></g>`);
  if (!o.compact) out.push(`<text class="st-you" x="${f1(hx)}" y="${roadY + 48}" text-anchor="middle">You · ${Math.round(SPINE_DONE)} h charted</text>`);
  out.push(`</svg>`);
  return out.join("");
}

// ---------- a cropped field map for side panels ----------
export function miniField(o = {}) {
  return M.renderField({ frame: false, milestones: false, contourLabels: false, uncNote: false, ...o });
}
