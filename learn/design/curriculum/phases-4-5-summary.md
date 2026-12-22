# Phases 4–5: summary

Five tracks take a learner from "trains and debugs a deep network" to "builds a GPT from scratch,
explains every stage of post-training, and ships an LLM feature with a measured baseline":
`tf` and `llm` (Phase 4, language models), `eng` and `evals` (Phase 5, AI engineering), and the
specialism `sec` (Phase 5, AI application security). 54 lessons.
Every lesson has a Socratic sequence (3–7 steps, each wrong answer met by a follow-up question),
testable objectives each assessed by at least one practice item, practice ordered hardest first with
at least half non-recognition items, at least four review cards including "why" and "what would
happen if" cards, a build or a stated "none", and primary sources (checked by script).

## Hours

Lesson hours count reading + practice + build. Core hours cover every lesson in a track; spine hours
cover spine lessons only; the elite path is spine plus elite lessons. Boss exams and capstones are
counted separately below.

| Phase | Track | Lessons (spine / elite / elective) | Spine h | Elite path h | Core h |
|---|---|---|---|---|---|
| 4 | `tf` | 11 (9 / 1 / 1) | 24.0 | 24.8 | 25.3 |
| 4 | `llm` | 13 (10 / 2 / 1) | 27.5 | 31.8 | 32.4 |
| 5 | `eng` | 12 (9 / 2 / 1) | 28.2 | 31.0 | 31.6 |
| 5 | `evals` | 10 (8 / 2 / 0) | 21.0 | 23.8 | 23.8 |
| 5 | `sec` | 8 (2 / 0 / 6) | 6.3 | 6.3 | 22.5 |
| | **Total** | **54 (38 / 7 / 9)** | **107.0** | **117.7** | **135.6** |

Assessments, not in the table:

| Item | Time |
|---|---|
| Boss exams: `tf`, `llm`, `eng`, `evals`, each 24 items and about 40 minutes (`learning-system.md` §6.3). An elite learner who also starts `llm.distillation` takes two `llm` exams (+40 min). `sec`'s two spine lessons are examined in `eng`'s exam, which becomes two exams on the elite path (+40 min); on the AI security route `sec` has its own (decision S3). | about 2.7 h |
| Capstone Phase 4, one small model through its whole life (in `llm.md`) | about 20 h |
| Capstone Phase 5, ship an LLM feature with an eval suite and a measured baseline (in `evals.md`) | about 25 h |
| Track capstone, break a multi-tenant assistant and fix it (in `sec.md`), on the AI security route only | about 20 h |

Spine through Phases 4–5 with exams and capstones: about 155 hours. At 10 hours a week, about 16
weeks. Builds are most of it (about 78 of the 107 spine lesson hours), because the exit competences
are things a learner implements, not recognises.

## Lessons per track, in prerequisite order

Minutes = read + practice + build.

### `tf` (Phase 4)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `tf.tokenization` | Tokenizers decide what the model can see | spine | 231 | `dl.language-model` |
| `tf.embeddings` | An embedding is a lookup table you train | spine | 30 | `tf.tokenization`, `math.matrices`, `dl.mlp` |
| `tf.attention` | Attention is a soft dictionary lookup | spine | 170 | `tf.embeddings`, `math.vectors`, `math.probability`, `dl.backprop` |
| `tf.multi-head` | Many small heads beat one big one | spine | 128 | `tf.attention` |
| `tf.positional` | Attention can't see word order until you give it positions | spine | 102 | `tf.attention` |
| `tf.transformer-block` | The residual stream is the model's working memory | spine | 137 | `tf.multi-head`, `tf.positional`, `dl.residuals`, `dl.normalization` |
| `tf.gpt` | Build GPT: 300 lines that learn to write | spine | 350 | `tf.transformer-block`, `tf.tokenization`, `dl.optimizers`, `dl.training-diagnostics` |
| `tf.sampling` | Decoding turns probabilities into text, and every rule has a failure | spine | 98 | `tf.gpt` |
| `tf.kv-cache` | Generation is memory-bound: the KV cache | spine | 195 | `tf.sampling`, `tf.multi-head` |
| `tf.long-context` | A long context window isn't long-context ability | elite | 44 | `tf.positional`, `tf.kv-cache` |
| `tf.encoders` | Encoders still win at embedding and ranking | elective | 33 | `tf.transformer-block` |

### `llm` (Phase 4)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `llm.pretraining` | Pretraining is next-token prediction at a scale you must budget | spine | 175 | `tf.gpt`, `dl.optimizers`, `dl.schedules` |
| `llm.data` | The dataset is most of the model | elite | 162 | `llm.pretraining` |
| `llm.scaling-laws` | Loss is predictable: spend compute where the power law says | spine | 167 | `llm.pretraining` |
| `llm.sft` | Supervised fine-tuning teaches format, not facts | spine | 130 | `llm.pretraining` |
| `llm.lora` | LoRA: train 0.2% of the weights, keep most of the gain | spine | 225 | `llm.sft`, `ml.pca` |
| `llm.rlhf` | RLHF: learn a reward from comparisons, then optimise it on a leash | spine | 140 | `llm.sft`, `math.kl`, `math.expectation` |
| `llm.dpo` | DPO: the reward model was inside the policy all along | spine | 137 | `llm.rlhf` |
| `llm.reasoning-rl` | Reasoning models are trained on answers a program can check | spine | 230 | `llm.rlhf`, `tf.sampling` |
| `llm.test-time-compute` | Spend inference compute: samples, votes and verifiers | elite | 100 | `llm.reasoning-rl` |
| `llm.distillation` | A large model's outputs make a better dataset | elective | 33 | `llm.sft`, `math.kl` |
| `llm.quantization` | Quantization: fewer bits per weight, and where the error hides | spine | 167 | `llm.pretraining`, `tf.kv-cache` |
| `llm.moe` | Mixture of experts: more parameters, same FLOPs per token | spine | 167 | `tf.transformer-block`, `llm.pretraining` |
| `llm.inference` | Serving economics: prefill, decode and the batch that pays for both | spine | 110 | `tf.kv-cache`, `llm.quantization` |

### `eng` (Phase 5)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `eng.cost-latency` | Every call has a price and a clock: budget both before you build | spine | 131 | `llm.inference`, `tf.sampling` |
| `eng.prompting` | A prompt is a specification: test it like code | spine | 132 | `eng.cost-latency`, `evals.why` |
| `eng.structured-output` | Structured output: make invalid JSON impossible, not unlikely | spine | 160 | `eng.prompting`, `tf.sampling` |
| `eng.tool-use` | Tool use: the model writes the call, your code runs it | spine | 162 | `eng.structured-output` |
| `eng.retrieval` | Retrieval is a ranking problem: measure recall before adding an LLM | spine | 197 | `tf.embeddings`, `ml.evaluation` |
| `eng.rag` | RAG: the generator can't use a passage it never saw | spine | 290 | `eng.retrieval`, `eng.prompting` |
| `eng.agents` | Agents: twenty steps at 95% each succeed 36% of the time | spine | 230 | `eng.tool-use`, `eng.structured-output` |
| `eng.context-engineering` | Context is the agent's memory, and you pay for it every step | elite | 130 | `eng.agents`, `eng.cost-latency` |
| `eng.security` | Prompt injection: assume the model obeys the attacker, then limit what it can reach | spine | 230 | `eng.agents`, `eng.rag` |
| `eng.production` | Production: version everything, trace every call, gate every change on the eval | spine | 162 | `eng.security`, `evals.statistics` |
| `eng.adapt` | Prompt, retrieve or fine-tune: decide by what's missing, then by the bill | elite | 38 | `eng.rag`, `llm.lora`, `eng.cost-latency`, `evals.statistics` |
| `eng.multi-agent` | Multi-agent systems buy clean contexts and parallel time, not lower bills | elective | 33 | `eng.agents` |

### `evals` (Phase 5)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `evals.why` | Evals: the fix you checked by eye broke cases you never looked at | spine | 93 | `ml.evaluation`, `math.uncertainty`, `tf.sampling` |
| `evals.error-analysis` | Error analysis: read 100 traces before you write a metric | spine | 165 | `evals.why`, `eng.rag` |
| `evals.metrics` | Metrics: pick the one that fails when your product fails | spine | 137 | `evals.why`, `ml.evaluation`, `eng.retrieval` |
| `evals.datasets` | An eval set is a sample: size it, stratify it, keep it out of the prompt | spine | 130 | `evals.error-analysis`, `evals.metrics`, `math.uncertainty` |
| `evals.llm-judge` | An LLM judge is a classifier: measure its error rates before you trust its scores | spine | 170 | `evals.datasets`, `evals.metrics`, `math.bayes` |
| `evals.statistics` | Is the gain real? Paired differences, clustered items and the 20-prompt trap | spine | 235 | `evals.metrics`, `math.uncertainty` |
| `evals.contamination` | Contamination: on a benchmark the model trained on, the score measures memory | spine | 130 | `evals.datasets`, `llm.pretraining`, `ml.validation` |
| `evals.agentic` | Agent evals: grade the end state, and run each task more than once | spine | 200 | `eng.agents`, `eng.rag`, `evals.llm-judge`, `evals.statistics` |
| `evals.benchmarks` | Reading a leaderboard: what a 2-point lead and an Elo gap can't tell you | elite | 130 | `evals.statistics`, `evals.contamination`, `evals.llm-judge` |
| `evals.online` | Online evals: an offline gain is a hypothesis until users confirm it | elite | 40 | `evals.statistics`, `eng.production` |

### `sec` (Phase 5, specialism)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `sec.identity` | The agent borrows the user's authority, narrowed to the task, and code checks every action | spine | 168 | `eng.security`, `eng.tool-use` |
| `sec.sandbox` | A sandbox is a list of what the code can't reach: secrets, files, network, kernel, time | spine | 208 | `sec.identity`, `eng.security` |
| `sec.threat-model` | Threat-model the whole application: list the paths before you list the attacks | elective | 166 | `sec.identity`, `sec.sandbox`, `math.expectation` |
| `sec.tool-supply-chain` | Third-party tools: the description you approved is a prompt someone else can edit | elective | 144 | `sec.identity`, `sec.sandbox` |
| `sec.data-poisoning` | Poisoned documents and memories: five out of millions are enough | elective | 166 | `eng.security`, `eng.rag`, `math.bayes` |
| `sec.model-supply-chain` | Model files: loading one can run code, and a signature says nothing about behaviour | elective | 164 | `sec.sandbox`, `llm.sft`, `code.pytorch` |
| `sec.data-leakage` | One customer message, eight copies: keep tenants apart in stores, caches and timing | elective | 168 | `sec.identity`, `eng.rag`, `eng.production`, `tf.kv-cache`, `llm.inference`, `math.uncertainty` |
| `sec.operations` | Abuse, alarms and the off switch: the numbers to know before the incident | elective | 168 | `sec.identity`, `eng.production`, `eng.cost-latency`, `math.bayes` |

## The spine path, in recommended order

`eng` and `evals` interleave: `evals.why` comes before `eng.prompting`, the eval-building lessons
come after the learner has a RAG agent to evaluate, and `evals.statistics` comes before
`eng.production`, whose CI gate needs paired intervals. This order respects every prerequisite, and
no spine lesson depends on an elite or elective lesson (both checked by script). Elite lessons,
marked ◆, slot in where shown; electives, marked ◇, can be taken any time after their prerequisites.

1. **Phase 4, transformers.** `tf.tokenization`, `tf.embeddings`, `tf.attention`, `tf.multi-head`,
   `tf.positional`, `tf.transformer-block`, `tf.gpt`, `tf.sampling`, `tf.kv-cache`,
   ◆`tf.long-context`, ◇`tf.encoders`. Then the `tf` boss exam.
2. **Phase 4, language models.** `llm.pretraining`, ◆`llm.data`, `llm.scaling-laws`, `llm.sft`,
   `llm.lora`, `llm.rlhf`, `llm.dpo`, `llm.reasoning-rl`, ◆`llm.test-time-compute`,
   ◇`llm.distillation`, `llm.quantization`, `llm.moe`, `llm.inference`. Then the `llm` boss exam
   and the Phase 4 capstone.
3. **Phase 5, building.** `evals.why`, `eng.cost-latency`, `eng.prompting`,
   `eng.structured-output`, `eng.tool-use`, `eng.retrieval`, `eng.rag`, `eng.agents`,
   ◆`eng.context-engineering`, `eng.security`, `sec.identity`, `sec.sandbox`.
4. **Phase 5, measuring.** `evals.error-analysis`, `evals.metrics`, `evals.datasets`,
   `evals.llm-judge`, `evals.statistics`, `eng.production`, `evals.contamination`,
   `evals.agentic`, ◆`eng.adapt`, ◆`evals.benchmarks`, ◆`evals.online`, ◇`eng.multi-agent`. Then
   the `eng` and `evals` boss exams and the Phase 5 capstone.
5. **Phase 5, security (the AI security engineer's route).** ◇`sec.threat-model`, ◇`sec.tool-supply-chain`, ◇`sec.data-poisoning`, ◇`sec.model-supply-chain`, ◇`sec.data-leakage`, ◇`sec.operations`.
   Then the `sec` boss exam and the track capstone.

Entry from Phase 3 runs through `dl.language-model` (→ `tf.tokenization`), `dl.mlp` and
`dl.backprop` (→ `tf.embeddings`, `tf.attention`), `dl.residuals` and `dl.normalization`
(→ `tf.transformer-block`), `dl.optimizers` and `dl.training-diagnostics` (→ `tf.gpt`,
`llm.pretraining`), and `dl.schedules` (→ `llm.pretraining`). From Phases 1–2: `math.kl` and `math.expectation` (→ `llm.rlhf`), `ml.pca`
(→ `llm.lora`), `ml.evaluation`, `ml.validation`, `math.uncertainty` and `math.bayes` (→ `evals`).

Exit into later phases: `rl` requires `llm.rlhf`, `llm.dpo` and `llm.reasoning-rl`; `sys` requires
`llm.inference`, `llm.moe`, `llm.quantization`, `tf.kv-cache` and `evals.statistics`; `safety`
requires `eng.security`, `eng.agents`, `evals.llm-judge` and `evals.statistics`; `career`'s
interview lessons require `eng.rag`, `eng.agents`, `eng.security`, `evals.llm-judge` and
`evals.statistics`. Every one of those ids exists with that spelling.

## Decisions that cross track boundaries
- **`tf.language-modeling` was cut.** `dl.language-model` (Phase 3, spine) already teaches next-token
  NLL, perplexity, smoothing and a bigram baseline. The one idea it lacked, comparing models in bits
  per byte, moved into `tf.tokenization` (new objective O5, Socratic step 6, a practice item and a
  review card). `tf` now opens with tokenization, as the Phases 0–3 summary expects.
- **RL ordering.** `llm.rlhf` teaches what Phase 4 needs itself: REINFORCE with a baseline for the
  contextual bandit an LLM is in (the prompt is the context, the whole completion is one action, the
  reward arrives at the end), and the KL-regularised objective, including why feeding the penalised
  reward into REINFORCE gives the exact gradient. `llm.reasoning-rl` reuses it for GRPO's group-mean
  baseline. `rl` then generalises to MDPs, credit assignment, value functions and PPO, and requires
  `llm.rlhf`.
- **Duplicates of `sys` lessons were cut from Phase 4:** FlashAttention internals (→ `sys.kernels`),
  speculative decoding (→ `sys.serving-fast`), training stability and loss spikes
  (→ `sys.training-ops`). `llm.inference` teaches serving economics and leaves continuous batching
  and paged KV caches to `sys.serving`.
- **`eng.retrieval` was split out of `eng.rag`,** so retrieval metrics are learned before any
  generation is involved, and `evals.metrics` can build on them.
- **`evals` builds add up to `evalkit`,** a small eval runner (datasets, graders, metrics, judges,
  statistics, agent sandbox) the learner then uses in the Phase 5 capstone.
- **Warmup is taught once, in `dl.schedules`.** `llm.pretraining` had repeated its Adam-at-step-1
  question. That step now teaches why a cosine run can't be extended, and the lesson's schedule
  item and build use warmup–stable–decay.
- **One real checkpoint before Phase 5.** `llm.lora`'s build ends by applying the learner's LoRA
  wrapper to a pinned open-weight model of about 0.5B parameters through its own chat template, on
  the learner's GPU or a free hosted notebook (C3). Until then every model in the curriculum is
  one the learner built.

## Labs

### Lab ids used that are not in the brief's seed list
All four are already specified in `labs.md`; no new lab ids are proposed here.

| Id | Used by | Why it is needed |
|---|---|---|
| `rlhf-kl` | `llm.rlhf` (`collapse`), `llm.dpo` (`closed-form`) | Shows the KL-regularised optimum on a small table of responses, so the learner sees the policy collapse onto the reward model's favourite as β falls, and checks DPO's closed form. |
| `policy-gradient` | `llm.reasoning-rl` (`positive-reward`) | REINFORCE on a triangle: with every reward positive and no baseline, bad samples become more likely, the failure GRPO's group baseline fixes. |
| `base-rate` | `evals.metrics` (`fraud` challenge, framed as a guardrail classifier) | Precision at low prevalence: a classifier with AUC 0.96 can't reach 50% precision at 60% recall when positives are 0.5% of traffic. |
| `training-doctor` | `tf.gpt` (`flat-loss`) | Diagnosing a GPT whose loss sits at $\ln V$ uses the recorded-run diagnosis lab from Phase 3. |

The seed id `kv-cache-calculator` is not used: the lab designer merged it into `roofline`, which
`tf.kv-cache` (`batch-one`), `tf.long-context` (context control) and `llm.inference`
(`fill-the-gpu`) use.

### Departures from the coverage table in `labs.md` §8
- `tf.transformer-block` uses a worked prediction; the `attention-lab` `scale` challenge moved to
  `tf.attention`, where $1/\sqrt d$ is derived.
- `llm.inference` uses `roofline`'s `fill-the-gpu` challenge, because `batch-one` is already
  `tf.kv-cache`'s prediction.
- `eng.prompting` uses `eval-significance`'s paired-versus-unpaired step, because `rerun` is now
  `evals.why`'s prediction and `evals.why` comes first.
- `eng.tool-use` and `eng.agents` use worked predictions; `agent-loop` (`trifecta`) is anchored in
  `eng.security`, where the trifecta is taught. `eng.tool-use` and `evals.agentic` use the
  `agent-loop` trace view.
- `rag-retrieval`'s `exact-code` prediction is in `eng.retrieval` (the new split lesson), with the
  `mrr` challenge; `eng.rag` uses `recall-90` and `diagnose`.
- `evals.metrics` uses `base-rate`'s `fraud` challenge instead of `roc-or-pr`, which `ml.evaluation`
  already uses.
- Labs the lab designer cut (constrained decoding, judge bias, MoE routing) are replaced by worked
  predictions in `eng.structured-output`, `evals.llm-judge` and `llm.moe`.

Every lab reference in the four track files states the learner's prediction before the lab is
touched, and every lesson without a lab has a worked prediction in its place.

## Conventions used in these files
- Builds are Python, checked by pytest and Hypothesis property tests; each Build ends with
  "(~N min)", as in the other tracks. Every `eng` and `evals` build runs offline against a mock
  model through a thin provider-agnostic adapter; a real provider is optional.
- Practice item types are limited to those in the brief. Items carry the objectives they assess.
- Sources list only works whose existence and identifiers are certain; some lessons cite fewer
  sources rather than guess. Two cited titles contain banned words ("robust" in Malkov and Yashunin
  2016, "Holistic" in Liang et al. 2022), so the voice lint should skip Sources.
- Prices in examples are round illustrative numbers ($3 per million input tokens, $15 per million
  output), not any provider's current price list.
- Content that will date within a year (C14). When these become lesson files they need `verified`
  and `volatile: true`: `eng.cost-latency` (prices, cache discounts, batch APIs, thinking budgets),
  `eng.structured-output` (provider JSON and schema modes), `eng.tool-use` (MCP, provider-hosted
  tools), `eng.production` (model snapshots and aliases), `evals.benchmarks` (arenas and
  leaderboards). Named models in `llm.moe`, `llm.reasoning-rl` and `tf.long-context` (Mixtral,
  DeepSeek, Gemma 2, Jamba) are examples of mechanisms, and the mechanisms will outlast them.
