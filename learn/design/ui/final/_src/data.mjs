// One dataset for every screen. Curriculum numbers come from curriculum.json (extracted from
// learn/design/curriculum/*.md); the learner below is one person as of Thursday 17 December 2026.
// Rules and constants come from learning-system.md; section numbers are given where they apply.
import { readFileSync } from "node:fs";

const C = JSON.parse(readFileSync(new URL("./curriculum.json", import.meta.url), "utf8"));
export const SOURCE = C;
export const TRACKS = C.tracks;
export const ALL = TRACKS.flatMap((t) => t.lessons.map((l, i) => Object.assign(l, { track: t.id, idx: i })));
export const L = Object.fromEntries(ALL.map((l) => [l.id, l]));
export const T = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
export const SPINE = ALL.filter((l) => l.path === "spine");
export const minutes = (l) => l.read + l.practice;
export const hours = (m) => Math.round(m / 6) / 10;
export const totals = (() => {
  const all = ALL.reduce((a, l) => a + l.read + l.practice + l.build, 0);
  const spine = SPINE.reduce((a, l) => a + l.read + l.practice + l.build, 0);
  return { lessons: ALL.length, spine: SPINE.length, elite: ALL.filter((l) => l.path === "elite").length, elective: ALL.filter((l) => l.path === "elective").length,
    tracks: TRACKS.length, hoursAll: hours(all), hoursSpine: Math.round(spine / 60), labs: ALL.filter((l) => l.lab).length,
    phases: new Set(TRACKS.map((t) => t.phase)).size, capstones: new Set(TRACKS.filter((t) => t.phase > 0).map((t) => t.phase)).size };
})();

// Constants from learning-system.md §0 and §6.
export const K = { RETAIN_GAP: 3, MASTER_GAP: 7, FADE_R: 0.7, MAX_ROUNDS: 2, EXAM_ITEMS: 24, EXAM_PASS: 0.8, LESSON_FLOOR: 0.5, EXAM_COOLDOWN_H: 48, EXAM_ABANDON_H: 24, PLACEMENT_RETRY_H: 24 };
export const SETTINGS = { retention: 0.9, budget: 15, newPerDay: 8, placedPerDay: 10, dayStart: 4, keepTyped: true, path: "spine", sync: false, tutor: "off" };

// ---------- calendar ----------
export const NOW = new Date("2026-12-17T09:14:00");
const D = (s) => new Date(s + "T12:00:00");
const DAY = 864e5;
export const daysAgo = (d) => Math.round((NOW - d) / DAY);
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const fmtDate = (d, withDay = true) => `${withDay ? WD[d.getDay()] + " " : ""}${d.getDate()} ${MO[d.getMonth()]}`;
export const wd = (d) => WD[d.getDay()];
export const TODAY = fmtDate(NOW);

// ---------- seeded numbers ----------
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20261217);

// FSRS forgetting curve (FSRS-4.5 form): R(t) = (1 + 19/81 · t/S)^-0.5. At R = 0.90 the interval equals S.
export const recall = (t, S) => Math.pow(1 + (19 / 81) * (t / S), -0.5);

// ---------- the learner ----------
// Path: spine. Learned every spine lesson of start, math, code, ml, dl between 1 June and
// 11 December; passed the Neural networks exam on Monday 14 December; proved the first Transformers
// lesson the same day (Prove a track, stopped after two failed blocks); learned the rest up to Attention.
export const CURRENT = "tf.attention";
const doneTracks = ["start", "math", "code", "ml", "dl"];
const seq = SPINE.filter((l) => doneTracks.includes(l.track));
const t0 = D("2026-06-01"), t1 = D("2026-12-11");
const tfSpine = T.tf.lessons.filter((l) => l.path === "spine");
const tfBefore = tfSpine.slice(0, tfSpine.findIndex((l) => l.id === CURRENT));
const FADING_IDS = ["math.probability", "dl.backprop", "math.eigen", "code.einsum", "ml.generalization", "math.kl"].filter((id) => L[id]);

export const S = {}; // id -> { state, fading, learnedOn, lastReview, stab, proved }
for (const l of ALL) S[l.id] = { state: "unseen", fading: false };
seq.forEach((l, i) => {
  const learnedOn = new Date(t0.getTime() + ((t1 - t0) * i) / (seq.length - 1));
  S[l.id] = { state: "learned", fading: false, learnedOn };
});
tfBefore.forEach((l, i) => {
  if (i === 0) S[l.id] = { state: "learned", proved: true, fading: false, learnedOn: D("2026-12-14") };
  else S[l.id] = { state: "learned", fading: false, learnedOn: new Date(D("2026-12-16").getTime() - (tfBefore.length - 1 - i) * DAY) };
});
// Derive Learned → Retained → Mastered from dates (§5.3): Retained needs a success ≥ RETAIN_GAP days after
// learning; Mastered a graded unhinted answer ≥ MASTER_GAP days after. This learner answers the item that
// falls due after day 7 at the first review past day 14.
for (const l of ALL) {
  const s = S[l.id];
  if (!s.learnedOn) continue;
  const d = daysAgo(s.learnedOn);
  s.state = s.proved ? "learned" : d >= 14 ? "mastered" : d >= K.RETAIN_GAP ? "retained" : "learned";
  s.stab = s.state === "mastered" ? 18 + Math.floor(rnd() * 110) : s.state === "retained" ? 9 + Math.floor(rnd() * 12) : 3 + Math.floor(rnd() * 3);
  const sinceReview = Math.min(d, Math.floor(rnd() * Math.min(s.stab, 30)));
  s.lastReview = new Date(NOW.getTime() - sinceReview * DAY);
}
// Six fading lessons: recall below FADE_R (§5.3, fading flag). They keep their level; a review restores them.
const fadeAgo = { "math.probability": 52, "dl.backprop": 38, "math.eigen": 61, "code.einsum": 44, "ml.generalization": 33, "math.kl": 47 };
for (const id of FADING_IDS) { const s = S[id]; s.fading = true; s.stab = Math.round(fadeAgo[id] / 5); s.lastReview = new Date(NOW.getTime() - fadeAgo[id] * DAY); }
// Off-path lessons the learner opened.
if (L["ml.calibration"]) S["ml.calibration"] = { state: "completed", fading: false, missing: L["ml.calibration"].objText[2] ?? L["ml.calibration"].objText[0] };
if (L["dl.rnn"]) S["dl.rnn"] = { state: "opened", fading: false };
S[CURRENT] = { state: "next", fading: false };

export const R = (id, extraDays = 0) => { const s = S[id]; if (!s.stab) return null; return recall(daysAgo(s.lastReview) + extraDays, s.stab); };
export const FADING = FADING_IDS.map((id) => L[id]);
export const learnedSpine = SPINE.filter((l) => ["learned", "retained", "mastered"].includes(S[l.id].state));
export const count = (st) => SPINE.filter((l) => S[l.id].state === st).length;
export const MASTERED = count("mastered");
export const lastReviewedDays = (id) => daysAgo(S[id].lastReview);

// "If you stopped reviewing today": lessons whose recall stays at or above FADE_R after h days.
export const HORIZONS = [[0, "Today"], [30, "In a month"], [91, "In three months"], [182, "In six months"]];
export const forecast = HORIZONS.map(([h, label]) => {
  const per = Object.fromEntries(TRACKS.map((t) => {
    const ls = t.lessons.filter((l) => l.path === "spine" && S[l.id].stab);
    const held = ls.filter((l) => R(l.id, h) >= K.FADE_R).length;
    return [t.id, { held, of: ls.length }];
  }));
  return { h, label, per, held: Object.values(per).reduce((a, x) => a + x.held, 0), of: Object.values(per).reduce((a, x) => a + x.of, 0) };
});

// Track-level state for the map: the lowest common state of its spine lessons.
export const trackState = (tid) => {
  const ls = T[tid].lessons.filter((l) => l.path === "spine").map((l) => S[l.id]);
  const order = ["unseen", "opened", "completed", "learned", "retained", "mastered"];
  const st = (x) => (x.state === "next" ? "unseen" : x.state);
  const lo = Math.min(...ls.map((x) => order.indexOf(st(x))));
  const anyStarted = ls.some((x) => st(x) !== "unseen");
  return { state: lo <= 0 && anyStarted ? "opened" : order[Math.max(lo, 0)], fading: ls.some((x) => x.fading),
    done: ls.filter((x) => ["learned", "retained", "mastered"].includes(x.state)).length, of: ls.length };
};
export const EXAMS = { start: null, math: { passed: D("2026-08-03") }, code: { passed: D("2026-08-21") }, ml: { failed: new Date("2026-10-19T15:40:00"), passed: D("2026-10-22") }, dl: { passed: D("2026-12-14") } };

// Track prerequisite arcs: track A → B when a lesson in B requires a lesson in A.
export const trackEdges = (() => {
  const e = new Set();
  for (const l of ALL) for (const p of l.prereq) { const a = L[p]?.track; if (a && a !== l.track) e.add(a + ">" + l.track); }
  return [...e].map((x) => x.split(">"));
})();

// ---------- today ----------
export const QUEUE = [
  { id: "math.probability", kind: "recall", front: "Two events are independent. Write P(A and B) in terms of P(A) and P(B), and say what independence rules out." },
  { id: "dl.backprop", kind: "item", front: "A node computes z = x·y with x = 3, y = −2. The upstream gradient ∂L/∂z is 0.5. Give ∂L/∂x and ∂L/∂y." },
  { id: "math.eigen", kind: "recall", front: "What does an eigenvalue of 1 mean for the direction of its eigenvector?" },
  { id: "dl.backprop", kind: "recall", front: "Why does reverse mode cost about one forward pass per output, whatever the number of inputs?" },
  { id: "code.einsum", kind: "item", front: "Write the einsum string for a batched matrix product of shapes (b, i, k) and (b, k, j)." },
  { id: "ml.generalization", kind: "recall", front: "Why does a score on data you tuned against overstate the score on new data?" },
  { id: "math.kl", kind: "item", front: "P = (0.5, 0.5), Q = (0.9, 0.1). Compute KL(P‖Q) in bits, to two decimals." },
  { id: "dl.optimizers", kind: "recall", front: "What does Adam's second-moment estimate do to the step size of a parameter with large gradients?" },
  { id: "dl.init", kind: "item", front: "A layer has 512 inputs of unit variance. What weight variance keeps the output at variance one?" },
  { id: "dl.residuals", kind: "recall", front: "What does a residual connection give the gradient that a plain stack does not?" },
  { id: "tf.tokenization", kind: "recall", front: "Why does a byte-level tokenizer never meet an unknown character?" },
  { id: "tf.embeddings", kind: "item", front: "A vocabulary of 50,000 tokens and width 768. How many parameters does the embedding table hold?" },
  { id: "tf.embeddings", kind: "recall", front: "What is an embedding row before training, and what makes two rows end up close?" },
  { id: "ml.regularization", kind: "recall", front: "Weight decay of λ on a squared-error loss: what does it pull each weight towards, and how hard?" },
].filter((c) => L[c.id]);
export const queueMix = (() => { const m = {}; for (const c of QUEUE) m[L[c.id].track] = (m[L[c.id].track] || 0) + 1; return TRACKS.filter((t) => m[t.id]).map((t) => [t, m[t.id]]); })();
export const WEEK = [["Thu", 14], ["Fri", 11], ["Sat", 13], ["Sun", 7], ["Mon", 12], ["Tue", 10], ["Wed", 12]];
export const REVIEW_MIN = 7; // 14 cards at about 30 s each

// Number words for headlines.
const W = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
export const word = (n, cap = false) => { const w = n <= 20 ? W[n] : String(n); return cap ? w[0].toUpperCase() + w.slice(1) : w; };
export const fmtN = (n) => n.toLocaleString("en-GB");
export const titleOf = (id) => L[id].title;
export const shortTitle = (id) => { const t = L[id].title; const i = t.search(/[:;]/); return i > 0 ? t.slice(0, i) : t; };
