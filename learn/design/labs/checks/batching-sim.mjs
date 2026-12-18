#!/usr/bin/env node
// Computes every number the `batching-sim` spec in labs.md quotes (§5.13). Node 22, no
// dependencies. It belongs with the other lab checks in learn/design/labs/checks/; it sits here
// because the integration pass could only write under curriculum/_check/.
//
//   node learn/design/labs/checks/batching-sim.mjs
//
// The model is the lab's math core in miniature: an iteration-level simulation of one GPU
// serving a 7B fp16 model, with static or continuous batching and max-length or paged KV
// allocation. Step time is the roofline bound: max(bytes read / bandwidth, FLOPs / peak).

export const HW = { hbm: 80e9, bw: 3.35e12, peak: 989e12, mfu: 0.5 }
export const MODEL = { params: 7e9, weightBytes: 14e9, kvBytesPerToken: 2 * 32 * 32 * 128 * 2 } // 524,288 B

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Poisson arrivals; prompt uniform on [50, 350], output uniform on [10, 790]: mean total 600.
export function trace({ rate, seconds, seed = 7, promptLo = 50, promptHi = 350, outLo = 10, outHi = 790 }) {
  const r = mulberry32(seed)
  const reqs = []
  let t = 0
  for (let id = 0; ; id++) {
    t += -Math.log(1 - r()) / rate
    if (t > seconds) break
    const prompt = promptLo + Math.floor(r() * (promptHi - promptLo + 1))
    const output = outLo + Math.floor(r() * (outHi - outLo + 1))
    reqs.push({ id, arrival: t, prompt, output })
  }
  return reqs
}

export function kvTokenCapacity(hw = HW, model = MODEL) {
  return Math.floor((hw.hbm - model.weightBytes) / model.kvBytesPerToken)
}

// policy: { batching: "static" | "continuous", alloc: "reserve" | "paged", block, maxLen, maxBatch }
export function simulate(reqs, policy, hw = HW, model = MODEL) {
  const capTokens = kvTokenCapacity(hw, model)
  const block = policy.block ?? 16
  const capBlocks = Math.floor(capTokens / block)
  const maxLen = policy.maxLen ?? 4096
  const maxBatch = policy.maxBatch ?? 1024
  const queue = []
  const running = []
  let next = 0, now = 0, freeTokens = capTokens, freeBlocks = capBlocks
  let preemptions = 0, peak = 0, outTokens = 0, allocArea = 0, usedArea = 0
  const done = []
  const need = (s) => (policy.alloc === "reserve" ? maxLen : Math.ceil((s.prompt + s.generated) / block))
  const canFit = (s) => (policy.alloc === "reserve" ? freeTokens >= maxLen : freeBlocks >= Math.ceil((s.prompt + 1) / block))
  const take = (s) => { if (policy.alloc === "reserve") { freeTokens -= maxLen; s.held = maxLen } else { const b = Math.ceil((s.prompt + 1) / block); freeBlocks -= b; s.held = b } }
  const release = (s) => { if (policy.alloc === "reserve") freeTokens += s.held; else freeBlocks += s.held; s.held = 0 }
  while (next < reqs.length || queue.length || running.length) {
    while (next < reqs.length && reqs[next].arrival <= now) queue.push({ ...reqs[next++], generated: 0, firstAt: null, held: 0, prefilled: false })
    if (!queue.length && !running.length) { now = reqs[next].arrival; continue }
    // Admission.
    const batchOpen = policy.batching === "continuous" || running.length === 0
    let prefillTokens = 0
    if (batchOpen) {
      while (queue.length && running.length < maxBatch && canFit(queue[0])) {
        const s = queue.shift()
        take(s); s.prefilled = false; running.push(s)
      }
    }
    for (const s of running) if (!s.prefilled) prefillTokens += s.prompt + s.generated
    const live = running.filter((s) => s.prefilled && !s.finished)
    if (!live.length && prefillTokens === 0) {
      // Nothing can run: wait for the next arrival (static batch drained, or memory full).
      if (running.length && running.every((s) => s.finished)) { for (const s of running) release(s); running.length = 0; continue }
      now = next < reqs.length ? Math.max(now, reqs[next].arrival) : now
      if (next >= reqs.length && !running.length && queue.length) throw new Error("request larger than memory")
      continue
    }
    // Paged: each live sequence that crosses a block boundary needs one more block; preempt the
    // most recently admitted sequence (recompute later) when none is free.
    if (policy.alloc === "paged") {
      for (const s of live) {
        if (s.finished || !running.includes(s)) continue
        const want = Math.ceil((s.prompt + s.generated + 1) / block)
        while (want > s.held && freeBlocks === 0) {
          const victim = [...running].reverse().find((x) => x !== s && !x.finished)
          if (!victim) break
          running.splice(running.indexOf(victim), 1); release(victim); victim.prefilled = false; queue.unshift(victim); preemptions++
        }
        if (want > s.held && freeBlocks > 0) { freeBlocks -= 1; s.held += 1 }
      }
    }
    const decoding = running.filter((s) => s.prefilled && !s.finished)
    const kvRead = decoding.reduce((a, s) => a + (s.prompt + s.generated), 0) * model.kvBytesPerToken
    const tMem = (model.weightBytes + kvRead) / hw.bw
    const tFlop = (2 * model.params * decoding.length) / hw.peak
    const tDecode = decoding.length ? Math.max(tMem, tFlop) : 0
    const tPrefill = (2 * model.params * prefillTokens) / (hw.peak * hw.mfu)
    const dt = tPrefill + tDecode
    // Memory accounting (time-weighted): tokens held vs tokens that are real.
    const heldTokens = running.reduce((a, s) => a + (policy.alloc === "reserve" ? s.held : s.held * block), 0)
    const realTokens = running.reduce((a, s) => a + (s.finished ? 0 : s.prompt + s.generated), 0)
    allocArea += heldTokens * dt; usedArea += realTokens * dt
    now += dt
    for (const s of running) {
      if (!s.prefilled) { s.prefilled = true; if (s.firstAt === null) { s.firstAt = now; s.generated = Math.max(s.generated, 1); outTokens += s.generated === 1 ? 1 : 0 } continue }
      if (s.finished) continue
      s.generated += 1; outTokens += 1
    }
    for (const s of running) if (!s.finished && s.generated >= s.output) { s.finished = true; s.doneAt = now; done.push(s) }
    peak = Math.max(peak, running.filter((s) => !s.finished).length)
    if (policy.batching === "continuous") {
      for (const s of running.filter((x) => x.finished)) release(s)
      for (let i = running.length - 1; i >= 0; i--) if (running[i].finished) running.splice(i, 1)
    } else if (running.every((s) => s.finished)) { for (const s of running) release(s); running.length = 0 }
  }
  const ttft = done.map((s) => s.firstAt - s.arrival).sort((a, b) => a - b)
  const q = (p) => ttft[Math.min(ttft.length - 1, Math.floor(p * ttft.length))]
  const tpot = done.map((s) => (s.doneAt - s.firstAt) / Math.max(1, s.output - 1))
  const lastArrival = reqs.at(-1).arrival
  return {
    requests: done.length, makespan: now, throughput: outTokens / now,
    ttftP50: q(0.5), ttftP99: q(0.99), tpotMean: tpot.reduce((a, x) => a + x, 0) / tpot.length,
    peakConcurrency: peak, preemptions, kvUtilisation: allocArea ? usedArea / allocArea : 0,
    drainAfterLastArrival: now - lastArrival,
  }
}

function main() {
  const cap = kvTokenCapacity()
  const reserveSlots = Math.floor(cap / 4096)
  const blocks600 = Math.ceil(600 / 16)
  console.log("KV bytes per token:", MODEL.kvBytesPerToken)
  console.log("KV token capacity:", cap, "tokens;", (cap * MODEL.kvBytesPerToken / 1e9).toFixed(1), "GB")
  console.log("max-length reservation (4,096):", reserveSlots, "requests")
  console.log("paged, 16-token blocks, every request at 600 tokens:", Math.floor(Math.floor(cap / 16) / blocks600), "requests;",
    "factor", (Math.floor(Math.floor(cap / 16) / blocks600) / reserveSlots).toFixed(2))
  for (const b of [1, 16, 64, 256]) {
    const blocks = Math.floor(cap / b)
    console.log(`  block ${b}: ${Math.floor(blocks / Math.ceil(600 / b))} requests at 600 tokens; worst waste ${b - 1} tokens per sequence`)
  }
  const policies = {
    "static + reserve": { batching: "static", alloc: "reserve" },
    "continuous + reserve": { batching: "continuous", alloc: "reserve" },
    "continuous + paged16": { batching: "continuous", alloc: "paged", block: 16 },
    "static + paged16": { batching: "static", alloc: "paged", block: 16 },
  }
  for (const rate of [5, 10, 20]) {
    const reqs = trace({ rate, seconds: 60, seed: 7 })
    console.log(`\nrate ${rate} req/s, 60 s, ${reqs.length} requests, mean total ${(reqs.reduce((a, r) => a + r.prompt + r.output, 0) / reqs.length).toFixed(0)} tokens`)
    for (const [name, p] of Object.entries(policies)) {
      const r = simulate(reqs, p)
      console.log(`  ${name.padEnd(22)} thr ${r.throughput.toFixed(0).padStart(6)} tok/s  ttft p50 ${r.ttftP50.toFixed(2)} p99 ${r.ttftP99.toFixed(2)} s  tpot ${(r.tpotMean * 1000).toFixed(1)} ms  peak ${r.peakConcurrency}  util ${(r.kvUtilisation * 100).toFixed(0)}%  preempt ${r.preemptions}  drain ${r.drainAfterLastArrival.toFixed(1)} s`)
    }
  }
  // Challenge: 20 req/s for 60 s, p99 TTFT ≤ 2 s. Sweep static batching over max batch sizes.
  const reqs = trace({ rate: 20, seconds: 60, seed: 7 })
  let bestStatic = Infinity
  for (const mb of [1, 2, 4, 8, 16, 24, 30, 32, 48, 64, 96, 128, 192, 256, 512, 1024]) {
    for (const alloc of ["reserve", "paged"]) {
      const r = simulate(reqs, { batching: "static", alloc, block: 16, maxBatch: mb })
      bestStatic = Math.min(bestStatic, r.ttftP99)
    }
  }
  console.log("\nchallenge sla: best static p99 TTFT over max batch sweep:", bestStatic.toFixed(2), "s")
  let bestReserve = Infinity
  for (const mb of [1, 2, 4, 8, 16, 24, 30, 32, 64, 1024]) bestReserve = Math.min(bestReserve, simulate(reqs, { batching: "continuous", alloc: "reserve", maxBatch: mb }).ttftP99)
  console.log("challenge sla: best continuous+reserve p99 TTFT:", bestReserve.toFixed(2), "s")
  for (const b of [8, 16, 32, 64, 128, 256]) {
    const r = simulate(reqs, { batching: "continuous", alloc: "paged", block: b })
    console.log(`  continuous + paged block ${b}: p99 TTFT ${r.ttftP99.toFixed(2)} s, peak ${r.peakConcurrency}, util ${(r.kvUtilisation * 100).toFixed(1)}%, preempt ${r.preemptions}, thr ${r.throughput.toFixed(0)}`)
  }
}

// Highest arrival rate (0.5 req/s steps) at which p99 TTFT stays at or under `slo` seconds.
export function maxRate(policy, slo = 1, { seconds = 60, seed = 7, hi = 60 } = {}) {
  let best = 0
  for (let rate = 0.5; rate <= hi; rate += 0.5) {
    const r = simulate(trace({ rate, seconds, seed }), policy)
    if (r.ttftP99 <= slo) best = rate
    else if (rate > best + 3) break
  }
  return best
}

function rates() {
  console.log("\nhighest rate with p99 TTFT <= 1 s (60 s trace, seed 7):")
  for (const [name, p] of Object.entries({
    "static + reserve": { batching: "static", alloc: "reserve" },
    "static + paged16": { batching: "static", alloc: "paged", block: 16 },
    "continuous + reserve": { batching: "continuous", alloc: "reserve" },
    "continuous + paged16": { batching: "continuous", alloc: "paged", block: 16 },
    "continuous + paged256": { batching: "continuous", alloc: "paged", block: 256 },
  })) console.log(`  ${name.padEnd(22)} ${maxRate(p)} req/s`)
  const r30 = simulate(trace({ rate: 30, seconds: 60, seed: 7 }), { batching: "continuous", alloc: "paged", block: 16 })
  console.log("  at 30 req/s continuous + paged16:", JSON.stringify(Object.fromEntries(Object.entries(r30).map(([k, v]) => [k, +v.toFixed(3)]))))
}

if (import.meta.url === `file://${process.argv[1]}`) { main(); rates() }
