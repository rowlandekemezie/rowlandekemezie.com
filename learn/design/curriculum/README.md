# Curriculum map

Eighteen tracks in ten phases, joined by one prerequisite graph. This page is where the
Map screen and anyone building on the curriculum start. Every number and list below is computed
from the track files in this folder by `_check/overview.mjs`; after editing a track file, run

```sh
node learn/design/curriculum/_check/validate.mjs        # checks the track files, exits 1 on any error
node learn/design/curriculum/_check/overview.mjs --write # recomputes the blocks on this page
python3 learn/design/curriculum/_check/sec-numbers.py    # recomputes every number in sec.md
python3 learn/design/curriculum/_check/inf-numbers.py    # the same for inf.md; about a minute
```

The script rewrites only the blocks between `<!-- overview:… -->` markers; the prose around them is
written by hand.

Three paths run through the graph:

- **Spine.** The shortest path to job-ready: every learner who finishes the school has done it.
- **Elite.** The spine plus the lessons that research-engineer and research-scientist roles and
  frontier work need.
- **Elective.** Everything else. Each can be taken any time after its prerequisites.

Lesson hours are reading + practice + build for each lesson (decision C4 in `../decisions.md`).
Boss exams and capstones are counted separately. "Elite path h" is spine plus elite lessons; "All h"
adds electives.

## Ten phases, eighteen tracks

The track files: [`start`](start.md), [`math`](math.md), [`code`](code.md), [`ml`](ml.md),
[`dl`](dl.md), [`tf`](tf.md), [`llm`](llm.md), [`eng`](eng.md), [`evals`](evals.md),
[`sec`](sec.md), [`gen`](gen.md), [`mm`](mm.md), [`rl`](rl.md), [`sys`](sys.md), [`inf`](inf.md),
[`safety`](safety.md), [`research`](research.md), [`career`](career.md). Every track ends in a boss
exam; every phase from 1 to 9 ends in a capstone, which lives in one of its track files. Phase 0 has
none (decision C1).

`sec` (AI application security) and `inf` (inference engineering) are specialisms (decisions S1–S7).
Two lessons of each are on the main path and are examined with the host track, `eng` or `sys`. The
rest are electives for most learners and the core of a role route for two: AI security engineer and
inference engineer. On its route, each has its own exam and its own capstone.

<!-- overview:tracks -->
| Phase | Track | Lessons | Spine / elite / elective | Spine h | Elite path h | All h | Boss exam | Capstone |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | `start` How this school works | 2 | 2 / 0 / 0 | 0.7 | 0.7 | 0.7 | 10 min | none (decision C1) |
| 1 | `math` Math for ML | 18 | 16 / 2 / 0 | 19.4 | 22.2 | 22.2 | 80 min | — |
| 1 | `code` Numerical programming | 11 | 8 / 1 / 2 | 11.7 | 13.2 | 15.5 | 40 min | Phase 1, ~10 h |
| 2 | `ml` Learning from data | 16 | 12 / 2 / 2 | 19.7 | 22.3 | 24.9 | 40 min | Phase 2, ~12 h |
| 3 | `dl` Neural networks | 16 | 14 / 1 / 1 | 28.8 | 30.9 | 31.4 | 80 min | Phase 3, ~15 h |
| 4 | `tf` Transformers | 11 | 9 / 1 / 1 | 24.0 | 24.8 | 25.3 | 40 min | — |
| 4 | `llm` Training LLMs | 13 | 10 / 2 / 1 | 27.5 | 31.8 | 32.4 | 40 min | Phase 4, ~20 h |
| 5 | `eng` Building with models | 12 | 9 / 2 / 1 | 28.2 | 31.0 | 31.6 | 40 min | — |
| 5 | `evals` Evaluating LLM systems | 10 | 8 / 2 / 0 | 21.0 | 23.8 | 23.8 | 40 min | Phase 5, ~25 h |
| 5 | `sec` AI application security | 8 | 2 / 0 / 6 | 6.3 | 6.3 | 22.5 | in `eng`'s | its own, ~20 h, on its role route |
| 6 | `gen` Generative models | 7 | 5 / 1 / 1 | 10.3 | 12.5 | 13.0 | 40 min | — |
| 6 | `mm` Vision and multimodal | 7 | 3 / 2 / 2 | 7.0 | 9.8 | 11.1 | 40 min | — |
| 6 | `rl` Reinforcement learning | 7 | 5 / 1 / 1 | 11.2 | 15.1 | 15.8 | 40 min | Phase 6, ~20 h |
| 7 | `sys` ML systems | 12 | 9 / 3 / 0 | 22.2 | 29.6 | 29.6 | 40 min | Phase 7, ~24 h |
| 7 | `inf` Inference engineering | 7 | 2 / 0 / 5 | 6.8 | 6.8 | 23.1 | in `sys`'s | its own, ~20 h, on its role route |
| 8 | `safety` Safety and interpretability | 8 | 5 / 3 / 0 | 14.1 | 17.9 | 17.9 | 40 min | — |
| 8 | `research` Research skills | 8 | 3 / 5 / 0 | 13.6 | 19.2 | 19.2 | 40 min | Phase 8, ~30 h |
| 9 | `career` Getting hired and getting great | 11 | 9 / 1 / 1 | 34.8 | 39.4 | 40.0 | 40 min | Phase 9, ~12 h |
| | **All** | **184** | **131 / 29 / 24** | **307.3** | **357.4** | **399.9** | **11.5 h** | **~168 h** |

By phase:

| Phase | Tracks | Lessons | Spine h | Elite path h | All h | Exams | Capstone |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | `start` | 2 | 0.7 | 0.7 | 0.7 | 10 min | none (decision C1) |
| 1 | `math`, `code` | 29 | 31.1 | 35.4 | 37.6 | 120 min | ~10 h |
| 2 | `ml` | 16 | 19.7 | 22.3 | 24.9 | 40 min | ~12 h |
| 3 | `dl` | 16 | 28.8 | 30.9 | 31.4 | 80 min | ~15 h |
| 4 | `tf`, `llm` | 24 | 51.5 | 56.6 | 57.7 | 80 min | ~20 h |
| 5 | `eng`, `evals`, `sec` | 30 | 55.5 | 61.1 | 78.0 | 80 min | ~25 h |
| 6 | `gen`, `mm`, `rl` | 21 | 28.5 | 37.5 | 39.9 | 120 min | ~20 h |
| 7 | `sys`, `inf` | 19 | 29.0 | 36.4 | 52.7 | 40 min | ~24 h |
| 8 | `safety`, `research` | 16 | 27.6 | 37.1 | 37.1 | 80 min | ~30 h |
| 9 | `career` | 11 | 34.8 | 39.4 | 40.0 | 40 min | ~12 h |
<!-- /overview:tracks -->

## Time to job-ready and to frontier

The daily figures count lessons, boss exams and capstones. Review adds up to 15 minutes a day on
top (`../learning-system.md` §1.2). Capstone hours are the authors' estimates of working time, not
GPU time. The Phase 6 and Phase 8 capstones also have GPU budgets (at most 8 and 12 GPU-hours);
decision C10 requires each GPU capstone to offer a reduced variant that fits a free hosted notebook.

<!-- overview:time -->
| Path | Lessons h | Boss exams h | Capstones h | Total h | At 1 h a day | At 2 h a day |
| --- | --- | --- | --- | --- | --- | --- |
| Spine: zero to job-ready | 307.3 | 11.5 | 168 | 487 | 487 days, about 16.0 months | 243 days, about 8.0 months |
| Elite: zero to frontier | 357.4 | 13.5 | 168 | 539 | 539 days, about 17.7 months | 269 days, about 8.9 months |
| Everything, electives included | 399.9 | 14.2 | 208 | 622 | 622 days, about 20.4 months | 311 days, about 10.2 months |
<!-- /overview:time -->

## The order to take them in

The recommended order is computed from the prerequisite graph (decision C2). The interface shows
the next lesson on the learner's path and never tells them to finish one track before starting
another. The rule:

1. Phases in order. No lesson requires a lesson from a later phase, so this never breaks a
   prerequisite.
2. Where a phase summary says two tracks must interleave and the graph does not force it, the
   tracks advance together: the next lesson is the first ready one from the track the learner is
   least far through. No phase needs this now.
3. Everywhere else, prerequisites are placed when first needed: take the tracks in the brief's order and
   each track in file order, and before a lesson, place any prerequisite not yet placed. `math` and
   `code` interleave in Phase 1 this way (math lessons from `math.eigen` on require `code.numpy`),
   and `eng` and `evals` in Phase 5, because their prerequisite links force it.

<!-- overview:order -->
Spine: 131 lessons. Every lesson comes after all its prerequisites. No lesson needs a lesson from a later phase.

0. **Phase 0.** `start.method`, `start.map`. Then boss exam `start`.
1. **Phase 1.** `math.vectors`, `math.matrices`, `code.python`, `code.numpy`, `math.eigen`, `math.svd`, `math.derivatives`, `math.chain-rule`, `math.gradients`, `math.matrix-calculus`, `math.probability`, `math.bayes`, `math.expectation`, `math.gaussian`, `math.uncertainty`, `math.mle`, `math.entropy`, `math.kl`, `code.axes`, `code.broadcasting`, `code.einsum`, `code.floating-point`, `code.pytorch`, `code.training-loop`. Then boss exams `math`, `code` and the Phase 1 capstone (in `code.md`).
2. **Phase 2.** `ml.linear-regression`, `ml.gradient-descent`, `ml.logistic-regression`, `ml.multiclass`, `ml.features`, `ml.generalization`, `ml.regularization`, `ml.validation`, `ml.evaluation`, `ml.trees`, `ml.boosting`, `ml.pca`. Then boss exam `ml` and the Phase 2 capstone (in `ml.md`).
3. **Phase 3.** `dl.mlp`, `dl.backprop`, `dl.tensor-backprop`, `dl.init`, `dl.optimizers`, `dl.schedules`, `dl.normalization`, `dl.residuals`, `dl.training-diagnostics`, `dl.recipe`, `dl.cnn`, `dl.regularization`, `dl.transfer`, `dl.language-model`. Then boss exam `dl` and the Phase 3 capstone (in `dl.md`).
4. **Phase 4.** `tf.tokenization`, `tf.embeddings`, `tf.attention`, `tf.multi-head`, `tf.positional`, `tf.transformer-block`, `tf.gpt`, `tf.sampling`, `tf.kv-cache`, `llm.pretraining`, `llm.scaling-laws`, `llm.sft`, `llm.lora`, `llm.rlhf`, `llm.dpo`, `llm.reasoning-rl`, `llm.quantization`, `llm.moe`, `llm.inference`. Then boss exams `tf`, `llm` and the Phase 4 capstone (in `llm.md`).
5. **Phase 5.** `eng.cost-latency`, `evals.why`, `eng.prompting`, `eng.structured-output`, `eng.tool-use`, `eng.retrieval`, `eng.rag`, `eng.agents`, `eng.security`, `evals.metrics`, `evals.statistics`, `eng.production`, `evals.error-analysis`, `evals.datasets`, `evals.llm-judge`, `evals.contamination`, `evals.agentic`, `sec.identity`, `sec.sandbox`. Then boss exams `eng`, `evals` and the Phase 5 capstone (in `evals.md`).
6. **Phase 6.** `gen.objectives`, `gen.vae`, `gen.diffusion`, `gen.guidance`, `gen.latent-diffusion`, `mm.vit`, `mm.clip`, `mm.vlm`, `rl.mdp`, `rl.td`, `rl.policy-gradient`, `rl.actor-critic`, `rl.ppo`. Then boss exams `gen`, `mm`, `rl` and the Phase 6 capstone (in `rl.md`).
7. **Phase 7.** `sys.gpu`, `sys.roofline`, `sys.profiling`, `sys.training-memory`, `sys.distributed`, `sys.model-parallel`, `sys.parallelism-planning`, `sys.serving`, `sys.mlops`, `inf.engine`, `inf.load-testing`. Then boss exam `sys` and the Phase 7 capstone (in `sys.md`).
8. **Phase 8.** `safety.alignment`, `safety.red-teaming`, `safety.interp`, `safety.superposition`, `safety.sae`, `research.reading`, `research.experiments`, `research.reproducing`. Then boss exams `safety`, `research` and the Phase 8 capstone (in `research.md`).
9. **Phase 9.** `career.roles`, `career.portfolio`, `career.search`, `career.interviews`, `career.ml-theory`, `career.coding`, `career.ml-system-design`, `career.llm-system-design`, `career.behavioural`. Then boss exam `career` and the Phase 9 capstone (in `career.md`).

Elite path: the spine plus 29 lessons. Each ◆ lesson slots in after the spine lesson shown:

- ◆`math.hessian` after `math.matrix-calculus` (requires `math.matrix-calculus`, `math.eigen`, `code.numpy`)
- ◆`math.constrained` after `math.kl` (requires `math.gradients`, `math.kl`, `code.numpy`)
- ◆`code.testing-numerics` after `code.training-loop` (requires `code.training-loop`, `math.derivatives`)
- ◆`ml.calibration` after `ml.evaluation` (requires `ml.evaluation`, `ml.multiclass`)
- ◆`ml.nearest-neighbors` after `ml.pca` (requires `ml.generalization`, `code.broadcasting`)
- ◆`dl.rnn` after `dl.language-model` (requires `dl.language-model`, `math.eigen`)
- ◆`tf.long-context` after `tf.kv-cache` (requires `tf.positional`, `tf.kv-cache`)
- ◆`llm.data` after `llm.pretraining` (requires `llm.pretraining`)
- ◆`llm.test-time-compute` after `llm.reasoning-rl` (requires `llm.reasoning-rl`)
- ◆`eng.context-engineering` after `eng.agents` (requires `eng.agents`, `eng.cost-latency`)
- ◆`eng.adapt` after `eng.production` (requires `eng.rag`, `llm.lora`, `eng.cost-latency`, `evals.statistics`)
- ◆`evals.benchmarks` after `evals.agentic` (requires `evals.statistics`, `evals.contamination`, `evals.llm-judge`)
- ◆`evals.online` after `evals.agentic` (requires `evals.statistics`, `eng.production`)
- ◆`gen.flow-matching` after `gen.guidance` (requires `gen.guidance`, `math.gradients`)
- ◆`mm.self-supervised` after `mm.vit` (requires `mm.vit`, `math.entropy`)
- ◆`mm.native` after `mm.vlm` (requires `mm.vlm`, `gen.vae`, `tf.tokenization`)
- ◆`rl.llm` after `rl.ppo` (requires `rl.ppo`, `llm.reasoning-rl`, `llm.dpo`)
- ◆`sys.kernels` after `sys.profiling` (requires `sys.profiling`, `tf.attention`)
- ◆`sys.serving-fast` after `sys.serving` (requires `sys.serving`, `tf.sampling`, `llm.quantization`)
- ◆`sys.training-ops` after `sys.serving` (requires `sys.parallelism-planning`, `dl.training-diagnostics`)
- ◆`safety.circuits` after `safety.sae` (requires `safety.interp`, `tf.attention`)
- ◆`safety.oversight` after `safety.sae` (requires `safety.alignment`, `evals.llm-judge`)
- ◆`safety.control` after `safety.sae` (requires `safety.red-teaming`, `safety.oversight`, `eng.agents`)
- ◆`research.critique` after `research.reading` (requires `research.reading`, `evals.statistics`)
- ◆`research.debugging` after `research.reproducing` (requires `research.reproducing`, `dl.training-diagnostics`)
- ◆`research.scaling-proxies` after `research.reproducing` (requires `research.experiments`, `llm.scaling-laws`, `dl.optimizers`)
- ◆`research.writing` after `research.reproducing` (requires `research.experiments`)
- ◆`research.problems` after `research.reproducing` (requires `research.experiments`, `research.reading`)
- ◆`career.operating` after `career.behavioural` (requires `career.roles`, `research.experiments`)

Electives (24), any time after their prerequisites: ◇`code.profiling`, ◇`code.dataframes`, ◇`ml.kmeans`, ◇`ml.svm`, ◇`dl.cnn-architectures`, ◇`tf.encoders`, ◇`llm.distillation`, ◇`eng.multi-agent`, ◇`sec.threat-model`, ◇`sec.tool-supply-chain`, ◇`sec.data-poisoning`, ◇`sec.model-supply-chain`, ◇`sec.data-leakage`, ◇`sec.operations`, ◇`gen.gan`, ◇`mm.dense`, ◇`mm.audio`, ◇`rl.search`, ◇`inf.quantized-serving`, ◇`inf.multi-gpu`, ◇`inf.multi-tenant`, ◇`inf.autoscaling`, ◇`inf.operations`, ◇`career.offers`.

The orders written in the phase summaries, checked against the graph:

- `phases-0-3-summary.md`: 52 spine lessons; respects every prerequisite and lists every spine lesson of its phases. The computed order above puts 29 of 52 lessons in the same position.
- `phases-4-5-summary.md`: 38 spine lessons; respects every prerequisite and lists every spine lesson of its phases. The computed order above puts 28 of 38 lessons in the same position.
<!-- /overview:order -->

The test fixture named in decision C2 is the first of those two summary orders. The build should
test that the computed order respects every prerequisite and that the fixture does too. It should
not test that the two are identical: two valid orders can differ, and the summaries order lessons
by topic as well as by prerequisite.

## Seven roles, and the tracks each needs

`career.md` names seven roles (`career.roles`) and the three capstones a learner should lead with
for each (`career.portfolio`). The tracks a role needs are computed: the spine of every track in
the phases of those three capstones, plus the career track, plus every track those lessons reach
through the graph. Hours are the full spine of each needed track, its boss exam and the three
capstones. Research-engineer and research-scientist candidates should take the elite path
(`phases-6-9-summary.md`); the table counts the spine only. The two specialist roles also take every
lesson of their specialism and whatever it needs (decision S5).

<!-- overview:roles -->
The elite path adds 29 lessons and 50.1 h over the spine; the most in `sys` (7.4 h), `research` (5.7 h), `career` (4.7 h).

| Role | Hired for | Capstones to lead with | Tracks skipped on the way | Lessons h | Exams h | Capstones h | Total h |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ML engineer | End-to-end ownership, data and metric judgement, reliability | Phase 2, Phase 7, Phase 5 | `gen`, `mm`, `rl`, `safety`, `research` | 251.1 | 8.2 | 61 | 320 |
| AI engineer | Shipping LLM features that measurably work, within cost and latency | Phase 5, Phase 7, Phase 4 | `gen`, `mm`, `rl`, `safety`, `research` | 251.1 | 8.2 | 69 | 328 |
| Research engineer | Implementing and scaling ideas correctly and fast | Phase 4, Phase 7, Phase 8 | `sec`, `gen`, `mm` | 283.7 | 10.2 | 74 | 368 |
| Research scientist | Choosing problems and producing original findings | Phase 8, Phase 6, Phase 4 (Phase 8 with an original extension) | `sec`, `inf` | 294.2 | 11.5 | 70 | 376 |
| Applied scientist | Modelling plus rigorous offline and online experimentation | Phase 2, Phase 8, Phase 5 | `gen`, `mm`, `inf` | 283.1 | 10.2 | 67 | 360 |
| AI security engineer | Finding how a system can be made to do harm, and fixing it in code rather than in a prompt | `sec` track, Phase 5, Phase 7 | `gen`, `mm`, `rl`, `research` | 270.7 | 8.8 | 69 | 349 |
| Inference engineer | Latency and cost per token under real load, with quality held | `inf` track, Phase 7, Phase 4 | `sec`, `gen`, `mm`, `rl`, `safety`, `research` | 263.9 | 8.8 | 64 | 337 |
<!-- /overview:roles -->

## Where the graph is narrow

A lesson many others depend on is where a weak foundation costs the most: a learner who fails it
meets the gap again in every lesson below it. These lessons need the strongest placement items, and
their repairs should come first on Today (`../learning-system.md` §1.2). The longest chain sets the least
time a learner needs to reach its last lesson, however they reorder the rest.

<!-- overview:graph -->
Edges: 433 prerequisite links among 184 lessons. `start.map` precedes all 182 lessons after Phase 0, so it is left out below.

| Lesson | Path | Lessons that depend on it, directly | ... at any distance |
| --- | --- | --- | --- |
| `math.vectors` | spine | 5 | 174 |
| `code.python` | spine | 2 | 173 |
| `code.numpy` | spine | 21 | 172 |
| `math.derivatives` | spine | 4 | 159 |
| `math.matrices` | spine | 4 | 158 |
| `math.probability` | spine | 6 | 155 |
| `math.eigen` | spine | 5 | 155 |
| `math.chain-rule` | spine | 3 | 155 |
| `math.expectation` | spine | 10 | 153 |
| `math.gaussian` | spine | 3 | 152 |
| `math.gradients` | spine | 5 | 149 |
| `math.mle` | spine | 4 | 149 |

Most direct dependants: `code.numpy` (21), `evals.statistics` (14), `math.expectation` (10), `tf.sampling` (9), `tf.kv-cache` (9), `dl.optimizers` (8).

Longest prerequisite chain: 40 lessons, from `start.method` to `sec.threat-model`:

`start.method` → `start.map` → `code.python` → `code.numpy` → `math.probability` → `math.expectation` → `math.gaussian` → `math.mle` → `ml.linear-regression` → `ml.gradient-descent` → `ml.logistic-regression` → `ml.multiclass` → `dl.mlp` → `dl.backprop` → `dl.tensor-backprop` → `dl.init` → `dl.normalization` → `dl.residuals` → `dl.training-diagnostics` → `dl.recipe` → `dl.language-model` → `tf.tokenization` → `tf.embeddings` → `tf.attention` → `tf.multi-head` → `tf.transformer-block` → `tf.gpt` → `tf.sampling` → `tf.kv-cache` → `llm.quantization` → `llm.inference` → `eng.cost-latency` → `eng.prompting` → `eng.structured-output` → `eng.tool-use` → `eng.agents` → `eng.security` → `sec.identity` → `sec.sandbox` → `sec.threat-model`

Longest chain by minutes: 87.8 h over 40 lessons, ending at `sec.threat-model`:

`start.method` → `start.map` → `code.python` → `code.numpy` → `math.derivatives` → `math.chain-rule` → `math.gradients` → `math.matrix-calculus` → `ml.linear-regression` → `ml.gradient-descent` → `ml.logistic-regression` → `ml.multiclass` → `dl.mlp` → `dl.backprop` → `dl.tensor-backprop` → `dl.init` → `dl.normalization` → `dl.residuals` → `dl.training-diagnostics` → `dl.recipe` → `dl.language-model` → `tf.tokenization` → `tf.embeddings` → `tf.attention` → `tf.multi-head` → `tf.transformer-block` → `tf.gpt` → `tf.sampling` → `tf.kv-cache` → `llm.quantization` → `llm.inference` → `eng.cost-latency` → `eng.prompting` → `eng.structured-output` → `eng.tool-use` → `eng.agents` → `eng.security` → `sec.identity` → `sec.sandbox` → `sec.threat-model`
<!-- /overview:graph -->

## What the content check finds

The result of the last run of `_check/validate.mjs`, by check and track file. Errors fail the
build; warnings are for a person to read. Each check, and the outcome or decision it enforces, is
listed at the top of the script.

<!-- overview:check -->
184 lessons; 0 errors, 0 warnings.

| Check | Severity | Count | Where |
| --- | --- | --- | --- |
<!-- /overview:check -->
