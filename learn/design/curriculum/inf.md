# Inference engineering (`inf`)
Phase: 7 · Lessons: 7 · Core hours: 23.1 · Spine hours: 6.8

Hours count reading, practice and build time for each lesson.

| Path | Lessons | Reading + practice | Build | Total |
| --- | --- | --- | --- | --- |
| Spine | 2 | 1.8 h | 5.0 h | 6.8 h |
| All lessons | 7 | 6.1 h | 17.0 h | 23.1 h |

- Spine: `inf.engine` and `inf.load-testing`. The other five are elective, and all seven are on the
  Inference engineer route.
- On the spine and elite paths these two lessons are examined in the `sys` boss exam (decision S3).
- The boss exam (24 items, about 40 min) and the track capstone (about 20 h) are listed separately.

## Why this track exists
`sys.serving` ends with a bound: this GPU, this model and this batch can't go faster than so many tokens per
second. The simulated engine of this track delivers 39% of it. Real engines fall short by amounts of their
own, and the person on call has to say where the rest went. This track starts at that gap. It teaches you to
run an engine and account for its log, to load-test it without fooling yourself, and then to make the
decisions that follow: which precision, how many GPUs per copy, whose request goes next, when to add a
replica, and when to stop and buy an API. People who skip this quote a throughput they measured on an empty
server, and find the real one during a launch.

Every lesson predicts first and measures second. A number you predicted and missed tells you what you
don't understand. A number you only measured tells you nothing about the next configuration.

## What it leaves out, and why
- **Prefill, decode, continuous batching, paged caches.** `sys.serving` teaches them and has you build
  them. Speculative decoding and prefix caching are in `sys.serving-fast`. This track uses all of it.
- **How quantization works.** `llm.quantization` builds it from scratch. Here you choose a format and
  prove that quality held.
- **A tour of engines and their flags.** vLLM, SGLang and TensorRT-LLM appear as examples. Flag names
  change with releases; the memory pool, the token budget and the queue behind them do not.
- **Writing GPU kernels.** `sys.kernels` covers that. Here a kernel is a box with a measured time.
- **Cluster administration.** We teach what an autoscaler must measure and how much headroom to keep.
  Installing one is a different job.
- **Training clusters and edge devices.** The first is in `sys.training-ops`; the second needs its own
  toolchains and is cut.

Reference hardware is the one in `sys`: an H100-class GPU with ≈ 989 TFLOP/s dense bf16, 80 GB of HBM
at 3.35 TB/s, ≈ 450 GB/s per direction over NVLink and ≈ 50 GB/s per GPU between nodes. The reference
models are the 8B and 70B shapes of the `roofline` lab.

**Where the engine logs come from.** No log, sweep or fleet in these lessons was measured on a real
engine. They come from the iteration model of the `batching-sim` lab, with two losses that we chose:
kernels that reach 80% of the datasheet's bandwidth, and 3 ms of host work between steps. Every lesson
that shows such numbers says so. `_check/inf-numbers.py` holds the model, its seeds and the numbers
quoted. The build of `inf.engine` ships runs recorded from a real engine, so a learner meets both.

**How big is 80 GB?** We count a card as 80 × 10⁹ bytes, as `sys` does. An H100 sold as 80 GB reports
85.5 × 10⁹, so a real engine's cache pool comes out about 9% larger than the one computed here. With a
real card, use the number that the card reports.

## Entry and exit
- Requires: `sys.serving`, `sys.profiling`, `sys.model-parallel`, `sys.serving-fast`,
  `llm.quantization`, `llm.lora`, `llm.moe`, `evals.statistics`, `eng.cost-latency`, `eng.production`.
  The spine lessons need only the spine ones among these: `sys.serving`, `sys.profiling` and
  `evals.statistics`.
- Exit competences:
  - Run a serving engine, predict its step time, and explain the gap between prediction and log
    (§1 *Systems*: size a serving setup).
  - Load-test it with arrivals that don't wait for answers, and state the highest rate at which its
    latency targets hold, with an interval (§1 *Systems*: target latency and throughput).
  - Choose a precision, a GPU layout and a replica count from arithmetic, and prove that quality held
    (§1 *AI engineering*: budget cost and latency, ship with a measured baseline).
  - Keep one deployment fair and private between many customers.
  - Diagnose an overloaded server from its metrics, and say with numbers when self-hosting costs less
    than an API.

## Lessons

### `inf.engine` — An engine falls short of your bound: account for every missing millisecond
- Path: spine
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Setting names, defaults, metric names, which
  engines run on a CPU and how much host work overlaps the GPU's change with releases; the memory pool,
  the token budget and the step-time arithmetic do not.
- Promise: Run a serving engine, predict its step time before you look, name the limit that stops it
  from doing more, and split the gap between prediction and log into named parts.
- Minutes: read 25 · practice 27
- Prerequisites: `sys.serving`, `sys.profiling`
- Objectives:
  - O1: Compute the KV pool an engine allocates at start, and the number of sequences it can hold.
  - O2: Predict step time and throughput with replacement prefill included, and compare with the
    decode-only bound.
  - O3: Name the limit that binds (cache pool, sequence cap, token budget or load) from an engine's
    metrics.
  - O4: Read counters, gauges and histograms without drawing a false number from them.
  - O5: Split the gap between predicted and logged step time into parts, each with the measurement
    that shows it.
- Hook: An 8B model with 256 running requests on an H100-class GPU: the arithmetic of `sys.serving`
  gives 17.0 ms per step and 15,060 tokens per second. The engine's log says 43.7 ms and 5,840. Neither
  is wrong. This engine is a simulator with two losses planted in it, so the account can be checked to
  the last millisecond; a real engine has losses of its own. By the end of this lesson you can name where
  each of the 26.7 ms went.
- Socratic sequence:
  1. Q: You start an engine and tell it to use 0.90 of an 80 GB card. The 8B model's bf16 weights take
     16.06 GB, and the engine measures 2.0 GB for activations and runtime. The cache costs 131,072
     bytes per token. How many tokens will its cache pool hold? → 72 − 16.06 − 2.0 = 53.94 GB, or about
     411,500 tokens, claimed once at start. Wrong: "488,000: the card minus the weights" → Follow-up:
     you allowed the engine 0.90 of the card. How many bytes is that, and what besides weights and cache
     has to fit inside it?
  2. Q: The engine was started with at most 256 running sequences and a budget of 2,048 tokens per step.
     Under load, running requests hold 1,250 tokens each on average. The log shows 255 running, the pool
     78% full, and a growing queue. How many requests would the pool hold, and what is stopping the next
     one? → The pool would hold 329. The cap on running sequences is full. Wrong:
     "The cache is full" → Follow-up: 22% of 411,500 tokens is free. How many requests of 1,250 tokens
     is that?
  3. Q: Predict the step at 256 running requests, the way `sys.serving` taught it. Each step looks up the
     input embedding table instead of reading it, so it reads 15.0 GB of the 16.06 GB of weights. → 15.0 GB
     of weights plus 41.9 GB of cache is 56.95 GB per step: 17.0 ms, 15,060 tokens per second. The log says
     43.7 ms. Wrong: "4.5 ms, the weights are read once" → Follow-up: 256 requests also read their own cache
     at every step. How many bytes is that?
  4. Q: Answers average 400 tokens and prompts 1,000. A prompt token costs 15.0 GFLOP, and prefill runs at
     half of 989 TFLOP/s. At 256 running, how many requests finish in one step, what must the engine do
     before their slots produce tokens again, and how long does that take? → 256/400 = 0.64 requests finish
     per step, and each replacement needs its prompt processed: 640 prompt tokens per step, 19.4 ms. So the
     step is 36.4 ms and throughput 7,030 tokens per second. Wrong: "Nothing, prefill happened before the
     test" → Follow-up: 0.64 answers end in every step. Who takes the empty slots, and what do they bring
     with them?
  5. Q: Prediction 36.4 ms, log 43.7 ms. A trace shows 3.0 ms per step in which no kernel runs, and a decode
     that takes 21.3 ms where you computed 17.0. Name the two losses. → Host work between steps: choosing
     the next batch, checking which answers ended, turning tokens into text. And reads at 2.68 TB/s, 80% of
     the datasheet. 3.0 + 4.3 = 7.3 ms, the whole gap. Wrong: "The GPU is slower than advertised, by 7.3 ms"
     → Follow-up: for 3.0 of those 7.3 ms the GPU had nothing to run. Would a faster GPU shorten them?
  6. Q: To smooth the output, a teammate cuts the engine's token budget per step from 2,048 to 512.
     Running requests fall to 146, the pool to 44%, and the queue grows. Neither the cap nor the pool is
     full. What is? → The budget. Every running request takes one output token per step, and 2.5 prompt
     tokens of replacement, so 3.5 × running ≤ 512, and running ≤ 146. Wrong: "The engine is broken,
     nothing is full" → Follow-up: in one step at 146 running, how many output tokens and how many
     prompt tokens does the engine process? What do they add up to?
- Outline:
  - What an engine adds to your `sys.serving` simulator:
    - a cache pool claimed once, at start, from what the card has left;
    - a scheduler that spends a token budget per step, shared by output tokens and pieces of prompts;
    - host work around each step: scheduling, checking for finished answers, detokenizing, streaming;
    - a queue, and a policy for what to do when the pool runs out (`inf.operations`).
  - Four settings decide memory and batch size. Every engine has them under some name:

    | Setting | What it buys | Too small | Too large |
    | --- | --- | --- | --- |
    | Memory share | The size of the cache pool | Queue grows with memory unused | Out-of-memory at the first unusual batch |
    | Cap on running sequences | A ceiling on time per token | Queue grows, pool half empty | Slower tokens, then preemption |
    | Token budget per step | Prompt work per step | Slots stay empty | Long steps when a long prompt arrives |
    | Longest sequence allowed | Protection from one huge request | Real requests refused | One request can hold a large share of the pool |

  - The same number can mean three things. In vLLM the memory share covers everything the engine puts on
    the card. In SGLang it covers weights and cache, and activations live in what is left. In TensorRT-LLM
    it counts the memory left after the model loads. At 0.90 that is 53.9, 55.9 and 55.7 GB of cache here.
    Read what the setting multiplies.
  - Live tokens per request: the prompt, plus half the answer, plus a little when lengths vary, because
    long answers stay in the batch longer. Here 1,000 + 200 becomes 1,250.
  - Predict the step in this order: bytes for weights and cache over bandwidth; replacement prefill over
    half of peak; host time. In steady state each step carries running ÷ mean answer length finished
    requests, and prompt length times as many prompt tokens. Count only the prompt tokens that miss the
    prefix cache (`sys.serving-fast`).
  - The rule for the budget: running × (1 + mean prompt ÷ mean answer). For 256 requests here, 896.
  - Which limit binds, from three gauges:
    - nothing waiting: load is the limit, and the engine is not full;
    - waiting, pool near 100%: cache;
    - waiting, running at the cap: the cap;
    - waiting, neither full: the token budget.
  - Raising a limit that doesn't bind changes nothing. Raising the one that binds moves you to the next.
  - Metric types: a gauge is a value now (running, waiting, pool share). A counter only grows, so a rate
    is a difference over time. A histogram stores counts per bucket, so a percentile read from it is
    interpolated, and it can be wrong by the width of the bucket.
  - The account: bound, replacement prefill, slow reads, host gap. Each line needs its own measurement.
    A gap you can't name goes in the account as "unexplained", with its size.
  - We chose 3 ms for the host gap. vLLM, SGLang and TensorRT-LLM can now prepare the next batch while the
    GPU runs this one; vLLM does it by default since its January 2026 release, and turns it off for some
    configurations. On a current engine, a gap of milliseconds is a reason to check that this overlap is on.
- Lab: Worked prediction. Predict first: the engine above has 256 running requests, a queue, and 22% of
  its pool free. You raise the cap to 320, a quarter more. Does throughput rise by about 25%, rise by a
  few percent, or fall? What happens to time per token? → In the simulator it rises by 3%, from 5,840 to
  6,020 tokens per second, and the median time per token by 21%, from 43.7 to 52.7 ms. More requests bring
  more cache to read and more prompts to process; they share only the weight reads and the host gap. The
  pool is now 97% full, and the engine preempted 150 requests on the way.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2, O5) The same model and GPU serve prompts of 3,000 tokens and answers of
     300, with 128 running requests that hold 3,150 tokens each. A step reads 15.0 GB of weights and 131,072
     bytes per cached token; a prompt token costs 15.0 GFLOP. Predict the step: decode at 3.35 TB/s, prefill
     at half of 989 TFLOP/s. The log says 68.0 ms, and a trace shows 3.0 ms with no kernel running. If
     prefill runs as predicted, what bandwidth do the decode reads reach? → 1,280 prompt tokens per step:
     38.9 ms. 67.9 GB: 20.3 ms. Sum **59.1 ms**, 2,170 tokens per second. Left over: 68.0 − 3.0 − 59.1 = 5.9
     ms, so the reads take 26.1 ms and reach **2.6 TB/s**, 77% of the datasheet (±3%).
  2. [find-the-bug] (O4) A dashboard samples the engine every second for a minute. It reports 25,865
     tokens per second for the engine of the hook.
     ```python
     samples = scrape(every=1.0, seconds=60)       # [(time, generation_tokens_total), ...]
     tps = samples[-1][1] / (samples[-1][0] - samples[0][0])
     ```
     The first sample reads 1,200,000 and the last 1,551,900. What's wrong, what is the true rate, and
     how could you have known without the code? → The metric is a counter that started before the window,
     so it must be differenced: 351,900/60 = **5,865**. The reported number is above the bound of 15,060,
     and nothing beats the bound.
  3. [numeric] (O1) The weights are now FP8, 8.03 GB, with the cache still in bf16. The engine gets 0.90
     of 80 GB and needs 2.0 GB for the rest. How many running requests of 1,250 tokens fit? → 61.97 GB,
     472,800 tokens: **378** (±2).
  4. [derivation-to-number] (O4) A histogram of 10,000 requests counts 9,800 at or below 1.0 s, 9,870 at
     or below 2.5 s and 9,950 at or below 5.0 s. What p99 does the dashboard draw, and where can the true
     one be? → Rank 9,900 lies in the bucket from 2.5 to 5.0: 2.5 + 2.5 × 30/80 = **3.44 s**. The truth is
     anywhere between 2.5 and 5.0 s (±0.02).
  5. [choice] (O3) A log shows 35 waiting, 88 running, a cap of 256, a pool of 411,500 tokens that is 99%
     full, and a token budget of 2,048. Requests hold 4,650 tokens each. What should you change? → **Free
     or add cache: 8-bit weights or cache, shorter limits, or another replica.** Distractors: "Raise the
     cap to 512" — 88 is far below the cap, so the cap doesn't bind; "Raise the token budget" — a new
     prompt would have nowhere to put its cache; "Nothing, the GPU is well used" — 35 requests are
     waiting for memory.
  6. [free recall] (O3, O5) Name the four things that can limit the number of running requests, and the
     reading that points to each. → The load (nothing waits); the cache pool (waiting, pool near 100%);
     the cap (waiting, running at the cap); the token budget (waiting, neither full).
- Review cards:
  - KV pool of an engine → memory share × card − weights − activations and runtime
  - Prompt tokens per step in steady state → running × mean prompt ÷ mean answer
  - Waiting requests, pool at 44%, running below the cap: what binds → the token budget per step
  - What would happen if you doubled the cap on running requests while the cache pool is what binds →
    nothing: the cap wasn't stopping the next request
  - Why a throughput above your bound is a measurement error → the bound counts bytes that must be read;
    look for a counter that wasn't differenced
- Build: `explain_engine.py`. Given a model's shape, a GPU's numbers and an engine's configuration, it
  returns the pool, the predicted step and throughput, and the binding limit. Given a metrics log, it
  returns the measured ones and an account of the gap. Three recorded runs of a real engine ship with
  the lesson, with version, hardware, seed and date: one limited by the cap, one by the cache pool, one
  by the token budget. Checked by `pytest tests/test_explain_engine.py`:
  - the pool is within 3% of what each run's engine reported at start, computed from the memory the card
    reports;
  - the binding limit is right on all three runs, and on 200 synthetic logs;
  - the parts of the account add up to the measured step for any log, with an "unexplained" line that
    is never hidden (property test);
  - raising a limit that doesn't bind never changes the prediction (property test);
  - rates from counters survive a counter reset in the middle of the log;
  - your prediction file is committed before the measured one: the test compares their hashes and times.

  The recorded runs are enough to pass. The better version runs an engine yourself. vLLM documents a CPU
  path for x86 with AVX-512 or AVX2, for Arm, and from source for Apple silicon: slow, and good enough for
  SmolLM2-360M-Instruct. SGLang's is tuned for Xeon servers. A free hosted notebook with a GPU runs the
  same model at speed. Write your prediction down before you start. (~150 min)
- Sources: Kwon et al. 2023, "Efficient Memory Management for Large Language Model Serving with
  PagedAttention", arXiv 2309.06180. Yu et al. 2022, "Orca: A Distributed Serving System for
  Transformer-Based Generative Models", OSDI. Agrawal et al. 2024, "Taming Throughput-Latency Tradeoff
  in LLM Inference with Sarathi-Serve", OSDI, arXiv 2403.02310. Pope et al. 2022, "Efficiently Scaling
  Transformer Inference", arXiv 2211.05102. vLLM documentation, "Optimization and Tuning", "Production
  Metrics" and "CPU" installation, docs.vllm.ai, and the release notes of v0.14.0 (asynchronous
  scheduling). SGLang documentation, "Hyperparameter Tuning" and CPU servers, docs.sglang.io. NVIDIA,
  TensorRT-LLM documentation, "KV Cache System" and "Overlap Scheduler". Prometheus documentation,
  "Histograms and summaries", prometheus.io.

### `inf.load-testing` — A load test that waits for answers can't see a queue
- Path: spine
- Volatile: `verified: 2026-12`, `volatile: true` (C14). The defaults of benchmark tools change, among
  them whether they send at a fixed rate at all; the queueing and the statistics do not.
- Promise: Find the highest request rate at which an engine keeps its latency targets, with arrivals
  that behave like users and a test long enough to trust.
- Minutes: read 25 · practice 31
- Prerequisites: `inf.engine`, `evals.statistics`
- Objectives:
  - O1: Predict how an open-loop and a closed-loop test react when a server slows down, and choose
    between them.
  - O2: Measure latency from the moment a request was due, and find coordinated omission in a tool or a
    log.
  - O3: Choose the number of requests, the length of a run and the number of repeats so that a p99 has an
    interval that holds when requests share a queue.
  - O4: Compute goodput and find the knee of the latency-throughput curve.
  - O5: Predict waiting time from utilisation for one server with random arrivals.
- Hook: The simulated engine of `inf.engine` is tested twice at 14.6 requests per second. In the first test
  256 clients each send a request, wait for the answer and send the next: p99 time to first token is 0.24
  s. In the second, requests arrive at random moments and don't wait for anyone: 6.8 s. Repeat the second
  test with other random moments and it says anything from 3.7 to 18.8 s. Your users are the second test.
- Socratic sequence:
  1. Q: A server handles one request at a time, in 100 ms. A tool runs 10 clients, and each sends its
     next request when its last answer arrives. The tool measures 10 requests per second and 1.0 s of
     latency. The server slows to 200 ms per request. What does the tool measure now? → 5 requests per
     second and 2.0 s, steady for as long as you like. The load fell by half because the server slowed.
     Wrong: "10 per second still, at 2.0 s" → Follow-up: each client waits 2.0 s before it sends again.
     How many requests do 10 clients send in a second?
  2. Q: Now real users: 8 new requests per second, whatever the server does. It slows to 200 ms for 60 s,
     then recovers to 100 ms. How many are waiting when it recovers, and how long does the request that
     arrives at that moment wait? → 8 come in and 5 go out, so the queue grows by 3 per second: 180
     waiting. The recovered server clears 10 per second, so 18 s. Wrong: "2.0 s, that's what the test
     measured" → Follow-up: 8 arrive and 5 leave each second. Where are the other 3 after a minute?
  3. Q: Another tool plans one request per second for 100 seconds, but from one worker that waits for
     each answer. The server answers in 0.1 s, then freezes for 20 s at second 80. The log holds 81
     samples: 80 of 0.1 s and one of 20 s. Its p95 is 0.1 s. What would users arriving once a second
     have seen? → The 20 requests due during the freeze would have waited 20, 19, 18 … 1 s. p95 over
     100 requests is 15 s. Wrong: "About the same, only one request was slow" → Follow-up: a request was
     due at second 85. When did the tool send it, and how long had its user been waiting by then?
  4. Q: So arrivals must ignore the server. Take one server with random arrivals and service times that
     vary as randomly (both exponential). It keeps you waiting 1 service time on average when it is 50%
     busy, and 4 when it is 80% busy. Predict 90%, then 95%. → 9 and 19:
     the wait is ρ/(1 − ρ) service times, where ρ is the busy share. Wrong: "About 5 at 90%" →
     Follow-up: at 80% busy the server has 20% of its time free to work off a burst. How much has it at
     90%, and at 95%?
  5. Q: You raise the rate on the simulated engine. Targets: first token within 1 s, at most 40 ms per token. At
     12.5 requests per second it makes 4,990 tokens per second and 99.8% of requests meet both. At 16 it
     makes 5,850 and 0.01% do. Which rate can you sell? → 12.5. Count only requests that met the
     targets: that is goodput, 12.5 per second at the first rate and close to 0 at the second. Wrong:
     "16, it has the highest throughput" → Follow-up: at 16 per second, 14,456 requests arrived. How
     many of those users got what you promised?
  6. Q: A colleague tests 15 requests per second for one minute from an empty server: p99 time to first
     token 0.30 s. Can you sell 15? → No. The same run after 15 minutes gives 26.8 s. The engine
     completes about 14.6 per second, so the queue grows slowly, and one minute isn't enough to see it.
     The minute also held 871 requests, so its p99 rests on 9 of them. Wrong: "Yes, 0.30 s is under 1 s"
     → Follow-up: 15 arrive and 14.6 leave each second. How long is the queue after one minute, and
     after fifteen?
- Outline:
  - Closed loop: a fixed number of clients, each waiting for its answer. The server sets the load, so it
    can't be overloaded. Right for a batch job with 64 workers; wrong for a public product (Schroeder,
    Wierman, Harchol-Balter 2006).
  - Open loop: arrivals follow a schedule fixed before the test. Random gaps (exponential, a Poisson
    process) for many independent users; burstier gaps, or a recorded trace, when you have one. A limit on
    requests in flight inside the tool closes the loop again as soon as it binds.
  - The wait of step 4 assumes exponential service times; more variation makes it longer. An engine that
    batches shows load as slower tokens first. Near its limit the queue bends upward in the same way.
  - Coordinated omission: the tool stops sending while the server is slow, so the slow period leaves few
    samples. Measure from the moment each request was due.
  - Some tools send every request at once by default. That times a pile draining, not a rate.
  - What to record per request: time to first token (TTFT), mean time per output token (TPOT), and the
    longest gap between tokens. A mean hides a freeze.
  - Send prompts and answer lengths like production's. One prompt repeated hits the prefix cache every
    time, random text never does, and your users are in between.
  - The sweep of the simulated engine, one run per rate, 15 minutes after one minute of warm-up:

    | Requests per second | p99 TTFT | p99 TPOT | Within both targets | Goodput per second | Tokens per second |
    | --- | --- | --- | --- | --- | --- |
    | 9 | 0.18 s | 22.7 ms | 100% | 9.0 | 3,590 |
    | 12 | 0.25 s | 34.0 ms | 99.99% | 12.0 | 4,780 |
    | 12.5 | 0.27 s | 37.3 ms | 99.8% | 12.5 | 4,990 |
    | 13 | 0.30 s | 40.9 ms | 98.5% | 12.8 | 5,190 |
    | 14 | 1.60 s | 46.6 ms | 62.5% | 8.8 | 5,590 |
    | 15 | 26.8 s | 47.8 ms | 0.9% | 0.1 | 5,840 |
    | 16 | 90.1 s | 47.6 ms | 0.01% | 0.0 | 5,850 |

    Throughput keeps rising while goodput collapses. The knee is the highest rate at which the share
    within targets stays above the one you promised, here 12.5 for 99%.
  - Order of failure: time per token degrades first, while the batch still has room. Time to first token
    explodes once the batch is full.
  - How many requests: a p99 has a rank interval. With 1,000 independent requests the 95% interval runs
    from p98.4 to p99.6; with 10,000 from p98.8 to p99.2. In 200 requests there is a 13% chance that none
    of the slowest 1% appears at all.
  - Requests that share a batch or a queue aren't independent, so under load that interval is far too
    narrow. We ran the 12.5-per-second test 40 times with other arrival times. The "95%" rank interval of
    one run held the long-run p99 time per token (that of all 40 runs together) in 6 of the 40.
  - So repeat the run with other seeds and use the spread of the p99s: their mean ± 2.5 standard deviations
    for three runs, ± 1.2 for five (Student's t). With groups of three, that held the long-run value in 11
    of 13.
  - How long: from an empty server, until the queue would have shown itself. Discard the warm-up, and
    compare the first half with the second.
  - Never average percentiles across machines or minutes. Pool the samples, or add up the histograms.
  - An agent of 20 calls meets the slowest 1% with probability 18.2% (Dean, Barroso 2013).
- Lab: `batching-sim`, challenge `knee`. Find the highest rate that keeps p99 time to first token under 1 s
  on the lab's trace, which lasts 60 s. Predict first: would the same server hold half a request per second
  less for 15 minutes? Then open the 15-minute run of the lab's model that ships with the lesson. → No. The
  lab's answer is 24.5. At 24 per second the p99 is 0.07 s over one minute and 198 s over fifteen; 23 holds
  at 0.06 s in both. The short trace ends before the queue forms.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O4) Traffic peaks at 70 requests per second, with answers of 400 tokens. Use the
     sweep table and the targets of 1 s and 40 ms for 99% of requests. How many replicas, and how many would
     a plan by highest throughput buy? → 70/12.5 = 5.6, so **6**. By throughput, 5,850/400 = 14.6 per replica
     and 70/14.6 = 4.8, so **5**, each running at 14 per second with 62.5% of requests within targets.
  2. [derivation-to-number] (O3) You want the 95% rank interval of a p99 to run from p98.8 to p99.2. How many
     independent requests, and how long is that at 12 per second? Then you repeat a 15-minute run with new
     arrival times, and the p99 times per token are 37.3, 40.1 and 35.8 ms. Give the 95% interval from their
     spread (t = 4.30). Can you claim 40 ms? Two more runs give 35.8 and 37.5 ms (t = 2.78). Now? → 1.96² ×
     0.99 × 0.01/0.002² = **9,508 requests, 13.2 minutes** after the warm-up (±2%). Three runs: mean 37.7,
     standard deviation 2.18, 4.30 × 2.18/√3 = 5.4, so **32.3 to 43.2 ms**: no. Five runs: **35.1 to 39.5 ms**:
     yes (±0.2).
  3. [find-the-bug] (O1, O2)
     ```python
     async def worker(rate):
         while running:
             t0 = time.monotonic()
             await send(next_prompt())
             latencies.append(time.monotonic() - t0)
             await asyncio.sleep(1 / rate)
     ```
     The tool claims to test `rate` requests per second. Name two faults. → It sends the next request only
     after the last answer and a pause, so the rate falls when the server slows. And it starts the clock
     when it sends, so the time a request was overdue is lost. Fix the schedule first, start a task at
     each due time without waiting for it, and measure from the due time.
  4. [numeric] (O5) One server, random arrivals, exponential service times of 0.5 s on average. At what
     arrival rate does the mean wait reach 2 s? → 2 s is 4 service times, so ρ = 0.8 and the rate is **1.6
     per second** (±0.05).
  5. [numeric] (O2, O4) An answer has 200 tokens. Of its 199 gaps, 198 are 20 ms and one is 800 ms. What
     TPOT does the report show against a target of 40 ms, and what should it also show? → **23.9 ms**, a
     pass (±0.2). It should also show the longest gap, 0.8 s, which the user saw as a freeze.
  6. [choice] (O1) A nightly job runs 64 workers over a million documents. Each worker sends its next
     document when the last is done. Which test predicts its duration? → **A closed loop with 64
     clients.** Distractors: "Poisson arrivals at the mean rate" — nobody arrives at random here, and the
     workers do wait; "All documents at once" — the job never has more than 64 in flight; "An open loop at
     the highest rate the server holds within latency targets" — the job has a deadline and no latency
     target.
- Review cards:
  - Open loop or closed loop for a public product → open: users arrive whether or not the server is slow
  - Coordinated omission → the tool stops sending while the server is slow, so the slow time leaves few
    samples
  - Goodput → requests per second that met every latency target
  - Mean wait at 90% busy, one server, exponential arrivals and service → 9 service times, ρ/(1 − ρ)
  - What would happen in a one-minute test slightly above capacity → it passes; the queue needs longer to grow
  - Why percentiles from two servers can't be averaged → each hides how many samples it had and where; pool
    the samples or the histograms
  - Why a p99's rank interval is too narrow under load → requests in one queue are slow together, so they
    count as fewer; take the interval from the spread between repeated runs
- Build: `loadgen.py` sends requests on a schedule and `analyze.py` turns its log into a report. They run
  against a stub server that ships with the lesson: a queue in front of a step loop, with a fake clock,
  so 15 minutes of traffic take seconds. Checked by `pytest tests/test_load.py`:
  - send times are the same for a fast, a slow and a frozen server (property test over random schedules);
  - with a 20 s freeze, the reported p95 matches the one users would have seen, within 2%;
  - goodput never exceeds throughput, and tightening a target never raises it (property test);
  - over 500 simulated runs with independent latencies, the 95% rank interval contains the true p99 in at
    least 93%;
  - over 200 groups of three runs of the stub under load, the interval from the three p99s contains the
    stub's reference p99 in at least 80% (the rank interval of one run fails this);
  - the knee is within one step of the reference sweep;
  - a run whose second half is worse than its first is reported as "not steady", with no p99;
  - the closed-loop mode exists, and the report says which mode produced it.

  The better version points `loadgen.py` at the engine of `inf.engine`, on its CPU path or a free hosted
  notebook, and compares your knee with your predicted one. (~150 min)
- Sources: Schroeder, Wierman, Harchol-Balter 2006, "Open Versus Closed: A Cautionary Tale", NSDI. Tene,
  "How NOT to Measure Latency", talk, QCon San Francisco 2015. Dean, Barroso 2013, "The Tail at Scale",
  Communications of the ACM 56(2). Harchol-Balter 2013, *Performance Modeling and Design of Computer
  Systems: Queueing Theory in Action*, Cambridge University Press. Little 1961, "A Proof for the Queuing
  Formula: L = λW", Operations Research 9(3). Meeker, Hahn, Escobar 2017, *Statistical Intervals*, 2nd
  ed., Wiley (intervals for quantiles). Reddi et al. 2019, "MLPerf Inference Benchmark", arXiv
  1911.02549. Zhong et al. 2024, "DistServe: Disaggregating Prefill and Decoding for Goodput-optimized
  Large Language Model Serving", arXiv 2401.09670. vLLM documentation, benchmark tools, docs.vllm.ai.

### `inf.quantized-serving` — Choose a precision for the whole batch, then prove that quality held
- Path: elective
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Which formats an engine and a chip support, how
  fast an 8-bit cache is read, and published accuracy results change with models and releases; the step
  arithmetic and the test of quality do not.
- Promise: Compute what each precision buys at your batch size, pick one, and show with a paired test
  that it costs less quality than a margin you set in advance.
- Minutes: read 25 · practice 26
- Prerequisites: `inf.load-testing`, `llm.quantization`, `evals.statistics`
- Objectives:
  - O1: Compute step time under a given precision for weights, arithmetic and cache at a given load, and
    choose.
  - O2: Say which phase each choice speeds up, through what (bytes read, arithmetic rate or cache room),
    and at which batch size it stops.
  - O3: Run a paired non-inferiority test against the unquantized model and read its interval.
  - O4: Compute the number of prompts for a margin, for the whole set and for slices.
  - O5: Rule out other causes of a quality change: noise between identical runs, calibration data, chat
    template.
- Hook: For one user with a short prompt, int4 weights make an 8B model decode 3.9 times as fast. The team
  ships it to a server with 256 running requests, where the same arithmetic promises 2%. FP8, with twice the
  bits, promises 49%.
- Socratic sequence:
  1. Q: The predicted step from `inf.engine` at 256 running requests is 36.4 ms: 4.5 ms for the weights,
     12.5 to read cache, 19.4 to process prompts. The weights part is the longer of two times: reading 15.0
     GB, and multiplying 256 tokens by them at 15.0 GFLOP a token. Int4 with group scales stores 4.125 bits
     per weight and is unpacked to bf16 before the multiply, which runs at 989 TFLOP/s. New step? → Reading
     falls to 1.2 ms, but the multiply still takes 3.9. The step is 35.8 ms, 1.02 times as fast. Wrong:
     "33.1 ms, the weights part falls to 1.2" → Follow-up: 256 tokens at 15.0 GFLOP each. How long does that
     take at 989 TFLOP/s, however few bytes the weights are?
  2. Q: The largest part is prompt processing, and arithmetic limits it too. FP8 weights and activations are
     multiplied as they are, and the GPU does that at 1,979 TFLOP/s. Which helps the prompts, int4 weights or
     FP8? → FP8: 19.4 ms falls to 9.7, and the weights part to 2.2. The step is 24.5 ms, 1.49 times as fast.
     Wrong: "Int4, it has fewer bits" → Follow-up: once the int4 weights are unpacked, which numbers reach
     the multiplier, and at what rate does it run?
  3. Q: 14.8 ms of decode remain, and 12.5 of them read cache. Store the cache in 8 bits too, with a kernel
     that reads those 8 bits directly. What do you get, twice over? → Those reads halve, so the step is 18.2
     ms, 2.00 times as fast. And the pool holds 945,600 tokens, 2.3 times as many. Wrong: "Speed only" →
     Follow-up: the pool has a fixed number of bytes. How many tokens fit when each takes half?
  4. Q: Now quality. On 2,000 prompts with a pass or fail grade, 60 pass before and fail after; 44 fail
     before and pass after. The change is −0.8 points, with p = 0.12. "Not significant, so nothing was
     lost." Agree? → No. The paired 95% interval runs from −1.8 to +0.2 points, so a loss of 1.8 points
     fits the data. Wrong: "Yes, p is above 0.05" → Follow-up: run the same comparison on 50 prompts.
     Would a real loss of 3 points come out significant? Would that make it safe?
  5. Q: Then turn the question round: shipping must need evidence. You decide, before the run, how much loss
     you accept: 2 points. What must the interval show, and does it? → Its lower end must be above −2.0. It
     is −1.8, so it passes. With a margin of 1 point it doesn't: −1 lies inside the interval, so the data
     can't tell. If nothing was lost, you'd need about 4,080 prompts for an 80% chance to show it. Wrong:
     "Then set the margin to 1.9 after seeing the result" → Follow-up: what result could still fail if the
     margin is chosen after you've read the interval?
  6. Q: It passes at 2 points overall. One slice, 5% of the traffic, is long contracts, and it lost 10
     points. What did the overall number show? → Half a point. A slice you care about needs its own
     margin and its own prompts. Wrong: "The overall test would have caught it" → Follow-up: 5% of the
     prompts fall by 10 points and the rest don't move. How far does the mean move?
- Outline:
  - Three things can be quantized, and each buys something else:
    - weights: fewer bytes read per decode step, until the multiply takes longer than the reading, and
      room for cache;
    - weights and activations together (FP8, INT8): faster arithmetic too, so faster prompts;
    - the cache: fewer bytes read per running request, and more requests in the pool.
  - The lesson's load: 256 running requests with 1,250 live tokens, 640 prompt tokens per step. These are
    computed bounds without engine losses, not measurements:

    | Weights and arithmetic | Cache | Decode | Prompts | Step | Speed-up |
    | --- | --- | --- | --- | --- | --- |
    | bf16 | bf16 | 17.0 ms | 19.4 ms | 36.4 ms | 1.00 |
    | int4 weights, bf16 arithmetic | bf16 | 16.4 ms | 19.4 ms | 35.8 ms | 1.02 |
    | int4 weights, bf16 arithmetic | 8-bit | 10.1 ms | 19.4 ms | 29.6 ms | 1.23 |
    | FP8 | bf16 | 14.8 ms | 9.7 ms | 24.5 ms | 1.49 |
    | FP8 | 8-bit | 8.5 ms | 9.7 ms | 18.2 ms | 2.00 |

  - The bigger the batch, the less the weights' bytes matter. Above 76 running requests, multiplying by the
    int4 weights takes longer than reading them, and fewer bits stop helping. Int4 weights (made with GPTQ
    or AWQ, `llm.quantization`) win for a few users or a card that is too small. FP8 or INT8 wins for a full
    server. Kurtic et al. (2024) measured the same reversal on vLLM, and found FP8 close to lossless and
    well-tuned INT8 1 to 3% behind on the models they tested.
  - Check the format against the chip. FP8 arithmetic needs an Ada, Hopper or newer NVIDIA GPU. A T4, common
    in free notebooks, multiplies neither FP8 nor bf16, but does INT8. Newer chips multiply 4-bit floating
    point directly, and then 4 bits speed up the prompts as well.
  - Activation scales are either computed for every token as it runs, or fixed in advance from sample inputs.
    If yours are fixed, sample your own traffic: a scale set on encyclopedia text clips what code or another
    language produces. GPTQ, AWQ and SmoothQuant use sample inputs too.
  - An 8-bit cache doubles the room in every engine. It saves time only if the attention kernel reads the 8
    bits directly. vLLM's team reported in April 2026 that a cached token then costs, at best, 54% of its
    bf16 time, and that for an 8B model on an H100 it paid off above about 7,000 tokens of context. Measure
    yours.
  - A cached value is rounded once and read by every later token, so test quality on long contexts. The same
    report describes a severe loss of accuracy there, until the kernel's sums were changed.
  - Non-inferiority: choose the margin first, from what users or the business would notice; run both
    models on the same prompts; pass if the lower end of the interval is above minus the margin. The
    interval is the paired one of `evals.statistics`.
  - Prompts needed for an 80% chance to pass, if there is no true difference: 7.85 × disagreement ÷ margin².
    Disagreement is the share of prompts on which the two models differ in grade.
  - Five slices that each pass with probability 80% all pass together with probability 33%. For 80%
    overall, each needs 95.6%, so slices cost more prompts than the total.
  - Run the unquantized model against itself first. Batch size changes floating-point results, so two
    identical runs differ at temperature 0 (He 2025). That is your floor.
  - Same chat template, same sampling, same engine version, and the concurrency of production.
- Lab: Worked prediction. Predict first: rank four configurations by speed-up at 256 running requests:
  int4 weights; int4 weights with an 8-bit cache; FP8; FP8 with an 8-bit cache. Then rank them again for
  one user with a short context, decode only. → At 256: FP8 with 8-bit cache 2.00, FP8 1.49, int4 with 8-bit
  cache 1.23, int4 1.02. For one user the weights are nearly all of the bytes: both int4 formats come close
  to 3.9, both FP8 formats to 2.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1, O2) A contract reader sends the 8B model prompts of 8,000 tokens and gets
     answers of 200. 48 requests run, holding 8,100 tokens each, at 131,072 bytes a token. A step reads 15.0
     GB of bf16 weights, and every token costs 15.0 GFLOP. Compare int4 weights with FP8, cache in bf16 for
     both. → 1,920 prompt tokens per step. bf16: 19.7 + 58.3 = 78.0 ms. Int4: 74.6 ms, **1.04 times** as
     fast; for 48 tokens, reading the weights still takes longer than multiplying by them. FP8: 46.6 ms,
     **1.67 times** (±2%). Prompts dominate, and only FP8 speeds them up.
  2. [derivation-to-number] (O3) 3,000 prompts, 48 go from pass to fail and 42 from fail to pass. The
     margin, set beforehand, is 1 point. Interval and verdict? → −0.2 points; SE = √(90 − 6²/3000)/3000 =
     0.32 points; **[−0.82, +0.42]**. The lower end is above −1, so it passes (±0.02).
  3. [numeric] (O4) Two models disagree on 4% of prompts. How many prompts to show a margin of 0.5 points
     with 80% power, if there is no true difference? → 7.85 × 0.04/0.005² = **12,560** (±1%).
  4. [find-the-bug] (O3, O5) A report says: "bf16 scored 81.5% in October on 1,000 prompts through our old
     engine. The FP8 model scored 81.1% yesterday on a new set of 1,000 prompts, one request at a time.
     The difference isn't significant. Ship." Name three faults. → Different prompts, so the test can't be
     paired and its interval is wide. Engine and precision changed together. One request at a time isn't
     how it will run. "Not significant" shows no margin. Any three.
  5. [numeric] (O4) You promise that no slice of five loses more than its margin, and each slice's test has
     80% power. If nothing was lost, how often do all five pass? What power does each need for 80%
     overall? → **33%; 95.6%** (±1 point).
  6. [short design] (O1–O5) Plan the move of a support assistant from bf16 to a cheaper precision. Load:
     200 running requests, prompts of 2,000 tokens, answers of 250. Rubric:
     - a step-time table for at least three formats, before any run;
     - calibration prompts from real traffic, if activation scales are fixed in advance;
     - bf16 against itself first;
     - a margin with a reason, the number of prompts it needs, and at least two slices;
     - evaluation at production concurrency;
     - a canary (`sys.mlops`) and a way back.
- Review cards:
  - What int4 weights speed up → reading weights in decode; nothing more once the batch is large enough for
    the multiply to take longer than the reading
  - What FP8 weights and activations add → prompts too, because the arithmetic runs at twice the rate
  - Why an 8-bit cache helps twice → more tokens in the same pool, and fewer bytes read per step if the
    kernel reads 8 bits directly
  - What would happen if you shipped on "no significant difference" from 50 prompts → a real loss of
    several points would pass
  - Non-inferiority rule → the lower end of the paired interval is above minus a margin fixed beforehand
  - Why run the unquantized model against itself → identical runs differ, and that difference is the floor
- Build: `precision_plan.py` computes the step table for any model, load and set of formats, and picks the
  fastest one that fits in memory. `noninferior.py` takes two graded result files over the same prompts
  and returns a verdict: pass, fail or not enough data. Recorded results of a real model in bf16, FP8 and
  int4 ship with the lesson, along with a bf16 run against itself. Checked by `pytest
  tests/test_precision.py`:
  - the table matches the reference within 1%; decoding for one user, both int4 formats beat both FP8
    formats, and for the whole step at 256 both FP8 formats beat both int4 formats;
  - fewer bits for the cache never lower the number of requests that fit (property test);
  - over 2,000 simulated tests whose true loss equals the margin, at most 3.5% pass (a 90% interval fails
    this); with no true loss and the number of prompts from the formula, 76 to 84% pass (an unpaired interval
    fails this);
  - swapping the two files flips the sign of the difference and nothing else (property test);
  - a margin changed after the results file exists is refused;
  - on the recorded results, the slice with the planted loss fails while the total passes.

  With a free hosted notebook, quantize a 0.5B-class model yourself and produce the result files; the
  recorded ones are enough to pass. (~120 min)
- Sources: Kurtic, Marques, Pandit, Kurtz, Alistarh 2024, "'Give Me BF16 or Give Me Death'?
  Accuracy-Performance Trade-Offs in LLM Quantization", arXiv 2411.02355. Frantar et al. 2022, "GPTQ:
  Accurate Post-Training Quantization for Generative Pre-trained Transformers", arXiv 2210.17323. Lin et al.
  2023, "AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration", arXiv 2306.00978.
  Micikevicius et al. 2022, "FP8 Formats for Deep Learning", arXiv 2209.05433. vLLM project 2026, "The State
  of FP8 KV-Cache and Attention Quantization in vLLM", vllm.ai/blog; vLLM documentation, "Supported
  Hardware" and "INT8 W8A8", docs.vllm.ai. Liu et al. 2024, "KIVI: A Tuning-Free Asymmetric 2bit
  Quantization for KV Cache", arXiv 2402.02750. Hooper et al. 2024, "KVQuant: Towards 10 Million Context
  Length LLM Inference with KV Cache Quantization", arXiv 2401.18079. Walker, Nowacki 2011, "Understanding
  Equivalence and Noninferiority Testing", Journal of General Internal Medicine 26(2). Miller 2024, "Adding
  Error Bars to Evals: A Statistical Approach to Language Model Evaluations", arXiv 2411.00640. He 2025,
  "Defeating Nondeterminism in LLM Inference", Thinking Machines Lab. NVIDIA, "H100 Tensor Core GPU"
  datasheet.

### `inf.multi-gpu` — More GPUs: split the model, copy it, or split the work
- Path: elective
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Which engines support disaggregation, and how
  mature it is, change with releases; the memory, communication and group arithmetic do not.
- Promise: Decide from numbers how many GPUs one copy of a model should span, how many copies to run, and
  whether prompts and answers deserve separate GPUs.
- Minutes: read 25 · practice 28
- Prerequisites: `inf.load-testing`, `sys.model-parallel`, `llm.moe`, `sys.serving-fast`
- Objectives:
  - O1: Compute the number of GPUs a model needs, and the cache left over, for a given precision.
  - O2: Compute the communication time of a sharded decode step, and say whether bandwidth or fixed cost
    sets it.
  - O3: Choose between one wide copy and several narrow ones for a given number of users.
  - O4: Explain what serving a mixture-of-experts model needs from its batch and its expert placement.
  - O5: Size prefill and decode pools from traffic, and the transfer between them.
- Hook: Spread an 8B model over 8 GPUs, and by the arithmetic of this lesson one user's tokens come 3.7
  times as fast. The other 4.3 GPUs' worth of money buys waiting: 64 times per token, all 8 GPUs stop to
  exchange a message of 8 KB.
- Socratic sequence:
  1. Q: A 70B model in bf16 has 141.2 GB of weights. An engine can use about 70 GB of each 80 GB card
     once runtime and a margin are taken off. How many GPUs per copy? → Three leave 68.8 GB for cache,
     but the model's 64 heads don't divide by 3, so four. They leave 138.8 GB, 423,600 tokens of cache.
     Wrong: "Two, 160 GB is more than 141" → Follow-up: how much of each card can the engine use? And
     where does the cache go?
  2. Q: On four GPUs each reads a quarter of the weights: 10.4 ms per token for one user. Each of the 80
     layers needs two all-reduces, one after attention and one after the MLP, of one 8,192-number vector: 16
     KB over links of 450 GB/s. Suppose that a trace shows 10 µs per call. What is a call spending its time on,
     and what does communication cost per token? → The bytes take 0.05 µs of each call; the rest is starting and
     waiting. 160 calls make 1.6 ms. Wrong: "About 9 µs per token, the bytes over the bandwidth" → Follow-up:
     that is 0.05 µs per call, and the trace shows 10. Send one byte instead of 16 KB: how long does the call
     take now?
  3. Q: Now the 8B model, one user, 8 GPUs: 64 calls of 10 µs per token. One GPU takes 4.48 ms. How much faster
     are eight? → 0.56 ms of reading plus 0.64 ms of calls: 1.20 ms, 3.7 times as fast. Wrong: "8 times"
     → Follow-up: which of the two parts gets smaller when you add a GPU?
  4. Q: The same 8 GPUs serve 1,024 users with the load of `inf.engine`: 1,250 live tokens each, and 2.5
     prompt tokens to process for every output token. Eight copies of the 8B with 128 users each, or one copy
     across all eight? → Eight copies: 50,100 tokens per second against 39,600. 31% of the wide copy's step is
     communication, which now carries real bytes. Wrong: "One copy: it reads the weights once, not
     eight times" → Follow-up: with 128 users per GPU, how big a part of the step are the weights? What
     does a copy on a single GPU never have to do?
  5. Q: The 70B model on four-GPU groups gets 8 requests per second: prompts of 3,000 tokens, answers of
     300. A prompt takes a group 211 ms. How many groups do the prompts keep busy? And how long does it
     take to move a finished prompt's cache to another group, over four 50 GB/s links? → 8 × 0.211 = 1.69
     groups, so three at 70% load. The cache is 983 MB: 4.9 ms. Decoding needs one group, 27% of its
     cache used. So 3 for prompts, 1 for answers. Wrong: "Moving a gigabyte per request costs too much" →
     Follow-up: put 4.9 ms beside the 211 ms the prompt took. What share is it?
  6. Q: Next month the traffic is 500-token prompts and 1,500-token answers, still 8 per second. What do
     your 3 and 1 do? → Prompts need 0.40 of a group, and the decode group's cache is 80% full. Two
     prompt groups stand idle. Wrong: "Same rate, same split" → Follow-up: what did a prompt cost before,
     and what does it cost now?
- Outline:
  - First, does it fit: weights ÷ usable memory per GPU, then the next number that divides the heads. The
    cache gets what is left.
  - Wider copies read weights and cache in parallel and pool their memory. Eight GPUs as one copy of the
    70B hold 1,278,000 tokens; as two copies of four, 847,200, because the weights are stored twice.
  - Wider copies also talk more. In decode the messages are small, so the fixed cost of a call sets the
    time, and more bandwidth doesn't help. In prefill and at large batches the bytes return
    (`sys.model-parallel`). The 10 µs here is an assumption, not a measurement; time yours.
  - So: one wide copy when users are few, the time per token must be low, or weights fill most of the
    memory. Several narrow copies when users are many. Compute both at your number of users. Copies also
    fail one at a time.
  - Across nodes a call costs more and the links are 9 times slower. Keep a tensor-parallel copy inside
    one node; use pipeline stages if it must cross.
  - Mixture of experts: a token activates few parameters, but a batch touches nearly all. DeepSeek-V3 has
    671B parameters, 37B of them active per token. In 8 bits it needs 10 of our GPUs before any cache, so
    16 in practice, with 449 GB left. One user reads about 37 GB per token; 256 users share reads of 671
    GB, 2.6 GB per token. An MoE server earns its keep only with a large batch.
  - Experts are the exception to the one-node rule. A token goes to few of them, so they can be spread over
    many machines, each GPU holding a handful.
  - The busiest expert sets the step. If one of 8 GPUs gets 30% of the tokens, it works 2.4 times the
    mean, and everyone waits for it. A second copy of that expert halves its share. DeepSeek publishes a
    balancer that does this.
  - Disaggregation (`sys.serving-fast`) gives prompts and answers their own groups. Size each one:
    arrivals × prompt time for the first; running requests, their cache and the step for the second.
    Leave room, about 70% busy, because arrivals are random (`inf.load-testing`).
  - What it buys is control: long prompts no longer stretch other users' tokens, and each side meets its
    own target. vLLM's documentation says that it doesn't raise throughput; DistServe reports more goodput,
    because more requests meet both targets. The price is a ratio that is right for one kind of traffic.
  - Chunked prefill (`sys.serving`) buys part of the same control on one group. Try it first.
- Lab: Worked prediction. Predict first: eight GPUs, the 70B in bf16, and the load of step 4. Two copies on
  four GPUs each, or one copy on eight? Answer for 128 users, and again for 512. → At 128 users one copy
  wins, 5,210 tokens per second against 4,720, with 24.6 ms per token against 27.1. At 512 two copies win,
  7,050 against 6,270. With few users the weights dominate the reads, and eight GPUs share them. With many,
  the all-reduces grow with the batch, and multiplying by the weights takes longer than reading them. All of
  it is computed with the assumed 10 µs.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O5) The 70B in bf16 on four-GPU groups gets 3 requests per second with
     6,000-token prompts. Prefill runs at half of peak. How long does a prompt take, how many groups do
     prompts need at 70% load, and what share of the prompt's time does the move over four 50 GB/s links
     add? (The model does 1.39 × 10¹¹ FLOPs per prompt token and keeps 327,680 bytes of cache.) → 422 ms;
     1.27 groups busy, 1.8 at 70%, so **2**; 1.97 GB in 9.8 ms, **2.3%** (±3%).
  2. [derivation-to-number] (O1, O2) Put the 70B in FP8, 70.6 GB, with an 8-bit cache, 163,840 bytes per
     token, on two GPUs. How much cache fits, and how long do the memory reads of a decode step take at 64
     users with 1,250 tokens each? Compare with bf16 on four. → 69.4 GB, **423,600 tokens**; **12.3 ms**.
     Both are the same as bf16 on four GPUs: half the bytes on half the cards (±2%).
  3. [derivation-to-number] (O4) Eight experts sit on eight GPUs. Two get 28% and 22% of the tokens, and
     the other six share the rest equally. You add two GPUs, with a second copy of each of the two busy
     experts. How much faster is the expert step, and how much more does each GPU deliver? → The busiest
     falls from 0.28 to 0.14: **2.0 times** as fast. With 10 GPUs instead of 8, **1.6 times** per GPU
     (±0.05).
  4. [choice] (O3) An 8B model must serve thousands of users at 40 ms per token on one 8-GPU machine. Which
     layout? → **Eight copies on one GPU each.** Distractors: "One copy across eight GPUs" — it makes 64
     synchronised calls per step that a single-GPU copy never makes; "Two copies across four" — the same
     cost, smaller; "Pipeline stages across eight" — a token still passes every layer, and no user gets it
     sooner.
  5. [numeric] (O2) The 70B with one user goes from four GPUs to eight. Reads take 10.4 ms on four, and 160
     calls take 1.6 ms on either. Speed-up? → (10.4 + 1.6)/(5.2 + 1.6) = **1.76** (±0.03).
  6. [short design] (O1, O3, O5) Your company runs the 70B for a chat product (1,000-token prompts, 400-token
     answers, 40 ms per token) and a nightly summary job (8,000 in, 300 out, no latency target) on sixteen
     GPUs in two nodes. Propose a layout. Rubric:
     - memory per copy for a stated precision;
     - no tensor-parallel copy across the two nodes;
     - one wide or several narrow copies, compared at a stated number of users;
     - a reason for or against separate prompt groups, with group counts;
     - what happens when one GPU fails.
- Review cards:
  - What sets communication time in single-user decode → the fixed cost per all-reduce times the number of
    calls, not bandwidth
  - One wide copy or several narrow ones → wide for few users or large weights, narrow for many users
  - Why does one eight-GPU copy hold more cache than two four-GPU copies → the weights are stored once
  - Prompt groups needed → arrivals per second × prefill time ÷ target load
  - What would happen to a 3-to-1 split if prompts got short and answers long → prompt groups idle while the
    decode group's cache fills
  - Why an MoE server needs a large batch → a batch reads nearly all experts, so the reads must be shared by
    many tokens
- Build: `layout.py`. Given a model, a GPU, links, a precision and a traffic description, it lists every
  layout that fits, with cache, step time, tokens per second and group counts, and picks one. Checked by
  `pytest tests/test_layout.py`:
  - memory, step and communication match the lesson's numbers within 2%;
  - with a fixed cost of zero, one user's speed-up approaches the number of GPUs; with a large one, adding
    GPUs makes it slower;
  - a layout that doesn't fit is never returned (property test over random models and cards);
  - more traffic never needs fewer groups (property test);
  - the chosen layout flips from one copy to two between the two recorded loads;
  - a tensor-parallel copy across nodes is returned only when nothing else fits, and marked.

  A hosted notebook with two GPUs can replace the assumed 10 µs with a measured one: time an all-reduce of 1
  byte and of 1 MB. The recorded timings are enough to pass. (~120 min)
- Sources: Shoeybi et al. 2019, "Megatron-LM: Training Multi-Billion Parameter Language Models Using Model
  Parallelism", arXiv 1909.08053. Pope et al. 2022, "Efficiently Scaling Transformer Inference", arXiv
  2211.05102. Li et al. 2023, "AlpaServe: Statistical Multiplexing with Model Parallelism for Deep Learning
  Serving", OSDI, arXiv 2302.11665. Patel et al. 2023, "Splitwise: Efficient Generative LLM Inference Using
  Phase Splitting", arXiv 2311.18677. Zhong et al. 2024, "DistServe", arXiv 2401.09670. Qin et al. 2024,
  "Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving", arXiv 2407.00079. DeepSeek-AI
  2024, "DeepSeek-V3 Technical Report", arXiv 2412.19437; expert balancer, github.com/deepseek-ai/eplb;
  DeepSeek-AI 2025, "DeepSeek-V3/R1 Inference System Overview", github.com/deepseek-ai/open-infra-index. vLLM
  documentation, "Disaggregated Prefilling", docs.vllm.ai.

### `inf.multi-tenant` — One server, many customers: adapters, turns, routes and walls
- Path: elective
- Volatile: `verified: 2026-12`, `volatile: true` (C14). How engines name adapter slots, which signals a
  gateway can route on, and which providers share caches all change; the memory, fairness and routing
  arithmetic does not.
- Promise: Serve many customers and their fine-tuned adapters from one deployment, so that nobody's flood
  delays the others, caches still get hit, and nothing leaks between them.
- Minutes: read 23 · practice 26
- Prerequisites: `inf.load-testing`, `llm.lora`, `sys.serving-fast`
- Objectives:
  - O1: Compute the memory of adapters and of the slots an engine reserves for them, and explain how one
    batch can mix adapters.
  - O2: Compute the cost of loading an adapter from each tier of storage under skewed popularity.
  - O3: Implement a scheduler that is fair in tokens, and say how first come first served and
    request-based turns fail.
  - O4: Route between replicas by weighing a cache hit against a longer queue.
  - O5: State what tenants can still learn about or do to each other, and what separates them.
- Hook: At 09:00:00 one customer sends 600 requests to a server that finishes 10 per second. A second later
  another customer sends one. First come first served, that one request waits 59 seconds, and every graph of
  the server looks healthy.
- Socratic sequence:
  1. Q: 1,000 customers each fine-tuned the 8B model with LoRA: rank 16 on the query, key, value and output
     projections, 13.6 million parameters each. Merged into copies of the model they take 16 TB. Kept
     apart, 27.3 GB. Two rows of a batch belong to different customers. What can they still compute
     together? → The big product with the shared weights. Each row then adds its own small product,
     B(Ax). Wrong: "Nothing, they are different models" → Follow-up: write Wx + BAx for both rows. Which
     matrix is the same in both?
  2. Q: The engine reserves GPU slots for 64 adapters when it starts, each big enough for rank 64, "to be
     safe". Yours are rank 16. What did that cost? → 6.98 GB reserved, 1.74 used. The empty 5.23 GB would
     have held 39,900 tokens of cache, about 32 more requests. Wrong: "Nothing, empty slots are free" →
     Follow-up: in `sys.serving`, 4,096 tokens were reserved for each 600-token request. Who used the
     rest?
  3. Q: Customer A's 600 requests arrive at once, the server finishes 10 per second, and B's one request
     comes a second later. How long does B wait in arrival order? And if the two take turns? → 590 are
     ahead: 59 s. With turns, at most 0.1 s, and A's last answer arrives at 60.1 s instead of 60. Wrong:
     "B came later, so 59 s is fair" → Follow-up: what would A lose if B went next?
  4. Q: Take turns, one request each. A sends 8,000-token prompts with 100-token answers, B 500 with 200. At
     256 running, the arithmetic of `inf.engine` prices an output token at about 66 µs of the GPU and a
     prompt token at 30, so count an output token as two. Who gets the GPU? → A: 8,200 units per turn
     against 900, 90% of the machine. Count tokens, not requests: serve the customer whose counter is
     lowest. Wrong: "Half each, they take turns" → Follow-up: one turn of A holds the GPU as long as how
     many turns of B?
  5. Q: Four replicas, 400 customers, each with its own 2,000-token system prompt. A replica's cache keeps
     50 of them. What share of requests hits the cache if you spread them at random, and if each customer
     sticks to one replica? → 12.5% (50 of 400) and 50% (50 of the 100 that live there). Wrong: "The same,
     the caches are the same size" → Follow-up: with random spreading, how many replicas keep a copy of the
     same prompt?
  6. Q: A hit saves 61 ms of prefill. One customer sends 30% of all traffic and sticks to its replica, which
     now gets 47.5% of the load, 1.9 times its share. Its queue is 900 ms longer than its neighbour's.
     Where does the next request go? → To the neighbour. A hit is worth 61 ms, so it can justify at most 61
     ms of extra queue. Wrong: "To the cached prompt, that's what the cache is for" → Follow-up: add up the
     time to first token on each of the two replicas. Which is smaller?
- Outline:
  - Adapters: the batch shares the large multiply, and each row adds its own low-rank term (S-LoRA, Punica).
    A rank-16 adapter is 0.17% of the model.
  - vLLM and engines like it reserve slots at the largest rank you allow. Set that rank and the slot count
    from what customers use. Slots and cache come out of the same memory; S-LoRA pages both from one pool.
  - Popularity is skewed. If the k-th most popular adapter is asked for in proportion to 1/k, the 64 most
    used of 1,000 get 63% of requests. The others load on demand: 27.3 MB takes 1.1 ms from host memory at
    25 GB/s and 273 ms from storage at 100 MB/s. Keep all of them in host memory; it's 27 GB.
  - Fair turns count work. Give each customer a counter of weighted tokens, charge input when it's admitted
    and output as it's produced, and admit from the lowest counter. Sheng et al. (2023) prove a bound on how
    far two busy customers can drift apart.
  - A customer who returns after a quiet hour must not collect an hour of credit: raise the counter to the
    lowest active one.
  - This scheme never idles the GPU while someone waits. A fixed limit per customer does. Use a limit for
    contracts and abuse, and fair turns for sharing.
  - Limits count requests, but harm comes from memory. 100 requests of 4,000 tokens hold 97% of the cache
    pool. Cap the cache one customer can hold.
  - Priorities: a paid tier gets a larger weight, not an absolute claim, or the lowest tier never runs.
    Ageing (a waiting request slowly gains priority) does the same job.
  - Routing: estimate time to first token on each replica as queue plus prefill of what isn't cached, and
    take the smallest. Send new prompts to the replica with the most free cache. The same rule covers
    adapters: loaded or not.
  - Walls:
    - a shared prompt cache answers faster when someone else has sent the same prefix, and that is a
      message. Gu et al. (2025) detected caching at 8 of 17 API providers, and sharing between users at 7;
    - put the customer in the cache key (vLLM takes a salt per request for this), and share only prompts you
      wrote yourself;
    - the adapter belongs in the key too: the same text under another adapter has different cache values;
    - a customer who needs a stronger wall gets their own replica, and pays for the idle part.
  - `sec.data-leakage` covers the wider question of what crosses between customers.
- Lab: Worked prediction. Predict first: 1,000 adapters, the k-th most popular asked for in proportion to
  1/k, and 64 slots that hold the most used. What share of requests finds its adapter loaded: 6%, 25% or
  63%? Then double the slots. How much does that add? → 63%. The next 64 add 9 points, because each further
  adapter is asked for less, and they take as much cache from running requests as the first 64 did.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [find-the-bug] (O3)
     ```python
     def next_request(queues, served):              # served: tenant -> weighted tokens so far
         waiting = [t for t in queues if queues[t]]
         tenant = min(waiting, key=lambda t: served[t])
         req = queues[tenant].popleft()
         served[tenant] += req.prompt_tokens + 2 * req.output_tokens
         return req
     ```
     Tenant B was silent for an hour while A's counter reached 10 million. B returns with a long queue.
     What happens to A, and for how long, at 30 µs per unit? Name a second fault. → B is served alone until
     its counter catches up: **about 300 s**. Raise a returning tenant's counter to the lowest active one.
     Second: `output_tokens` isn't known when a request is admitted. Charge the prompt now and each output
     token as it's produced (±5%).
  2. [derivation-to-number] (O1) An engine reserves 128 slots for rank-16 adapters of 27.3 MB. How many
     running requests of 1,250 tokens does that displace, at 131,072 bytes per token? → 3.49 GB, 26,600
     tokens, **21 requests** (±1).
  3. [derivation-to-number] (O4) Replica X holds a request's 1,500-token prefix and its queue is 120 ms.
     Replica Y doesn't, and its queue is 60 ms. Prefill costs 30 µs per token. Where does the request go,
     and what is its estimated wait there? → Y: 60 + 45 = **105 ms**, against 120 (±1).
  4. [numeric] (O2) 63% of requests find their adapter on the GPU. The rest load it. Mean added delay if
     adapters live in storage (273 ms), and if they live in host memory (1.1 ms)? → 0.37 × 273 = **101
     ms**; **0.4 ms** (±3%).
  5. [choice] (O5) Two customers share a prompt cache. No text ever crosses. What can one still learn about
     the other? → **Whether someone recently sent a given prefix, from the time to first token.**
     Distractors: "Nothing, the text never crosses" — the time does; "The text of the other's answers" — the
     time only confirms a prefix that you already sent word for word, and never hands over text you don't
     have; "The other's adapter weights" — cache values aren't weights, and no request returns them.
  6. [short design] (O1–O5) 300 customers share four replicas: 280 on a free tier, 18 paying, 2 hospitals.
     60 have adapters. Design the sharing. Rubric:
     - slot count and rank, with their memory;
     - fair turns in tokens, with weights per tier, and no tier that can starve;
     - a cap on cache held per customer;
     - a routing rule with a cache term and a queue term;
     - cache keys with customer and adapter;
     - a decision on separate replicas for the hospitals, with its cost.
- Review cards:
  - What a batch of different LoRA adapters shares → the multiply by the base weights; each row adds its own
    small product
  - Why turns by request aren't fair → one request can cost nine times another; count weighted tokens
  - What would happen if a returning customer kept an old low counter → everyone else would wait until it
    caught up
  - The most queue a cache hit can justify → the prefill time it saves
  - What belongs in a prompt-cache key → customer, adapter and model version, along with the tokens
  - Why a shared cache leaks without sending text → a faster first token says that someone sent that prefix
- Build: `fair.py` and `router.py`, plus the key function for a shared cache. The step loop, a stub engine
  and three recorded traffic mixes ship with the lesson. Checked by `pytest tests/test_tenants.py`:
  - over random traffic, two customers who both always have work never differ by more than a bound that the
    test computes from the longest prompt and the batch size (property test; turns by request fail it);
  - the GPU never idles while a request waits that fits, and whose customer is under its cache cap (property
    test);
  - on the flood trace, B's wait stays under 1 s and A finishes within 2% of its old time;
  - a customer who returns after a pause gets no more than its share;
  - the router beats random and sticky routing on p99 time to first token in all three mixes;
  - for random pairs of customers, adapters and prompts, two requests share a cache block only when all
    three match, or the block is on the public list (property test);
  - no customer can hold more than its share of the pool.

  Runs on a laptop CPU, offline. With a free hosted notebook, the same key function and scheduler can sit in
  front of a real engine with two small adapters. (~150 min)
- Sources: Hu et al. 2021, "LoRA: Low-Rank Adaptation of Large Language Models", arXiv 2106.09685. Sheng et
  al. 2023, "S-LoRA: Serving Thousands of Concurrent LoRA Adapters", arXiv 2311.03285. Chen et al. 2023,
  "Punica: Multi-Tenant LoRA Serving", arXiv 2310.18547. Sheng et al. 2023, "Fairness in Serving Large
  Language Models", arXiv 2401.00588. Shreedhar, Varghese 1995, "Efficient Fair Queueing Using Deficit Round
  Robin", SIGCOMM. Srivatsa et al. 2024, "Preble: Efficient Distributed Prompt Scheduling for LLM Serving",
  arXiv 2407.00023. Gu et al. 2025, "Auditing Prompt Caching in Language Model APIs", arXiv 2502.07776. vLLM
  documentation, "Automatic Prefix Caching" (cache salts) and "LoRA Adapters", docs.vllm.ai. Kubernetes,
  Gateway API Inference Extension documentation.

### `inf.autoscaling` — GPU utilisation can't see overload: scale on what grows, and start early
- Path: elective
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Autoscaler defaults, notice periods for spot
  machines and node start times change; what each signal measures and the headroom arithmetic do not.
- Promise: Choose a signal that still moves when the server is full, budget a cold start in seconds, and
  keep the spare capacity that covers it.
- Minutes: read 25 · practice 25
- Prerequisites: `inf.load-testing`
- Objectives:
  - O1: Say what GPU utilisation, cache use, queue length and requests in flight each measure, and where
    each stops moving.
  - O2: Compute what a proportional autoscaler asks for, and predict when it stalls or overshoots.
  - O3: Write a cold-start budget by stage and choose which stage to cut.
  - O4: Compute the spare capacity a growth rate and a cold start require.
  - O5: Decide which part of a fleet can run on machines that may be taken back, and drain them.
- Hook: In a simulated fleet of the engine from `inf.engine`, load grows from 24 to 84 requests per second in
  ten minutes. An autoscaler that watches GPU utilisation lets the longest wait reach 254 s. One that counts
  requests in flight keeps it at 4.6 s.
- Socratic sequence:
  1. Q: The simulated engine is full, and its dashboard reads GPU utilisation 93%. With a single request
     running, the same meter reads 66%. What does it measure? → The share of time in which at least one
     kernel ran. One request keeps the GPU busy most of the time, and 256 a little more. Wrong: "The share
     of the GPU's power in use" → Follow-up: one request makes the meter read 66%. Does the GPU then have
     room for half a request more?
  2. Q: The autoscaler's rule is desired = replicas × metric ÷ target, rounded up, with a target of 80%.
     Three replicas sit at 93%, and the load needs seven. What does it ask for? → 3 × 93/80, rounded up: 4.
     It can't ask for more, because a meter that stops at 93% caps each round at 1.16 times. Wrong: "7, it
     sees that the servers are full" → Follow-up: put 93 in the rule. What would you have to put there to
     get 7?
  3. Q: Three requests wait, or three thousand. Which readings can tell the two apart: utilisation, cache
     use, or requests in flight (running plus waiting)? → Only requests in flight. Cache use stops at 100%.
     With 300 in flight on each of the 3 replicas and a target of 80, the rule asks for 12. Wrong: "Cache
     use, it's the scarce resource" → Follow-up: the cache reads 100% with three waiting. What does it read
     with three thousand?
  4. Q: The decision takes 30 s. Then a new node 180 s, the container image 40 s, the weights 80 s (16 GB at
     0.2 GB/s) and warm-up 50 s. Load grows by 0.1 requests per second every second, and one replica serves
     12. How much load arrives before the new replica helps? → 380 s, so 38 requests per second, 3.2
     replicas. You need 4 spare ones running already. Wrong: "3 requests per second, it reacts in 30 s" →
     Follow-up: at second 30 the scaler has asked. When does the first token come out of the new replica?
  5. Q: You can pay for one spare replica. How short must the cold start be, and which stage do you attack
     first? → 12/0.1 = 120 s. The node: 180 s alone is more than that. Wrong: "The weights, they are the
     biggest file" → Follow-up: take the 80 s of weights away completely. How many seconds are left?
  6. Q: A colleague finds a way to pay for all four spares: spot machines, which cost far less and can be taken
     back with two minutes' notice. One gets its notice while an answer still has 3,600 tokens to go, at 36 ms
     each. What should the replica do with that answer, and what else can go wrong with four such spares? →
     130 s are left to write and 120 s to live. Stop admitting, finish the answers that fit, and hand this one
     to another replica with its tokens so far, to be processed as a prompt. And one reclaim can take all four
     spares together, so some of the spare capacity has to be on machines that stay. Wrong: "Two minutes is
     plenty to finish" → Follow-up: 3,600 tokens at 36 ms each. How many seconds is that?
- Outline:
  - Meters that saturate: GPU utilisation (time with a kernel running), cache use, running requests. They
    show that a server is full, and can't show how far over it is.
  - Meters that keep growing: requests waiting, requests in flight. Queue length alone stays at zero until
    you are late, so requests in flight, running plus waiting, is the better default. Set its target below
    the knee: 80 in flight is 10.2 requests per second here, where the knee is 12.5. Google's guide for its
    Kubernetes service also passes over GPU utilisation. It recommends queue size when throughput and cost
    come first, and the number running when latency does.
  - The proportional rule is the one Kubernetes documents: a decision every 15 s, a dead band of 10%, and a
    300 s memory before scaling down. The memory stops the fleet from flapping. By default it also limits
    growth in each 15 s to four replicas or to doubling, whichever is more.
  - A saturated meter fails downward too. When load in the simulation falls from 84 to 6 requests per
    second, the utilisation scaler keeps 6 replicas where one is enough, since the meter reads 66% on a
    nearly idle server.
  - A cold start is a sum. Measure every stage, then cut the largest:
    - node: keep spare nodes running, with cheap work that can be evicted;
    - image: keep it on the node, and don't put weights in it;
    - weights: local disk instead of remote storage. 16 GB takes 80 s at 0.2 GB/s and 5 s at 3 GB/s; a 70B
      model in bf16 takes 11.8 minutes at the slower rate. ServerlessLLM is built on this step;
    - warm-up: keep compiled kernels on disk between starts, and send real requests before you accept
      traffic, or the first customers do it for you.
  - Spare capacity = growth rate × cold start. On the warm path, 30 + 5 + 50 = 85 s, one spare replica does
    the work of four.
  - Growth you can see coming (09:00 on a Monday) needs a schedule, not a signal. A spike faster than the
    cold start can't be scaled for at all: refuse some of it early, with a clear error (`inf.operations`).
  - Ready means that the model has answered a request, not that the port is open.
  - Spot machines cost less and can be taken back. AWS gives a two-minute notice on a best-effort basis.
    Google Cloud gives up to 30 s by default, and two minutes if you ask for it when you create the machine.
    An answer of 400 tokens at 36 ms finishes in 14.4 s. One of 4,000 needs 144 s, longer than any of them.
  - To drain: stop admitting, finish what fits, hand the rest to another replica with the tokens produced so
    far, which it processes as a prompt. Reclaims come in groups, so run enough on-demand to survive losing
    all the spot machines at once.
- Lab: Worked prediction. Predict first: the hook's simulated ramp again, on the scaler that counts requests in
  flight, with the cold start cut from 380 s to 85. What is the longest wait: about 4 s, about 1 s, or none?
  And for how many minutes is the fleet past its latency targets? → None, and 0.5 minutes instead of 7.1.
  With the utilisation signal and the same 85 s nobody queues either, but the fleet is past its targets for
  3.9 minutes. A better signal and a shorter start each help, and the ramp needs both.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O3, O4) Load grows by 90 requests per second in 15 minutes. A replica serves 8,
     and a cold start takes 200 s. How many spare replicas? If you may keep only one, how short must the
     cold start be? → 0.1 per second each second × 200 = 20 requests per second, 2.5 replicas, so **3**.
     For one: 8/0.1 = **80 s**.
  2. [predict-output] (O2) The load is constant at far more than three replicas can serve. What does this
     print, and what does the output have to do with the load?
     ```python
     replicas = 3
     for _ in range(4):
         utilisation = 93                      # what the meter reads on any full server
         replicas = math.ceil(replicas * utilisation / 80)
         print(replicas, end=" ")
     ```
     → `4 5 6 7 `. Nothing: the meter reads the same for any overload, so the fleet grows at the same pace
     whether it needs 5 replicas or 50, and doesn't stop at the right number.
  3. [numeric] (O2) Five replicas have 210 requests in flight each. The target is 80. How many replicas does
     the rule ask for? → 5 × 210/80 = 13.1, so **14**.
  4. [choice] (O1) A chat service has a target for time to first token, and its answers vary from 20 to
     4,000 tokens. Which signal should scale it? → **Requests running plus waiting per replica, with a
     target below the knee.** Distractors: "GPU utilisation" — in the lesson's engine it reads 66% with one
     request and 93% with any overload; "Requests per second" — a request of 4,000 tokens weighs 200 times
     one of 20, so the same rate can be light or crushing; "Queue length" — it is zero until users already
     wait.
  5. [derivation-to-number] (O5) Eight replicas serve 60 requests per second, 12 each at most. Five are spot
     machines, and all five are taken back at once, with 30 s of notice. One of them is 1,000 tokens into an
     answer of 3,000, at 36 ms per token. How many more tokens can it write, and how long is the prompt that
     another replica gets if the original had 500 tokens? What share of the traffic must be refused until
     replacements come? How many on-demand replicas keep 48 per second alive? → 30/0.036 = **833** tokens;
     500 + 1,833 = **2,333** (±1%). 3 × 12 = 36, so **40%** is refused. **4** on-demand replicas.
  6. [short design] (O1–O5) Write the scaling policy for a service with a quiet night, a jump at 09:00 and
     rare spikes that triple the load in a minute. Rubric:
     - a signal that grows past full, and its target relative to a measured knee;
     - a cold-start budget with seconds per stage;
     - spare capacity from growth × cold start;
     - a schedule for 09:00;
     - early refusal for the spikes;
     - a slow scale-down with draining, and a share of on-demand machines.
- Review cards:
  - What GPU utilisation measures → the share of time in which at least one kernel ran
  - Why cache use can't size a fleet → it stops at 100%, whether three or three thousand wait
  - Spare capacity → load growth per second × cold start in seconds
  - What would happen if a load tripled within one minute and the cold start is six → no scaler helps; you
    refuse early or run the capacity already
  - Stages of a cold start → decision, node, image, weights, warm-up
  - What a drained replica does with a long answer → hands over the tokens so far, for another replica to
    process as a prompt
- Build: `autoscaler.py` decides once every 15 s from a replica's metrics. A simulated fleet with cold
  starts, reclaims and the lesson's engine model ships with the lesson, with four recorded days of traffic.
  Checked by `pytest tests/test_autoscaler.py`:
  - on every day, p99 time to first token meets the target outside marked spikes, with at most 25% more
    replica-hours than an oracle that knows the future;
  - no request is lost during a scale-down or a reclaim (property test over random reclaim times);
  - with constant load the fleet settles, and then doesn't change for an hour (property test over loads);
  - two times the load never leads to a smaller fleet (property test);
  - the utilisation scaler fails the ramp day, and your report shows why;
  - during a spike, refused requests get their error within 100 ms.

  Runs on a laptop CPU. The better version measures the weight and warm-up stages of a real engine on your
  machine or a free hosted notebook, and puts your own numbers in the budget. (~150 min)
- Sources: Kubernetes documentation, "Horizontal Pod Autoscaling". Google Cloud documentation, best
  practices for autoscaling LLM inference on GKE. NVIDIA, NVML API reference, `nvmlUtilization_t`. Fu et al.
  2024, "ServerlessLLM: Low-Latency Serverless Inference for Large Language Models", OSDI, arXiv 2401.14351.
  Sun et al. 2024, "Llumnix: Dynamic Scheduling for Large Language Model Serving", OSDI, arXiv 2406.03243.
  Mao et al. 2024, "SkyServe: Serving AI Models across Regions and Clouds with Spot Instances", arXiv
  2411.01438. AWS documentation, "Spot Instance interruption notices". Google Cloud documentation, "Spot
  VMs".

### `inf.operations` — Name the fault from the metrics, and know when to buy instead
- Path: elective
- Volatile: `verified: 2026-12`, `volatile: true` (C14). API and GPU prices, and an engine's preemption
  defaults, change; the diagnosis, the queue arithmetic and the break-even method do not. Prices here are
  examples dated December 2026.
- Promise: Find the cause of a slow or collapsing server from its metrics, upgrade an engine without
  shipping a regression, and compute the traffic at which running your own costs less than an API.
- Minutes: read 25 · practice 27
- Prerequisites: `inf.autoscaling`, `eng.cost-latency`, `eng.production`
- Objectives:
  - O1: Diagnose cache exhaustion and preemption storms from metrics, and choose a cap that prevents them.
  - O2: Compute how long a long prompt stalls everyone else, and what chunking changes.
  - O3: Explain why an overloaded server can stay down after the load is gone, and design the rules that let
    it recover.
  - O4: Test an engine upgrade as a possible regression in speed and in quality.
  - O5: Compute the break-even between self-hosting and an API, with idle capacity and people included.
- Hook: A simulated server can finish 12 requests per second and gets 10. For one minute it gets 24. Eighteen
  minutes after the spike has ended the server is still at full throughput, and not one user has had an answer
  in time.
- Socratic sequence:
  1. Q: The simulated engine moves to a reasoning model: short prompts, answers of 200 to 3,800 tokens. The
     cache pool is full, 232 requests run with 1,770 tokens each, and the engine has preempted 12,299 times.
     Every running request needs one more token of cache in the next step. Where does it come from? → From
     another request. The engine drops the newest one's cache and later processes its prompt and its tokens
     so far again. 74% of all prompt work is now repeated work. Wrong: "The next step waits until there is
     room" → Follow-up: every running request needs one more slot, and none is free. Which of them can
     finish first without it?
  2. Q: The cap on running requests is 1,024. A teammate wants more, because the queue is long. At which cap
     would it go faster? → Lower. At 200 there are no preemptions, and throughput is 7,300 tokens per second
     against 6,390, 14% more. p99 time per token falls from 64 to 28 ms. Wrong: "At 2,048, the GPU needs more
     work" → Follow-up: the pool holds 232 requests of this size. Where does number 233 keep its cache?
  3. Q: Another day: memory is fine, but every few minutes all users freeze for a second or two. One
     customer sends 32,000-token prompts. For the 8B model that is 4.8 × 10¹⁴ FLOPs in the layers and 2.7 ×
     10¹⁴ in attention scores. How long does one take in a single step, at half of 989 TFLOP/s, and what
     changes if the engine takes 1,024 tokens at a time? → 1.5 s, during which nobody gets a token. In
     pieces: 32 steps, each about 47 ms longer. Wrong: "A prompt is one step, like any other" → Follow-up: a
     step with 32,000 prompt tokens has 7.5 × 10¹⁴ FLOPs to do. Work out its length. What do the other
     requests do meanwhile?
  4. Q: A server finishes 12 requests per second and gets 10. For 60 s it gets 24. Clients give up after 10 s
     and try twice more. The spike ends. When are answers useful again? → Never, in a 20-minute simulation.
     The queue is so old that each request's client has gone by the time it is served, and the retries keep
     the load above 12. Wrong: "After six minutes: 720 waiting, 2 per second to spare" → Follow-up: the
     request now at the front has waited 40 s. Who receives its answer, and what did that client do 30 s
     ago?
  5. Q: Which one rule fixes it, without another GPU? → Before starting a request, check whether its client
     is still waiting, and drop it if not. In the simulation useful answers stay at 12 per second through the
     spike and return to 10. Wrong: "Longer timeouts" → Follow-up: with a timeout of 60 s, how long is the
     queue that all of them wait in?
  6. Q: The server is healthy. The model costs $0.15 per million input tokens and $0.60 per million output
     tokens at an API. You get 2 million requests a day, 1,000 in and 400 out, so a million output tokens
     cost $0.98 with their prompts. A GPU at $2.50 an hour serves 12 requests per second, and always full it
     would make a million output tokens for $0.145. Is hosting it yourself 7 times cheaper? → The API costs
     $23,400 a month. Peak load is 3 times the mean, 69.4 per second, so six replicas and a spare: $12,600.
     Half an engineer: $7,500. Together $20,100, 14% less, not 7 times. Wrong: "Yes, $0.145 against $0.98
     per million" → Follow-up: seven replicas could serve 84 per second. The mean is 23.1. Who pays for the
     rest?
- Outline:
  - Read the metrics in this order: waiting, running, cache use, preemptions, prompt tokens per step, longest
    gap. Each pattern has one likely cause:

    | What you see | Likely cause | First move |
    | --- | --- | --- |
    | Preemptions climb, cache at 100%, output falls | Running requests outgrow the pool | Lower the cap until preemptions are rare |
    | All users freeze together, cache fine | A long prompt in one step | Smaller token budget, or a separate lane for long prompts |
    | Full throughput, no answer in time | Work on requests whose clients have gone | Drop expired requests, limit retries |
    | Slower after a release, same traffic | Engine, driver or model change | Replay the recorded trace on both versions |
    | One replica worse than its twins | Routing or hardware | Take it out of rotation, keep it for study |

  - Set the cap from the size requests reach, not the size they arrive with: 85% of the pool ÷ mean live
    tokens. A few preemptions are normal and cheap. Track repeated prompt work as a share of all prompt work.
  - Some engines can copy a preempted request's cache to host memory instead of dropping it. A storm gets
    cheaper, but the pool is no larger, so fix the cap first.
  - Long prompts cost more than their length: at 32,000 tokens the attention term is 36% of the work.
    Chunking spreads the stall over every user as slower tokens. Beyond some length, give them their own
    replicas (`inf.multi-gpu`).
  - A server that stays down after the trigger is gone is called metastable (Bronson et al. 2021). What holds
    it down is work nobody wants. The rules: a deadline travels with every request; expired work is dropped
    before it starts; the queue has a maximum length in seconds; retries have a budget; a refusal is fast.
    `eng.cost-latency` taught the client's half of this. An engine can cancel a request when its client
    disconnects, but only if every proxy and queue in front passes the disconnect on. Test that yours do.
  - An engine upgrade is a model change until shown otherwise. Replay the same trace on both versions. Compare
    p99s and goodput at the production rate, and grade the outputs with the paired test of
    `inf.quantized-serving`, at production concurrency.
  - Why at concurrency: in 2025 Anthropic traced degraded answers to three infrastructure bugs. One was a
    compiler bug in an approximate top-k operation that gave wrong results only for certain batch sizes. The
    company's own evaluations had not shown the problem users reported.
  - `eng.cost-latency` compared an API with one GPU at a given utilisation. For a whole service the
    break-even needs five numbers: requests per day, tokens in and out, peak over mean, requests per replica
    at the knee, and people. With the example's prices the API wins at 1 million requests a day
    ($11,700 against $14,700), and your own servers from about 1.6 million.
  - Reasons to host that aren't price: data that may not leave, a model nobody sells, latency you must
    control. State them as reasons, with their cost, and don't hide them in the arithmetic.
  - A runbook entry has five lines: symptom, the metric that confirms it, the first safe action, how you know
    it worked, and when to wake someone.
- Lab: Worked prediction. Predict first: the simulated reasoning traffic of question 1, with the cap at 200,
  220 or 1,024. Rank the three by throughput, and say which has preemptions. → 220 wins: 7,450 tokens per
  second, with 505 preemptions and 10% repeated prompt work. 200 has none and makes 7,300. 1,024 has 12,299
  and makes 6,390. A few preemptions cost less than an empty corner of the pool. A storm costs more than
  either.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O5) An API charges $0.10 per million input tokens and $0.40 per million output.
     You get 3 million requests a day, 2,000 in and 300 out, with a peak of 3 times the mean. A replica at
     $1,800 a month serves 10 per second. You keep one spare, and people cost $7,500 a month. Which is
     cheaper, by how much? → API: 90 million requests × $0.00032 = $28,800. Peak 104.2 per second: 11
     replicas and a spare, $21,600 + $7,500 = **$29,100**. The API, by $300: a tie, and then the option with
     less work wins (±1%).
  2. [numeric] (O1) Running requests reach 2,400 live tokens on average, and the pool holds 411,500. Which cap
     keeps the pool at 85%? → 0.85 × 411,500/2,400 = **145** (±2).
  3. [find-the-bug] (O3)
     ```python
     while True:
         req = queue.get()
         answer = engine.generate(req.prompt)
         if time.monotonic() - req.arrived < req.timeout:
             req.reply(answer)
     ```
     The deadline is checked. Why does the server still collapse under overload, and what is the fix? → It is
     checked after the work. Every expired request costs as much as a useful one, so an old queue stays old.
     Check before `generate`, with the expected run time included, and bound the queue.
  4. [derivation-to-number] (O2) A 16,000-token prompt on the 8B engine costs 2.40 × 10¹⁴ FLOPs in its layers
     and 0.67 × 10¹⁴ in attention scores, at half of 989 TFLOP/s. How long is the stall in one step, and how
     much longer is each step if it is cut into 1,024-token pieces? → **0.62 s**; 16 pieces, **39 ms** each
     (±3%).
  5. [ordering] (O4) Put an engine upgrade in order: canary with 5% of traffic; replay the recorded trace on
     both versions at production concurrency; run the old version against itself and check that the noise is
     smaller than the margins; write down the margins; compare goodput and paired quality of the two replays;
     full rollout with the old version kept warm. → Margins; old against itself; replay on both; compare;
     canary; rollout. The margins come first, or they get chosen to fit the results. The old version against
     itself comes before the replay, because a margin inside the noise can't be tested.
  6. [choice] (O1, O3) Throughput is at its maximum, cache use is 70%, there are no preemptions, and nearly
     every client reports a timeout. What is happening? → **The server works on requests whose clients have
     given up.** Distractors: "A preemption storm" — there are none, and cache is free; "The GPU is too slow"
     — throughput is at its usual maximum; "A long prompt blocks the batch" — that is a freeze for some
     seconds, and throughput would dip.
- Review cards:
  - Signs of a preemption storm → preemptions climb, cache at 100%, output falls while prompt work rises
  - Why does raising the cap make a storm worse → more requests share the same pool, so more caches are dropped
    and rebuilt
  - What would happen if expired requests were still served after a spike → every answer comes too late, retries
    keep the queue full, and the server stays down
  - Where to test an engine upgrade → at production concurrency, on a recorded trace, old and new on the same
    prompts
  - Costs that a price per GPU-hour leaves out → idle capacity for peaks, spares and people
- Build: `diagnose.py` reads a window of engine metrics and names the cause, with its evidence.
  `breakeven.py` compares self-hosting with an API over a range of volumes. And `runbook.md` holds five
  entries, one per fault. A simulated server ships with the lesson, and can be given any of five faults.
  Checked by `pytest tests/test_operations.py`:
  - each of the five faults is named in at least 18 of 20 seeded runs, and a healthy server is never accused;
  - with your admission rule, useful answers are back at their earlier rate within 2 minutes of the end of any
    spike of up to a minute (property test over random spikes; a deadline checked after the work fails it);
  - no request is started after its deadline (property test);
  - break-even matches the reference, and rises when people, spares or the peak grow (property test);
  - every action named in the runbook exists in the simulator, and applying it ends its fault.

  Runs on a laptop CPU, offline. The better version provokes one of the faults on the engine of `inf.engine`,
  and shows it in the engine's own metrics. (~180 min)
- Sources: Kwon et al. 2023, arXiv 2309.06180. Agrawal et al. 2024, arXiv 2403.02310. Bronson et al. 2021,
  "Metastable Failures in Distributed Systems", HotOS. Huang et al. 2022, "Metastable Failures in the Wild",
  OSDI. Beyer, Jones, Petoff, Murphy (eds.) 2016, *Site Reliability Engineering*, O'Reilly, chapters 21
  "Handling Overload" and 22 "Addressing Cascading Failures". Anthropic 2025, "A postmortem of three recent
  issues", anthropic.com. He 2025, "Defeating Nondeterminism in LLM Inference", Thinking Machines Lab. vLLM
  documentation, "Optimization and Tuning", docs.vllm.ai.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `inf` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. The exam exists on a path that holds at least 3 `inf` lessons. On any other path, `inf.engine` and `inf.load-testing` are examined in the `sys` exam (decision S3). Prerequisite tracks: `sys`, `llm`, `evals`, `eng`.
  - Inference engineer route: 7 lessons; 7 items from prerequisite tracks, 17 from `inf`.
  - A path with 3 to 6 `inf` lessons: 7 items from prerequisite tracks, 17 from the `inf` lessons on it.
- Objectives covered:
  - `inf.engine` O1–O5; `inf.load-testing` O1–O5; `inf.quantized-serving` O1–O5; `inf.multi-gpu` O1–O5;
    `inf.multi-tenant` O1–O5; `inf.autoscaling` O1–O5; `inf.operations` O1–O5. Open design work is tested in
    practice and in the track capstone, and the exam holds only items a machine can grade (I10);
  - from earlier tracks: `sys.serving` (cache per token, step time), `sys.profiling` (idle gaps in a trace),
    `sys.model-parallel` (bytes of an all-reduce), `sys.serving-fast` (prefix savings), `llm.quantization`
    (bits per weight with scales), `llm.lora` (adapter size), `evals.statistics` (paired interval, power),
    `eng.cost-latency` (price per request, retries).
- Sample items:
  1. [derivation-to-number] An engine may use 0.90 of 80 GB. Weights take 8.03 GB and runtime 2.0 GB; the
     cache costs 131,072 bytes per token. Requests hold 2,250 live tokens, with 2,000-token prompts and
     500-token answers. The cap is 512, the token budget 2,048, and a queue is waiting. How many run, and what
     limits them? → 472,800/2,250 = 210, limited by the cache pool. The budget needs 210 × (1 + 4) = 1,050
     tokens per step, under 2,048 (±1%).
  2. [derivation-to-number] A load test sends 5 requests per second for 10 minutes. Between which percentiles
     does the 95% interval of its measured p99 run, if requests are independent? → 3,000 requests; ±1.96 ×
     √(0.0099/3000) = ±0.36 points, so p98.6 to p99.4 (±0.05).
  3. [derivation-to-number] An autoscaler targets a cache use of 80% and rounds up. Load jumps from 40 to 120
     requests per second on 4 replicas that serve 12 each, and all four read 100%. How many replicas are needed?
     What does the first decision ask for? If new replicas started at once and also filled up, how many
     decisions pass before it asks for enough? → 120/12 = **10**; 4 × 100/80 = **5**; then 7, 9 and 12, so
     **4** decisions, each with a cold start behind it. Cache use stops at 100%, so a round grows the fleet by
     a quarter however large the overload is.

## Track capstone
**`inf` track capstone: serve an open model to a fixed latency and a fixed price, and keep it up while the
course breaks it.** About 20 h. GPU budget: 10 hours on one H100-class GPU, about $25 at the example price of
$2.50 an hour (December 2026). A reduced variant fits a free hosted notebook.

Brief: you get an open 8B instruct model, a recorded trace of 30 minutes of traffic (arrival times, prompt and
answer lengths, prompts from public text), 2,000 graded prompts, and three targets: p99 time to first token at
most 1 s, p99 time per output token at most 40 ms, and at most $0.10 per million output tokens at $2.50 an hour.
The trace can be replayed faster or slower. The price counts at the highest rate that keeps both latency
targets, and with answers of 400 tokens $0.10 needs 17.4 requests per second. In the lessons' simulated engine
bf16 keeps both latency targets up to 12.5 (in each of three 10-minute runs), which is $0.139 per million; int4
weights reach 13.5 and $0.129; FP8 19.5 and $0.089. So in the model the price can't be met without changing the
precision, and then you owe a proof of quality. A real engine will move these numbers, and the course pins its
thresholds from a reference run with engine version, hardware, seed and date (decision C13). Any engine is
allowed.

Where the GPU hours go, if nothing fails: set-up and a first log, 45 min; bf16 with its step time and two
graded runs, 45; a sweep of five rates at 11 min each, 55; five runs at the chosen rate, 55; the 30-minute
trace and the spike, 45; the injected fault and five runbook entries, 75. That is 5.3 hours. The other 4.7
are for reruns and for a configuration that misses. Debug every script against a 0.5B model on your CPU or a
free notebook before you rent.

Deliverables:
1. Prediction: a dated file, committed before the first measurement, with cache pool, step time, binding limit,
   knee and price for at least four configurations. It names the one you will run, and why.
2. Service: one command starts the engine with your configuration, and one replays the trace open-loop.
3. Load test: the sweep around the knee, on a schedule that never waits for answers, with warm-up discarded.
   Then five runs of 11 minutes at the chosen rate with different arrival times. The interval on every p99 you
   claim comes from the spread of those runs.
4. The account: predicted against measured step time, split into named parts, with the unexplained part stated.
5. Quality: the paired non-inferiority test against bf16 at production concurrency, with a margin written down
   in advance, bf16 against itself as the floor, and at least two slices.
6. Spike: the trace's load doubles for 60 s. Useful answers return to their earlier rate within 2 minutes of
   the end, and refused requests get their error within 100 ms.
7. Injected fault: the grader replays the trace against your running service and injects one fault from a list
   of five (a flood from one customer, a run of very long prompts, answers that grow tenfold, the engine
   killed, a slow disk at start). It doesn't say which. Hand in the diagnosis from your metrics and the time
   to recovery.
8. Runbook: at most 3 pages, one entry per fault, each tested by applying it.
9. Report, at most 4 pages: the targets and whether you met them; the largest error in your prediction and its
   cause; the volume at which an API would be cheaper; what you'd buy with ten times the budget.

Free-notebook variant: a 0.5B-class instruct model under a permissive licence, on whatever GPU the notebook
gives you, with the trace slowed to fit. The latency targets stay. The price target becomes a share of your own
unquantized baseline, pinned by the course's reference run on the same class of notebook. If the GPU is a T4,
the baseline is fp16 and the candidates are INT8 and int4, because a T4 multiplies neither bf16 nor FP8. The
faults and the rubric are the same.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Prediction | Written after measuring, or absent | Committed first, but a bound only | Pool, step, limit and knee for four configurations, committed first; the binding limit is right | Knee predicted within 10%, or the miss traced to one measured cause |
| Load test | Closed loop, or latency from send time | Open loop, but short, or an interval taken from one run | Schedule independent of answers, warm-up discarded, intervals from five repeated runs | Also shows a shorter or closed-loop test that would have passed a failing configuration |
| Targets | None met, or not reported | Latency met and price missed, or the reverse | All three met, the price at a rate that repeated runs support | Met with 15% to spare on price, with the reason |
| Quality | Not tested | Tested unpaired, or margin chosen afterwards | Margin fixed first; paired interval above it at production concurrency; slices and noise floor reported | Also a power calculation, and a slice added because of an error analysis |
| Spike and fault | Service stays down | Recovers after a manual restart | Recovers by its own rules within the limits; the fault is named correctly from metrics | Fault contained before a latency target is missed |
| Runbook | Missing | Lists symptoms, or actions nobody tried | Symptom, confirming metric, action, check and escalation for each fault, all tested | A stranger clears a fault with it in under 10 minutes, shown by a log |
| Report | Missing | Numbers without intervals or conditions | Every number has its command; errors in the prediction explained; break-even computed | A reader could choose the next hardware from it |

What it proves to an employer: you can take an open model, say what it will cost and how fast it will be before
you rent anything, and then deliver that, with evidence that quality held and a service that recovers without
you. The repository holds the prediction and the measurement side by side, with dates.
