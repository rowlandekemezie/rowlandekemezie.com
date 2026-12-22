#!/usr/bin/env python3
"""Recomputes the numbers in learn/design/curriculum/inf.md and checks that the text states them.

    python3 learn/design/curriculum/_check/inf-numbers.py            one line per lesson, exit 1 on a mismatch
    python3 learn/design/curriculum/_check/inf-numbers.py --verbose  every number, computed and quoted

Takes about a minute, most of it 100 repeated load tests. Standard library only, plus `node` for the
one check that runs the `batching-sim` lab's own simulator (learn/design/labs/checks/batching-sim.mjs).
The simulations use random.Random(seed).random(), whose sequence Python guarantees, and inverse
transforms written here, so the same seed gives the same run everywhere.

QUOTES ties the text to the script: for each check named there, the quoted words must stand in that
lesson and must contain the number the check expects. An edit to either side alone fails here.
"""
import json
import math
import random
import re
import subprocess
import sys
from collections import deque
from pathlib import Path

VERBOSE = "--verbose" in sys.argv
HERE = Path(__file__).resolve().parent
TEXT = (HERE.parent / "inf.md").read_text(encoding="utf-8")
fails, count, lesson, body, used = [], 0, None, "", set()


def squash(s):
    return re.sub(r"\s+", " ", s)


def section(name):
    """The text of one lesson; of the boss exam and the capstone; or of everything before the lessons."""
    if name == "header":
        return squash(TEXT[:TEXT.index("\n## Lessons")])
    if name == "exam and capstone":
        return squash(TEXT[TEXT.index("\n## Boss exam"):])
    i = TEXT.index(f"\n### `{name}`")
    ends = [j for j in (TEXT.find("\n### ", i + 5), TEXT.find("\n## ", i + 5)) if j > 0]
    return squash(TEXT[i:min(ends)])


def states(quote, want):
    """True if one of the numbers in the quote is `want` (or 100 × want, for a percentage)."""
    found = [float(x.replace(",", "")) for x in re.findall(r"\d[\d,]*(?:\.\d+)?", quote)]
    targets = [abs(want)] + ([abs(want) * 100] if "%" in quote else [])
    return any(abs(x - t) <= 1e-9 * max(1, t) for x in found for t in targets)


def near(name, got, want, tol):
    """got must be within tol (absolute) of want, the number the lesson quotes."""
    global count
    count += 1
    ok = abs(got - want) <= tol
    if VERBOSE or not ok:
        print(f"  {'ok  ' if ok else 'FAIL'} {lesson}: {name}: computed {got:.6g}, lesson says {want:g} (±{tol:g})")
    if not ok:
        fails.append((lesson, name))
    quote = QUOTES.get(lesson, {}).get(name)
    if quote is not None:
        used.add((lesson, name))
        if squash(quote) not in body:
            print(f"  FAIL {lesson}: {name}: not in the text: {quote!r}")
            fails.append((lesson, name + " (text)"))
        elif not states(quote, want):
            print(f"  FAIL {lesson}: {name}: the text says {quote!r}, the check expects {want:g}")
            fails.append((lesson, name + " (text)"))


def true(name, cond):
    near(name, 1.0 if cond else 0.0, 1.0, 0.0)


def begin(name):
    global lesson, count, body
    lesson, count, body = name, 0, section(name)


def end(note):
    bad = sum(1 for l, _ in fails if l == lesson)
    tied = len(QUOTES.get(lesson, {}))
    print(f"{lesson}: {count} numbers checked, {tied} of them against the text, {bad} wrong. {note}", flush=True)


# ---------- reference hardware and models (sys.md, labs.md §4.12) ----------
PEAK, PEAK_FP8, BW, HBM = 989e12, 1979e12, 3.35e12, 80e9
NVLINK, NIC = 450e9, 50e9
EFF = 0.5                       # prefill reaches half of peak, as in the batching-sim lab
P8, N8, KV8 = 8.03e9, 7.505e9, 131072          # 8B: parameters, matmul parameters, KV bytes/token (bf16)
P70, KV70 = 70.6e9, 327680                     # 70B
N70 = P70 - 128256 * 8192                      # minus the input embedding table
R8 = 2 * N8                                    # bytes of 8B weights read per decode step, bf16
F8 = 2 * N8                                    # prefill FLOPs per prompt token, 8B (matmuls only)
F70 = 2 * N70
ACT = 2.0e9                                    # activations and runtime, measured by the engine at start
POOL = int((0.90 * HBM - 2 * P8 - ACT) // KV8)
MS = 1e3

# ---------- the engine model: batching-sim's iteration time, a token budget, two planted losses ----------
READ_EFF, GAP = 0.8, 0.003     # kernels reach 80% of memory bandwidth; 3 ms between steps with the GPU idle


def decode_time(n, live, wbytes=2.0, kv=KV8, peak=PEAK, read_eff=1.0, nmm=N8, gpus=1):
    """Two kinds of kernel, one after the other: the multiply by the weights, which takes the longer of
    reading them and doing n tokens' arithmetic, and attention, which reads every request's cache."""
    weights = max(wbytes * nmm / (BW * read_eff), n * 2 * nmm / peak)
    return (weights + live * kv / (BW * read_eff)) / gpus


def step_time(n, live, chunk, read_eff=READ_EFF, gap=GAP, wbytes=2.0, kv=KV8, peak=PEAK):
    prefill = F8 * chunk / (peak * EFF)
    return prefill + (decode_time(n, live, wbytes, kv, peak, read_eff) if n else 0.0) + gap


def trace(rate, seconds, seed, prompts=(200, 1800), outputs=(50, 750)):
    r, t, out = random.Random(seed), 0.0, []
    while True:
        t += -math.log(1 - r.random()) / rate
        if t >= seconds:
            return out
        a = prompts[0] + int(r.random() * (prompts[1] - prompts[0] + 1))
        b = outputs[0] + int(r.random() * (outputs[1] - outputs[0] + 1))
        out.append((t, a, b))


def engine(reqs, cap=256, budget=2048, pool=POOL, clients=None, until=None, **hw):
    """Continuous batching, chunked prefill under a per-step token budget, recompute preemption of the
    most recently admitted request. With clients=N the arrival times are ignored: N clients each
    send their next request the moment the last one completes (closed loop)."""
    N, t, i, q = len(reqs), 0.0, 0, deque()
    arr = [r[0] for r in reqs]
    if clients:
        for k in range(clients):
            arr[k] = 0.0
            q.append(k)
        i = clients
    run, cur, live = {}, None, 0
    gen, first, done = [0] * N, [None] * N, [None] * N
    steps, evictions, fresh, redo = [], 0, 0, 0
    while True:
        if not clients:
            while i < N and arr[i] <= t:
                q.append(i)
                i += 1
        if not run and cur is None and not q:
            if clients or i >= N:
                break
            t = arr[i]
            continue
        while run and live + len(run) > pool:
            k = next(reversed(run))
            run.pop(k)
            live -= reqs[k][1] + gen[k]
            q.appendleft(k)
            evictions += 1
        n = len(run)
        room, chunk, fin = budget - n, 0, []
        while room > 0:
            if cur is None:
                if not q or n + len(fin) >= cap:
                    break
                k = q[0]
                need = reqs[k][1] + gen[k]
                if live + n + need + len(fin) > pool and (run or fin):
                    break
                q.popleft()
                cur = [k, need]
                live += need
            take = min(room, cur[1])
            cur[1] -= take
            room -= take
            chunk += take
            if gen[cur[0]]:
                redo += take
            else:
                fresh += take
            if cur[1] == 0:
                fin.append(cur[0])
                cur = None
        dt = step_time(n, live, chunk, **hw)
        t += dt
        steps.append((t, dt, n, chunk, live, len(q)))
        ended = []
        for k in run:
            gen[k] += 1
            if gen[k] >= reqs[k][2]:
                ended.append(k)
        live += n
        for k in ended:
            run.pop(k)
            live -= reqs[k][1] + gen[k]
            done[k] = t
            if clients and i < N:
                arr[i] = t
                q.append(i)
                i += 1
        for k in fin:
            if first[k] is None:
                first[k] = t
            gen[k] += 1
            if gen[k] >= reqs[k][2]:
                done[k] = t
                live -= reqs[k][1] + gen[k] - 1
            else:
                run[k] = True
                live += 1
        if until and t > until:
            break
    return dict(reqs=reqs, arr=arr, first=first, done=done, steps=steps,
                evictions=evictions, fresh=fresh, redo=redo)


def pct(xs, p):
    """Nearest-rank percentile."""
    xs = sorted(xs)
    return xs[max(0, math.ceil(p * len(xs)) - 1)]


def latency(o, t0, t1, ttft=1.0, tpot=0.040):
    """Per-request latencies for requests that arrived in [t0, t1) and finished."""
    ks = [k for k in range(len(o["reqs"])) if o["done"][k] is not None and t0 <= o["arr"][k] < t1]
    a = [o["first"][k] - o["arr"][k] for k in ks]
    b = [(o["done"][k] - o["first"][k]) / (o["reqs"][k][2] - 1) for k in ks]
    ok = sum(x <= ttft and y <= tpot for x, y in zip(a, b))
    return dict(n=len(ks), ttft50=pct(a, .5), ttft99=pct(a, .99), tpot50=pct(b, .5), tpot99=pct(b, .99),
                within=ok / len(ks), goodput=ok / (t1 - t0))


def window(o, t0, t1):
    s = [x for x in o["steps"] if t0 <= x[0] < t1]
    m = len(s)
    return dict(interval=sum(x[1] for x in s) / m, running=sum(x[2] for x in s) / m,
                chunk=sum(x[3] for x in s) / m, live=sum(x[4] for x in s) / m,
                tps=sum(x[2] for x in s) / (t1 - t0))


Z, ZB = 1.959964, 0.841621


def paired(n, lost, won):
    d = (won - lost) / n
    se = math.sqrt((lost + won) - (won - lost) ** 2 / n) / n
    return d, se, d - Z * se, d + Z * se

def allreduce(tokens, d, gpus, bw=NVLINK, fixed=10e-6):
    """Ring all-reduce of tokens × d bf16 values, plus a fixed launch-and-wait cost (an assumption)."""
    return fixed + 2 * (gpus - 1) / gpus * tokens * d * 2 / bw


def layout(seqs, gpus, nmm, kv, d, layers, live=1250, ratio=2.5, wbytes=2.0, peak=PEAK, comm=True):
    """One step of a copy sharded over `gpus`: decode, replacement prefill, all-reduces."""
    read = decode_time(seqs, seqs * live, wbytes, kv, peak, nmm=nmm, gpus=gpus)
    prefill = ratio * seqs * 2 * nmm / (gpus * peak * EFF)
    talk = 2 * layers * allreduce(seqs * (1 + ratio), d, gpus) if comm and gpus > 1 else 0.0
    return read, prefill, talk


def lora_params(r, d=4096, kv_out=1024, layers=32):
    """Rank-r adapters on the query, key, value and output projections."""
    return layers * r * (2 * (d + d) + 2 * (d + kv_out))


def overload(retries, drop, cap=12.0, base=10.0, spike=24.0, s0=60, s1=120, T=1200, timeout=10.0):
    """One first-come-first-served server. A client gives up after `timeout` and may send again.
    Returns useful answers per second, minute by minute."""
    import heapq
    ev, t, k = [], 0.0, 0
    while t < T:
        heapq.heappush(ev, (t, k, 0))
        k += 1
        t += 1 / (spike if s0 <= t < s1 else base)
    free, useful, answered = 0.0, [0] * (T // 60 + 60), set()
    while ev:
        a, user, tries = heapq.heappop(ev)
        if a > T:
            continue
        start = max(free, a)
        late = start + 1 / cap - a > timeout + 1e-9
        if not (late and drop):
            free = start + 1 / cap
        if late:
            if tries < retries:
                heapq.heappush(ev, (a + timeout, user, tries + 1))
        elif user not in answered:
            answered.add(user)
            useful[int(free // 60)] += 1
    return [x / 60 for x in useful[:T // 60]]


def interval8(n):
    return step_time(n, n * 1250, 2.5 * n)


def served(n):
    """Requests per second one replica finishes with n in flight (at most 256 run)."""
    m = min(n, 256.0)
    return m / interval8(m) / 400 if m > 0 else 0.0


def busy(n):
    """Share of time at least one kernel runs: what the GPU-utilisation meter reports."""
    dt = interval8(max(1.0, min(n, 256.0)))
    return (dt - GAP) / dt


def in_flight(rate):
    lo, hi = 0.0, 256.0
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if served(mid) < rate else (lo, mid)
    return hi


def autoscale(load, signal, target, cold, start, T=3600, sync=15, tol=0.1, down=300, most=40):
    """Fluid model, one-second steps. Kubernetes' rule: desired = ceil(ready × metric / target), a 10%
    dead band, a decision every 15 s, and scale-down to the highest wish of the last 300 s."""
    ready, pending, wishes = start, [], []
    n, limit = in_flight(load(0) / start), in_flight(12.5)
    worst = bad = hours = 0.0
    peak = start
    for s in range(T):
        while pending and pending[0] <= s:
            n = n * ready / (ready + 1)
            ready += 1
            pending.pop(0)
        n = max(0.0, n + load(s) / ready - served(n))
        worst = max(worst, (n - 256) / served(n) if n > 256 else 0.0)
        bad += n > limit
        hours += (ready + len(pending)) / 3600
        if s % sync == 0:
            m = {"in flight": n, "busy": 100 * busy(n)}[signal]
            want = ready if abs(m / target - 1) <= tol else math.ceil(ready * m / target)
            want = max(1, min(most, want))
            wishes.append((s, want))
            have = ready + len(pending)
            if want > have:
                pending += [s + cold] * (want - have)
            elif not pending:
                keep = max(w for x, w in wishes if x > s - down)
                if keep < ready:
                    n, ready = n * ready / keep, keep
        peak = max(peak, ready + len(pending))
    return dict(wait=worst, bad=bad / 60, hours=hours, end=ready, peak=peak)


# ---------- the text: check name -> the words in the lesson that state its number ----------
QUOTES = {
    "header": {
        "all lessons, h": "| All lessons | 7 | 6.1 h | 17.0 h | 23.1 h |",
        "spine, h": "| Spine | 2 | 1.8 h | 5.0 h | 6.8 h |",
        "an 80 GB H100 reports, GB": "85.5 × 10⁹",
        "larger pool on that card": "about 9% larger",
        "share of the bound": "delivers 39% of it",
    },
    "inf.engine": {
        "KV pool, GB": "72 − 16.06 − 2.0 = 53.94 GB",
        "KV pool, tokens": "about 411,500 tokens, claimed once at start",
        "whole card minus weights, tokens": "\"488,000: the card minus the weights\"",
        "sequences of 1,250 that fit": "The pool would hold 329.",
        "bytes per step, GB": "is 56.95 GB per step",
        "cache per step, GB": "plus 41.9 GB of cache",
        "decode step, ms": "GB per step: 17.0 ms",
        "decode-only tokens/s": "17.0 ms per step and 15,060 tokens per second",
        "weights alone, ms": "\"4.5 ms, the weights are read once\"",
        "prompt tokens per step": "640 prompt tokens per step, 19.4 ms",
        "replacement prefill, ms": "640 prompt tokens per step, 19.4 ms",
        "predicted step, ms": "the step is 36.4 ms and throughput 7,030",
        "predicted tokens/s": "the step is 36.4 ms and throughput 7,030",
        "logged step, ms": "The engine's log says 43.7 ms and 5,840",
        "logged tokens/s": "The engine's log says 43.7 ms and 5,840",
        "logged pool use": "the pool 78% full",
        "log minus bound, ms": "each of the 26.7 ms went",
        "missing, ms": "3.0 + 4.3 = 7.3 ms, the whole gap",
        "slow reads, ms": "3.0 + 4.3 = 7.3 ms, the whole gap",
        "decode with 80% of bandwidth, ms": "a decode that takes 21.3 ms",
        "achieved bandwidth, TB/s": "reads at 2.68 TB/s, 80% of the datasheet",
        "sequences a 512 budget can hold": "running ≤ 146",
        "simulated running with a 512 budget": "Running requests fall to 146, the pool to 44%",
        "simulated pool use with a 512 budget": "Running requests fall to 146, the pool to 44%",
        "budget for 256 sequences": "For 256 requests here, 896",
        "share of weights and cache, GB": "that is 53.9, 55.9 and 55.7 GB of cache here",
        "share of what is left after loading, GB": "that is 53.9, 55.9 and 55.7 GB of cache here",
        "live tokens with outputs of 50 to 750": "Here 1,000 + 200 becomes 1,250",
        "cap 320: tokens/s": "from 5,840 to 6,020 tokens per second",
        "cap 320: gain": "it rises by 3%",
        "cap 320: median time per token, ms": "from 43.7 to 52.7 ms",
        "cap 320: rise in time per token": "the median time per token by 21%",
        "cap 320: preemptions": "preempted 150 requests",
        "cap 320: pool use": "The pool is now 97% full",
        "P1 step, ms": "Sum **59.1 ms**, 2,170 tokens per second",
        "P1 tokens/s": "Sum **59.1 ms**, 2,170 tokens per second",
        "P1 decode, ms": "67.9 GB: 20.3 ms",
        "P1 prefill, ms": "1,280 prompt tokens per step: 38.9 ms",
        "P1 reads take, ms": "the reads take 26.1 ms and reach **2.6 TB/s**, 77% of the datasheet",
        "P1 achieved, TB/s": "the reads take 26.1 ms and reach **2.6 TB/s**, 77% of the datasheet",
        "P1 share of datasheet": "the reads take 26.1 ms and reach **2.6 TB/s**, 77% of the datasheet",
        "P2 reported": "It reports 25,865 tokens per second",
        "P2 true": "351,900/60 = **5,865**",
        "P3 pool, tokens": "61.97 GB, 472,800 tokens: **378** (±2)",
        "P3 sequences": "61.97 GB, 472,800 tokens: **378** (±2)",
        "P4 interpolated p99, s": "2.5 + 2.5 × 30/80 = **3.44 s**",
        "P5 sequences the pool holds": "a pool of 411,500 tokens that is 99% full",
    },
    "inf.load-testing": {
        "closed loop p99 TTFT, s": "p99 time to first token is 0.24 s",
        "open loop at 14.6/s p99 TTFT, s": "don't wait for anyone: 6.8 s",
        "open loop at 14.6/s, 20 seeds: lowest p99 TTFT, s": "anything from 3.7 to 18.8 s",
        "open loop at 14.6/s, 20 seeds: highest p99 TTFT, s": "anything from 3.7 to 18.8 s",
        "10 clients at 200 ms: requests/s": "→ 5 requests per second and 2.0 s",
        "waiting after 60 s": "the queue grows by 3 per second: 180 waiting",
        "the request that arrives at second 60 waits, s": "The recovered server clears 10 per second, so 18 s",
        "honest p95, s": "p95 over 100 requests is 15 s",
        "M/M/1 wait at 0.9": "→ 9 and 19:",
        "M/M/1 wait at 0.95": "→ 9 and 19:",
        "16/s: requests": "14,456 requests arrived",
        "15/s, first minute: requests": "The minute also held 871 requests",
        "15/s, first minute: p99 TTFT, s": "p99 time to first token 0.30 s",
        "15/s p99 TTFT, s": "The same run after 15 minutes gives 26.8 s",
        "chance 200 samples all miss the slowest 1%": "there is a 13% chance",
        "n=1000: low percentile": "runs from p98.4 to p99.6",
        "n=1000: high percentile": "runs from p98.4 to p99.6",
        "n=10000: low percentile": "from p98.8 to p99.2",
        "n=10000: high percentile": "from p98.8 to p99.2",
        "20-step session meets the slowest 1%": "slowest 1% with probability 18.2%",
        "40 runs at 12.5/s: rank intervals that hold the long-run p99 TPOT": "in 6 of the 40",
        "three runs: multiple of the standard deviation": "± 2.5 standard deviations for three runs",
        "five runs: multiple of the standard deviation": "± 1.2 for five",
        "groups of three whose interval holds it": "held the long-run value in 11 of 13",
        "groups of three": "held the long-run value in 11 of 13",
        "P2 run 1: p99 TPOT, ms": "are 37.3, 40.1 and 35.8 ms",
        "P2 run 2: p99 TPOT, ms": "are 37.3, 40.1 and 35.8 ms",
        "P2 run 3: p99 TPOT, ms": "are 37.3, 40.1 and 35.8 ms",
        "P2 run 4: p99 TPOT, ms": "Two more runs give 35.8 and 37.5 ms",
        "P2 run 5: p99 TPOT, ms": "Two more runs give 35.8 and 37.5 ms",
        "P2 3 runs: low end, ms": "**32.3 to 43.2 ms**: no",
        "P2 3 runs: high end, ms": "**32.3 to 43.2 ms**: no",
        "P2 5 runs: low end, ms": "**35.1 to 39.5 ms**: yes",
        "P2 5 runs: high end, ms": "**35.1 to 39.5 ms**: yes",
        "lab: knee on the 60-s trace": "The lab's answer is 24.5",
        "lab: 24/s for 60 s, p99 TTFT": "the p99 is 0.07 s over one minute and 198 s over fifteen",
        "lab: 24/s for 900 s, p99 TTFT": "the p99 is 0.07 s over one minute and 198 s over fifteen",
        "lab: 23/s for 900 s, p99 TTFT": "23 holds at 0.06 s in both",
        "P1 replicas": "70/12.5 = 5.6, so **6**",
        "P1 requests/s at the highest throughput": "5,850/400 = 14.6 per replica",
        "P1 by throughput, unrounded": "70/14.6 = 4.8, so **5**",
        "P1 by throughput": "70/14.6 = 4.8, so **5**",
        "requests for ±0.2 of a percentile": "**9,508 requests, 13.2 minutes**",
        "minutes at 12/s": "**9,508 requests, 13.2 minutes**",
        "P4 arrival rate": "the rate is **1.6 per second**",
        "P6 TPOT, ms": "**23.9 ms**",
    },
    "inf.quantized-serving": {
        "int4 bits with group scales": "4.125 bits per weight",
        "int4 weights: reading, ms": "Reading falls to 1.2 ms, but the multiply still takes 3.9",
        "int4 weights: multiplying 256 tokens, ms": "Reading falls to 1.2 ms, but the multiply still takes 3.9",
        "int4 weights: the bytes alone would give, ms": "\"33.1 ms, the weights part falls to 1.2\"",
        "running requests above which int4 reading is not the limit": "Above 76 running requests",
        "FP8 weights part, ms": "and the weights part to 2.2",
        "bf16 speed-up": "| bf16 | bf16 | 17.0 ms | 19.4 ms | 36.4 ms | 1.00 |",
        "int4 weights step, ms": "| bf16 | 16.4 ms | 19.4 ms | 35.8 ms | 1.02 |",
        "int4 weights decode, ms": "| bf16 | 16.4 ms | 19.4 ms | 35.8 ms | 1.02 |",
        "int4 weights speed-up": "The step is 35.8 ms, 1.02 times as fast",
        "int4+cache decode, ms": "| 8-bit | 10.1 ms | 19.4 ms | 29.6 ms | 1.23 |",
        "int4+cache step, ms": "| 8-bit | 10.1 ms | 19.4 ms | 29.6 ms | 1.23 |",
        "int4+cache speed-up": "int4 with 8-bit cache 1.23, int4 1.02",
        "FP8 step, ms": "The step is 24.5 ms, 1.49 times as fast",
        "FP8 speed-up": "The step is 24.5 ms, 1.49 times as fast",
        "FP8+cache step, ms": "the step is 18.2 ms, 2.00 times as fast",
        "FP8+cache speed-up": "the step is 18.2 ms, 2.00 times as fast",
        "batch 1 speed-up, weights only": "decode 3.9 times as fast",
        "cache tokens, FP8 + 8-bit cache": "945,600 tokens, 2.3 times as many",
        "against bf16": "945,600 tokens, 2.3 times as many",
        "difference, points": "The change is −0.8 points, with p = 0.12",
        "p-value": "The change is −0.8 points, with p = 0.12",
        "low end, points": "from −1.8 to +0.2 points",
        "high end, points": "from −1.8 to +0.2 points",
        "(1.96+0.84)²": "7.85 × disagreement ÷ margin²",
        "prompts for a 1-point margin": "about 4,080 prompts for an 80% chance",
        "five slices at 80% power": "**33%; 95.6%**",
        "power each slice needs": "**33%; 95.6%**",
        "P1 bf16, ms": "19.7 + 58.3 = 78.0 ms",
        "P1 int4, ms": "Int4: 74.6 ms, **1.04 times**",
        "P1 int4 speed-up": "Int4: 74.6 ms, **1.04 times**",
        "P1 FP8, ms": "FP8: 46.6 ms, **1.67 times**",
        "P1 FP8 speed-up": "FP8: 46.6 ms, **1.67 times**",
        "P2 low, points": "**[−0.82, +0.42]**",
        "P2 high, points": "**[−0.82, +0.42]**",
        "P3 prompts": "**12,560**",
    },
    "inf.multi-gpu": {
        "70B bf16, GB": "has 141.2 GB of weights",
        "left on 3 GPUs, GB": "Three leave 68.8 GB for cache",
        "left on 4 GPUs, GB": "They leave 138.8 GB, 423,600 tokens",
        "cache on 4 GPUs, tokens": "They leave 138.8 GB, 423,600 tokens",
        "cache on 8 GPUs, tokens": "hold 1,278,000 tokens; as two copies of four, 847,200",
        "two copies on 4, tokens": "hold 1,278,000 tokens; as two copies of four, 847,200",
        "70B on 4 GPUs, batch 1 read, ms": "10.4 ms per token for one user",
        "bytes over bandwidth, one call, µs": "The bytes take 0.05 µs of each call",
        "bytes over bandwidth, 160 calls, µs": "\"About 9 µs per token",
        "all-reduces per step, ms": "160 calls make 1.6 ms",
        "8B, 1 GPU, ms": "One GPU takes 4.48 ms",
        "8B speed-up on 8 GPUs": "1.20 ms, 3.7 times as fast",
        "prompt tokens per output token": "2.5 prompt tokens to process for every output token",
        "8B, 1,024 users, copies: tokens/s": "50,100 tokens per second against 39,600",
        "8B, 1,024 users, sharded: tokens/s": "50,100 tokens per second against 39,600",
        "share of the sharded step spent talking": "31% of the wide copy's step is communication",
        "70B, 128 users, two copies: tokens/s": "5,210 tokens per second against 4,720",
        "70B, 128 users, one copy: tokens/s": "5,210 tokens per second against 4,720",
        "70B, 128 users, two copies: step, ms": "24.6 ms per token against 27.1",
        "70B, 128 users, one copy: step, ms": "24.6 ms per token against 27.1",
        "70B, 512 users, two copies: tokens/s": "7,050 against 6,270",
        "70B, 512 users, one copy: tokens/s": "7,050 against 6,270",
        "671B at 8 bits needs GPUs": "it needs 10 of our GPUs before any cache",
        "cache left on 16 GPUs, GB": "with 449 GB left",
        "bytes per token, batch 256, GB": "2.6 GB per token",
        "hot expert against the mean": "it works 2.4 times the mean",
        "3,000-token prefill on 4 GPUs, ms": "A prompt takes a group 211 ms",
        "cache to move, MB": "The cache is 983 MB: 4.9 ms",
        "over four links, ms": "The cache is 983 MB: 4.9 ms",
        "prefill groups busy": "8 × 0.211 = 1.69 groups",
        "decode cache use": "27% of its cache used",
        "after the change: prefill groups at 70%": "Prompts need 0.40 of a group",
        "after the change: cache use": "the decode group's cache is 80% full",
        "P1 prefill, ms": "→ 422 ms; 1.27 groups busy, 1.8 at 70%",
        "P1 groups busy": "→ 422 ms; 1.27 groups busy, 1.8 at 70%",
        "P1 groups at 70%": "→ 422 ms; 1.27 groups busy, 1.8 at 70%",
        "P1 transfer, ms": "1.97 GB in 9.8 ms, **2.3%**",
        "P1 transfer over prefill": "1.97 GB in 9.8 ms, **2.3%**",
        "P2 left on 2 GPUs, GB": "69.4 GB, **423,600 tokens**; **12.3 ms**",
        "P2 cache tokens": "69.4 GB, **423,600 tokens**; **12.3 ms**",
        "P2 read at 64 users, FP8 on 2, ms": "69.4 GB, **423,600 tokens**; **12.3 ms**",
        "P3 speed-up": "**2.0 times** as fast",
        "P3 speed-up per GPU": "**1.6 times** per GPU",
        "P5 speed-up": "= **1.76**",
    },
    "inf.multi-tenant": {
        "1,000 adapters, GB": "Kept apart, 27.3 GB",
        "1,000 merged copies, TB": "they take 16 TB",
        "64 slots at rank 64, GB": "6.98 GB reserved, 1.74 used",
        "64 rank-16 adapters, GB": "6.98 GB reserved, 1.74 used",
        "reserved and empty, GB": "The empty 5.23 GB would have held 39,900 tokens",
        "in cache tokens": "The empty 5.23 GB would have held 39,900 tokens",
        "in requests": "about 32 more requests",
        "requests ahead of B": "590 are ahead: 59 s",
        "B waits, s": "590 are ahead: 59 s",
        "A finishes, s": "A's last answer arrives at 60.1 s",
        "an output token, µs": "an output token at about 66 µs of the GPU and a prompt token at 30",
        "a prompt token, µs": "an output token at about 66 µs of the GPU and a prompt token at 30",
        "A per turn": "8,200 units per turn against 900, 90% of the machine",
        "B per turn": "8,200 units per turn against 900, 90% of the machine",
        "A's share": "8,200 units per turn against 900, 90% of the machine",
        "random hit rate": "12.5% (50 of 400) and 50%",
        "sticky hit rate": "12.5% (50 of 400) and 50%",
        "saved by a 2,000-token hit, ms": "A hit saves 61 ms of prefill",
        "hot replica's load": "now gets 47.5% of the load, 1.9 times its share",
        "against its share": "now gets 47.5% of the load, 1.9 times its share",
        "100 requests of 4,000 tokens hold": "hold 97% of the cache pool",
        "share of the model": "0.17% of the model",
        "top 64 of 1,000 adapters": "get 63% of requests",
        "the next 64 adapters add, points": "The next 64 add 9 points",
        "adapter over PCIe at 25 GB/s, ms": "27.3 MB takes 1.1 ms from host memory",
        "adapter from storage at 100 MB/s, ms": "273 ms from storage",
        "P1 catch-up at 30 µs, s": "**about 300 s**",
        "P2 GB": "3.49 GB, 26,600 tokens, **21 requests**",
        "P3 cold replica, ms": "60 + 45 = **105 ms**",
        "P4 mean added, storage, ms": "0.37 × 273 = **101 ms**; **0.4 ms**",
        "P4 mean added, host memory, ms": "0.37 × 273 = **101 ms**; **0.4 ms**",
    },
    "inf.autoscaling": {
        "meter with 1 in flight, %": "the same meter reads 66%",
        "meter with 256 in flight, %": "its dashboard reads GPU utilisation 93%",
        "requests/s at 80 in flight": "80 in flight is 10.2 requests per second",
        "growth per round": "caps each round at 1.16 times",
        "first answer of the rule": "3 × 93/80, rounded up: 4",
        "300 in flight each, target 80": "the rule asks for 12",
        "cold start, s": "→ 380 s, so 38 requests per second, 3.2 replicas",
        "load gained in a cold start": "→ 380 s, so 38 requests per second, 3.2 replicas",
        "replicas gained": "→ 380 s, so 38 requests per second, 3.2 replicas",
        "spare replicas": "You need 4 spare ones running already",
        "cold start one spare replica covers, s": "12/0.1 = 120 s",
        "step 6: left to write, s": "130 s are left to write and 120 s to live",
        "ramp, busy, cold start 380 s: longest wait, s": "lets the longest wait reach 254 s",
        "ramp, in flight, cold start 380 s: longest wait, s": "keeps it at 4.6 s",
        "ramp, in flight, cold start 380 s: minutes over target": "0.5 minutes instead of 7.1",
        "ramp, in flight, cold start 85 s: minutes over target": "0.5 minutes instead of 7.1",
        "ramp, busy, cold start 85 s: minutes over target": "past its targets for 3.9 minutes",
        "fall, busy: replicas left": "the utilisation scaler keeps 6 replicas where one is enough",
        "warm path, s": "30 + 5 + 50 = 85 s",
        "70B weights at 0.2 GB/s, min": "takes 11.8 minutes at the slower rate",
        "short answer, s": "finishes in 14.4 s",
        "long answer, s": "One of 4,000 needs 144 s",
        "P1 spare": "2.5 replicas, so **3**",
        "P1 cold start one spare covers, s": "8/0.1 = **80 s**",
        "P3 replicas": "13.1, so **14**",
        "P5 tokens in 30 s": "30/0.036 = **833** tokens",
        "P5 prompt handed over, tokens": "500 + 1,833 = **2,333**",
        "P5 refused share": "so **40%** is refused",
        "P5 on-demand needed for 48/s": "**4** on-demand replicas",
    },
    "inf.operations": {
        "cap 1024: preemptions": "the engine has preempted 12,299 times",
        "cap 1024: running": "232 requests run with 1,770 tokens each",
        "cap 1024: cache per sequence, tokens": "232 requests run with 1,770 tokens each",
        "cap 1024: share of prefill repeated": "74% of all prompt work is now repeated work",
        "cap 1024: tokens/s": "7,300 tokens per second against 6,390, 14% more",
        "cap 200: tokens/s": "7,300 tokens per second against 6,390, 14% more",
        "cap 200 against no cap": "7,300 tokens per second against 6,390, 14% more",
        "cap 220: tokens/s": "220 wins: 7,450 tokens per second, with 505 preemptions and 10% repeated",
        "cap 220: preemptions": "220 wins: 7,450 tokens per second, with 505 preemptions and 10% repeated",
        "32,000-token prompt: layers, 1e14 FLOPs": "4.8 × 10¹⁴ FLOPs in the layers and 2.7 × 10¹⁴ in attention",
        "32,000-token prompt: attention, 1e14 FLOPs": "4.8 × 10¹⁴ FLOPs in the layers and 2.7 × 10¹⁴ in attention",
        "32,000-token prompt, s": "→ 1.5 s, during which nobody gets a token",
        "steps of 1,024": "32 steps, each about 47 ms longer",
        "added per step, ms": "32 steps, each about 47 ms longer",
        "attention's share": "the attention term is 36% of the work",
        "API at 2M a day": "The API costs $23,400 a month",
        "peak load": "3 times the mean, 69.4 per second",
        "replicas alone at 2M a day": "six replicas and a spare: $12,600",
        "self-hosted at 2M a day": "Together $20,100, 14% less",
        "saving at 2M a day": "Together $20,100, 14% less",
        "GPU alone, full, per M output tokens": "a million output tokens for $0.145",
        "API, all in, per M output tokens": "a million output tokens cost $0.98 with their prompts",
        "mean load at 2M a day": "The mean is 23.1",
        "API at 1M a day": "($11,700 against $14,700)",
        "self-hosted at 1M a day": "($11,700 against $14,700)",
        "P1 API": "× $0.00032 = $28,800",
        "P1 peak load": "Peak 104.2 per second",
        "P1 self-hosted": "$21,600 + $7,500 = **$29,100**",
        "P2 sequences at 85% of the pool": "= **145** (±2)",
        "P4 16,000 tokens, s": "**0.62 s**; 16 pieces, **39 ms** each",
        "P4 per step over 16 steps, ms": "**0.62 s**; 16 pieces, **39 ms** each",
    },
    "exam and capstone": {
        "S1 pool, tokens": "472,800/2,250 = 210",
        "S1 sequences": "472,800/2,250 = 210",
        "S1 budget, tokens per step": "210 × (1 + 4) = 1,050",
        "S2 requests": "3,000 requests",
        "S2 low percentile": "so p98.6 to p99.4",
        "S2 high percentile": "so p98.6 to p99.4",
        "S3 first wish": "4 × 100/80 = **5**",
        "S3 replicas needed": "120/12 = **10**",
        "S3 decisions": "**4** decisions",
        "bf16: highest rate inside both targets in three runs": "up to 12.5 (in each of three 10-minute runs), which is $0.139 per million",
        "bf16: $ per M output tokens at $2.50/h": "up to 12.5 (in each of three 10-minute runs), which is $0.139 per million",
        "int4 weights: highest rate inside both targets in three runs": "int4 weights reach 13.5 and $0.129",
        "int4 weights: $ per M output tokens at $2.50/h": "int4 weights reach 13.5 and $0.129",
        "FP8: highest rate inside both targets in three runs": "FP8 19.5 and $0.089",
        "FP8: $ per M output tokens at $2.50/h": "FP8 19.5 and $0.089",
        "requests/s for $0.10 per M output tokens": "$0.10 needs 17.4 requests per second",
        "GPU hours if nothing fails": "That is 5.3 hours",
        "GPU hours for reruns": "The other 4.7 are for reruns",
        "GPU budget, $": "10 hours on one H100-class GPU, about $25",
    },
}


# ================================================================================ before the lessons
begin("header")
minutes = {}
for m_ in re.finditer(r"\n### `(inf\.[\w-]+)`(.*?)(?=\n### |\n## )", TEXT, re.S):
    read, practice = map(int, re.search(r"read (\d+) · practice (\d+)", m_[2]).groups())
    build = int(re.findall(r"\(~(\d+)\s+min\)", m_[2])[-1])
    minutes[m_[1]] = ("Path: spine" in m_[2], read + practice, build)
near("all lessons, h", sum(a + b for _, a, b in minutes.values()) / 60, 23.1, 0.051)
near("spine, h", sum(a + b for spine, a, b in minutes.values() if spine) / 60, 6.8, 0.05)
CARD = 85_520_809_984                          # bytes an H100 sold as 80 GB reports
near("an 80 GB H100 reports, GB", CARD / 1e9, 85.5, 0.05)
near("larger pool on that card", (0.9 * CARD - 2 * P8 - ACT) / KV8 / POOL - 1, 0.09, 0.005)
near("share of the bound", window(engine(trace(18, 600, 1)), 200, 600)["tps"] / (256 / decode_time(256, 256 * 1250)), 0.39, 0.005)
end("Hours are the sums of the lessons' minutes.")

# ==================================================================================== inf.engine
begin("inf.engine")
near("KV pool, GB", (0.9 * HBM - 2 * P8 - ACT) / 1e9, 53.94, 0.005)
near("KV pool, tokens", POOL, 411500, 100)
near("weights, GB", 2 * P8 / 1e9, 16.06, 0.005)
near("whole card minus weights, tokens", (HBM - 2 * P8) / KV8, 488000, 500)
near("sequences of 1,250 that fit", POOL / 1250, 329, 0.5)
near("free pool in requests at 78% full", (1 - .7778) * POOL / 1250, 73, 0.5)
dec = (R8 + 256 * 1250 * KV8) / BW
near("bytes per step, GB", (R8 + 256 * 1250 * KV8) / 1e9, 56.95, 0.01)
near("decode step, ms", dec * MS, 17.0, 0.05)
near("cache per step, GB", 256 * 1250 * KV8 / 1e9, 41.9, 0.05)
near("decode-only tokens/s", 256 / dec, 15060, 10)
near("weights alone, ms", R8 / BW * MS, 4.5, 0.05)
near("requests finished per second at the bound", 256 / dec / 400, 37.6, 0.1)
near("prompt tokens per step", 256 / 400 * 1000, 640, 0)
pre = 640 * F8 / (PEAK * EFF)
near("replacement prefill, ms", pre * MS, 19.4, 0.05)
near("predicted step, ms", (dec + pre) * MS, 36.4, 0.05)
near("predicted tokens/s", 256 / (dec + pre), 7030, 5)
sat = engine(trace(18, 600, 1))
w = window(sat, 200, 600)
near("logged step, ms", w["interval"] * MS, 43.7, 0.05)
near("logged tokens/s", w["tps"], 5840, 5)
near("logged running", w["running"], 255, 0.5)
near("logged pool use", w["live"] / POOL, 0.78, 0.005)
near("logged live tokens per sequence", w["live"] / w["running"], 1250, 6)
near("log minus bound, ms", (w["interval"] - dec) * MS, 26.7, 0.05)
near("missing, ms", (w["interval"] - dec - pre) * MS, 7.3, 0.06)
near("decode with 80% of bandwidth, ms", (R8 + w["live"] * KV8) / BW / READ_EFF * MS, 21.3, 0.06)
near("slow reads, ms", (R8 + w["live"] * KV8) / BW * (1 / READ_EFF - 1) * MS, 4.3, 0.06)
near("achieved bandwidth, TB/s", BW * READ_EFF / 1e12, 2.68, 0.001)
near("share of the bound", w["tps"] / (256 / dec), 0.39, 0.005)
near("sequences a 512 budget can hold", 512 / 3.5, 146, 0.5)
w5 = window(engine(trace(18, 600, 1), budget=512), 200, 600)
near("simulated running with a 512 budget", w5["running"], 146, 0.5)
near("simulated pool use with a 512 budget", w5["live"] / POOL, 0.44, 0.005)
near("simulated tokens/s with a 512 budget", w5["tps"], 5080, 5)
near("budget for 256 sequences", 256 * 3.5, 896, 0)
o3 = engine(trace(18, 600, 1), cap=320)
w3, l2, l3 = window(o3, 200, 600), latency(sat, 200, 600), latency(o3, 200, 600)
near("cap 320: tokens/s", w3["tps"], 6020, 5)
near("cap 320: gain", w3["tps"] / w["tps"] - 1, 0.03, 0.002)
near("cap 320: median time per token, ms", l3["tpot50"] * MS, 52.7, 0.06)
near("cap 256: median time per token, ms", l2["tpot50"] * MS, 43.7, 0.06)
near("cap 320: rise in time per token", l3["tpot50"] / l2["tpot50"] - 1, 0.21, 0.005)
near("cap 320: preemptions", o3["evictions"], 150, 0)
near("cap 320: pool use", w3["live"] / POOL, 0.97, 0.005)
near("share of weights and cache, GB", (0.9 * HBM - 2 * P8) / 1e9, 55.9, 0.05)
near("share of what is left after loading, GB", 0.9 * (HBM - 2 * P8 - ACT) / 1e9, 55.7, 0.05)
near("live tokens with outputs of 50 to 750", 1000 + sum(x * x for x in range(50, 751)) / sum(range(50, 751)) / 2, 1250, 3)
d1, p1 = (R8 + 128 * 3150 * KV8) / BW, 128 / 300 * 3000 * F8 / (PEAK * EFF)
near("P1 prompt tokens", 128 / 300 * 3000, 1280, 1e-6)
near("P1 GB", (R8 + 128 * 3150 * KV8) / 1e9, 67.9, 0.05)
near("P1 decode, ms", d1 * MS, 20.3, 0.05)
near("P1 prefill, ms", p1 * MS, 38.9, 0.05)
near("P1 step, ms", (d1 + p1) * MS, 59.1, 0.05)
near("P1 tokens/s", 128 / (d1 + p1), 2170, 6)
near("P1 unexplained by the idle time, ms", 68.0 - 3.0 - (d1 + p1) * MS, 5.9, 0.05)
near("P1 reads take, ms", (0.068 - 0.003 - p1) * MS, 26.1, 0.06)
near("P1 achieved, TB/s", (R8 + 128 * 3150 * KV8) / (0.068 - 0.003 - p1) / 1e12, 2.6, 0.01)
near("P1 share of datasheet", (R8 + 128 * 3150 * KV8) / (0.068 - 0.003 - p1) / BW, 0.77, 0.006)
near("P2 reported", 1_551_900 / 60, 25865, 0)
near("P2 true", (1_551_900 - 1_200_000) / 60, 5865, 0)
near("P3 pool, tokens", (0.9 * HBM - P8 - ACT) / KV8, 472800, 100)
near("P3 sequences", math.floor((0.9 * HBM - P8 - ACT) / KV8 / 1250), 378, 0)
near("P4 interpolated p99, s", 2.5 + 2.5 * (9900 - 9870) / (9950 - 9870), 3.44, 0.005)
near("P5 sequences the pool holds", 88 * 4650 / POOL, 0.99, 0.006)
end("Log simulated with seed 1, 18 requests/s, seconds 200 to 600.")

# ============================================================================= inf.load-testing
begin("inf.load-testing")
T14 = trace(14.6, 960, 1)
closed = engine(trace(30, 960, 1), clients=256, until=960)
lc, lo = latency(closed, 60, 940), latency(engine(T14), 60, 960)
near("closed loop, 256 clients: requests/s", sum(1 for x in closed["done"] if x and 60 <= x < 960) / 900, 14.6, 0.05)
near("closed loop p99 TTFT, s", lc["ttft99"], 0.24, 0.005)
near("open loop at 14.6/s p99 TTFT, s", lo["ttft99"], 6.8, 0.05)
again = [latency(engine(trace(14.6, 960, s)), 60, 960)["ttft99"] for s in range(1, 21)]
near("open loop at 14.6/s, 20 seeds: lowest p99 TTFT, s", min(again), 3.7, 0.05)
near("open loop at 14.6/s, 20 seeds: highest p99 TTFT, s", max(again), 18.8, 0.05)
near("10 clients at 200 ms: requests/s", 10 / 2.0, 5, 0)
near("waiting after 60 s", (8 - 5) * 60, 180, 0)
near("the request that arrives at second 60 waits, s", 180 / 10, 18, 0)
naive = [0.1] * 80 + [20.0]
honest = [0.1] * 80 + [20.0 - j for j in range(20)]
near("samples the tool keeps", len(naive), 81, 0)
near("naive p95, s", pct(naive, .95), 0.1, 0)
near("honest p95, s", pct(honest, .95), 15, 0)
for rho, wait in ((.5, 1), (.8, 4), (.9, 9), (.95, 19)):
    near(f"M/M/1 wait at {rho}", rho / (1 - rho), wait, 1e-9)
SWEEP = {9: (0.18, 22.7, 1.0, 9.0, 3590), 12: (0.25, 34.0, 0.9999, 12.0, 4780),
         12.5: (0.27, 37.3, 0.998, 12.5, 4990), 13: (0.30, 40.9, 0.985, 12.8, 5190),
         14: (1.60, 46.6, 0.625, 8.8, 5590), 15: (26.8, 47.8, 0.009, 0.1, 5840),
         16: (90.1, 47.6, 0.0001, 0.0, 5850)}
for rate, (a, b, c, g, s) in SWEEP.items():
    o = engine(trace(rate, 960, 1))
    l, x = latency(o, 60, 960), window(o, 60, 960)
    near(f"{rate}/s p99 TTFT, s", l["ttft99"], a, 0.06 if a > 10 else 0.005)
    near(f"{rate}/s p99 TPOT, ms", l["tpot99"] * MS, b, 0.06)
    near(f"{rate}/s within targets", l["within"], c, 0.0005)
    near(f"{rate}/s goodput", l["goodput"], g, 0.05)
    near(f"{rate}/s tokens/s", x["tps"], s, 10)
    first_token = f"{a:.2f}" if a < 10 else f"{a:.1f}"
    true(f"{rate}/s: its row of the table", f"| {rate} | {first_token} s | {b:.1f} ms | {c * 100:g}% | {g:.1f} | {s:,} |" in body)
    if rate == 15:
        first = latency(o, 0, 60)
        near("15/s, first minute: requests", first["n"], 871, 0)
        near("15/s, first minute: p99 TTFT, s", first["ttft99"], 0.30, 0.005)
    if rate == 16:
        near("16/s: requests", l["n"], 14456, 0)
        near("16/s: requests within targets", l["within"] * l["n"], 2, 1e-6)
near("samples above p99 of 871", 871 * .01, 9, 0.5)
near("chance 200 samples all miss the slowest 1%", .99 ** 200, 0.13, 0.005)
true("299 samples, not 298, for a 95% bound from the maximum", .99 ** 299 <= .05 < .99 ** 298)
for n, a, b in ((1000, 98.4, 99.6), (10000, 98.8, 99.2)):
    h = 100 * Z * math.sqrt(.99 * .01 / n)
    near(f"n={n}: low percentile", 99 - h, a, 0.05)
    near(f"n={n}: high percentile", 99 + h, b, 0.05)
near("requests for ±0.2 of a percentile", Z ** 2 * .99 * .01 / .002 ** 2, 9508, 1)
near("minutes at 12/s", Z ** 2 * .99 * .01 / .002 ** 2 / 12 / 60, 13.2, 0.05)
near("20-step session meets the slowest 1%", 1 - .99 ** 20, 0.182, 0.0005)


def repeated(rate, seeds=40):
    """Per run: sorted times per token, and the share of requests within both targets."""
    out = []
    for seed in range(1, seeds + 1):
        o = engine(trace(rate, 960, seed))
        ks = [k for k in range(len(o["reqs"])) if o["done"][k] is not None and 60 <= o["arr"][k] < 960]
        tpot = [(o["done"][k] - o["first"][k]) / (o["reqs"][k][2] - 1) for k in ks]
        ok = sum(o["first"][k] - o["arr"][k] <= 1 and x <= .040 for k, x in zip(ks, tpot))
        out.append((sorted(tpot), ok / len(ks)))
    return out


def spread(p99s, t):
    """Student's t interval for the mean of a few runs' p99s."""
    k, m = len(p99s), sum(p99s) / len(p99s)
    half = t * math.sqrt(sum((x - m) ** 2 for x in p99s) / (k - 1)) / math.sqrt(k)
    return m - half, m + half


near("three runs: multiple of the standard deviation", 4.303 / math.sqrt(3), 2.5, 0.05)
near("five runs: multiple of the standard deviation", 2.776 / math.sqrt(5), 1.2, 0.05)
runs = repeated(12.5)
long_run = pct([x for xs, _ in runs for x in xs], .99)
held = 0
for xs, _ in runs:
    h = Z * math.sqrt(.99 * .01 / len(xs))
    held += xs[math.ceil((.99 - h) * len(xs)) - 1] <= long_run <= xs[math.ceil((.99 + h) * len(xs)) - 1]
near("40 runs at 12.5/s: rank intervals that hold the long-run p99 TPOT", held, 6, 0)
p99s = [pct(xs, .99) for xs, _ in runs]
groups = [spread(p99s[i:i + 3], 4.303) for i in range(0, 38, 3)]
near("groups of three", len(groups), 13, 0)
near("groups of three whose interval holds it", sum(a <= long_run <= b for a, b in groups), 11, 0)
for i, want in enumerate((37.3, 40.1, 35.8, 35.8, 37.5)):
    near(f"P2 run {i + 1}: p99 TPOT, ms", p99s[i] * MS, want, 0.05)
for xs, t, lo_, hi_ in (((37.3, 40.1, 35.8), 4.30, 32.3, 43.2), ((37.3, 40.1, 35.8, 35.8, 37.5), 2.78, 35.1, 39.5)):
    near(f"P2 {len(xs)} runs: low end, ms", spread(xs, t)[0], lo_, 0.05)
    near(f"P2 {len(xs)} runs: high end, ms", spread(xs, t)[1], hi_, 0.05)
LAB = HERE.parent.parent / "labs" / "checks" / "batching-sim.mjs"
JS = f"""import {{ trace, simulate, maxRate }} from {json.dumps(LAB.as_uri())}
const p = {{ batching: "continuous", alloc: "paged", block: 16 }}
const p99 = (rate, seconds) => simulate(trace({{ rate, seconds, seed: 7 }}), p).ttftP99
console.log(JSON.stringify([maxRate(p), p99(24, 60), p99(24, 900), p99(23, 60), p99(23, 900)]))"""
lab = json.loads(subprocess.run(["node", "--input-type=module", "-e", JS], capture_output=True, text=True, check=True).stdout)
for name, got, want, tol in (("lab: knee on the 60-s trace", lab[0], 24.5, 0), ("lab: 24/s for 60 s, p99 TTFT", lab[1], 0.07, 0.005),
                             ("lab: 24/s for 900 s, p99 TTFT", lab[2], 198, 0.5), ("lab: 23/s for 60 s, p99 TTFT", lab[3], 0.06, 0.005),
                             ("lab: 23/s for 900 s, p99 TTFT", lab[4], 0.06, 0.005)):
    near(name, got, want, tol)
near("P1 replicas", math.ceil(70 / 12.5), 6, 0)
near("P1 replicas, unrounded", 70 / 12.5, 5.6, 1e-9)
near("P1 requests/s at the highest throughput", 5850 / 400, 14.6, 0.05)
near("P1 by throughput, unrounded", 70 / (5850 / 400), 4.8, 0.05)
near("P1 by throughput", math.ceil(70 / (5850 / 400)), 5, 0)
near("P1 rate per replica then", 70 / 5, 14, 0)
near("P4 utilisation", 4 / 5, 0.8, 0)
near("P4 arrival rate", .8 / .5, 1.6, 1e-9)
near("P6 TPOT, ms", (198 * 20 + 800) / 199, 23.9, 0.05)
end("Sweep simulated with seed 1, 960 s, first 60 s discarded.")

# ======================================================================== inf.quantized-serving
begin("inf.quantized-serving")


def fmt(wbits, kvf=1.0, peak=PEAK, n=256, live=1250, chunk=640):
    return (decode_time(n, n * live, wbits / 8, KV8 * kvf, peak), chunk * F8 / (peak * EFF))


near("weights part, ms", R8 / BW * MS, 4.5, 0.05)
near("cache part, ms", 256 * 1250 * KV8 / BW * MS, 12.5, 0.05)
near("int4 bits with group scales", 4 + 4 / 32, 4.125, 0)
near("int4 weights: reading, ms", 4.125 / 8 * N8 / BW * MS, 1.2, 0.05)
near("int4 weights: multiplying 256 tokens, ms", 256 * F8 / PEAK * MS, 3.9, 0.05)
near("int4 weights: the bytes alone would give, ms", (4.125 / 8 * N8 / BW + 256 * 1250 * KV8 / BW + 640 * F8 / (PEAK * EFF)) * MS, 33.1, 0.05)
near("running requests above which int4 reading is not the limit", 4.125 / 8 * N8 / BW / (F8 / PEAK), 76, 0.5)
near("FP8 weights part, ms", decode_time(256, 0, 1.0, peak=PEAK_FP8) * MS, 2.2, 0.05)
true("one user: both int4 formats decode faster than both FP8 formats",
     max(fmt(4.125, k, n=1, live=500)[0] for k in (1, .5)) < min(fmt(8, k, PEAK_FP8, n=1, live=500)[0] for k in (1, .5)))
base = sum(fmt(16))
TABLE = {"bf16": (fmt(16), 17.0, 19.4, 36.4, 1.0), "int4 weights": (fmt(4.125), 16.4, 19.4, 35.8, 1.02),
         "FP8": (fmt(8, 1, PEAK_FP8), 14.8, 9.7, 24.5, 1.49), "FP8+cache": (fmt(8, .5, PEAK_FP8), 8.5, 9.7, 18.2, 2.00),
         "int4+cache": (fmt(4.125, .5), 10.1, 19.4, 29.6, 1.23)}
for k, ((d, q), a, b, c, x) in TABLE.items():
    near(f"{k} decode, ms", d * MS, a, 0.05)
    near(f"{k} prefill, ms", q * MS, b, 0.05)
    near(f"{k} step, ms", (d + q) * MS, c, 0.05)
    near(f"{k} speed-up", base / (d + q), x, 0.005)
one = lambda b: (b / 8 * N8) / BW * MS
near("batch 1, bf16, ms", one(16), 4.5, 0.05)
near("batch 1, int4, ms", one(4.125), 1.2, 0.05)
near("batch 1 speed-up, weights only", one(16) / one(4.125), 3.9, 0.05)
near("cache tokens, FP8 + 8-bit cache", (.9 * HBM - P8 - ACT) / (KV8 / 2), 945600, 100)
near("against bf16", (.9 * HBM - P8 - ACT) / (KV8 / 2) / POOL, 2.3, 0.05)
d, se, lo_, hi_ = paired(2000, 60, 44)
near("difference, points", 100 * d, -0.8, 1e-9)
near("low end, points", 100 * lo_, -1.8, 0.005)
near("high end, points", 100 * hi_, 0.2, 0.005)
near("p-value", math.erfc(16 / math.sqrt(104) / math.sqrt(2)), 0.12, 0.005)
near("disagreement", 104 / 2000, 0.052, 0)
near("(1.96+0.84)²", (Z + ZB) ** 2, 7.85, 0.005)
near("prompts for a 1-point margin", (Z + ZB) ** 2 * .052 / .01 ** 2, 4080, 5)
near("prompts for a 2-point margin", (Z + ZB) ** 2 * .052 / .02 ** 2, 1020, 5)
near("slice of 5% falling 10 points moves the mean, points", .05 * 10, 0.5, 1e-12)
near("five slices at 80% power", .8 ** 5, 0.33, 0.005)
near("power each slice needs", .8 ** .2, 0.956, 0.0005)
q = {k: fmt(*v, n=48, live=8100, chunk=48 / 200 * 8000) for k, v in
     dict(bf=(16,), w4=(4.125,), f8=(8, 1, PEAK_FP8)).items()}
near("P1 prompt tokens", 48 / 200 * 8000, 1920, 1e-9)
near("P1 bf16 decode, ms", q["bf"][0] * MS, 19.7, 0.05)
near("P1 bf16 prefill, ms", q["bf"][1] * MS, 58.3, 0.05)
near("P1 bf16, ms", sum(q["bf"]) * MS, 78.0, 0.05)
near("P1 int4, ms", sum(q["w4"]) * MS, 74.6, 0.06)
near("P1 int4 speed-up", sum(q["bf"]) / sum(q["w4"]), 1.04, 0.006)
near("P1 FP8, ms", sum(q["f8"]) * MS, 46.6, 0.05)
near("P1 FP8 speed-up", sum(q["bf"]) / sum(q["f8"]), 1.67, 0.005)
d, se, lo_, hi_ = paired(3000, 48, 42)
near("P2 difference, points", 100 * d, -0.2, 1e-9)
near("P2 low, points", 100 * lo_, -0.82, 0.005)
near("P2 high, points", 100 * hi_, 0.42, 0.005)
near("P3 prompts", (Z + ZB) ** 2 * .04 / .005 ** 2, 12560, 5)
end("256 sequences, 1,250 live tokens each, 640 prompt tokens per step.")

# ================================================================================ inf.multi-gpu
begin("inf.multi-gpu")
use = 0.9 * HBM - ACT
near("usable per GPU, GB", use / 1e9, 70, 1e-9)
near("70B bf16, GB", 2 * P70 / 1e9, 141.2, 0.01)
near("left on 3 GPUs, GB", (3 * use - 2 * P70) / 1e9, 68.8, 0.01)
near("left on 4 GPUs, GB", (4 * use - 2 * P70) / 1e9, 138.8, 0.01)
near("cache on 4 GPUs, tokens", (4 * use - 2 * P70) / KV70, 423600, 50)
near("cache on 8 GPUs, tokens", (8 * use - 2 * P70) / KV70, 1278000, 100)
near("two copies on 4, tokens", 2 * (4 * use - 2 * P70) / KV70, 847200, 50)
near("one on 8 against two on 4", (8 * use - 2 * P70) / (2 * (4 * use - 2 * P70)), 1.5, 0.05)
near("70B on 4 GPUs, batch 1 read, ms", 2 * N70 / 4 / BW * MS, 10.4, 0.05)
near("payload, KB", 8192 * 2 / 1024, 16, 0)
near("bytes over bandwidth, one call, µs", (allreduce(1, 8192, 4) - 10e-6) * 1e6, 0.05, 0.005)
near("bytes over bandwidth, 160 calls, µs", 160 * (allreduce(1, 8192, 4) - 10e-6) * 1e6, 9, 0.5)
near("prompt tokens per output token", 1000 / 400, 2.5, 0)
near("all-reduces per step, ms", 160 * allreduce(1, 8192, 4) * MS, 1.6, 0.05)
near("8B, 1 GPU, ms", R8 / BW * MS, 4.48, 0.005)
near("8B, 8 GPUs, read, ms", R8 / 8 / BW * MS, 0.56, 0.005)
near("8B, 8 GPUs, talk, ms", 64 * allreduce(1, 4096, 8) * MS, 0.64, 0.005)
near("8B speed-up on 8 GPUs", R8 / BW / (R8 / 8 / BW + 64 * allreduce(1, 4096, 8)), 3.7, 0.05)
rep = lambda n: layout(n / 8, 1, N8, KV8, 4096, 32)
sh8 = lambda n: layout(n, 8, N8, KV8, 4096, 32)
near("8B, 1,024 users, copies: step, ms", sum(rep(1024)) * MS, 20.5, 0.05)
near("8B, 1,024 users, copies: tokens/s", 1024 / sum(rep(1024)), 50100, 50)
near("8B, 1,024 users, sharded: step, ms", sum(sh8(1024)) * MS, 25.9, 0.05)
near("8B, 1,024 users, sharded: tokens/s", 1024 / sum(sh8(1024)), 39600, 50)
near("share of the sharded step spent talking", sh8(1024)[2] / sum(sh8(1024)), 0.31, 0.005)
two = lambda n: layout(n / 2, 4, N70, KV70, 8192, 80)
sh70 = lambda n: layout(n, 8, N70, KV70, 8192, 80)
near("70B, 128 users, two copies: tokens/s", 128 / sum(two(128)), 4720, 6)
near("70B, 128 users, one copy: tokens/s", 128 / sum(sh70(128)), 5210, 5)
near("70B, 128 users, two copies: step, ms", sum(two(128)) * MS, 27.1, 0.06)
near("70B, 128 users, one copy: step, ms", sum(sh70(128)) * MS, 24.6, 0.05)
near("70B, 512 users, two copies: tokens/s", 512 / sum(two(512)), 7050, 5)
near("70B, 512 users, one copy: tokens/s", 512 / sum(sh70(512)), 6270, 5)
near("671B at 8 bits needs GPUs", math.ceil(671e9 / use), 10, 0)
near("cache left on 16 GPUs, GB", (16 * use - 671e9) / 1e9, 449, 0.5)
near("bytes per token, batch 256, GB", 671 / 256, 2.6, 0.05)
near("V3: routed experts and spares per GPU for prompts", (256 + 32) / (4 * 8), 9, 0)
near("V3: routed experts and spares per GPU for answers", (256 + 32) / (18 * 8), 2, 0)
near("hot expert against the mean", .30 / .125, 2.4, 1e-9)
near("share after a second copy", .30 / 2, 0.15, 1e-9)
kv3 = 3000 * KV70
pf3 = 3000 * F70 / (4 * PEAK * EFF)
near("3,000-token prefill on 4 GPUs, ms", pf3 * MS, 211, 0.5)
near("cache to move, MB", kv3 / 1e6, 983, 0.5)
near("over four links, ms", kv3 / 4 / NIC * MS, 4.9, 0.05)
near("prefill groups busy", 8 * pf3, 1.69, 0.005)
near("prefill groups at 70%", 8 * pf3 / .7, 2.4, 0.05)


def decode_group(rate, out, live, gpus=4):
    t = 0.02
    for _ in range(300):
        n = rate * out * t
        t = decode_time(n, n * live, kv=KV70, nmm=N70, gpus=gpus) + 160 * allreduce(n, 8192, gpus)
    return t, n, n * live * KV70 / (gpus * use - 2 * P70)


t, n, full = decode_group(8, 300, 3150)
near("decode step, ms", t * MS, 15.1, 0.05)
near("decode sequences", n, 36, 0.5)
near("decode cache use", full, 0.27, 0.005)
near("live tokens, 3,000 in and 300 out", 3000 + 150, 3150, 0)
t, n, full = decode_group(8, 1500, 1250)
near("after the change: prefill groups at 70%", 8 * 500 * F70 / (4 * PEAK * EFF) / .7, 0.40, 0.005)
near("after the change: decode sequences", n, 272, 0.5)
near("after the change: cache use", full, 0.80, 0.005)
near("after the change: step, ms", t * MS, 22.7, 0.05)
near("live tokens, 500 in and 1,500 out", 500 + 750, 1250, 0)
pf6 = 6000 * F70 / (4 * PEAK * EFF)
near("P1 prefill, ms", pf6 * MS, 422, 0.5)
near("P1 groups busy", 3 * pf6, 1.27, 0.005)
near("P1 groups at 70%", 3 * pf6 / .7, 1.8, 0.05)
near("P1 cache, GB", 6000 * KV70 / 1e9, 1.97, 0.005)
near("P1 transfer, ms", 6000 * KV70 / 4 / NIC * MS, 9.8, 0.05)
near("P1 transfer over prefill", 6000 * KV70 / 4 / NIC / pf6, 0.023, 0.0005)
near("P2 left on 2 GPUs, GB", (2 * use - P70) / 1e9, 69.4, 0.01)
near("P2 cache tokens", (2 * use - P70) / (KV70 / 2), 423600, 50)
near("P2 read at 64 users, FP8 on 2, ms", (N70 + 64 * 1250 * KV70 / 2) / 2 / BW * MS, 12.3, 0.05)
near("P2 read at 64 users, bf16 on 4, ms", (2 * N70 + 64 * 1250 * KV70) / 4 / BW * MS, 12.3, 0.05)
load = [.28, .22] + [.5 / 6] * 6
near("P3 other experts", load[2], 0.083, 0.0005)
near("P3 busiest after copies", max([.14, .14, .11, .11] + [.5 / 6] * 6), 0.14, 0)
near("P3 speed-up", .28 / .14, 2.0, 1e-9)
near("P3 speed-up per GPU", 2.0 * 8 / 10, 1.6, 1e-9)
near("P5 talk, 8 GPUs, ms", 160 * allreduce(1, 8192, 8) * MS, 1.6, 0.05)
near("P5 read, 8 GPUs, ms", 2 * N70 / 8 / BW * MS, 5.2, 0.05)
near("P5 speed-up", (2 * N70 / 4 / BW + 160 * allreduce(1, 8192, 4)) / (2 * N70 / 8 / BW + 160 * allreduce(1, 8192, 8)), 1.76, 0.006)
end("Fixed cost of 10 µs per all-reduce is an assumption the lesson states.")

# ============================================================================= inf.multi-tenant
begin("inf.multi-tenant")
near("rank-16 parameters", lora_params(16), 13_631_488, 0)
near("rank-16 adapter, MB", 2 * lora_params(16) / 1e6, 27.3, 0.05)
near("share of the model", lora_params(16) / P8, 0.0017, 0.00005)
near("1,000 adapters, GB", 2000 * lora_params(16) / 1e9, 27.3, 0.05)
near("1,000 merged copies, TB", 1000 * 2 * P8 / 1e12, 16, 0.1)
near("64 slots at rank 64, GB", 128 * lora_params(64) / 1e9, 6.98, 0.005)
near("64 rank-16 adapters, GB", 128 * lora_params(16) / 1e9, 1.74, 0.006)
lost = 128 * (lora_params(64) - lora_params(16))
near("reserved and empty, GB", lost / 1e9, 5.23, 0.006)
near("in cache tokens", lost / KV8, 39900, 50)
near("in requests", lost / KV8 / 1250, 32, 0.5)
near("share of the pool", lost / KV8 / POOL, 0.097, 0.0005)
near("requests ahead of B", 600 - 10, 590, 0)
near("B waits, s", 590 / 10, 59, 0)
near("A finishes, s", 601 / 10, 60.1, 1e-9)
in_us, out_us = F8 / (PEAK * EFF) * 1e6, dec / 256 * 1e6
near("a prompt token, µs", in_us, 30, 0.5)
near("an output token, µs", out_us, 66, 0.5)
near("output against prompt", out_us / in_us, 2.2, 0.05)
A, B = 8000 + 2 * 100, 500 + 2 * 200
near("A per turn", A, 8200, 0)
near("B per turn", B, 900, 0)
near("A's share", A / (A + B), 0.90, 0.005)
near("saved by a 2,000-token hit, ms", 2000 * in_us / 1e3, 61, 0.5)
near("random hit rate", 50 / 400, 0.125, 0)
near("sticky hit rate", 50 / 100, 0.5, 0)
near("hot replica's load", .3 + .7 / 4, 0.475, 1e-9)
near("against its share", (.3 + .7 / 4) / .25, 1.9, 1e-9)
near("100 requests of 4,000 tokens hold", 100 * 4000 / POOL, 0.97, 0.005)
H = lambda n: sum(1 / k for k in range(1, n + 1))
near("top 64 of 1,000 adapters", H(64) / H(1000), 0.63, 0.005)
near("the next 64 adapters add, points", 100 * (H(128) - H(64)) / H(1000), 9, 0.5)
near("adapter over PCIe at 25 GB/s, ms", 2 * lora_params(16) / 25e9 * MS, 1.1, 0.05)
near("adapter from storage at 100 MB/s, ms", 2 * lora_params(16) / 1e8 * MS, 273, 0.5)
near("P1 catch-up at 30 µs, s", 10e6 * 30 / 1e6, 300, 1e-6)
near("P1 catch-up in the engine model, s", 10e6 * in_us / 1e6, 300, 5)
near("P2 GB", 128 * 2 * lora_params(16) / 1e9, 3.49, 0.005)
near("P2 tokens", 128 * 2 * lora_params(16) / KV8, 26624, 0)
near("P2 sequences", 26624 / 1250, 21.3, 0.05)
near("P3 saved, ms", 1500 * 30 / 1e3, 45, 0)
near("P3 cold replica, ms", 60 + 1500 * 30 / 1e3, 105, 0)
near("P4 mean added, storage, ms", (1 - .63) * 273, 101, 0.5)
near("P4 mean added, host memory, ms", (1 - .63) * 1.1, 0.4, 0.05)


def flood(fair):
    """10 requests/s, one at a time. A's 600 arrive at 0, B's one at t=1. Returns B's wait, A's end."""
    a, b, t, wait = 600, None, 0.0, None
    order = 0
    while a or b != "done":
        due = t >= 1.0 - 1e-9 and b != "done"
        if due and (fair or order >= 600):
            wait, b = t - 1.0, "done"
        elif a:
            a -= 1
        t += 0.1
        order += 1
    return wait, t


near("simulated: B's wait, first come first served", flood(False)[0], 59, 0.01)
true("simulated: B's wait with turns is at most one request", flood(True)[0] <= 0.1 + 1e-9)
near("simulated: everything done, s", flood(True)[1], 60.1, 0.01)
end("Adapter on query, key, value and output projections of the 8B model.")

# ============================================================================== inf.autoscaling
begin("inf.autoscaling")
near("meter with 1 in flight, %", 100 * busy(1), 66, 0.5)
near("meter with 256 in flight, %", 100 * busy(256), 93, 0.5)
near("meter with 1,000 in flight, %", 100 * busy(1000), 93, 0.5)
near("requests/s at 80 in flight", served(80), 10.2, 0.05)
near("replicas for 84 requests/s", 84 / 12, 7, 0)
near("growth per round", 93 / 80, 1.16, 0.005)
near("first answer of the rule", math.ceil(3 * 93 / 80), 4, 0)
near("300 in flight each, target 80", math.ceil(3 * 300 / 80), 12, 0)
stages = (30, 180, 40, 16.06 / .2, 50)
near("weights at 0.2 GB/s, s", 16.06 / .2, 80, 0.5)
near("image, s", 20 / .5, 40, 0)
near("cold start, s", sum(stages), 380, 0.5)
near("without the weights stage, s", sum(stages) - 16.06 / .2, 300, 1e-9)
near("without the node stage, s", sum(stages) - 180, 200, 0.5)
near("weights from local disk at 3 GB/s, s", 16.06 / 3, 5, 0.5)
near("warm path, s", 30 + 16.06 / 3 + 50, 85, 0.5)
near("70B weights at 0.2 GB/s, min", 2 * P70 / .2e9 / 60, 11.8, 0.05)
near("growth, requests/s per second", 60 / 600, 0.1, 0)
near("load gained in a cold start", .1 * 380, 38, 1e-9)
near("replicas gained", 38 / 12, 3.2, 0.05)
near("spare replicas", math.ceil(38 / 12), 4, 0)
near("spare replicas on the warm path", math.ceil(8.5 / 12), 1, 0)
near("cold start one spare replica covers, s", 12 / .1, 120, 1e-9)


def ramp(t):
    return 24 + 60 * min(1, max(0, (t - 300) / 600))


def fall(t):
    return 84 - 78 * min(1, max(0, (t - 300) / 600))


for sig, cold, wait, bad in (("busy", 380, 254, 35.7), ("in flight", 380, 4.6, 7.1), ("in flight", 85, 0, 0.5), ("busy", 85, 0, 3.9)):
    r = autoscale(ramp, sig, 80, cold, 3)
    near(f"ramp, {sig}, cold start {cold} s: longest wait, s", r["wait"], wait, 0.5 if wait > 100 else 0.06)
    near(f"ramp, {sig}, cold start {cold} s: minutes over target", r["bad"], bad, 0.06)
near("fall, busy: replicas left", autoscale(fall, "busy", 80, 380, 9)["end"], 6, 0)
near("fall, in flight: replicas left", autoscale(fall, "in flight", 80, 380, 9)["end"], 1, 0)
near("short answer, s", 400 * .036, 14.4, 1e-9)
near("long answer, s", 4000 * .036, 144, 1e-9)
near("step 6: left to write, s", 3600 * .036, 130, 0.5)
near("P1 load gained", 90 / 900 * 200, 20, 1e-9)
near("P1 spare", math.ceil(20 / 8), 3, 0)
near("P1 cold start one spare covers, s", 8 / .1, 80, 1e-9)
r, seen = 3, []
for _ in range(4):
    r = math.ceil(r * 93 / 80)
    seen.append(r)
true("P2 prints 4 5 6 7", seen == [4, 5, 6, 7])
near("P3 replicas", math.ceil(5 * 210 / 80), 14, 0)
near("P5 tokens in 30 s", math.floor(30 / .036), 833, 0)
near("P5 prompt handed over, tokens", 500 + 1000 + 833, 2333, 0)
near("P5 left after the reclaim, requests/s", 3 * 12, 36, 0)
near("P5 refused share", (60 - 36) / 60, 0.4, 1e-9)
near("P5 on-demand needed for 48/s", 48 / 12, 4, 0)
end("Fluid model of the 8B engine; load 24 to 84 requests/s over 10 minutes from minute 5.")

# =============================================================================== inf.operations
begin("inf.operations")
STORM = {200: (0, 0.0, 7300, 0.86, 28.2, 0.0, 200), 220: (505, 0.097, 7450, 0.94, 32.5, 0.1, 219),
         1024: (12299, 0.74, 6390, 1.00, 64.4, 2.6, 232)}
for cap, (ev, redo, tps, pool, tp, per, run) in STORM.items():
    R = trace(4, 1500, 2, (100, 900), (200, 3800))
    o = engine(R, cap=cap, until=1500)
    x = window(o, 300, 1500)
    ks = [k for k in range(len(R)) if o["done"][k] and o["done"][k] >= 300]
    near(f"cap {cap}: preemptions", o["evictions"], ev, 0)
    near(f"cap {cap}: share of prefill repeated", o["redo"] / (o["redo"] + o["fresh"]), redo, 0.005)
    near(f"cap {cap}: tokens/s", x["tps"], tps, 6)
    near(f"cap {cap}: pool use", x["live"] / POOL, pool, 0.005)
    near(f"cap {cap}: p99 time per token, ms", 1e3 * pct([(o["done"][k] - o["first"][k]) / (R[k][2] - 1) for k in ks], .99), tp, 0.06)
    near(f"cap {cap}: preemptions per answer", o["evictions"] / sum(1 for v in o["done"] if v), per, 0.05)
    near(f"cap {cap}: running", x["running"], run, 0.6)
    near(f"cap {cap}: cache per sequence, tokens", x["live"] / x["running"], 1770, 6)
near("cap 200 against no cap", 7302.5 / 6388.3 - 1, 0.14, 0.005)
near("sequences the pool holds at 1,770", POOL / 1770, 232, 0.6)


def prefill(s):
    return (s * F8 + 2 * 32 * s * s * 4096) / (PEAK * EFF)


near("32,000-token prompt: layers, 1e14 FLOPs", 32000 * F8 / 1e14, 4.8, 0.05)
near("32,000-token prompt: attention, 1e14 FLOPs", 2 * 32 * 32000 ** 2 * 4096 / 1e14, 2.7, 0.05)
near("32,000-token prompt, s", prefill(32000), 1.5, 0.05)
near("steps of 1,024", math.ceil(32000 / 1024), 32, 0)
near("added per step, ms", prefill(32000) / 32 * MS, 47, 0.5)
near("attention's share", 2 * 32 * 32000 * 4096 / (F8 + 2 * 32 * 32000 * 4096), 0.36, 0.005)
near("spike: queue at its end", (24 - 12) * 60, 720, 0)
near("spike: wait at its end, s", 720 / 12, 60, 0)
near("spike: seconds until the wait passes 10 s", 10 * 12 / 12, 10, 0)
near("drain without retries, min", 720 / (12 - 10) / 60, 6, 0)
keep = overload(2, False)
near("retries: useful answers before", keep[0], 10, 0.05)
true("retries: nothing useful from minute 3 to minute 20", all(x == 0 for x in keep[2:]))
near("retries: minutes at zero", sum(x == 0 for x in keep), 18, 0)
none = overload(0, False)
near("no retries: minutes at zero", sum(x == 0 for x in none), 5, 0)
cure = overload(2, True)
near("dropping the expired: lowest minute", min(cure), 10, 0.05)
near("dropping the expired: during the spike", cure[1], 12, 0.05)
near("dropping the expired: later", cure[-1], 10, 0.05)


def api(v, pin=.15, pout=.60, i=1000, o=400):
    return v * 30 * (i * pin + o * pout) / 1e6


def selfhost(v, cap=12, gpu=1800, people=7500):
    r = math.ceil(v / 86400 * 3 / cap) + 1
    return r, r * gpu + people


near("GPU per month", 2.5 * 720, 1800, 0)
near("half an engineer per month", 180000 / 2 / 12, 7500, 0)
near("API at 2M a day", api(2e6), 23400, 0.5)
near("mean load at 2M a day", 2e6 / 86400, 23.1, 0.05)
near("peak load", 3 * 2e6 / 86400, 69.4, 0.05)
near("replicas at 2M a day", selfhost(2e6)[0], 7, 0)
near("self-hosted at 2M a day", selfhost(2e6)[1], 20100, 0)
near("GPU alone, full, per M output tokens", 2.5 / (12 * 400 * 3600) * 1e6, 0.145, 0.0005)
near("all in, per M output tokens", 20100 / (2e6 * 30 * 400 / 1e6), 0.84, 0.005)
near("API, all in, per M output tokens", api(2e6) / (2e6 * 30 * 400 / 1e6), 0.98, 0.006)
near("mean use of the fleet", 2e6 / 86400 / (7 * 12), 0.28, 0.005)
near("saving at 2M a day", 1 - 20100 / api(2e6), 0.14, 0.005)
near("API at 1M a day", api(1e6), 11700, 0.5)
near("self-hosted at 1M a day", selfhost(1e6)[1], 14700, 0)
true("costs cross between 1.5M and 1.6M a day", api(1.5e6) < selfhost(1.5e6)[1] and api(1.6e6) > selfhost(1.6e6)[1])
near("P1 API", api(3e6, .10, .40, 2000, 300), 28800, 0.5)
near("P1 mean load", 3e6 / 86400, 34.7, 0.05)
near("replicas alone at 2M a day", 7 * 1800, 12600, 0)
near("P1 peak load", 3 * 3e6 / 86400, 104.2, 0.05)
near("P1 replicas", math.ceil(3e6 / 86400 * 3 / 10) + 1, 12, 0)
near("P1 self-hosted", (math.ceil(3e6 / 86400 * 3 / 10) + 1) * 1800 + 7500, 29100, 0)
near("P2 sequences at 85% of the pool", math.floor(.85 * POOL / 2400), 145, 0)
near("P4 16,000 tokens, s", prefill(16000), 0.62, 0.005)
near("P4 per step over 16 steps, ms", prefill(16000) / 16 * MS, 39, 0.5)
end("Reasoning trace: seed 2, 4 requests/s, prompts 100 to 900, answers 200 to 3,800.")

# ================================================================== boss exam and track capstone
begin("exam and capstone")
near("S1 pool, tokens", (.9 * HBM - P8 - ACT) / KV8, 472800, 100)
near("S1 sequences", math.floor((.9 * HBM - P8 - ACT) / KV8 / 2250), 210, 0)
near("S1 budget, tokens per step", 210 * (1 + 2000 / 500), 1050, 0)
h = 100 * Z * math.sqrt(.99 * .01 / 3000)
near("S2 requests", 5 * 600, 3000, 0)
near("S2 low percentile", 99 - h, 98.6, 0.05)
near("S2 high percentile", 99 + h, 99.4, 0.05)
near("S3 first wish", math.ceil(4 * 100 / 80), 5, 0)
near("S3 replicas needed", 120 / 12, 10, 0)
r, seen = 4, []
while r < 10:
    r = math.ceil(r * 100 / 80)
    seen.append(r)
true("S3 decisions 5, 7, 9, 12", seen == [5, 7, 9, 12])
near("S3 decisions", len(seen), 4, 0)
PLAN = {"bf16": (dict(), 12.5, 0.139), "int4 weights": (dict(wbytes=4.125 / 8), 13.5, 0.129),
        "FP8": (dict(wbytes=1.0, peak=PEAK_FP8), 19.5, 0.089)}
for name, (hw, rate, cost) in PLAN.items():
    pool = int((.9 * HBM - hw.get("wbytes", 2.0) * P8 - ACT) // KV8)

    def inside(r):
        ls = [latency(engine(trace(r, 660, seed), cap=512, pool=pool, **hw), 60, 660) for seed in (1, 2, 3)]
        return all(l["ttft99"] <= 1 and l["tpot99"] <= .040 for l in ls)

    best = max((r for r in (rate - .5, rate, rate + .5, rate + 1) if inside(r)), default=0)
    near(f"{name}: highest rate inside both targets in three runs", best, rate, 0)
    near(f"{name}: $ per M output tokens at $2.50/h", 2.5 / (rate * 400 * 3600) * 1e6, cost, 0.0005)
near("requests/s for $0.10 per M output tokens", 2.5 / .10 * 1e6 / 3600 / 400, 17.4, 0.05)
near("GPU hours if nothing fails", (45 + 45 + 5 * 11 + 5 * 11 + 45 + 75) / 60, 5.3, 0.05)
near("GPU hours for reruns", 10 - 5.3, 4.7, 1e-9)
near("GPU budget, $", 10 * 2.5, 25, 0)
end("Capstone rates come from the lessons' engine model, seeds 1 to 3, 10 minutes each.")

for l, names in QUOTES.items():                # a quote whose check is gone would guard nothing
    for name in names:
        if (l, name) not in used:
            fails.append((l, f"{name} (quoted, never checked)"))

print()
if fails:
    print(f"{len(fails)} numbers do not match the lessons:")
    for l, n in fails:
        print(f"  {l}: {n}")
    sys.exit(1)
print(f"All numbers match, and inf.md states the {len(used)} that are tied to its text.")
