#!/usr/bin/env node
// Forgetting-curve lab (labs.md §6.3): the fewest all-Good reviews that keep recall at or above 0.85
// on every day of the 60 days after first study on day 0, under FSRS-6 default parameters.
// Exits non-zero unless the minimum is 2 and the latest-possible schedule is days 4 and 34.
//
//   node learn/design/labs/checks/fsrs.js
//
// Constants copied from ts-fsrs 6.0.1 (decision 1 pins it; decision L4 says copied constants cite
// their source): FSRS6_DEFAULT_WEIGHTS and FSRS6_DECAY in src/models/fsrs-6/constants.ts, and the
// formulas in src/models/fsrs-6/algorithm.ts (init_stability, init_difficulty, next_difficulty,
// next_recall_stability, forgetting_curve). Cross-checked against the library's own scheduler with
// fuzz and short-term steps off: S 2.3065 → 16.18 after a Good on day 4.

const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
  1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542]
const DECAY = -W[20]
const F = Math.pow(0.9, 1 / DECAY) - 1 // 0.98: R = 0.9 when t = S
const R = (t, S) => Math.pow(1 + (F * t) / S, DECAY)
const D0 = (g) => W[4] - Math.exp((g - 1) * W[5]) + 1
const nextD = (d, g) => {
  const nd = d + (-W[6] * (g - 3) * (10 - d)) / 9
  return Math.min(10, Math.max(1, W[7] * D0(4) + (1 - W[7]) * nd))
}
const nextS = (d, s, r) => s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp((1 - r) * W[10]) - 1))

const TARGET = 0.85, HORIZON = 60, GOOD = 3

// Review days → [day, R at review, S after] per review, or null if R dips below TARGET on any day.
function run(days) {
  let s = W[2], d = D0(GOOD), last = 0
  const out = []
  for (const day of [...days, HORIZON]) {
    for (let u = 1; u <= day - last; u++) if (R(u, s) < TARGET) return null
    if (day === HORIZON) return out
    const r = R(day - last, s)
    s = nextS(d, s, r); d = nextD(d, GOOD); last = day
    out.push([day, +r.toFixed(3), +s.toFixed(1)])
  }
}

function subsets(k, from, acc, emit) {
  if (acc.length === k) return emit([...acc])
  for (let x = from; x < HORIZON; x++) { acc.push(x); subsets(k, x + 1, acc, emit); acc.pop() }
}

let min = null, schedules = []
for (let k = 0; k <= 4 && min === null; k++) {
  subsets(k, 1, [], (days) => { const r = run(days); if (r) schedules.push([days, r]) })
  if (schedules.length) min = k
}
const latest = schedules[schedules.length - 1]
console.log(`FSRS-6 defaults: first Good gives S ${W[2]}, D ${D0(GOOD).toFixed(2)}; F ${F.toFixed(4)}`)
console.log(`fewest reviews: ${min} (${schedules.length} schedules work)`)
console.log(`latest schedule: days ${latest[0].join(" and ")}; [day, R, S after] ${JSON.stringify(latest[1])}`)

const ok = min === 2 && latest[0].join() === "4,34"
console.log(ok ? "ok   fsrs forgetting-curve" : "FAIL fsrs forgetting-curve")
process.exit(ok ? 0 : 1)
