# Training LLMs (`llm`)
Phase: 4 · Lessons: 13 · Core hours: 32.4 · Spine hours: 27.5

Hours count reading + practice + build for each lesson. Reading and practice: 9.9 h for all lessons,
8.0 h on the spine. Builds: 22.5 h for all, 19.5 h on the spine.

Spine: 10 lessons, the anchors. Elite adds `llm.data` and `llm.test-time-compute`. Elective:
`llm.distillation`.

Listed separately: the boss exam (24 items, about 40 min) and the Phase 4 capstone (about 20 h).

## Why this track exists
Base model, SFT, preference tuning, RL on verifiable rewards, quantization, serving: every model
property an engineer runs into was produced by one of these stages. Sycophancy, verbosity, the need
for a chat template, long reasoning traces and the price per token all trace back to a stage. Without
this track, model behaviour is weather. With it, the learner can say which stage caused a behaviour,
what a run will cost before launching it, and which post-training method fits a reward source.

## What it leaves out, and why
- **Distributed training mechanics.** Data, tensor, pipeline and expert parallelism live in
  `sys.distributed` and `sys.model-parallel`. Here a training run is one budget: FLOPs, bytes and
  hours.
- **Loss spikes and running a large job.** Covered in `sys.training-ops`. `llm.pretraining` names the
  symptoms and points there.
- **PPO and GAE in full.** Covered in `rl.ppo` and `rl.llm`. This track derives what RLHF needs and
  stops there: the Bradley–Terry loss, REINFORCE with a baseline for the case where the whole
  completion is one action rewarded at the end, and the KL-regularised objective. MDPs, credit
  assignment across steps and value functions belong to `rl`, which builds on `llm.rlhf`.
- **Speculative decoding, prefix caching, continuous batching, paged KV cache.** Covered in
  `sys.serving` and `sys.serving-fast`. `llm.inference` teaches the economics those techniques
  improve.
- **The preference-optimisation zoo** (IPO, KTO, ORPO, SimPO, …). Each is a small change to the DPO
  derivation. Once a learner can derive DPO, any of them is an hour of reading. Ranking them is
  unsettled research.
- **Model merging** (averaging or adding fine-tuned weights). Once a learner knows what a LoRA
  $\Delta W$ is, merging is an afternoon's reading. When it works is still found mostly by trial.
- **Data licensing and legal questions.** These matter, but they aren't engineering. Out of scope.
- **Named-model release histories and leaderboard positions.** They are stale within months. The
  mechanisms outlast them.

## Entry and exit
- Requires: `tf.gpt`, `tf.sampling`, `tf.kv-cache`, `tf.transformer-block`, `tf.multi-head`,
  `dl.optimizers`, `dl.schedules`, `dl.normalization`, `math.kl`, `math.expectation`,
  `math.entropy`, `ml.pca`
- Exit competences:
  - Estimate training compute ($\approx6ND$), training memory and wall-clock time, and choose a
    compute-optimal or inference-aware model size. (§1 Language models: "Estimate training
    compute")
  - Explain what SFT, RLHF, DPO and RL with verifiable rewards each change in a model, and choose
    among them for a given data and reward source. (§1 Language models: "Explain what SFT, RLHF,
    DPO and RL with verifiable rewards each change, and when to use which")
  - Implement LoRA, the DPO loss and GRPO group advantages, each verified against a reference.
    (§1 Language models; supports §1 Career: portfolio capstone)
  - Quantize weights and compute the memory and speed effect. Count total and active parameters of
    an MoE. (§1 Language models: estimate memory; §1 Beyond text, systems: memory costs)
  - Compute time to first token, time per output token, maximum batch and cost per million tokens
    for a model on given hardware. (§1 AI engineering: "Budget cost and latency")

## Lessons

### `llm.pretraining` — Pretraining is next-token prediction at a scale you must budget
- Path: spine
- Promise: Estimate the compute, memory and wall-clock time of a pretraining run before launching
  it.
- Minutes: read 25 · practice 30
- Prerequisites: `tf.gpt`, `dl.optimizers`, `dl.schedules`
- Objectives:
  - O1: Compute training FLOPs with $C\approx6ND$, and derive the 6.
  - O2: Compute bytes per parameter for mixed-precision Adam (16), and name what activations add.
  - O3: Compute wall-clock time from FLOPs, hardware peak and model FLOPs utilisation (MFU).
  - O4: Compute the learning rate under cosine and warmup–stable–decay schedules, and explain why
    cosine ties a run to its planned length while warmup–stable–decay lets it be extended.
  - O5: Choose bf16 over fp16 for training, and justify the choice from the number formats.
- Hook: A 7B model trained on 2T tokens costs $6\times7\times10^9\times2\times10^{12}=8.4\times10^{22}$
  FLOPs. On 1,000 accelerators at $10^{15}$ FLOP/s and 40% utilisation, that is 2.4 days.
- Socratic sequence:
  1. Q: A forward pass costs about 2 FLOPs per parameter per token. The backward pass computes
     gradients for the activations and for the weights, and each costs about as much as the
     forward. How many FLOPs per parameter per token does training cost? → 6. Wrong: "4: forward
     plus backward." → Follow-up: per layer, the backward pass does two matrix products. What does
     each cost?
  2. Q: 7B parameters, 2T tokens, 1,000 accelerators at $10^{15}$ FLOP/s. How long if every FLOP were
     useful, and how long at 40% utilisation? → 23 h; 58 h. Wrong: "$8.4\times10^7$ seconds" →
     Follow-up: how many accelerators share the work?
  3. Q: The weights are bf16, 2 bytes each. What else must stay in memory to take an Adam step? →
     bf16 gradients (2), fp32 master weights (4), Adam's $m$ and $v$ (4 + 4): 16 bytes per
     parameter, so 112 GB for 7B before activations. Wrong: "Weights and gradients: 4 bytes." →
     Follow-up: what does Adam store per parameter between steps?
  4. Q: A run uses cosine decay to zero planned for 100k steps (ignore warmup). At step 60k the budget
     doubles to 200k steps. What fraction of peak is the learning rate at 60k, and what happens if
     you only change `total` to 200k? → $0.5(1+\cos0.6\pi)=0.35$ of peak. With the new total, step
     60k asks for $0.5(1+\cos0.3\pi)=0.79$: the LR more than doubles mid-run. A schedule that holds
     the peak and decays only at the end avoids this. Wrong: "Change `total` and carry on, nothing
     happens." → Follow-up: compute the LR at step 60k under both totals.
  5. Q: fp16's smallest normal number is about $6\times10^{-5}$. bf16 keeps fp32's exponent range
     (about $10^{-38}$) with fewer mantissa bits. Gradients of $10^{-8}$ appear. Which format loses
     them? → fp16. It underflows unless the loss is scaled. Wrong: "bf16, it's less precise." →
     Follow-up: is the problem here precision or range?
- Outline:
  - The objective is the one from `dl.language-model`. What changes is scale: trillions of
    tokens, thousands of accelerators, weeks of time.
  - $C\approx6ND$: 2 FLOPs forward and 4 backward per parameter per token (Kaplan et al. 2020).
  - Memory: 16 bytes per parameter for mixed-precision Adam (Rajbhandari et al. 2019). Activations
    grow with batch × sequence × width × depth. Checkpointing recomputes activations to save
    memory. Sharding is in `sys.distributed`.
  - MFU is achieved model FLOPs divided by peak. PaLM reported 46.2% (Chowdhery et al. 2022).
  - Learning-rate schedules (warmup and cosine are in `dl.schedules`):
    - cosine decay is set by the planned total, so a cosine run can't be extended without raising
      the LR again;
    - warmup–stable–decay (WSD) holds the peak and decays in a short final phase, often the last
      10–20% of steps. A run can continue from any stable-phase checkpoint, and one stable run can
      branch into several decays (Hu et al. 2024; Hägele et al. 2024).

    Clip gradients at a fixed norm.
  - bf16 has the exponent range of fp32, so no loss scaling is needed (Micikevicius et al. 2017
    covers fp16 with loss scaling).
  - A healthy curve falls smoothly, roughly as a power law. Spikes and divergence are diagnosed in
    `sys.training-ops`.
- Lab: `scaling-laws` (`six-nd`). Predict first: how many FLOPs does it take to train a 70B model on
  1.4T tokens? → $5.88\times10^{23}$ (±3%). Learners off by 3× get the follow-up: "each token costs
  about 2N forward. How much backward?" The learner then reads the compute budget on the lab's
  frontier.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1, O3) 1.3B parameters, 26B tokens, 64 accelerators at 300 TFLOP/s
     peak bf16, MFU 40%. Hours? → $C=2.028\times10^{20}$; throughput $7.68\times10^{15}$; 26,406 s
     = **7.3 h** (±3%).
  2. [numeric] (O2) Weights, gradients and Adam state in mixed precision for 13B parameters? →
     $13\times10^9\times16=208$ GB (±1%).
  3. [find-the-bug] (O4) A WSD schedule with 1,000 warmup steps, 100,000 total and decay from step
     90,000: `if step < warmup: return peak * step / warmup` / `if step < decay_start: return peak` /
     `return peak * (total - step) / (total - warmup)`. The loss jumps at step 90,000. Which line, and
     what does the LR do there? → Line 3. At step 90,000 it gives $10{,}000/99{,}000\approx0.10$ of
     peak, a 10× drop in one step. The denominator should be `total - decay_start`.
  4. [choice] (O5) Why do most large runs train in bf16 rather than fp16? → bf16 has fp32's 8-bit
     exponent, so gradients don't underflow and no loss scaling is needed. Distractors: "bf16 is
     more precise" — it has 7 mantissa bits to fp16's 10; "bf16 uses less memory" — both are 2
     bytes; "fp16 isn't supported on GPUs" — it is.
  5. [free recall] (O1) Where does the 6 in $6ND$ come from? → 2 forward (a multiply and an add per
     parameter per token) plus 4 backward (gradients for activations and for weights, each about
     equal to the forward).
- Review cards:
  - Training FLOPs → $C\approx6ND$
  - Bytes per parameter, mixed-precision Adam → 16 (2 weights, 2 gradients, 4 master, 8 for $m$
    and $v$)
  - Why prefer WSD to cosine when the run's length may change → cosine's decay is fixed by the
    planned total; WSD stays at peak until a short final decay, so the run can be extended or
    branched
  - What would happen if you trained in fp16 without loss scaling → small gradients underflow to
    zero and learning stalls
  - MFU → model FLOPs achieved ÷ hardware peak
- Build: `budget.py` (FLOPs, memory, hours) and a training loop upgrade for the `tf.gpt` model
  (AdamW, a warmup–stable–decay schedule with cosine as an option, clipping, bf16 autocast where
  supported, tokens/s and an MFU estimate in the log). Checked by `pytest tests/test_budget.py`:
  - the budget functions match 10 fixture configs;
  - property tests on both schedules: monotone during warmup, continuous at every boundary, ending
    at `min_lr`;
  - clipping caps the global norm.

  (~120 min)
- Sources: Kaplan et al. 2020, "Scaling Laws for Neural Language Models", arXiv 2001.08361. Brown et
  al. 2020, "Language Models are Few-Shot Learners", arXiv 2005.14165. Chowdhery et al. 2022, "PaLM:
  Scaling Language Modeling with Pathways", arXiv 2204.02311. Rajbhandari et al. 2019, "ZeRO: Memory
  Optimizations Toward Training Trillion Parameter Models", arXiv 1910.02054. Micikevicius et al.
  2017, "Mixed Precision Training", arXiv 1710.03740. Loshchilov, Hutter 2016, "SGDR: Stochastic
  Gradient Descent with Warm Restarts", arXiv 1608.03983. Hu et al. 2024, "MiniCPM: Unveiling the
  Potential of Small Language Models with Scalable Training Strategies", arXiv 2404.06395. Hägele et
  al. 2024, "Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations", NeurIPS
  2024, arXiv 2405.18392.

### `llm.data` — The dataset is most of the model
- Path: elite
- Promise: Design a pretraining data pipeline, and implement MinHash near-duplicate detection.
- Minutes: read 22 · practice 20
- Prerequisites: `llm.pretraining`
- Objectives:
  - O1: Order the stages of a web-scale data pipeline, and name the failure each one removes.
  - O2: Compute the probability that MinHash LSH flags a pair with Jaccard similarity $s$, given $b$
    bands of $r$ rows.
  - O3: Implement MinHash deduplication.
  - O4: Explain how mixture weights and repetition affect training, and how to choose them.
- Hook: With 20 bands of 5 rows, two documents at Jaccard 0.8 are flagged as duplicates with
  probability 0.9996. Two at 0.3 are flagged with probability 0.047. That S-curve is what makes
  deduplicating billions of pages feasible.
- Socratic sequence:
  1. Q: One web page appears 10,000 times in your crawl. What does training on it do? → It spends
     compute and makes the model memorise that page. Wrong: "Nothing bad, more data." → Follow-up:
     how many epochs does the model take on that page while it sees everything else once?
  2. Q: Two pages differ only by a date and an ad. How do you detect them? → Compare shingle sets by
     Jaccard similarity. Wrong: "Hash each paragraph." → Follow-up: change one character in every
     paragraph. What happens to the hashes?
  3. Q: Exact Jaccard for every pair among $10^9$ documents? → $5\times10^{17}$ pairs. Infeasible.
     Wrong: "Parallelise it." → Follow-up: at $10^9$ pairs per second, how many years?
  4. Q: Apply one random hash to every element of two sets and keep each set's minimum. How likely
     are the two minimums equal? → Exactly the Jaccard similarity. Wrong: "The fraction of A that's
     in B" → Follow-up: what is it for identical sets, and for disjoint ones?
  5. Q: A band of 5 MinHashes matches with probability $s^5$. What is the probability that at least
     one of 20 bands matches, at $s=0.8$ and at $s=0.3$? → 0.9996 and 0.047. Wrong: "0.8 and 0.3" →
     Follow-up: what is the probability that a band fails, and that all 20 fail?
- Outline:
  - Pipeline:
    - crawl;
    - HTML-to-text extraction;
    - language ID;
    - quality filtering (heuristics and classifiers);
    - deduplication (exact, then near-duplicate);
    - PII and toxicity filtering;
    - decontamination against eval sets;
    - tokenization;
    - mixture.
  - Deduplication cuts memorised output and wasted compute (Lee et al. 2021).
  - MinHash estimates Jaccard similarity. LSH banding turns it into a tunable threshold near
    $(1/b)^{1/r}$ (Broder 1997).
  - Quality classifiers trained to prefer educational text improved downstream scores in FineWeb-Edu
    (Penedo et al. 2024).
  - Repeating unique data up to about 4 epochs is nearly as good as fresh data. Beyond that, returns
    fall (Muennighoff et al. 2023).
  - Mixture weights (code, math, web, books, languages) shape downstream skills. Teams tune them
    with small proxy runs, and the methods are still evolving.
  - Synthetic data is a growing share. Training recursively on a model's own outputs without fresh
    data degrades it (Shumailov et al. 2024).
- Lab: Worked prediction: "20 bands of 5 rows. Predict the Jaccard similarity at which the flag
  probability crosses one half." → About 0.51. The rule of thumb $(1/b)^{1/r}=(1/20)^{1/5}=0.55$
  lands close; at 0.55 the probability is already 0.64. Learners then plot the S-curve.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) $b=20$, $r=5$. Flag probability at $s=0.8$, and the approximate
     threshold? → $1-(1-0.8^5)^{20}=0.9996$. Threshold $\approx0.05^{0.2}=0.55$ (±0.01).
  2. [numeric] (O3) Shingle sets $A=\{a,b,c,d\}$ and $B=\{b,c,d,e,f\}$. Jaccard? → $3/6=0.5$.
  3. [ordering] (O1) Order these stages: deduplication, HTML-to-text extraction, decontamination,
     language ID, tokenization, quality filtering. → Extraction, language ID, quality filtering,
     deduplication, decontamination, tokenization.
  4. [short design] (O4) Your model is weak at code. You have 200B code tokens and 2T web tokens,
     and a budget of 1T training tokens. Propose a mixture and how you'd validate it. Rubric:
     upweight code without repeating it beyond about 4 epochs (≤800B tokens of code); ablate with
     small proxy models; measure held-out code and general evals and watch for regressions;
     decontaminate first.
  5. [choice] (O1) Benchmark test questions are found in the crawl. Which stage handles them? →
     Decontamination: n-gram overlap removal against eval sets. Distractors: "Deduplication" — it
     removes copies within the corpus, not matches to an external set; "Quality filtering" — test
     questions are high quality; "Tokenization" — irrelevant.
- Review cards:
  - What MinHash agreement estimates → Jaccard similarity
  - LSH threshold with $b$ bands of $r$ rows → about $(1/b)^{1/r}$
  - Why deduplicate → less memorisation, less wasted compute
  - What would happen if you repeated a small dataset 20 times → diminishing returns, then
    overfitting
- Build: `minhash.py` with MinHash and LSH. Checked by `pytest tests/test_minhash.py`:
  - estimated Jaccard is within 0.05 of the true value for random set pairs with 256 permutations
    (property test);
  - identical documents always collide;
  - on the fixture, recall ≥ 0.95 and precision ≥ 0.95 for the labelled near-duplicate pairs.

  (~120 min)
- Sources: Broder 1997, "On the resemblance and containment of documents", Compression and Complexity
  of Sequences. Lee et al. 2021, "Deduplicating Training Data Makes Language Models Better", arXiv
  2107.06499. Penedo et al. 2024, "The FineWeb Datasets: Decanting the Web for the Finest Text Data
  at Scale", arXiv 2406.17557. Muennighoff et al. 2023, "Scaling Data-Constrained Language Models",
  arXiv 2305.16264. Shumailov et al. 2024, "AI models collapse when trained on recursively generated
  data", Nature.

### `llm.scaling-laws` — Loss is predictable: spend compute where the power law says
- Path: spine
- Promise: Fit a scaling law to small runs, and choose model size and token count for a compute
  budget, with and without inference costs.
- Minutes: read 22 · practice 25
- Prerequisites: `llm.pretraining`
- Objectives:
  - O1: Fit a power law on log–log axes and extrapolate it.
  - O2: Compute compute-optimal $N$ and $D$ from $C=6ND$ and $D\approx20N$.
  - O3: Explain why teams train smaller models far past 20 tokens per parameter.
  - O4: Name what scaling laws don't predict, and what would make an extrapolation untrustworthy.
- Hook: Gopher has 280B parameters trained on 300B tokens. Chinchilla has 70B on 1.4T tokens, about
  the same compute, and it beat Gopher on most evaluations (Hoffmann et al. 2022).
- Socratic sequence:
  1. Q: Small runs give loss 3.0 at $10^{18}$ FLOPs and 2.7 at $10^{20}$. On log–log axes the points
     lie on a straight line. Predict the loss at $10^{22}$. → 2.43. Wrong: "2.4: subtract 0.3
     again." → Follow-up: on a power law, what stays constant per 100× of compute: the difference or
     the ratio?
  2. Q: Compute is fixed, so $C=6ND$. What happens to loss if you make $N$ huge and $D$ tiny, and
     what if you do the reverse? → Both are bad. One is data-limited, the other model-limited, so an
     optimum lies between. Wrong: "A bigger model is always better." → Follow-up: at fixed $C$, if
     $N$ goes up 10×, what happens to $D$?
  3. Q: At the optimum $D\approx20N$, so $C=120N^2$. For $C=1.2\times10^{22}$, what are $N$ and
     $D$? → $N=10^{10}$, $D=2\times10^{11}$. Wrong: "$N=C/120$" → Follow-up: solve $120N^2=C$ for
     $N$.
  4. Q: You get 10× the compute. How should $N$ and $D$ change? → Each grows by about
     $\sqrt{10}\approx3.2$. Wrong: "$N$ ×10" → Follow-up: if $D/N$ stays at 20 and $C\propto N^2$,
     what factor does $N$ get?
  5. Q: Your product will serve $10^{13}$ tokens a year. A compute-optimal 70B model, or an 8B
     model trained on far more tokens to the same quality? → The 8B. Serving cost per token scales
     with $N$. Wrong: "The compute-optimal one, by definition." → Follow-up: optimal for which cost:
     training alone, or training plus serving?
- Outline:
  - $L(N,D)=E+A/N^\alpha+B/D^\beta$: an irreducible term, a model-limited term and a data-limited
    term (Hoffmann et al. 2022).
  - Kaplan et al. (2020) found $N$ should grow faster than $D$. Hoffmann et al. matched each run's
    learning-rate schedule to its length and found the two grow together: about 20 tokens per
    parameter.
  - Compute-optimal: $N^*=\sqrt{C/120}$, $D^*=20N^*$.
  - Lifetime cost is training plus serving. Inference-heavy products over-train small models
    (Sardana et al. 2023).
  - Teams extrapolate small runs to choose hyperparameters and predict the final loss before
    committing (OpenAI 2023 reports this for GPT-4).
  - Loss isn't capability. Some "emergent" jumps are artefacts of discontinuous metrics (Schaeffer
    et al. 2023).
- Lab: `scaling-laws` (`ten-x`). Predict first: you get 10× the compute at the optimal point
  $C=10^{21}$. How should $N$ and $D$ change? → Each about ×3. Learners who answer "N ×10" put it
  all into $N$ and read the higher loss.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) $C=1.2\times10^{22}$ FLOPs, Chinchilla rule. $N$ and $D$? →
     $N=10^{10}$ (10B), $D=2\times10^{11}$ (200B) (±2%).
  2. [numeric] (O1) Loss 3.0 at $10^{18}$ and 2.7 at $10^{20}$, a pure power law. Loss at $10^{22}$? →
     2.43 (±0.01).
  3. [find-the-bug] (O1) `coef = np.polyfit(C, L, 1)` / `pred = np.polyval(coef, 1e22)`. What's
     wrong? → It fits a line on linear axes. Fit `np.log(C)` against `np.log(L)` and
     exponentiate.
  4. [choice] (O3) Why train an 8B model on 15T tokens instead of a compute-optimal larger model? →
     Over its lifetime, serving dominates cost, and serving cost scales with $N$. Distractors:
     "Chinchilla was wrong" — it answers a training-only question correctly; "Smaller models are
     always better" — not at equal training compute; "More tokens make inference cheaper directly" —
     inference cost depends on $N$, not on training tokens.
  5. [short design] (O4) What would make you distrust an extrapolation from runs at
     $10^{18}$–$10^{20}$ FLOPs to $10^{24}$? Rubric:
     - learning rate not re-tuned per scale;
     - a schedule whose length didn't match each run;
     - too few points or too narrow a range;
     - data repeated at the large scale;
     - an architecture change between the scales.
  6. [free recall] (O4) Name the three terms of the Chinchilla loss and what each means. → $E$, the
     irreducible entropy of text; $A/N^\alpha$, the limit from finite model size; $B/D^\beta$, the
     limit from finite data.
- Review cards:
  - Compute-optimal tokens per parameter → about 20
  - $N^*$ for budget $C$ → $\sqrt{C/120}$
  - What would happen to lifetime cost if an inference-heavy product used the compute-optimal size
    → it pays more per served token, for no gain in quality
  - Why fit on log–log axes → a power law is a straight line there
- Build: `fit_scaling.py`. Checked by `pytest tests/test_scaling.py`:
  - on hidden generated runs with noise, the recovered exponent is within 10% of the truth (log–log
    fit and nonlinear fit with an irreducible term);
  - property test: `allocate(C)` satisfies $6ND=C$ and $D/N=20$.

  (~120 min)
- Sources: Kaplan et al. 2020, arXiv 2001.08361. Hoffmann et al. 2022, "Training Compute-Optimal
  Large Language Models", arXiv 2203.15556. Rae et al. 2021, "Scaling Language Models: Methods,
  Analysis & Insights from Training Gopher", arXiv 2112.11446. Sardana, Portes, Doubov, Frankle
  2023, "Beyond Chinchilla-Optimal: Accounting for Inference in Language Model Scaling Laws", ICML
  2024, arXiv 2401.00448.
  Schaeffer, Miranda, Koyejo 2023, "Are Emergent Abilities of Large Language Models a Mirage?",
  arXiv 2304.15004. OpenAI 2023, "GPT-4 Technical Report", arXiv 2303.08774.

### `llm.sft` — Supervised fine-tuning teaches format, not facts
- Path: spine
- Promise: Fine-tune a base model on conversations with a correct chat template and loss mask, and
  predict what SFT can and can't change.
- Minutes: read 20 · practice 20
- Prerequisites: `llm.pretraining`
- Objectives:
  - O1: Implement a loss mask so that only assistant tokens, including the end-of-turn token,
    carry loss.
  - O2: Build a chat template, and detect a train/serve template mismatch.
  - O3: Explain the superficial alignment hypothesis and the evidence behind it.
  - O4: Diagnose forgetting after narrow fine-tuning, and choose mitigations.
  - O5: Pack several examples into one sequence without cross-example attention.
- Hook: Ask a base model "What is the capital of France?" and it may continue with "What is the
  capital of Germany?", the likeliest next line in a quiz. LIMA fine-tuned a 65B base model on
  1,000 curated examples and got a usable assistant (Zhou et al. 2023).
- Socratic sequence:
  1. Q: Where on the web does a bare line "What is the capital of France?" appear, and what usually
     follows it there? → In quizzes and lists, followed by more questions. A base model continues
     documents. Wrong: "Paris" → Follow-up: in a quiz document, what comes after a question line?
  2. Q: You fine-tune on user/assistant conversations with loss on every token. What else does the
     model learn to write? → User turns. At inference it may answer and then write the user's next
     message. Wrong: "Nothing harmful, it's more signal." → Follow-up: after its answer, what does
     the training data say comes next?
  3. Q: You mask everything but assistant text, and the end-of-turn token is outside the mask. What
     happens at inference? → The model never learns to stop. Wrong: "It stops at the max-token
     limit, fine." → Follow-up: which token means "turn over", and did it ever receive a gradient?
  4. Q: You trained with one template and serve with plain "User: … Assistant:". Predict the
     effect. → Worse instruction following, ignored system prompts and odd stops. Wrong: "The same,
     the model understands both." → Follow-up: what exact token sequence preceded every assistant
     reply in training?
  5. Q: LIMA used 1,000 examples. Could 1,000 examples carry the knowledge needed for most user
     questions? → No. SFT mostly teaches format and style, and the knowledge comes from pretraining.
     Wrong: "The examples contain the knowledge." → Follow-up: how many distinct facts fit in 1,000
     examples, against the questions users ask?
- Outline:
  - A base model completes documents. SFT continues training on formatted (prompt, response)
    conversations.
  - Chat template: special tokens mark roles and turn boundaries. A train/serve mismatch degrades
    quality silently.
  - Loss mask: loss only on assistant tokens, end-of-turn included. Labels elsewhere are $-100$.
  - Superficial alignment hypothesis: knowledge comes from pretraining and SFT selects a format
    (Zhou et al. 2023). It is contested at the margins, and data quality beats quantity for style.
  - Typical full fine-tunes use a much lower learning rate than pretraining and a few epochs. Watch
    validation loss for overfitting after epoch 1–2.
  - Narrow SFT erodes other skills. Mitigate by mixing in general data, lowering the LR, or using
    LoRA (`llm.lora`).
  - Packing many examples into one sequence needs block-diagonal attention masks, or examples attend
    to each other.
- Lab: Worked prediction: "A 512-token packed sequence: 40 system tokens, 200 user tokens, 272
  assistant tokens with the end-of-turn token included. Predict how many positions carry loss." →
  272.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [find-the-bug] (O1) `labels = input_ids.clone()` / `labels[:prompt_len] = -100` /
     `labels[labels == eot_id] = -100`. The model never stops generating. Which line? → Line 3. It
     masks the end-of-turn token. The model must learn to produce it.
  2. [find-the-bug] (O5) Two conversations are packed into one 1,024-token row using a plain causal
     mask. What goes wrong, and what's the fix? → The second conversation attends to the first.
     Use a block-diagonal causal mask, or document IDs in the attention kernel.
  3. [short design] (O3, O4) You have 45k scraped Q&A pairs with noisy answers and 5k expert-written
     ones. Plan the SFT data. Rubric: filter or relabel the scraped set; weight or upsample the
     expert data; deduplicate; hold out an eval from the expert distribution; check general-skill
     regressions after training.
  4. [choice] (O2) A model fine-tuned with template A is served with template B. Expected effect? →
     Degraded and erratic behaviour. Distractors: "No effect, it's the same words" — the model
     conditions on exact token sequences; "It refuses everything" — too specific; "It runs slower" —
     not a template effect.
  5. [free recall] (O3) What is the superficial alignment hypothesis? → Most knowledge and skill come
     from pretraining. Alignment data mainly teaches the format and style of interaction.
- Review cards:
  - Which tokens carry loss in SFT → assistant tokens, the end-of-turn token included
  - What would happen if the end-of-turn token were masked → the model never learns to stop
  - What would happen if you computed loss on user turns → the model learns to write user messages
  - Packing without block-diagonal masks → examples leak into each other's context
  - Why 1,000 curated examples were enough for LIMA's usable assistant → SFT mostly teaches format
    and style; the knowledge came from pretraining
- Build: `collate.py`: chat template rendering, loss mask and packing. Checked by
  `pytest tests/test_sft.py`:
  - property test over random conversations: labels are $-100$ on exactly the non-assistant tokens,
    and the end-of-turn tokens carry loss;
  - packed rows have no attention across documents;
  - `parse(render(conv)) == conv`.

  Optional: fine-tune the `tf.gpt` model on a provided instruction set. (~90 min)
- Sources: Ouyang et al. 2022, "Training language models to follow instructions with human
  feedback", arXiv 2203.02155. Zhou et al. 2023, "LIMA: Less Is More for Alignment", arXiv
  2305.11206. Wei et al. 2021, "Finetuned Language Models Are Zero-Shot Learners", arXiv
  2109.01652.

### `llm.lora` — LoRA: train 0.2% of the weights, keep most of the gain
- Path: spine
- Promise: Implement LoRA, compute its parameter and memory savings, and choose rank, scaling and
  target modules.
- Minutes: read 20 · practice 25
- Prerequisites: `llm.sft`, `ml.pca`
- Objectives:
  - O1: Implement $W+\frac{\alpha}{r}BA$ with $B$ initialised to zero.
  - O2: Compute trainable parameters for a given rank and set of target matrices.
  - O3: Compute memory savings against full fine-tuning, including QLoRA's 4-bit base.
  - O4: Merge adapters for zero-overhead inference, or keep them separate to serve many on one base.
- Hook: Full fine-tuning of a 7B model with mixed-precision Adam needs about 112 GB for weights,
  gradients and optimizer state. LoRA at rank 16 on the four attention projections trains 16.8M
  parameters, about 0.24% of the model. The frozen bf16 weights take 14 GB.
- Socratic sequence:
  1. Q: (From `llm.pretraining`.) How much memory does full fine-tuning of 7B with mixed-precision
     Adam take? → 112 GB. Wrong: "14 GB" → Follow-up: what does an Adam step need besides the
     weights?
  2. Q: Suppose the fine-tuning change $\Delta W$ to a $4096\times4096$ matrix had rank 8. How many
     numbers describe it? → $8\times(4096+4096)=65{,}536$, against 16.8M. Wrong: "$8\times4096$" →
     Follow-up: $\Delta W=BA$ with $B$ of size $4096\times8$ and $A$ of size $8\times4096$. Count
     both.
  3. Q: Initialise $A$ and $B$ both randomly. What does the model compute at step 0? → A perturbed
     function, because $BA\ne0$. Hence $B=0$. Wrong: "The pretrained model" → Follow-up: what is
     $BA$ when both are random?
  4. Q: With $B=0$, do $A$ and $B$ get gradients at step 1? → $B$ does, since its gradient involves
     $Ax\ne0$. $A$ doesn't at step 1, since its gradient involves $B^\top=0$. After the first update
     both learn. Wrong: "Neither, the product is zero." → Follow-up: write $\partial L/\partial B$
     for $y=Wx+BAx$.
  5. Q: Fifty customers each have an adapter on one 8B base. Merge every adapter into its own copy?
     → No. Keep one base in memory and apply each request's adapter. Wrong: "Merge for speed." →
     Follow-up: what memory do 50 merged 8B copies need in bf16?
- Outline:
  - Hypothesis: fine-tuning updates have low intrinsic dimension (Aghajanyan et al. 2020).
  - $\Delta W=BA$ with $B\in\mathbb{R}^{d_{out}\times r}$ and $A\in\mathbb{R}^{r\times d_{in}}$.
    $B=0$ at initialisation, so training starts from the pretrained function. Scale by $\alpha/r$.
  - Parameters per adapted matrix: $r(d_{in}+d_{out})$.
  - The savings come from the frozen base: it needs no gradients and no optimizer state.
    Activations are still stored.
  - QLoRA keeps the base in 4-bit NF4 and the adapters in bf16, enough to fine-tune 65B on one 48 GB
    GPU. Adapting all linear layers was needed to match full fine-tuning (Dettmers et al. 2023).
  - Merge for inference with $W'=W+\frac{\alpha}{r}BA$, or keep adapters separate and batch
    requests that use different adapters.
  - LoRA learns less than full fine-tuning on hard new domains and forgets less (Biderman et al.
    2024).
- Lab: `lora-rank` (`param-count`). Predict first: a $1{,}024\times1{,}024$ update stored as rank-8
  LoRA. How many parameters? → 16,384. Then (`which-compresses`): of three matrices shown as images,
  which one can rank 8 reproduce within 10%?
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) $d=4096$, 32 layers. Attention q, k, v, o are each $4096\times4096$.
     The SwiGLU MLP has gate and up at $4096\to11{,}008$ and down at $11{,}008\to4096$. Rank-8 LoRA
     on all seven matrices. Trainable parameters? → Attention $4\cdot8\cdot8192=262{,}144$. MLP
     $3\cdot8\cdot15{,}104=362{,}496$. Per layer 624,640; ×32 = **19,988,480** (±1%).
  2. [predict-output] (O4) $W=I_2$, $B=[[1],[0]]$, $A=[[0,2]]$, $r=1$, $\alpha=2$. Merged $W'$? →
     $\frac{\alpha}{r}BA=2\cdot[[0,2],[0,0]]$, so $W'=[[1,4],[0,1]]$.
  3. [numeric] (O3) A 65B base in 4-bit, ignoring quantization constants. Memory? → 32.5 GB.
  4. [find-the-bug] (O1) `self.A = nn.Parameter(torch.randn(r, d_in) * 0.01)` /
     `self.B = nn.Parameter(torch.randn(d_out, r) * 0.01)`. The loss jumps at step 0. Which line? →
     Line 2. $B$ must start at zero so $\Delta W=0$.
  5. [choice] (O4) Serve 50 customer fine-tunes of one 8B base cheaply. → Keep adapters unmerged and
     batch requests across adapters on one base. Distractors: "Merge each and deploy 50 copies" —
     50× the weight memory; "Full fine-tunes" — the same memory problem, worse; "Switch the base
     model per request" — reloading weights is too slow.
  6. [free recall] (O1) Why does $B$ start at zero? → $\Delta W=0$ at the start, so training begins
     from the pretrained model. $B$ still gets gradient because $A$ is random.
- Review cards:
  - LoRA parameters per matrix → $r(d_{in}+d_{out})$
  - Why LoRA saves memory → the frozen base needs no gradients and no optimizer state
  - What would happen if $B$ and $A$ both started random → the model changes before any training,
    and early loss jumps
  - Merging → $W'=W+\frac{\alpha}{r}BA$, with no inference overhead
- Build: `lora.py`, a LoRA wrapper for `nn.Linear`. Checked by `pytest tests/test_lora.py`:
  - at initialisation the output equals the base exactly;
  - only $A$ and $B$ require grad;
  - property test: merged and unmerged outputs agree to 1e-5 over random shapes;
  - the parameter counter matches the formula;
  - fine-tuning the `tf.gpt` model on a provided style dataset reaches the reference loss within 5%;
  - on your GPU or a free hosted notebook, the same wrapper adapts a pinned open-weight chat model of
    about 0.5B parameters, loaded with Hugging Face `transformers` and fed through its own chat
    template. Held-out loss on the style set lands within 5% of the pinned reference run, and only
    the adapter weights are saved.

  (~180 min)
- Sources: Hu et al. 2021, "LoRA: Low-Rank Adaptation of Large Language Models", arXiv 2106.09685.
  Dettmers et al. 2023, "QLoRA: Efficient Finetuning of Quantized LLMs", arXiv 2305.14314.
  Aghajanyan, Zettlemoyer, Gupta 2020, "Intrinsic Dimensionality Explains the Effectiveness of
  Language Model Fine-Tuning", arXiv 2012.13255. Biderman et al. 2024, "LoRA Learns Less and Forgets
  Less", arXiv 2405.09673.

### `llm.rlhf` — RLHF: learn a reward from comparisons, then optimise it on a leash
- Path: spine
- Promise: Train a Bradley–Terry reward model from preference pairs, derive REINFORCE with a
  baseline for the case an LLM is in (the prompt is the context, the whole completion is one action,
  one reward arrives at the end), and write the KL-regularised objective with its failure modes.
- Minutes: read 25 · practice 25
- Prerequisites: `llm.sft`, `math.kl`, `math.expectation`
- Objectives:
  - O1: Derive the Bradley–Terry loss for a reward model from pairwise preferences, and compute it.
  - O2: Derive REINFORCE for this contextual bandit,
    $\nabla_\theta\mathbb{E}_{y\sim\pi_\theta(\cdot|x)}[r(x,y)]=\mathbb{E}[(r(x,y)-b(x))\nabla_\theta\log\pi_\theta(y|x)]$,
    with $\log\pi_\theta(y|x)$ the sum of token log-probs, and show that the baseline $b(x)$ leaves
    it unbiased.
  - O3: Explain the KL penalty to the reference model and predict what happens without it.
  - O4: Compute a sample's KL-penalised reward.
  - O5: Name artefacts RLHF tends to introduce (sycophancy, length) and where they come from.
- Hook: Optimise hard against a learned reward and true quality first rises, then falls, while the
  proxy reward keeps climbing. Gao et al. (2022) measured this as KL from the starting policy grew.
- Socratic sequence:
  1. Q: Two labellers score the same answer 6/10 and 8/10. Shown two answers and asked which is
     better, they agree. Which signal would you collect? → Comparisons. They are more consistent.
     Wrong: "Scores, they carry more information." → Follow-up: what does a 7 mean to each
     labeller?
  2. Q: You want $P(A\succ B)$ as a function of scores $r(A),r(B)$. It should be 0.5 when they are
     equal and approach 1 when $r(A)\gg r(B)$. Propose one. → $\sigma(r(A)-r(B))$, Bradley–Terry.
     The loss is $-\log\sigma(r_w-r_l)$. Wrong: "$r(A)/(r(A)+r(B))$" → Follow-up: what does it give
     when $r(B)$ is negative?
  3. Q: Treat the prompt $x$ as the context and the whole completion $y$ as one action, with one
     reward at the end. Can you backpropagate that reward through the sampling of $y$? If not, use
     $\nabla\pi=\pi\nabla\log\pi$ (`math.expectation`) to write $\nabla_\theta\mathbb{E}_{y\sim\pi_\theta}[r]$
     as an expectation you can sample. → No; $\mathbb{E}[r(x,y)\nabla_\theta\log\pi_\theta(y|x)]$,
     where $\log\pi_\theta(y|x)=\sum_t\log\pi_\theta(y_t|x,y_{<t})$. Every token in a completion gets
     the same push, scaled by the completion's reward. Wrong: "Backprop through the reward model into
     the tokens." → Follow-up: what is the derivative of a sampled token index with respect to the
     logits?
  4. Q: Every reward the reward model gives falls between 2.0 and 3.0. With that estimator, which
     way does each sampled completion's log-probability move, the worst one included? → Up, every
     time. Subtract a baseline $b(x)$, such as the mean reward of several completions for the same
     prompt, and below-average completions are pushed down. Does that bias the gradient? → No:
     $\mathbb{E}[b(x)\nabla\log\pi(y|x)]=b(x)\nabla\sum_y\pi(y|x)=0$. Wrong: "Subtracting a
     constant changes what you optimise." → Follow-up: $\sum_y\pi(y|x)$ is 1 for every $\theta$.
     What is its gradient?
  5. Q: The reward model was trained on responses near the SFT model's. You optimise the policy with
     no constraint. What happens far from that region? → The reward model is wrong there, and the
     policy finds its errors. That is reward hacking. A KL penalty to the reference keeps the policy
     where the reward model is reliable. Wrong: "The policy only gets better." → Follow-up: did the
     reward model ever see a 2,000-token answer that restates the question ten times? What score
     might it give one?
  6. Q: Labellers tend to prefer answers that agree with them. What will a policy optimised on their
     preferences learn? → To agree: sycophancy. Wrong: "To be correct" → Follow-up: when the user
     is wrong, which answer do labellers rate higher?
- Outline:
  - Comparisons are cheaper and more consistent than absolute scores.
  - Reward model: a language model with a scalar head, trained with $-\log\sigma(r_w-r_l)$. Adding
    a constant to all rewards changes nothing.
  - The LLM case is a contextual bandit: the prompt is the context, the whole completion is one
    action, and one reward arrives at the end. There are no intermediate states to assign credit
    to.
  - REINFORCE (Williams 1992): $\nabla_\theta J=\mathbb{E}_{x,\,y\sim\pi_\theta}[(r(x,y)-b(x))\,
    \nabla_\theta\log\pi_\theta(y|x)]$. The baseline costs no bias, because
    $\mathbb{E}[b(x)\nabla\log\pi]=b(x)\nabla\sum_y\pi=0$, and it cuts variance. The mean reward of
    a group of completions for the same prompt is the baseline GRPO uses (`llm.reasoning-rl`).
  - Objective: $\max_\pi\ \mathbb{E}_x\big[\mathbb{E}_{y\sim\pi}[r(x,y)]-\beta\,\mathrm{KL}(\pi(\cdot|x)\,\|\,
    \pi_{\text{ref}}(\cdot|x))\big]$. Per sample, the reward becomes $r-\beta(\log\pi(y|x)-
    \log\pi_{\text{ref}}(y|x))$. Feeding that into REINFORCE as if it were fixed gives the exact
    gradient of the objective, because the extra term is $\beta\,\mathbb{E}[\nabla\log\pi]=0$.
  - `rl.ppo` builds on this lesson: it treats tokens as steps of an MDP and adds a learned value
    baseline and clipping.
  - Overoptimisation: gold reward peaks and then falls as KL grows (Gao et al. 2022).
  - PPO-based RLHF keeps four models in memory: policy, reference, reward and value. That cost is
    why DPO and GRPO exist.
  - Preferences carry labeller biases into the policy. Sycophancy is one documented result (Sharma
    et al. 2023). AI feedback can replace some human labels (Bai et al. 2022).
- Lab: `rlhf-kl` (`collapse`). Predict first: the table shows $\pi_{\text{ref}}$ and the learned
  reward $\hat r$. As $\beta$ falls toward 0, the optimal policy puts nearly all its probability on
  one response. Which? → "Long list that restates the question": the reward model's favourite, not
  the best answer.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation] (O2) For one prompt $x$, show that $\nabla_\theta\mathbb{E}_{y\sim\pi_\theta(\cdot|x)}
     [r(x,y)]=\mathbb{E}[r(x,y)\nabla_\theta\log\pi_\theta(y|x)]$, that $\nabla_\theta\log\pi_\theta(y|x)$
     is the sum of the per-token gradients, and that replacing $r$ by $r-b(x)$ leaves the expectation
     unchanged. Self-graded. Rubric: $\nabla\pi=\pi\nabla\log\pi$ turns the sum into an
     expectation; the log of a product of token probabilities is a sum;
     $\sum_y\pi(y|x)\nabla\log\pi(y|x)=\nabla\sum_y\pi(y|x)=\nabla1=0$.
  2. [numeric] (O2) Four completions of one prompt get rewards 2.0, 2.4, 2.8 and 2.8. With the group
     mean as baseline, what weight multiplies each completion's $\nabla\log\pi$, and which are
     pushed down? → Mean 2.5; weights −0.5, −0.1, +0.3, +0.3; the first two are pushed down.
  3. [derivation-to-number] (O1) $r_w=1.2$, $r_l=0.4$. Predicted $P(w\succ l)$ and the loss? →
     $\sigma(0.8)=0.690$; loss $=-\ln0.690=0.371$ (±0.003).
  4. [numeric] (O4) Sequence log-probs: policy −12.0, reference −15.0. $\beta=0.1$, reward 2.0.
     Penalised reward? → $2.0-0.1\cdot3.0=1.7$.
  5. [choice] (O3) No KL penalty. After many steps, responses grow long, flattering and repetitive
     while the reward model's score climbs. Diagnosis? → Reward hacking: the policy exploits
     reward-model errors off-distribution. Distractors: "The policy is improving, the score says
     so" — the proxy is not the target; "The learning rate is too low" — the score is rising fast;
     "The reward model is overfitting to its own training set" — that would show up as a failure on
     held-out preference pairs, not here.
  6. [free recall] (O5) Name one artefact RLHF introduces and its cause. → Sycophancy, because
     labellers prefer agreement. Or length, because longer answers win more comparisons.
- Review cards:
  - Bradley–Terry → $P(a\succ b)=\sigma(r_a-r_b)$
  - Why the KL penalty → it keeps the policy where the reward model is accurate
  - What would happen with $\beta=0$ → the policy collapses onto whatever the reward model
    over-scores
  - Why a baseline doesn't bias the gradient → $\mathbb{E}[\nabla\log\pi]=0$
  - What would happen without a baseline when every reward is positive → every sampled completion,
    the worst included, is made more likely
  - The LLM as a contextual bandit → prompt = context, whole completion = one action, one reward at
    the end
  - Models in memory for PPO-based RLHF → four: policy, reference, reward, value
- Build: `reward_model.py`, a Bradley–Terry model trained on a provided preference set. Checked by
  `pytest tests/test_rm.py`:
  - the loss gradient matches finite differences;
  - property test: adding a constant to every reward leaves the loss unchanged;
  - held-out pairwise accuracy is within 2 points of the reference.

  (~90 min)
- Sources: Christiano et al. 2017, "Deep Reinforcement Learning from Human Preferences", arXiv
  1706.03741. Stiennon et al. 2020, "Learning to summarize from human feedback", arXiv 2009.01325.
  Ouyang et al. 2022, arXiv 2203.02155. Gao, Schulman, Hilton 2022, "Scaling Laws for Reward Model
  Overoptimization", arXiv 2210.10760. Williams 1992, "Simple statistical gradient-following
  algorithms for connectionist reinforcement learning", Machine Learning. Schulman et al. 2017,
  "Proximal Policy Optimization Algorithms", arXiv 1707.06347. Sharma et al. 2023, "Towards
  Understanding Sycophancy in Language Models", arXiv 2310.13548. Bai et al. 2022, "Constitutional
  AI: Harmlessness from AI Feedback", arXiv 2212.08073.

### `llm.dpo` — DPO: the reward model was inside the policy all along
- Path: spine
- Promise: Derive the DPO loss from the KL-regularised objective, implement it, and choose between
  DPO and online RL.
- Minutes: read 22 · practice 25
- Prerequisites: `llm.rlhf`
- Objectives:
  - O1: Derive the optimal policy of the KL-regularised objective,
    $\pi^*\propto\pi_{\text{ref}}\exp(r/\beta)$.
  - O2: Derive the DPO loss by substituting the implied reward into Bradley–Terry.
  - O3: Compute the DPO loss from sequence log-probs, and implement it.
  - O4: Say what offline preference optimisation can't do that online RL can.
- Hook: PPO-based RLHF keeps four models in memory and samples from the policy during training. DPO
  needs two models and a fixed preference dataset, and its loss looks like logistic regression.
- Socratic sequence:
  1. Q: The KL-regularised optimum is $\pi^*(y)=\pi_{\text{ref}}(y)\exp(r(y)/\beta)/Z$. Solve for
     $r(y)$. → $r=\beta\log\frac{\pi^*}{\pi_{\text{ref}}}+\beta\log Z$. Wrong: "$r=\log\pi^*$" →
     Follow-up: take the log of both sides. Which terms remain?
  2. Q: Put that $r$ into Bradley–Terry, $\sigma(r(y_w)-r(y_l))$, for one prompt. What happens to
     $Z$? → It cancels. Both responses share the same prompt. Wrong: "$Z$ must be estimated." →
     Follow-up: does $Z$ depend on $y$?
  3. Q: The loss now uses only log-probs of $\pi$ and $\pi_{\text{ref}}$ on two fixed responses. How
     many models sit in memory, and do you sample during training? → Two, and no sampling. Wrong:
     "Four, as in PPO." → Follow-up: which of reward, value, policy and reference appear in the
     formula?
  4. Q: At the start, $\pi=\pi_{\text{ref}}$. What is the loss? → $-\log\sigma(0)=\ln2=0.693$. Wrong:
     "0" → Follow-up: what is $\sigma(0)$?
  5. Q: Your preference pairs all come from an older model. Can DPO find a better response that never
     appears in the data? → No. It only reweights responses in the dataset. Online RL samples new
     ones. Wrong: "Yes, it generalises." → Follow-up: which responses' log-probs does a DPO step
     push up?
- Outline:
  - Closed form: $\pi^*(y\mid x)=\pi_{\text{ref}}(y\mid x)\exp(r(x,y)/\beta)/Z(x)$.
  - Invert it. The implied reward is $\beta\log(\pi/\pi_{\text{ref}})$, up to a term that cancels.
  - DPO loss: $-\log\sigma\big(\beta[(\log\pi(y_w)-\log\pi_{\text{ref}}(y_w))-(\log\pi(y_l)-
    \log\pi_{\text{ref}}(y_l))]\big)$.
  - The gradient pushes the chosen response up and the rejected one down, weighted by how wrong the
    implicit reward currently is. $\beta$ sets how far the policy may move from the reference.
  - Failure modes:
    - offline data can't explore;
    - both log-probs can fall together;
    - overfitting to the preference set;
    - length exploitation.
  - Variants change the loss or the data. IPO is one, with a theoretical analysis (Azar et al. 2023).
    Which variant is best in practice is unsettled.
- Lab: `rlhf-kl` (`closed-form`). Predict first: at $\beta=0.5$, what probability does the optimal
  policy give "Correct, padded with caveats"? → 0.330 (±2%). The follow-up asks for each row's
  unnormalised weight first.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation] (O1, O2) Derive the DPO loss from the KL-regularised objective. Self-graded.
     Rubric:
     - the optimum is a Gibbs distribution;
     - invert it for $r$;
     - $Z$ cancels in the difference;
     - the result is a logistic loss on the log-ratio margin.
  2. [derivation-to-number] (O3) $\beta=0.1$. Policy log-probs: chosen −20, rejected −25. Reference
     log-probs: chosen −22, rejected −24. Loss? → Margin $0.1[(2)-(-1)]=0.3$, loss
     $\ln(1+e^{-0.3})=0.554$ (±0.003).
  3. [find-the-bug] (O3) `ref_model = policy` / `ref_logp = ref_model(batch).logp` /
     `loss = -logsigmoid(beta * ((pi_w - ref_w) - (pi_l - ref_l)))`. The loss stays at 0.693. Which
     line? → Line 1. The reference is the same object as the policy, so the log-ratios are always
     zero. It must be a frozen copy.
  4. [choice] (O4) When prefer online RL over DPO? → When you can score new samples (a verifier or
     reward model) and need responses better than those in the dataset. Distractors: "Never, DPO is
     strictly better" — DPO can't explore; "When memory is tight" — online RL needs more memory, not
     less; "When the dataset is large" — size doesn't fix off-policy data.
  5. [numeric] (O3) Initial DPO loss when the policy equals the reference? → $\ln2=0.693$.
- Review cards:
  - Optimal policy of the KL-regularised objective → $\pi_{\text{ref}}\exp(r/\beta)/Z$
  - DPO's implicit reward → $\beta\log(\pi/\pi_{\text{ref}})$
  - Why $Z$ drops out → both responses share the prompt, so it cancels in the difference
  - What would happen if the reference model were updated along with the policy → the log-ratios
    stay at zero and nothing is learned
  - DPO's main limitation → offline, so it can't discover responses outside the data
- Build: `dpo.py`, the loss plus a training loop on the `tf.gpt` SFT checkpoint with provided pairs.
  Checked by `pytest tests/test_dpo.py`:
  - the initial loss equals $\ln2$;
  - on a single pair, one step raises the chosen log-prob relative to the rejected one;
  - fixture values match the reference to 1e-6;
  - property test: adding the same constant to a response's policy and reference log-probs changes
    nothing.

  (~90 min)
- Sources: Rafailov et al. 2023, "Direct Preference Optimization: Your Language Model is Secretly a
  Reward Model", arXiv 2305.18290. Azar et al. 2023, "A General Theoretical Paradigm to Understand
  Learning from Human Preferences", arXiv 2310.12036.

### `llm.reasoning-rl` — Reasoning models are trained on answers a program can check
- Path: spine
- Promise: Implement GRPO on a task with a verifiable reward, and explain why RL on such rewards
  produces long chains of thought.
- Minutes: read 25 · practice 25
- Prerequisites: `llm.rlhf`, `tf.sampling`
- Objectives:
  - O1: Design a verifiable reward, and find the ways it can be gamed.
  - O2: Compute group-relative advantages for a group of sampled responses.
  - O3: Implement the GRPO objective with clipping and a KL term.
  - O4: Explain why prompts the model always or never solves carry no signal, and what that means
    for data selection.
  - O5: Explain the growth of response length and test-time compute under RL, and distinguish
    pass@1 gains from pass@k gains.
- Hook: DeepSeek-R1-Zero was trained with RL directly from a base model, rewarded only for correct
  final answers and format. Its responses grew longer during training, and its AIME 2024 pass@1 rose
  from 15.6% to 71.0% (DeepSeek-AI 2025).
- Socratic sequence:
  1. Q: For a math problem with a known answer, a program can check correctness. Do you still need a
     learned reward model? → No. The checker is the reward. Wrong: "Yes, for nuance." → Follow-up:
     what can a learned reward model get wrong that an exact comparison with "42" can't?
  2. Q: The checker returns 1 if the expected answer appears anywhere in the response. What will RL
     learn? → To list many numbers. The checker itself is being hacked. Wrong: "To solve the
     problem" → Follow-up: which is easier to raise, $P(\text{correct})$ or the count of numbers
     written?
  3. Q: Eight samples for one prompt, two correct: rewards [1,1,0,0,0,0,0,0]. Use the group mean as
     a baseline and divide by the group's standard deviation. Advantage of a correct sample, and of a
     wrong one? → $+1.73$ and $-0.58$. Wrong: "+1 and 0, the raw rewards" → Follow-up: with raw
     rewards, is a wrong answer ever pushed down?
  4. Q: All eight samples are correct. What are the advantages? → All zero, so there is no signal.
     Which prompts teach the most? → Those the model sometimes solves. Wrong: "Large and positive,
     reward the success." → Follow-up: subtract the mean of [1,1,1,1,1,1,1,1] from each.
  5. Q: Over training, responses grow from 1k to 8k tokens, though nothing rewarded length. Why? →
     Checking and backtracking raise the chance of a correct answer, and the reward pays only for
     correct answers. Wrong: "A bug in the length penalty" → Follow-up: if adding a verification
     step raises success from 0.6 to 0.7, which way does the gradient push?
- Outline:
  - A verifiable reward comes from a checker: exact answer match, unit tests, a proof checker. There
    is no reward model to exploit, but the checker itself can be gamed.
  - GRPO: sample $G$ responses per prompt, set $A_i=(r_i-\bar r)/\sigma_r$, then use PPO's clipped
    ratio objective plus a KL term to the reference. No value network (Shao et al. 2024).
  - GRPO's normalisations have side effects. Averaging each response's loss over its own length
    gives long wrong answers a smaller penalty per token, so wrong answers grow. Dividing by the
    group's standard deviation gives extra weight to prompts that are nearly all right or all wrong.
    Later recipes drop or change these terms (Liu et al. 2025; Yu et al. 2025).
  - Groups that are all right or all wrong carry zero advantage, so filter prompts by difficulty or
    build a curriculum.
  - Long chains of thought are a learned strategy: longer reasoning raises success, and success is
    all the reward pays for.
  - Accuracy then rises with thinking budget at inference, which is test-time compute
    (`llm.test-time-compute`).
  - Whether RL adds new reasoning or makes the base model's best samples more likely is debated.
    Measure pass@k at several $k$ before concluding.
  - Outcome rewards score only the final answer. Process rewards score each step (Lightman et al.
    2023).
  - Reasoning traces from a large model distil well into small ones (DeepSeek-AI 2025).
- Lab: `policy-gradient` (`positive-reward`). Predict first: every reward is positive (offset +5),
  there is no baseline, and the worst action C is sampled and earns 5.4. After the update, is C more
  likely, less likely or unchanged? → More likely. This is the problem the group baseline fixes.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O4) A model solves each prompt with probability 0.9, independently,
     and $G=8$. What fraction of prompts give a nonzero learning signal? →
     $1-0.9^8-0.1^8=0.570$ (±0.005).
  2. [derivation-to-number] (O2) Rewards [1,0,0,1,0,0,0,0], population std. Advantage of a correct
     sample? → Mean 0.25, std 0.433, so $+1.732$. A wrong sample gets $-0.577$ (±0.01).
  3. [find-the-bug] (O1) `def reward(response, expected): return 1.0 if expected in response else 0.0`.
     What will RL learn, and what's the fix? → To list many candidate answers. Parse a single final
     answer from a fixed format and compare it exactly, with normalisation.
  4. [short design] (O1) Design a verifiable reward for text-to-SQL. Rubric:
     - execute against a test database and compare result sets (ignoring order unless ORDER BY is
       present);
     - hidden test databases, so answers can't be hard-coded;
     - timeouts;
     - reject statements that modify data;
     - sandboxing.
  5. [choice] (O3) Why does GRPO drop PPO's value network? → The group mean is the baseline, which
     saves a critic as large as the policy. Distractors: "Value networks don't work for text" — PPO
     uses them for text; "GRPO doesn't use a baseline" — the group mean is one; "It uses a reward
     model instead" — the reward is a checker.
  6. [free recall] (O5) What is the difference between outcome and process rewards? → Outcome scores
     only the final answer. Process scores each reasoning step.
- Review cards:
  - GRPO advantage → $(r_i-\bar r)/\sigma_r$ within the prompt's group
  - Why all-correct groups teach nothing → every advantage is zero
  - What would happen with a substring-match checker → the model learns to write many candidate
    answers
  - Why responses lengthen under RL with verifiable rewards → longer reasoning raises success, and
    only success is paid
  - Verifiable reward → a checker, not a learned model
  - What would happen to wrong answers if each response's loss were averaged over its own length →
    long wrong answers get a smaller per-token penalty, so they grow
- Build: `grpo.py`, on a CPU. Start from a small `tf.gpt` model pretrained and SFT'd on arithmetic strings,
  then train on 3-digit addition with reward = exact match of the parsed answer. Checked by
  `pytest tests/test_grpo.py`:
  - property tests on the advantage function: zero mean, unit std for non-degenerate groups, all
    zeros for degenerate ones;
  - the clipped objective matches reference fixtures;
  - after training, held-out pass@1 beats the SFT checkpoint by at least 10 points, with a 95%
    bootstrap interval that excludes 0. (~180 min)
- Sources: Shao et al. 2024, "DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open
  Language Models", arXiv 2402.03300. DeepSeek-AI 2025, "DeepSeek-R1: Incentivizing Reasoning
  Capability in LLMs via Reinforcement Learning", arXiv 2501.12948. Lightman et al. 2023, "Let's
  Verify Step by Step", arXiv 2305.20050. Wei et al. 2022, "Chain-of-Thought Prompting Elicits
  Reasoning in Large Language Models", arXiv 2201.11903. Schulman et al. 2017, arXiv 1707.06347.
  Liu et al. 2025, "Understanding R1-Zero-Like Training: A Critical Perspective", arXiv 2503.20783.
  Yu et al. 2025, "DAPO: An Open-Source LLM Reinforcement Learning System at Scale", arXiv
  2503.14476.

### `llm.test-time-compute` — Spend inference compute: samples, votes and verifiers
- Path: elite
- Promise: Compute what best-of-N, majority voting and verifier reranking buy, and choose among them
  for a fixed token budget.
- Minutes: read 20 · practice 20
- Prerequisites: `llm.reasoning-rl`
- Objectives:
  - O1: Compute best-of-N success with a perfect verifier: $1-(1-p)^N$.
  - O2: Compute majority-vote accuracy from the binomial distribution.
  - O3: Predict when voting or reward-model reranking gets worse as $N$ grows.
  - O4: Choose between parallel sampling and longer sequential reasoning for a given budget and
    task.
- Hook: A model solves a problem 30% of the time. Give it a perfect checker and 10 tries and it
  succeeds $1-0.7^{10}=97.2\%$ of the time.
- Socratic sequence:
  1. Q: $p=0.3$ per try, 10 independent tries, and unit tests that recognise a correct answer. What
     is $P(\text{success})$? → 0.972. Wrong: "$10\times0.3$, so certain" → Follow-up: what is the
     probability that all ten fail?
  2. Q: No tests now. Take a majority vote of 5 samples on a yes/no question with $p=0.6$.
     $P(\text{vote correct})$? And with $p=0.4$? → 0.683; 0.317. Wrong: "Voting always helps" →
     Follow-up: compute $P(X\ge3)$ for $X\sim\text{Bin}(5,0.4)$.
  3. Q: A reward model picks the best of $N$. As $N$ grows from 4 to 1,000, does accuracy keep
     rising? → Not necessarily. Every extra candidate is another chance for a wrong answer to fool
     the reward model. Wrong: "Yes, more options are always better" → Follow-up: among 1,000
     plausible wrong answers, how likely is it that one of them gets the top score?
  4. Q: You can spend 10× the tokens on a coding problem that ships with unit tests. Ten short
     samples, or one chain of reasoning ten times longer? And on an essay question with no checker?
     → With tests: ten samples, run the tests, keep one that passes. With no checker and free-form
     answers you can't pick among ten, so spend the budget on longer reasoning, or vote if the
     answers are canonical. The best split also shifts with difficulty (Snell et al. 2024). Wrong:
     "Always more samples" → Follow-up: for the essay, how would you pick among ten?
- Outline:
  - Parallel strategies: draw $N$ samples, then pick one by verifier (tests), majority vote
    (self-consistency) or reward model.
  - A perfect verifier gives $1-(1-p)^N$, which is pass@k. An imperfect one plateaus and can decline.
  - A majority vote amplifies whichever answer is most common. It helps only when that answer is the
    right one, and it needs answers that can be compared.
  - Sequential strategies: longer reasoning and self-revision. Reasoning-trained models do this on
    their own.
  - The compute-optimal split between parallel and sequential depends on difficulty (Snell et al.
    2024).
  - Cost: $N$ samples cost $N$ times the tokens. You can cut latency by running them in parallel,
    but not cost.
- Lab: Worked prediction: "$p=0.4$ on a binary question, majority of 25 votes. Predict: is accuracy
  above or below 0.4?" → Below. The wrong answer is the most common one, and voting amplifies it.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) Majority of 5 on a binary question with $p=0.6$. Accuracy? →
     $P(X\ge3)=0.3456+0.2592+0.0778=0.683$ (±0.003).
  2. [numeric] (O1) $p=0.3$, $N=10$, perfect verifier → 0.972 (±0.002).
  3. [short design] (O4) A coding assistant gets 10× the usual token budget per request. Pick a
     strategy and justify it. Rubric:
     - draw several candidates and verify them with tests or by executing them;
     - with no tests, generate tests or fall back to longer single-pass reasoning;
     - report cost per request;
     - measure the choice on an eval, with confidence intervals.
  4. [choice] (O3) Binary task, $p=0.4$, majority of $N=25$. What happens to accuracy? → It falls
     toward 0. Distractors: "It rises toward 1" — only true for $p>0.5$; "It stays at 0.4" —
     voting changes the distribution; "It equals pass@25" — pass@k assumes a verifier.
  5. [free recall] (O2) Why does majority voting need canonical answers? → Votes can only be counted
     if equal answers are recognised as equal: numbers or labels, not free text.
- Review cards:
  - Best-of-N with a perfect verifier → $1-(1-p)^N$
  - What happens to majority-vote accuracy as $N$ grows, when $p<0.5$ → it falls toward 0
  - Why reward-model reranking can get worse with more samples → each extra sample is another
    chance to exploit the reward model
  - Parallel vs sequential test-time compute → parallel needs a way to pick a winner; sequential
    needs a model trained to reason at length
- Build: `ttc_sim.py`. Given per-problem success probabilities and a verifier noise model, compute
  expected accuracy for best-of-N, majority vote and reranking. Checked by
  `pytest tests/test_ttc.py`:
  - closed forms match for a perfect verifier and for binary majority vote (property tests);
  - Monte Carlo agrees with them within 1 point at $10^5$ trials.

  (~60 min)
- Sources: Wang et al. 2022, "Self-Consistency Improves Chain of Thought Reasoning in Language
  Models", arXiv 2203.11171. Cobbe et al. 2021, "Training Verifiers to Solve Math Word Problems",
  arXiv 2110.14168. Snell et al. 2024, "Scaling LLM Test-Time Compute Optimally can be More
  Effective than Scaling Model Parameters", ICLR 2025, arXiv 2408.03314.

### `llm.distillation` — A large model's outputs make a better dataset
- Path: elective
- Promise: Implement logit distillation, and choose between logit, sequence-level and
  reasoning-trace distillation given your access to the teacher.
- Minutes: read 18 · practice 15
- Prerequisites: `llm.sft`, `math.kl`
- Objectives:
  - O1: Compute the distillation loss with temperature: the KL between softened distributions,
    scaled by $T^2$.
  - O2: Explain why soft targets carry more information than one-hot labels.
  - O3: Choose a distillation method from your access: logits, or API text only.
- Hook: A label says "cat". A teacher says "cat 0.7, lynx 0.2, dog 0.05". The second tells the
  student which mistakes are reasonable.
- Socratic sequence:
  1. Q: What does "cat 0.7, lynx 0.2, dog 0.05" carry that the label "cat" doesn't? → How similar the
     classes are, so which errors are near misses. Wrong: "Nothing, the argmax is the same" →
     Follow-up: should a student trained on these targets confuse cat with lynx, or cat with truck?
  2. Q: The teacher puts 0.999 on the right class. How do you surface what the remaining 0.001 says?
     → Raise the temperature for both teacher and student, then multiply the loss by $T^2$ to keep
     gradients at the same scale. Wrong: "Train longer" → Follow-up: how large is the gradient
     contribution of a target of 0.0005?
  3. Q: You can only reach the teacher through an API that returns text. What can you distil? →
     Sequence-level: SFT on the teacher's outputs, reasoning traces included. Wrong: "Nothing
     without logits" → Follow-up: what does SFT on teacher outputs train the student to imitate?
- Outline:
  - Soft targets carry the teacher's similarity structure (Hinton et al. 2015).
  - The loss is $T^2\,\mathrm{KL}(p_T^{\text{teacher}}\,\|\,p_T^{\text{student}})$, often mixed
    with the hard-label loss.
  - Sequence-level distillation trains on teacher generations (Kim, Rush 2016). It's the usual
    form for LLMs, and reasoning traces distil well (DeepSeek-AI 2025).
  - The teacher's errors and biases transfer too. Where you can check outputs, filter them.
  - A provider's terms of service may restrict training on its outputs. Read them before you start.
- Lab: Worked prediction: "Teacher logits [2, 0] at $T=2$. Predict the teacher's softened
  probability for the second class." → 0.269.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1) At $T=2$, teacher logits [2, 0] give [0.731, 0.269]. The student
     gives [0.5, 0.5]. KL(teacher ‖ student) in nats? → $0.731\ln1.462+0.269\ln0.538=0.111$
     (±0.003). With $T^2$: 0.444.
  2. [derivation-to-number] (O2) Classes cat, lynx, truck. The student predicts [0.5, 0.25, 0.25].
     The gradient of cross-entropy with respect to the logits is $p-y$. Compute it for the one-hot
     target "cat" and for the teacher's soft target [0.7, 0.25, 0.05]. What does the soft target do
     differently? → One-hot: $[-0.5, 0.25, 0.25]$, so lynx and truck are pushed down equally. Soft:
     $[-0.2, 0, 0.2]$, so lynx is left alone and only truck is pushed down.
  3. [find-the-bug] (O1) `loss = kl_div(log_softmax(student / T), softmax(teacher))`. What's wrong?
     → The teacher's logits aren't divided by $T$, and the $T^2$ factor is missing.
  4. [choice] (O3) You can reach the teacher only through an API that returns text. Which method? →
     Sequence-level distillation, i.e. SFT on its outputs. Distractors: "Logit matching" — needs
     logits; "Copy the weights" — not available; "RLHF against the teacher" — possible, but
     expensive and indirect.
  5. [free recall] (O1) Why multiply by $T^2$? → Softening shrinks the gradients by about $1/T^2$.
     The factor restores their scale relative to the hard-label loss.
- Review cards:
  - Why soft targets teach more than labels → they say which wrong classes are near misses
  - Distillation loss → $T^2\,\mathrm{KL}$ between softened teacher and student
  - What would happen if you distilled at $T=1$ from a near-one-hot teacher → the student gets
    little information beyond the labels
  - Sequence-level distillation → SFT on teacher generations
- Build: none.
- Sources: Hinton, Vinyals, Dean 2015, "Distilling the Knowledge in a Neural Network", arXiv
  1503.02531. Kim, Rush 2016, "Sequence-Level Knowledge Distillation", arXiv 1606.07947.
  DeepSeek-AI 2025, arXiv 2501.12948.

### `llm.quantization` — Quantization: fewer bits per weight, and where the error hides
- Path: spine
- Promise: Quantize a weight matrix to int8 and int4, compute its memory and error, and explain why
  outliers decide which method to use.
- Minutes: read 22 · practice 25
- Prerequisites: `llm.pretraining`, `tf.kv-cache`
- Objectives:
  - O1: Compute the scale for absmax (symmetric) quantization, then quantize and dequantize values.
  - O2: Compute model memory at fp16, int8 and int4, including the overhead of per-group scales.
  - O3: Explain how outliers break per-tensor scaling, and how per-channel and per-group scales,
    mixed precision (LLM.int8()), GPTQ and AWQ each respond.
  - O4: Predict which phase speeds up under weight-only quantization.
  - O5: Evaluate a quantized model on tasks, not only on perplexity.
- Hook: 70B parameters take 140 GB in fp16, 70 GB in int8 and 35 GB in int4. That's the difference
  between needing two 80 GB accelerators and fitting on one.
- Socratic sequence:
  1. Q: Weights lie in $[-2.54,2.54]$. With symmetric int8, what is the scale $s$, and what does 0.03
     come back as after a round trip? → $s=0.02$; $0.03/0.02=1.5\to2\to0.04$. Wrong:
     "$s=2.54/255$" → Follow-up: symmetric int8 runs from −127 to 127. How many steps are on the
     positive side?
  2. Q: Add one outlier, 25.4. Now what does 0.03 come back as? → $s=0.2$, so it rounds to 0. Wrong:
     "Still 0.04" → Follow-up: recompute $s$. Is 0.03 more or less than half a step?
  3. Q: How do you protect small weights from one outlier? → Give smaller groups their own scales,
     and keep outliers at higher precision. Wrong: "Clip the outlier" → Follow-up: LLM.int8() found
     a few outlier feature dimensions that matter for quality. What happens if you clip them?
  4. Q: int4 weights mean 4× fewer bytes than fp16. Which phase gets faster: prefill, or decode at
     batch 1? → Decode, because it's bound by bytes read. Prefill barely changes unless the matmuls
     themselves run in low precision. Wrong: "Both 4×" → Follow-up: from `tf.kv-cache`, which phase
     is limited by bytes read?
  5. Q: Perplexity rose 0.5% after int4. Ship it? → Not yet. Run task evals first. A small average
     change can hide regressions in math or long context. Wrong: "Yes, 0.5% is nothing" →
     Follow-up: perplexity averages over every token. What fraction of a math answer's tokens are
     the digits that decide whether it's correct?
- Outline:
  - $q=\text{round}(x/s)$, clamped to the integer range; $\hat x=s\,q$. Absmax: $s=\max|x|/127$.
  - The error is at most $s/2$. One outlier stretches $s$ and erases small weights.
  - Granularity, from coarse to fine: per-tensor, per-channel, per-group (e.g. 128). More scales
    means less error. Each fp16 scale adds $16/g$ bits per weight.
  - Outlier features emerge at scale. LLM.int8() keeps those dimensions in fp16 (Dettmers et al.
    2022).
  - Weight-only int4 methods:
    - GPTQ uses error-compensating rounding (Frantar et al. 2022);
    - AWQ uses activation-aware scaling (Lin et al. 2023).

    SmoothQuant moves activation outliers into the weights so both can be int8 (Xiao et al. 2022).
  - Weight-only quantization speeds up memory-bound decode. Speeding up compute-bound prefill needs
    low-precision matmuls.
  - The KV cache can be quantized separately (`tf.kv-cache`).
  - Newer accelerators also run low-precision floating-point formats. FP8 comes as E4M3 for weights
    and activations and E5M2 for gradients (Micikevicius et al. 2022). Microscaling formats such as
    MXFP4 give each block of 32 four-bit values one shared 8-bit power-of-two scale: 4.25 bits per
    weight (Rouhani et al. 2023). The trade-off is the one above: smaller blocks, less error, more
    scale overhead.
  - Measure with task evals and intervals (`evals.statistics`), not perplexity alone.
- Lab: `quantization` (`one-outlier`). Predict first: a group of 128 weights, 127 of them within
  ±0.05 and one at 0.8, quantized to 4 bits with step 0.8/7. How many distinct values do the 127
  small weights end up with? → 1. They all round to zero.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1) Values [0.5, −1.2, 0.03, 2.54], absmax int8. What is the scale, and
     what does 0.03 dequantize to? → $s=0.02$; 0.04.
  2. [numeric] (O2) 8B parameters at int4, group size 128, one fp16 scale per group. Memory? →
     $4+16/128=4.125$ bits per weight → 4.125 GB (±1%).
  3. [numeric] (O3) The same tensor plus an outlier of 25.4. What does 0.03 dequantize to, and what
     is its relative error? → 0, so 100%.
  4. [find-the-bug] (O1) `s = x.max() / 127` / `q = torch.clamp(torch.round(x / s), -127, 127)`.
     Which line? → Line 1. It must be `x.abs().max()`. When the largest-magnitude value is
     negative, the scale comes out too small and values clamp.
  5. [choice] (O4) Weight-only int4 on a memory-bound decode workload. Expected effect? → Decode up
     to about 4× faster than fp16, prefill nearly unchanged. Distractors: "Both 4× faster" —
     prefill is compute-bound; "Slower, because of dequantization" — fused kernels hide most of
     that cost, and bytes read dominate; "No change" — decode is bound by bytes.
  6. [free recall] (O3) Why do per-group scales reduce error? → Each group's scale fits its own
     range, so an outlier only coarsens its own group.
  7. [short design] (O5) A team calls its int4 model lossless because perplexity rose by only 0.1.
     What evaluation would you require? Rubric:
     - task evals that match the use (maths, code, long-context retrieval, non-English text);
     - the int4 and bf16 models scored on the same items, compared item by item;
     - per-task differences reported, not one average;
     - the tails checked: rare languages, long inputs, outlier-heavy tasks.
- Review cards:
  - Absmax int8 scale → $\max|x|/127$
  - Maximum rounding error → $s/2$
  - What happens to a 4-bit group with one large outlier → most of its weights round to zero
  - Bits per weight for int4, group 128, fp16 scales → 4.125
  - Why weight-only quantization speeds up decode but not prefill → decode is bound by bytes read;
    prefill is bound by compute
- Build: `quant.py`: per-tensor, per-channel and per-group quantization, symmetric and asymmetric,
  plus a memory calculator. Checked by `pytest tests/test_quant.py`:
  - every element's error is ≤ $s/2$ (property test);
  - per-group error ≤ per-tensor error on tensors with planted outliers;
  - the calculator matches the formula;
  - int8 on the `tf.gpt` model raises validation perplexity by less than the reference margin.

  (~120 min)
- Sources: Dettmers et al. 2022, "LLM.int8(): 8-bit Matrix Multiplication for Transformers at
  Scale", arXiv 2208.07339. Frantar et al. 2022, "GPTQ: Accurate Post-Training Quantization for
  Generative Pre-trained Transformers", arXiv 2210.17323. Lin et al. 2023, "AWQ: Activation-aware
  Weight Quantization for LLM Compression and Acceleration", arXiv 2306.00978. Xiao et al. 2022,
  "SmoothQuant", arXiv 2211.10438. Jacob et al. 2017, "Quantization and Training of Neural Networks
  for Efficient Integer-Arithmetic-Only Inference", arXiv 1712.05877. Micikevicius et al. 2022, "FP8
  Formats for Deep Learning", arXiv 2209.05433. Rouhani et al. 2023, "Microscaling Data Formats for
  Deep Learning", arXiv 2310.10537.

### `llm.moe` — Mixture of experts: more parameters, same FLOPs per token
- Path: spine
- Promise: Implement a top-k router with load balancing, and compute total and active parameters,
  memory and FLOPs for an MoE model.
- Minutes: read 22 · practice 25
- Prerequisites: `tf.transformer-block`, `llm.pretraining`
- Objectives:
  - O1: Implement top-k gating with renormalised weights, accumulating expert outputs per token.
  - O2: Compute total and active parameters for an MoE config.
  - O3: Compute the auxiliary load-balancing loss and explain router collapse.
  - O4: Explain MoE's serving trade-off: memory for all experts, compute for the active ones, and
    communication when experts sit on different devices.
- Hook: An MoE layer with 8 experts and top-2 routing holds 8 MLPs but runs 2 per token: 4× the MLP
  parameters of a dense model with the same per-token MLP FLOPs.
- Socratic sequence:
  1. Q: Replace one MLP with 8 copies (experts) and send each token to 2 of them. Compared with the
     dense model, what happens to MLP parameters and to MLP FLOPs per token? → Parameters ×8, FLOPs
     ×2. Wrong: "FLOPs ×8" → Follow-up: how many experts does one token pass through?
  2. Q: At initialisation the router slightly prefers expert 3. Expert 3 gets more tokens and more
     gradient, improves, and is preferred even more. Where does this end? → Collapse onto a few
     experts. Hence a load-balancing loss. Wrong: "It balances itself out" → Follow-up: which
     experts improve fastest?
  3. Q: The Switch auxiliary loss is $E\sum_i f_iP_i$, where $f_i$ is the fraction of tokens routed
     to expert $i$ and $P_i$ its mean router probability. Its value under perfectly uniform routing,
     and under total collapse onto one expert? → 1 and $E$. Wrong: "0 when uniform" → Follow-up:
     substitute $f_i=P_i=1/E$.
  4. Q: An MoE has 46.7B total and 12.9B active parameters. Serving it at batch 1, is its memory
     closer to a 12.9B dense model or a 46.7B one? And its FLOPs per token? → Memory like 46.7B
     (93 GB in bf16). FLOPs like 12.9B. Wrong: "Memory like 12.9B" → Follow-up: the next token may
     route to any expert. Which experts must be in memory?
  5. Q: At batch 256, with each token picking 2 of 8 experts, how many experts get read each step?
     → In practice all 8, so the bandwidth advantage of batch 1 disappears. Wrong: "2" → Follow-up:
     what is the probability that a given expert receives none of 256 tokens, $(6/8)^{256}$?
- Outline:
  - The dense MLP becomes $E$ expert MLPs plus a router (a $d\to E$ linear layer). Each token goes
    to its top-$k$ experts, and their outputs are summed with renormalised router weights
    (Shazeer et al. 2017).
  - Total parameters grow with $E$. FLOPs grow with $k$.
  - Without balancing, routing collapses. Two remedies:
    - an auxiliary loss plus a capacity factor that drops overflow tokens (Switch, Fedus et al.
      2021);
    - bias-based balancing without an auxiliary loss (DeepSeek-V3).
  - Shared experts and many fine-grained experts are now common designs (DeepSeek-AI 2024).
  - Serving: all experts stay resident. Batch-1 decode reads only the routed experts. Large batches
    touch nearly all of them.
  - Expert parallelism places experts on different devices. Tokens then move with all-to-all
    communication (`sys.model-parallel`).
  - Experts don't line up neatly with human topics. Mixtral's authors found little domain
    specialisation (Jiang et al. 2024).
- Lab: Worked prediction: "$d=4096$, 32 layers, 8 SwiGLU experts with hidden size 14,336, top-2,
  GQA attention, vocabulary 32k untied. Before counting, guess the total and active parameters to
  one significant figure." → About 50B total and 10B active. The exact count is practice item 1.
  (No lab: a faithful router-collapse demo needs real expert training dynamics, per `labs.md` §2.)
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) The config above. Attention per layer: Q $4096^2$, K and V
     $4096\times1024$ each, O $4096^2$. Router $4096\times8$. Total and active parameters? → Expert
     $3\cdot4096\cdot14{,}336=176{,}160{,}768$. Per layer:
     $8\times$expert + 41,943,040 + 32,768 = 1,451,261,952. ×32, plus embeddings 262,144,000 =
     **46.7B total**. Active: $(2\times$expert + 41,943,040 + 32,768$)\times32$ + 262,144,000 =
     **12.9B** (±1%).
  2. [numeric] (O4) Memory for that model's weights in bf16? → 93.4 GB (±1%).
  3. [derivation-to-number] (O3) $E=8$. Every token goes to expert 1 with router probability 1.
     Switch auxiliary loss? → $8\cdot(1\cdot1)=8$. Under uniform routing: 1.
  4. [find-the-bug] (O1) `for e in range(E):` / `idx = (topk_idx == e).any(-1)` /
     `out[idx] = w[idx, e] * experts[e](x[idx])`. With $k=2$, quality is poor. Which line? → Line 3.
     It overwrites, so the second expert replaces the first. It must accumulate with `+=`, from a
     zero-initialised `out`.
  5. [choice] (O4) Why does an MoE need more accelerator memory than a dense model with equal FLOPs
     per token? → Every expert must be resident, because any token may route to any expert.
     Distractors: "Routing needs huge activations" — the router is tiny; "MoE uses fp32" — precision
     is independent of architecture; "The KV cache is bigger" — attention is unchanged.
  6. [free recall] (O3) What is router collapse? → A few experts win early, get more tokens and
     gradient, and win more. The rest go unused.
- Review cards:
  - What total vs active parameters each drive → total drives memory; active drives FLOPs per token
  - What happens without load balancing → routing collapses onto a few experts
  - Switch auxiliary loss under uniform routing → 1, its minimum
  - Why large-batch MoE decode loses its bandwidth edge → nearly every expert is hit every step
- Build: `moe.py`, an MoE layer with top-k routing, an auxiliary loss and a capacity factor. Checked
  by `pytest tests/test_moe.py`:
  - with $E=1$, $k=1$ it equals a dense MLP;
  - its outputs match a naive per-token loop (property test);
  - the auxiliary loss is 1 for uniform routing and $E$ for collapsed routing;
  - overflow tokens are dropped and counted;
  - the parameter counter matches the formula.

  (~120 min)
- Sources: Shazeer et al. 2017, "Outrageously Large Neural Networks: The Sparsely-Gated
  Mixture-of-Experts Layer", arXiv 1701.06538. Fedus, Zoph, Shazeer 2021, "Switch Transformers",
  arXiv 2101.03961. Lepikhin et al. 2020, "GShard", arXiv 2006.16668. Jiang et al. 2024, "Mixtral of
  Experts", arXiv 2401.04088. DeepSeek-AI 2024, "DeepSeek-V3 Technical Report", arXiv 2412.19437.

### `llm.inference` — Serving economics: prefill, decode and the batch that pays for both
- Path: spine
- Promise: Estimate time to first token, time per output token, maximum batch and cost per million
  tokens for a model on given hardware.
- Minutes: read 25 · practice 25
- Prerequisites: `tf.kv-cache`, `llm.quantization`
- Objectives:
  - O1: Compute time to first token (prefill, compute-bound) and time per output token (decode,
    memory-bound) from FLOPs and bandwidth.
  - O2: Compute the maximum number of concurrent sequences from the memory left for the KV cache.
  - O3: Compute throughput and cost per million output tokens.
  - O4: Explain what batching buys, and what continuous batching and paged KV memory each fix
    (mechanics in `sys.serving`).
  - O5: Plan a deployment against a latency SLA and a concurrency target.
- Hook: A 2,000-token prompt into an 8B model is 32 TFLOPs, about 0.06 s at 500 TFLOP/s effective.
  Each output token then reads 16 GB of weights: 8 ms at 2 TB/s. A 500-token answer takes 4 s for
  one user, and about the same for 64 users batched together.
- Socratic sequence:
  1. Q: 8B parameters and a 2,000-token prompt. How many prefill FLOPs, and how long at 500 TFLOP/s?
     → $2\cdot8\times10^9\cdot2000=3.2\times10^{13}$, which is 64 ms. Wrong: "2,000 reads of 16 GB"
     → Follow-up: in prefill, are the weights read once per token or once per pass?
  2. Q: Each output token reads 16 GB at 2 TB/s. How long per token, and for 500 tokens? → 8 ms;
     4 s. Wrong: "64 ms per token, like prefill" → Follow-up: how many tokens does one decode step
     produce, and how many FLOPs does it need?
  3. Q: 64 users decode together. Roughly how long is one step now, and what is the total throughput?
     → Still about 8 ms (plus the cache reads), so about 8,000 tokens/s. Wrong: "$64\times8$ ms" →
     Follow-up: in one step, are the weights read once or 64 times?
  4. Q: An 80 GiB accelerator. Weights take 15 GiB and overhead 5 GiB. Each 8k-token sequence needs
     1 GiB of KV cache. How many sequences fit at once? → 60. Wrong: "80" → Follow-up: what's left
     after weights and overhead?
  5. Q: In a static batch of 32, one request needs 2,000 output tokens and the rest need 50. What are
     31 slots doing for most of the batch's life? → Idle. Continuous batching admits new requests as
     old ones finish. Wrong: "Nothing's wrong" → Follow-up: when does a static batch end?
- Outline:
  - Time to first token is dominated by prefill, which grows with prompt length and is
    compute-bound.
  - Time per output token is set by decode, which is memory-bound.
  - Latency ≈ queue + time to first token + $n_{out}\times$ time per output token.
  - Throughput grows with batch size until compute binds or KV memory runs out. Memory left after
    weights, divided by cache per sequence, gives the batch ceiling.
  - Static batching wastes slots on finished sequences. Continuous batching schedules per step
    (Yu et al. 2022, Orca).
  - Reserving maximum-length cache per request fragments memory. PagedAttention allocates the cache
    in blocks (Kwon et al. 2023). Mechanics are in `sys.serving`.
  - Prefix caching reuses the KV of shared prompt prefixes. That's why providers charge less for
    cached input (`eng.cost-latency`).
  - Cost per token = accelerator price per hour ÷ tokens per hour. Quantization raises the batch
    ceiling and decode speed. MoE trades memory for FLOPs.
- Lab: `roofline` (challenge `fill-the-gpu`). Predict first: an 8B model at 8,192 context on one
  80 GB accelerator, with a bf16 KV cache. Can any weight precision reach 5,300 decode tokens/s? →
  No. The maximum is 2,956, because at this context the cache dominates the bytes read. The learner
  then finds a configuration that passes: fp8 KV and fp8 or int4 weights.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) 80 GiB accelerator; weights 15 GiB; overhead 5 GiB; KV 128 KiB per
     token ($L=32$, $n_{kv}=8$, $d_h=128$, bf16). Maximum concurrent 8,192-token sequences? → Each
     needs 1 GiB, so **60**.
  2. [numeric] (O3) The accelerator costs $2.50 per hour and sustains 2,500 output tokens/s. Cost per
     million output tokens? → $2.50/9 = $0.278 (±1%).
  3. [numeric] (O1) Batch-1 time-per-token floor for 8B in bf16 at 2 TB/s? → 8 ms, or 125 tokens/s.
  4. [short design] (O5) A chat product needs p95 time to first token under 500 ms and at least 30
     tokens/s per user, at 200 concurrent users, with an 8B model. Plan the deployment. Rubric:
     - compute the KV memory per user;
     - choose a quantization and a cache precision;
     - size the number of accelerators from the batch ceiling;
     - use continuous batching, and chunked prefill so long prompts don't stall decodes;
     - plan to load-test, not only calculate.
  5. [choice] (O4) Requests have very different output lengths, and in a static batch of 32 the
     accelerator sits mostly idle. Fix? → Continuous batching. Distractors: "A larger static batch"
     — more idle slots; "PagedAttention" — it fixes memory fragmentation, not scheduling;
     "Speculative decoding" — it speeds individual sequences but doesn't fill empty slots.
- Review cards:
  - What sets time to first token, and what sets time per output token → prefill compute; decode
    memory bandwidth
  - Maximum batch → (memory − weights − overhead) ÷ KV per sequence
  - What would happen to cost per token if the batch were 4× larger, with weight reads still
    dominating each step → roughly 4× cheaper
  - Why a bigger decode batch lowers cost per token → one read of the weights per step serves every
    sequence in the batch
  - Continuous batching vs paged KV → the first fixes scheduling, the second memory fragmentation
  - Cost per million tokens → price per hour ÷ (tokens/s × 3,600) × $10^6$
- Build: `serve_budget.py`: TTFT, TPOT, batch ceiling, throughput and cost per million tokens for a
  config and hardware spec. Checked by `pytest tests/test_serve.py`:
  - matches 12 fixture configs, including the `roofline` lab's witnesses;
  - property tests: cost per token never rises with batch size while memory-bound, and the batch
    ceiling never exceeds memory.

  (~60 min)
- Sources: Pope et al. 2022, "Efficiently Scaling Transformer Inference", arXiv 2211.05102. Kwon et
  al. 2023, "Efficient Memory Management for Large Language Model Serving with PagedAttention", SOSP,
  arXiv 2309.06180. Yu et al. 2022, "Orca: A Distributed Serving System for Transformer-Based
  Generative Models", OSDI.

## Boss exam
- Format: each exam has 24 items and takes about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). One exam on the spine and the elite path; two for a learner who also starts `llm.distillation` (below). This section gives the blueprint only.
- Blueprint: the scope is every `llm` lesson on the learner's path (`learning-system.md` §5.3). Spine: 10 lessons, at least 2 items each; 4 items from prerequisite tracks, 20 from `llm`. Elite path: 12 lessons, at least 2 items each; no items from prerequisite tracks, all 24 from `llm`. Prerequisite tracks: `tf`, `dl`, `ml`, `math`. An elite learner who also starts the elective `llm.distillation` has 13 lessons and takes two exams: `llm.pretraining` to `llm.dpo` (7 lessons, 7 items from `tf`, `dl`, `ml` and `math`), then `llm.reasoning-rl` to `llm.inference` (6 lessons, 7 items from `tf` and `math`).
- Objectives covered:
  - all spine objectives of `llm`;
  - for elite learners, `llm.data` O2 and `llm.test-time-compute` O1–O3;
  - earlier tracks: `tf.kv-cache` (cache bytes), `tf.transformer-block` (parameter count),
    `math.kl` (KL in nats), `dl.optimizers` (Adam state).
- Sample items:
  1. [derivation-to-number] Compute budget $6\times10^{23}$ FLOPs, Chinchilla rule. $N$ and $D$? →
     $N=\sqrt{6\times10^{23}/120}=7.07\times10^{10}$ (about 71B). $D=1.41\times10^{12}$ (±2%).
  2. [derivation-to-number] DPO with $\beta=0.2$. The policy-minus-reference log-ratio is +1.0 on
     the chosen response and +0.5 on the rejected one. Loss? → Margin $0.2\times0.5=0.1$; loss
     $\ln(1+e^{-0.1})=0.644$ (±0.003).
  3. [numeric] (`math.kl`) KL(Bernoulli(0.9) ‖ Bernoulli(0.5)) in nats? →
     $0.9\ln1.8+0.1\ln0.2=0.368$ (±0.003).

## Capstone
**Phase 4 capstone: one small model through its whole life.** About 20 h, on a laptop CPU plus at
most a few hours of any single GPU.

Brief: take a model you built from scratch through every stage this phase teaches, predicting
each stage's cost and outcome before you run it.
- Data: a public-domain corpus plus a generated arithmetic set.
- Train: your BPE tokenizer and a GPT of at most 20M parameters.
- Post-train: SFT, then GRPO, toward an instruction format and 3-digit addition.
- Make it cheap: quantize it and serve it with your KV-cached sampler.

Deliverables:
1. Repository. One command (`make all` or equivalent) reproduces every number from a fixed seed.
   All build tests from `tf` and `llm` pass.
2. Budget sheet. Predict FLOPs, memory and wall-clock time before each training run, then record
   the actuals.
3. Scaling sweep. Train 4 sizes at a fixed tokens-per-parameter ratio and fit $L(C)$. Predict a 5th
   size's loss, then train it and report the error.
4. Post-training. SFT with loss masking (LoRA or full), then GRPO on addition. Report held-out pass@1
   before and after, with 95% bootstrap intervals, and pass@k at $k\in\{1,4,16\}$.
5. Efficiency. Compare int8 against fp32/bf16: validation loss and pass@1 with intervals.
   Measure tokens/s with and without the KV cache, at batch 1 and batch 16.
6. Report, 2 pages:
   - what failed and how you found it (at least two bugs, with the symptom that exposed each);
   - what you would change at 100× the compute;
   - one claim you could not support.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Correctness | Tests fail or components were imported | Tests pass, but a component is copied rather than written | All components written from scratch, all tests pass | As 2, plus extra property tests that caught a real bug, documented |
| Prediction before measurement | No predictions recorded | Predictions recorded after the runs, or off by >3× | FLOPs and time predicted within 2× and memory within 30%; scaling extrapolation error reported | Predictions within 30%; extrapolation error explained by a named cause |
| Post-training | One stage missing | SFT and GRPO run, gain reported without intervals | Gain with 95% intervals; pass@k curve; reward-hacking check on the checker | As 2, plus an ablation (group size, KL coefficient, or difficulty filter) with intervals |
| Efficiency | Not measured | Numbers without a baseline | Quantization and cache effects measured against baselines, with the memory-bound reasoning stated | Measured speedups compared with the bandwidth model's prediction, and the gap explained |
| Report | Missing or a summary of the code | Describes what was done | States failures, their symptoms and fixes; one unsupported claim named | A reader could reproduce the decisions, not only the numbers |
