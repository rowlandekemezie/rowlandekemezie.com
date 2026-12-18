#!/usr/bin/env node
// Numbers that lessons reveal after a prediction and that a lab preset (or, for a worked
// prediction, the build) must reproduce. Each block prints the values and checks them against the
// lesson's text; exits non-zero if a check fails. Plain Node, no dependencies, about 3 s.
//
//   node learn/design/labs/checks/reveal-numbers.mjs
//
// Belongs with the other lab checks in learn/design/labs/checks/ (labs.md §11).

const checks = []
const check = (name, ok, detail) => { checks.push({ name, ok }); console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${detail}`) }

export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const gauss = (r) => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()) }
// Nearest of the options on a log scale: the option a learner should pick given the number.
const logNearest = (x, options) => options.reduce((best, o) => (Math.abs(Math.log(x / o)) < Math.abs(Math.log(x / best)) ? o : best))

// ---------- quadratic stability: math.gradients, math.hessian (gradient-descent-3d `quadratic`) ----------
// f = ½(λ₁u² + λ₂v²); plain GD multiplies each coordinate by (1 − ηλ) per step.
export function quadRun(l1, l2, eta, p0 = [-4, 1], steps = 2000) {
  let [u, v] = p0
  for (let t = 0; t < steps; t++) {
    u *= 1 - eta * l1; v *= 1 - eta * l2
    if (!Number.isFinite(u + v) || Math.max(Math.abs(u), Math.abs(v)) > 1e6) return { diverged: true, at: t + 1 }
  }
  return { diverged: false, loss: 0.5 * (l1 * u * u + l2 * v * v) }
}
{
  // math.gradients: x² + 10y² = ½(2x² + 20y²); limit η < 2/20 = 0.1.
  const a = quadRun(2, 20, 0.09), b = quadRun(2, 20, 0.11)
  check("math.gradients two-rates", !a.diverged && b.diverged, `η 0.09 converges (loss ${a.loss?.toExponential(1)}), η 0.11 diverges at step ${b.at}`)
  // math.hessian: eigenvalues 50 and 0.5; limit η < 2/50 = 0.04.
  const c = quadRun(50, 0.5, 0.039), d = quadRun(50, 0.5, 0.041)
  check("math.hessian eigen-edge", !c.diverged && d.diverged, `η 0.039 converges, η 0.041 diverges at step ${d.at}`)
}

// ---------- house prices: ml.gradient-descent (gradient-descent-3d `house-prices`) ----------
// Price from area (m²) and rooms, plus an intercept: three parameters. MSE Hessian H = (2/n)ZᵀZ.
export function housePrices({ n = 200, seed = 7 } = {}) {
  const r = mulberry32(seed); const X = [], y = []
  for (let i = 0; i < n; i++) {
    const area = 100 + 30 * gauss(r)                                   // m², about N(100, 30²)
    const rooms = Math.max(1, Math.round(area / 35 + 0.6 * gauss(r)))  // about 3
    const price = 3 * area + 20 * rooms + 50 + 25 * gauss(r)           // thousands
    X.push([area, rooms]); y.push(price)
  }
  return { X, y }
}
function design(X, standardise) {
  const n = X.length
  if (!standardise) return X.map(([a, r]) => [a, r, 1])
  const m = [0, 1].map((j) => X.reduce((s, x) => s + x[j], 0) / n)
  const sd = [0, 1].map((j) => Math.sqrt(X.reduce((s, x) => s + (x[j] - m[j]) ** 2, 0) / n))
  return X.map((x) => [(x[0] - m[0]) / sd[0], (x[1] - m[1]) / sd[1], 1])
}
function symEig3(A) { // cyclic Jacobi; returns ascending eigenvalues
  const a = A.map((r) => r.slice())
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) off += a[i][j] ** 2
    if (off < 1e-30) break
    for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) {
      if (a[p][q] === 0) continue
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]); const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1))
      const c = 1 / Math.sqrt(t * t + 1), s = t * c
      for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y }
      for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y }
    }
  }
  return [a[0][0], a[1][1], a[2][2]].sort((x, y) => x - y)
}
// Plain GD from w = 0 at η = 1/λmax until ‖w − w*‖ falls 1,000-fold.
export function houseRun({ X, y }, standardise, factor = 1000) {
  const Z = design(X, standardise), n = Z.length
  const H = [0, 1, 2].map((i) => [0, 1, 2].map((j) => Z.reduce((s, z) => s + (2 / n) * z[i] * z[j], 0)))
  const g0 = [0, 1, 2].map((i) => Z.reduce((s, z, k) => s + (2 / n) * z[i] * y[k], 0))
  const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
  const D = det(H), wStar = [0, 1, 2].map((c) => det(H.map((row, i) => row.map((v, j) => (j === c ? g0[i] : v)))) / D)
  const ev = symEig3(H), eta = 1 / ev[2]
  let w = [0, 0, 0], t = 0
  const e0 = Math.hypot(...wStar)
  while (Math.hypot(w[0] - wStar[0], w[1] - wStar[1], w[2] - wStar[2]) > e0 / factor) {
    const g = [0, 1, 2].map((i) => H[i][0] * w[0] + H[i][1] * w[1] + H[i][2] * w[2] - g0[i])
    w = w.map((v, i) => v - eta * g[i]); t++
  }
  return { kappa: ev[2] / ev[0], steps: t }
}
{
  const data = housePrices()
  const raw = houseRun(data, false), std = houseRun(data, true)
  const options = [50, 50000, 1e6]
  check("ml.gradient-descent κ raw", raw.kappa > 5e4 && raw.kappa < 2e5, `κ ${raw.kappa.toExponential(2)} (lesson: about 10⁵)`)
  check("ml.gradient-descent steps raw", logNearest(raw.steps, options) === 1e6, `${raw.steps.toLocaleString("en")} steps at η = 1/λmax (lesson: about a million)`)
  check("ml.gradient-descent steps standardised", logNearest(std.steps, options) === 50, `${std.steps} steps, κ ${std.kappa.toFixed(1)} (lesson: about 50)`)
}

// ---------- distance concentration: ml.nearest-neighbors (worked prediction) ----------
// 1,000 points uniform in the unit cube, queries uniform; median farthest/nearest distance ratio.
export function distanceRatio(d, { points = 1000, queries = 200, seed = 7 } = {}) {
  const r = mulberry32(seed * 1000 + d)
  const P = new Float64Array(points * d); for (let i = 0; i < P.length; i++) P[i] = r()
  const ratios = []
  for (let q = 0; q < queries; q++) {
    const x = new Float64Array(d); for (let j = 0; j < d; j++) x[j] = r()
    let lo = Infinity, hi = 0
    for (let i = 0; i < points; i++) { let s = 0; for (let j = 0; j < d; j++) { const t = P[i * d + j] - x[j]; s += t * t } if (s < lo) lo = s; if (s > hi) hi = s }
    ratios.push(Math.sqrt(hi / lo))
  }
  ratios.sort((a, b) => a - b)
  return ratios[ratios.length >> 1]
}
{
  // The lesson's reveal: about 60, 3.7, 1.4, 1.12. d = 2 swings with the queries, so its band is wide.
  const want = { 2: [40, 100], 10: [3.5, 3.9], 100: [1.36, 1.5], 1000: [1.1, 1.14] }
  for (const d of [2, 10, 100, 1000]) {
    const m = distanceRatio(d)
    check(`ml.nearest-neighbors d=${d}`, m >= want[d][0] && m <= want[d][1], `median ratio ${m.toFixed(d === 2 ? 1 : 3)} (band ${want[d].join("–")})`)
  }
}

// ---------- paired standard error: math.uncertainty (eval-significance) ----------
{
  const n = 200, both = 151, none = 29, aOnly = 13, bOnly = 7
  const pa = (both + aOnly) / n, pb = (both + bOnly) / n
  const unpaired = Math.sqrt(pa * (1 - pa) / n + pb * (1 - pb) / n) * 100
  const diff = (aOnly - bOnly) / n, paired = Math.sqrt(((aOnly + bOnly) / n - diff * diff) / n) * 100
  check("math.uncertainty", both + none + aOnly + bOnly === n && Math.abs(pa - 0.82) < 1e-9 && Math.abs(pb - 0.79) < 1e-9 && Math.abs(unpaired - 4.0) < 0.05 && Math.abs(paired - 2.2) < 0.05,
    `82% vs 79%, SE unpaired ${unpaired.toFixed(2)} points, paired ${paired.toFixed(2)} points`)
}

const failed = checks.filter((c) => !c.ok)
console.log(`\n${checks.length - failed.length} of ${checks.length} checks pass`)
process.exit(failed.length ? 1 : 0)
