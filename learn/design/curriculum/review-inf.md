# Review: inference engineering (`inf`)

Scope: `inf.md`, all 7 lessons, the boss exam and the track capstone, and `_check/inf-numbers.py`.
Closed-form answers were recomputed from the question text alone, before reading the stated answer. The
simulated numbers were re-run over up to 120 seeds. The `knee` claim was run on the lab's own simulator,
`labs/checks/batching-sim.mjs`. Sources and engine claims were checked by web search.

## Verdict

The structure, the Socratic order and most of the arithmetic are good. Ten stated answers were wrong. Four
faults behind them mattered most:

1. The step model gave int4 weights a speed-up at a full batch that the GPU can't deliver.
2. The advice on p99 intervals fails in the lesson's own simulator: the "95%" interval held the true value
   in 6 of 40 runs.
3. One queue answer forgot that the server had recovered.
4. The lessons quoted a simulator's log without saying so. The first title called it "a real engine".

All are fixed. Nothing was cut. What the lead must decide is at the end.

## Wrong answers fixed

| Where | Before | After | Why |
| --- | --- | --- | --- |
| `inf.load-testing`, step 2 | the last arrival waits 36 s | **18 s** | The slowdown lasts 60 s. The 180 waiting are then served at 10 per second, not 5 |
| `inf.quantized-serving`, hook, step 1, table, lab: int4 weights at 256 requests | 33.1 ms, 1.10 times | **35.8 ms, 1.02 times** | Multiplying 256 tokens by the weights takes 3.9 ms in bf16, however few bytes they have |
| Same, int4 weights with an 8-bit cache | 26.8 ms, 1.36 times | **29.6 ms, 1.23 times** | Same cause |
| `inf.multi-gpu`, step 4: one 8B copy on 8 GPUs, 1,024 users | 41,800 tokens/s | **39,600** | Same cause: 1,024 tokens per weight read |
| `inf.multi-gpu`, lab: one 70B copy, 512 users | 6,570 tokens/s | **6,270** | Same cause |
| Capstone: int4 weights | 15 requests/s, $0.116 | **13.5, $0.129** | Same cause, and the old value came from one seed |
| Capstone: FP8 | 20.5 requests/s, $0.085 | **19.5, $0.089** | One seed. At 20 and 20.5 one of three runs misses the target |
| `inf.load-testing`, lab: 24 per second for 15 minutes | p99 86 s | **198 s** | The old value came from a port with other random numbers, not from the lab's simulator |
| `inf.load-testing`, practice 1: replicas by throughput | 70/16 = 4.4 | **70/14.6 = 4.8** | The engine finishes 14.6 per second, not the 16 that arrive. Still 5 replicas |
| `inf.engine`, review card: double the cap while the cache pool binds | "the engine starts to preempt" | **nothing changes** | The cap wasn't binding. The lesson says so itself |

## Questions that didn't give enough to reach their answer
- `inf.engine`, practice 1: the text gave 16.06 GB of weights, the answer used 15.0. A learner using 16.06
  got 2.94 TB/s against a tolerance of ±3% around 2.6. The question now gives 15.0 GB read per step and 15.0
  GFLOP per token. Steps 3 and 4 give them too.
- `inf.engine`, step 2 asked what stops the next request without giving the configuration. It now does.
- `inf.load-testing`, step 4 and practice 4: ρ/(1 − ρ) holds for exponential service times. With equal ones
  the wait is half. The questions now state the assumption, and the outline says what changes without it.
- `inf.quantized-serving` practice 1, `inf.multi-gpu` step 4 and `inf.operations` step 3 now state their load
  or FLOPs. In the last, the layers alone give 0.97 s; the answer of 1.5 s needs the attention term.
- Boss exam, sample 1: 2,000-token prompts and 500-token answers hold 2,250 live tokens, not 2,500. The answer
  goes from 189 to 210.

## Items with more than one defensible answer
- `inf.operations`, practice 5 (ordering): measuring the noise before setting the margins is defensible. The
  step now reads "run the old version against itself and check that the noise is smaller than the margins".
- `inf.multi-tenant`, practice 5: the reason against "the other's answers" was that a cached prefix holds no
  answer. False: vLLM caches full blocks of generated tokens too. The reason is now that timing only confirms
  text you already sent.
- `inf.multi-tenant`, practice 1: the snippet also crashed on an empty queue, a third bug. Fixed in the code.
- Boss exam, sample 3 asked "what is wrong with the signal?", which no machine can grade (I10). It is now
  three numbers: 10 needed, 5 asked for first, 4 decisions.

## Technical corrections

**Percentiles under load.** Requests that share a queue are slow together. At 12.5 per second the 95% rank
interval of a 15-minute run held the long-run p99 time per token in 6 of 40 runs, and p99 time to first token
in 20 of 40. Resampling blocks of a run is better and still short: 28 to 33 of 40. The spread between repeated
runs works. Groups of three held it in 11 of 13 at 12.5, and at 12 per second in 36 of 40 (time per token) and
39 of 40 (first token). The lesson now teaches repeated runs with a t interval, tests them in practice 2 and
the Build, and widens O3. The capstone asks for five runs. The hook also says that its 6.8 s is anything from
3.7 to 18.8 s over 20 seeds.

**Quantization.**
- Above 76 running requests, multiplying by int4 weights takes longer than reading them, and fewer bits stop
  helping. The naive 33.1 ms is now the anticipated wrong answer of step 1. This agrees with `sys.serving-fast`,
  practice 6.
- An 8-bit cache always buys room. It buys time only if the attention kernel reads 8 bits directly. vLLM's April
  2026 report gives 54% of the bf16 time per cached token at best, a gain only above about 7,000 tokens for an
  8B model on an H100, and an early loss of accuracy at long contexts.
- INT8 activation scales can be computed per token at run time. The lesson said they are fixed in advance.
- Formats depend on the chip. A T4 multiplies neither FP8 nor bf16, which also broke the capstone's
  free-notebook variant as written.
- A margin of 1 point "fails" was wrong for the lesson's own three verdicts. The data can't tell.

**Engines.**
- vLLM, SGLang and TensorRT-LLM can prepare the next batch while the GPU works, and vLLM does so by default since
  v0.14.0. The lesson's 3 ms host gap is our choice, and the text now says that a gap like it is a reason to
  check this setting.
- The memory share means three things, not two: SGLang's covers weights and cache.
- An H100 sold as 80 GB reports 85.5 × 10⁹ bytes, so a real pool is about 9% larger than ours. The `inf.engine`
  build checked the pool to 3%, and would have failed a correct answer on a real card.
- The other named causes (sampling on the host, "a shared pool" for adapters) are corrected in place.

**Fleets.** Google Cloud's notice is up to 30 s by default and two minutes on request. Kubernetes also limits
growth to four pods or a doubling every 15 s. Google's guide is now quoted for its choice of signal.

**Layouts.** Experts are the exception to "keep a copy inside one node". DistServe's goodput now stands beside
vLLM's "doesn't raise throughput".

**Correct as written:** newest-first preemption with recompute, chunked prefill, the fixed cost of small
all-reduces, disaggregation sizing, batching rows with different adapters, token-fair turns, prefix-aware
routing, the cold-start stages, coordinated omission, and the metastable collapse. The collapse also holds
with random arrivals and service times (three seeds).

## Simulated numbers presented as simulated
Every lesson with simulated numbers now says so in its hook or first step, beside its tables, and in its lab:
`inf.engine`, `inf.load-testing`, `inf.autoscaling`, `inf.operations` and the capstone. `inf.quantized-serving`
and `inf.multi-gpu` say that their tables are computed, and that 10 µs per call is assumed. Three titles changed:
- `inf.engine`: "A real engine reaches 39% of your bound…" → "An engine falls short of your bound…"
- `inf.autoscaling`: "GPU utilisation says 93% at any overload…" → "GPU utilisation can't see overload…"
- `inf.operations`: "Debug it while it burns…" → "Name the fault from the metrics…", which is plainer.

## Strengthened
- `inf.autoscaling` has a sixth step on spot capacity. O5 was never reached by a question. The step follows from
  step 5: spot machines are how you'd pay for four spares. Practice 5 now also tests draining.
- `inf.multi-gpu` step 2 gave the fixed cost of a call in the question. The learner now finds it from a trace.
- `inf.load-testing`: send production's prompts, or the prefix cache lies; a limit on requests in flight inside
  the tool closes the loop.
- `inf.operations`: moving a preempted cache to host memory (9 ms back against 54 ms of prefill); cancelling on
  disconnect; and how its break-even extends the one in `eng.cost-latency`.
- Builds: tests that a wrong implementation would pass now fail it. The fairness bound is computed by the test,
  not stated by the learner. The non-inferiority test checks power as well as error rate (simulated: 80 to 81%
  pass with no loss, 2.5 to 3.1% at the margin; an unpaired interval passes under 2%).
- Build times: `inf.operations` 120 → 180 min (two programs, a runbook and an admission rule), `inf.autoscaling`
  120 → 150.
- Capstone GPU budget: 6 hours, $15 → **10 hours, $25**. The deliverables take 5.3 hours if nothing fails; the
  text shows the sum. The brief now says at which rate the price counts.

Overlap with `sys.serving` and `sys.serving-fast` is small and named in the text. No lesson was merged or moved.

## The numbers script
`_check/inf-numbers.py` now reads `inf.md`. 294 numbers are tied to the words that state them, plus every row of
the load sweep, and an edit to either side fails. This was tested by changing two numbers in a copy. The script
runs the lab's own simulator through `node` for the `knee` numbers, and takes about 75 seconds.

## Hours
Core 21.4 → 23.1, spine 6.7 → 6.8.

## The `knee` challenge in `labs.md` §5.13
The author was right. 24.5 holds only on the 60-second trace.

| Rate | p99 first token, 60 s | 15 minutes |
| --- | --- | --- |
| 23 | 0.06 s | 0.06 s |
| 23.5 | 0.06 s | 172 s |
| 24 | 0.07 s | 198 s |
| 24.5 | 0.07 s | 223 s |
| 25 | 3.24 s | not run |

Other seeds move the 60-second answer between 23 and 26, and the 15-minute one between 22.5 and 23. The pass rule
has its own fault: "within 0.5" accepts 25, which misses the goal. Replace the row with:

```
| `knee` | "Continuous batching, 16-token pages. On this lab's 60-second trace, find the highest arrival rate at which p99 time to first token stays under 1 s." | 24 or 24.5 requests per second | Computed by a sweep at the slider's step: 24.5 on the shipped 60-second trace (0.07 s; 25 gives 3.2 s). This is a property of a short trace, not the server's capacity: over 15 minutes 23 holds (0.06 s) and 23.5 doesn't (172 s). `inf.load-testing` uses the difference. |
```

`labs.md` was not edited.

## Sources
Every source was searched except GPTQ, AWQ, LoRA, FP8 Formats, PagedAttention and the DeepSeek-V3 report. The
Phase 4–5 review confirmed AWQ, FP8, PagedAttention and DeepSeek-V3; GPTQ and LoRA it took as standard, and so
did I. No source was invented or misattributed, and none was removed.
- Corrected: Shreedhar and Varghese 1995 is "Efficient Fair *Queueing*…".
- Added: vLLM project 2026 on FP8 caches; vLLM v0.14.0 release notes; vLLM "Supported Hardware" and "INT8 W8A8";
  SGLang "Hyperparameter Tuning"; TensorRT-LLM "Overlap Scheduler"; DeepSeek-AI 2025, inference system overview.

## Not verified
No cited page could be opened from this session; each check rests on search extracts. Weakest support:
- DeepSeek's 4 and 18 nodes: from secondary write-ups. The expert counts agree with them (288/32 = 9, 288/144 = 2).
- vLLM's 7,000 tokens and the accuracy loss: extracts of its own blog post.
- Kubernetes' limit on growth: vendor documentation and KEP-853, not kubernetes.io.
- Anthropic's statement on its evaluations: quoted through a third party.
- The bound in Sheng et al.: the factor of 2 is confirmed, the formula isn't, so the lesson doesn't state it.
- Whether a real engine meets the capstone's price. The reference run (C13) has to show that.

## For the lead
1. Apply the `knee` row above.
2. Accept 10 GPU hours and $25 for the capstone. It is inside C10's limits, which name Phases 6 and 8 only.
3. Regenerate what copies this file. The hours changed in the README's source data, and
   `ui/final/_src/curriculum.json` and `ui/final/map.html` still carry the three old titles, one of which calls
   the simulator "a real engine".
4. Record the artefacts the track promises: three engine runs, graded results in three precisions, all-reduce
   timings, and the capstone reference run. None exists yet.
