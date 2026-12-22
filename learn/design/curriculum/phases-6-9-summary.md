# Phases 6–9: summary

Tracks: `gen`, `mm`, `rl` (Phase 6, beyond text); `sys` (Phase 7, systems); `inf` (Phase 7, the inference engineering specialism); `safety`, `research` (Phase 8, frontier); `career` (Phase 9).

Hours in every track file count reading + practice + build for each lesson. Core hours cover every lesson in a track (spine, elite and elective); spine hours cover spine lessons only. Build minutes are the learner's working time, not unattended compute, and appear as "(~N min)" at the end of each Build field. Boss exams and capstones are counted below, separately.

## Totals

| Track | Phase | Lessons | Core h | Spine h | Spine + elite h | Boss exam | Capstone |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `gen` | 6 | 7 | 13.0 | 10.4 | 12.5 | 40 min | — |
| `mm` | 6 | 7 | 11.1 | 7.0 | 9.8 | 40 min | — |
| `rl` | 6 | 7 | 15.8 | 11.2 | 15.1 | 40 min | Phase 6: ~20 h, ≤ 8 GPU-hours on one 24 GB GPU |
| `sys` | 7 | 12 | 29.6 | 22.2 | 29.6 | 40 min | Phase 7: ~24 h (plan + engine or FSDP run) |
| `inf` | 7 | 7 | 23.1 | 6.8 | 6.8 | in `sys`'s; 40 min on its role route | Track capstone, ~20 h, on its role route |
| `safety` | 8 | 8 | 18.0 | 14.1 | 18.0 | 40 min | — |
| `research` | 8 | 8 | 19.2 | 13.6 | 19.2 | 40 min | Phase 8: ~30 h, ≤ 12 GPU-hours |
| `career` | 9 | 11 | 40.0 | 34.8 | 39.4 | 40 min (the mock loop is the capstone) | Phase 9: ~12 h on top of the career builds it reuses |
| **All** | 6–9 | **67** | **169.7** | **120.0** | **150.4** | **4.7 h** | **~86 h** |

From the minutes: core 10,182 min; spine 7,199 min; elite lessons 1,828 min; electives 1,155 min.

- Spine learner through Phases 6–9: 120.0 h of lessons + 4.7 h of boss exams + ~86 h of capstones ≈ 210.7 h.
- Elite learner: 150.4 h + 5.3 h (two `sys` exams, decision S3) + ~86 h ≈ 241.8 h.
- Everything, electives and the `inf` track capstone included: 169.7 h + 5.3 h + ~106 h ≈ 281.0 h.

Capstone hours are estimates of learner working time; the GPU budgets are stated in each capstone brief.

## The two paths

**Spine** (41 lessons, 120.0 h; what every learner who finishes the school has done):

1. `gen`: `gen.objectives` → `gen.vae` → `gen.diffusion` → `gen.guidance` → `gen.latent-diffusion`
2. `mm`: `mm.vit` → `mm.clip` → `mm.vlm`
3. `rl`: `rl.mdp` → `rl.td` → `rl.policy-gradient` → `rl.actor-critic` → `rl.ppo` → Phase 6 capstone
4. `sys`: `sys.gpu` → `sys.roofline` → `sys.profiling` → `sys.training-memory` → `sys.distributed` → `sys.model-parallel` → `sys.parallelism-planning` → `sys.serving` → `sys.mlops`, then `inf`: `inf.engine` → `inf.load-testing` → Phase 7 capstone
5. `safety`: `safety.alignment` → `safety.red-teaming` → `safety.interp` → `safety.superposition` → `safety.sae`
6. `research`: `research.reading` → `research.experiments` → `research.reproducing` → Phase 8 capstone
7. `career`: `career.roles` → `career.portfolio` → `career.search` → `career.interviews` → `career.ml-theory` → `career.coding` → `career.ml-system-design` → `career.llm-system-design` → `career.behavioural` → Phase 9 capstone

`gen`, `mm` and `rl` can run in parallel after Phase 5, except that `mm.vlm` and `mm` as a whole require `gen.vae`. `rl` starts from `llm.rlhf`: `rl.mdp` and `rl.policy-gradient` list it as a prerequisite, because Phase 4 derives the one-action policy gradient and the KL-regularised objective, and `rl` picks up from there with many steps, credit assignment and value functions (C15). `rl.llm` also requires `llm.reasoning-rl` and `llm.dpo`, and `rl.search` requires `llm.test-time-compute`. `safety` requires `rl.ppo`. `career.roles` can be read at any point in the school; the interview lessons need the lessons they examine.

**Elite** (spine plus 16 lessons, +30.5 h). The elite path is for learners aiming at research-engineer and research-scientist roles; `research` is its centre.

- Phase 6: `gen.flow-matching`, `mm.self-supervised`, `mm.native`, `rl.llm`
- Phase 7: `sys.kernels`, `sys.serving-fast`, `sys.training-ops`
- Phase 8: `safety.circuits`, `safety.oversight`, `safety.control`, `research.critique`, `research.debugging`, `research.scaling-proxies`, `research.writing`, `research.problems`
- Phase 9: `career.operating`

**Electives** (10 lessons, 19.3 h): `gen.gan`, `mm.dense`, `mm.audio`, `rl.search`, `career.offers`, and `inf.quantized-serving`, `inf.multi-gpu`, `inf.multi-tenant`, `inf.autoscaling`, `inf.operations`. The `inf` electives are the core of the inference engineer's route.

## Lessons per track, in prerequisite order

Each table lists the lessons in the order the track file gives them, which is a valid prerequisite order (checked by script: every within-track prerequisite appears earlier, and every referenced id exists in a track file or in the brief's anchor list). The last column shows prerequisites inside Phases 6–9 only; each track's "Requires" line lists its entry requirements from earlier phases.

### Phase 6 · Generative models (`gen`)

| # | Lesson | Path | Read | Practice | Build | Total (min) | Prerequisites in Phases 6–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `gen.objectives` | spine | 18 | 20 | 40 | 78 | — |
| 2 | `gen.vae` | spine | 22 | 25 | 90 | 137 | `gen.objectives` |
| 3 | `gen.gan` | elective | 15 | 15 | 0 | 30 | `gen.objectives` |
| 4 | `gen.diffusion` | spine | 25 | 30 | 120 | 175 | `gen.vae` |
| 5 | `gen.guidance` | spine | 20 | 27 | 90 | 137 | `gen.diffusion` |
| 6 | `gen.flow-matching` | elite | 25 | 28 | 75 | 128 | `gen.guidance` |
| 7 | `gen.latent-diffusion` | spine | 22 | 27 | 45 | 94 | `gen.guidance`, `gen.vae` |

Core 779 min (13.0 h) · spine 621 min (10.4 h) · elite lessons 128 min (2.1 h) · electives 30 min (0.5 h).

### Phase 6 · Vision and multimodal (`mm`)

| # | Lesson | Path | Read | Practice | Build | Total (min) | Prerequisites in Phases 6–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `mm.vit` | spine | 20 | 25 | 120 | 165 | — |
| 2 | `mm.self-supervised` | elite | 20 | 22 | 90 | 132 | `mm.vit` |
| 3 | `mm.clip` | spine | 22 | 32 | 60 | 114 | `mm.vit` |
| 4 | `mm.vlm` | spine | 24 | 25 | 90 | 139 | `mm.clip` |
| 5 | `mm.native` | elite | 20 | 20 | 0 | 40 | `mm.vlm`, `gen.vae` |
| 6 | `mm.dense` | elective | 18 | 20 | 0 | 38 | `mm.vit` |
| 7 | `mm.audio` | elective | 18 | 20 | 0 | 38 | `mm.vit` |

Core 666 min (11.1 h) · spine 418 min (7.0 h) · elite lessons 172 min (2.9 h) · electives 76 min (1.3 h).

### Phase 6 · Reinforcement learning (`rl`)

| # | Lesson | Path | Read | Practice | Build | Total (min) | Prerequisites in Phases 6–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `rl.mdp` | spine | 20 | 25 | 60 | 105 | — |
| 2 | `rl.td` | spine | 20 | 27 | 60 | 107 | `rl.mdp` |
| 3 | `rl.policy-gradient` | spine | 22 | 25 | 90 | 137 | `rl.mdp` |
| 4 | `rl.actor-critic` | spine | 20 | 25 | 45 | 90 | `rl.td`, `rl.policy-gradient` |
| 5 | `rl.ppo` | spine | 24 | 30 | 180 | 234 | `rl.actor-critic` |
| 6 | `rl.llm` | elite | 25 | 30 | 180 | 235 | `rl.ppo` |
| 7 | `rl.search` | elective | 20 | 22 | 0 | 42 | `rl.td`, `rl.policy-gradient` |

Core 950 min (15.8 h) · spine 673 min (11.2 h) · elite lessons 235 min (3.9 h) · electives 42 min (0.7 h).

### Phase 7 · ML systems (`sys`)

| # | Lesson | Path | Read | Practice | Build | Total (min) | Prerequisites in Phases 6–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `sys.gpu` | spine | 22 | 27 | 60 | 109 | — |
| 2 | `sys.roofline` | spine | 20 | 32 | 45 | 97 | `sys.gpu` |
| 3 | `sys.profiling` | spine | 18 | 28 | 90 | 136 | `sys.roofline` |
| 4 | `sys.kernels` | elite | 25 | 25 | 180 | 230 | `sys.profiling` |
| 5 | `sys.training-memory` | spine | 22 | 30 | 60 | 112 | `sys.gpu` |
| 6 | `sys.distributed` | spine | 24 | 35 | 120 | 179 | `sys.training-memory` |
| 7 | `sys.model-parallel` | spine | 25 | 33 | 150 | 208 | `sys.distributed` |
| 8 | `sys.parallelism-planning` | spine | 20 | 38 | 90 | 148 | `sys.model-parallel`, `sys.profiling` |
| 9 | `sys.serving` | spine | 25 | 33 | 150 | 208 | `sys.roofline` |
| 10 | `sys.serving-fast` | elite | 22 | 29 | 120 | 171 | `sys.serving` |
| 11 | `sys.training-ops` | elite | 20 | 22 | 0 | 42 | `sys.parallelism-planning` |
| 12 | `sys.mlops` | spine | 20 | 27 | 90 | 137 | `sys.serving` |

Core 1777 min (29.6 h) · spine 1334 min (22.2 h) · elite lessons 443 min (7.4 h) · electives 0 min (0.0 h).

### Phase 7 · Inference engineering (`inf`)

| # | Lesson | Path | Read | Practice | Build | Total (min) | Prerequisites in Phases 6–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `inf.engine` | spine | 25 | 27 | 150 | 202 | `sys.serving`, `sys.profiling` |
| 2 | `inf.load-testing` | spine | 25 | 31 | 150 | 206 | `inf.engine` |
| 3 | `inf.quantized-serving` | elective | 25 | 26 | 120 | 171 | `inf.load-testing` |
| 4 | `inf.multi-gpu` | elective | 25 | 28 | 120 | 173 | `inf.load-testing`, `sys.model-parallel`, `sys.serving-fast` |
| 5 | `inf.multi-tenant` | elective | 23 | 26 | 150 | 199 | `inf.load-testing`, `sys.serving-fast` |
| 6 | `inf.autoscaling` | elective | 25 | 25 | 150 | 200 | `inf.load-testing` |
| 7 | `inf.operations` | elective | 25 | 27 | 180 | 232 | `inf.autoscaling` |

Core 1383 min (23.1 h) · spine 408 min (6.8 h) · elite lessons 0 min (0.0 h) · electives 975 min (16.3 h).

### Phase 8 · Safety and interpretability (`safety`)

| # | Lesson | Path | Read | Practice | Build | Total (min) | Prerequisites in Phases 6–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `safety.alignment` | spine | 22 | 25 | 90 | 137 | `rl.ppo` |
| 2 | `safety.red-teaming` | spine | 20 | 30 | 150 | 200 | — |
| 3 | `safety.interp` | spine | 24 | 25 | 120 | 169 | — |
| 4 | `safety.superposition` | spine | 22 | 27 | 90 | 139 | `safety.interp` |
| 5 | `safety.sae` | spine | 24 | 27 | 150 | 201 | `safety.superposition` |
| 6 | `safety.circuits` | elite | 25 | 28 | 90 | 143 | `safety.interp` |
| 7 | `safety.oversight` | elite | 20 | 22 | 0 | 42 | `safety.alignment` |
| 8 | `safety.control` | elite | 22 | 24 | 0 | 46 | `safety.red-teaming`, `safety.oversight` |

Core 1077 min (18.0 h) · spine 846 min (14.1 h) · elite lessons 231 min (3.9 h) · electives 0 min (0.0 h).

### Phase 8 · Research skills (`research`)

| # | Lesson | Path | Read | Practice | Build | Total (min) | Prerequisites in Phases 6–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `research.reading` | spine | 18 | 36 | 180 | 234 | — |
| 2 | `research.critique` | elite | 20 | 25 | 0 | 45 | `research.reading` |
| 3 | `research.experiments` | spine | 22 | 30 | 180 | 232 | `research.reading` |
| 4 | `research.reproducing` | spine | 20 | 27 | 300 | 347 | `research.experiments` |
| 5 | `research.debugging` | elite | 18 | 28 | 0 | 46 | `research.reproducing` |
| 6 | `research.scaling-proxies` | elite | 22 | 25 | 0 | 47 | `research.experiments` |
| 7 | `research.writing` | elite | 18 | 25 | 120 | 163 | `research.experiments` |
| 8 | `research.problems` | elite | 15 | 23 | 0 | 38 | `research.experiments`, `research.reading` |

Core 1152 min (19.2 h) · spine 813 min (13.6 h) · elite lessons 339 min (5.7 h) · electives 0 min (0.0 h).

### Phase 9 · Getting hired and getting great (`career`)

| # | Lesson | Path | Read | Practice | Build | Total (min) | Prerequisites in Phases 6–9 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `career.roles` | spine | 18 | 23 | 90 | 131 | — |
| 2 | `career.portfolio` | spine | 18 | 28 | 240 | 286 | `career.roles` |
| 3 | `career.search` | spine | 15 | 20 | 120 | 155 | `career.portfolio` |
| 4 | `career.interviews` | spine | 15 | 25 | 180 | 220 | `career.roles` |
| 5 | `career.ml-theory` | spine | 20 | 35 | 300 | 355 | `career.interviews` |
| 6 | `career.coding` | spine | 15 | 40 | 150 | 205 | `career.interviews` |
| 7 | `career.ml-system-design` | spine | 22 | 40 | 180 | 242 | `career.interviews`, `sys.mlops` |
| 8 | `career.llm-system-design` | spine | 22 | 40 | 240 | 302 | `career.ml-system-design`, `sys.serving` |
| 9 | `career.behavioural` | spine | 15 | 25 | 150 | 190 | `career.interviews` |
| 10 | `career.offers` | elective | 15 | 17 | 0 | 32 | `career.search` |
| 11 | `career.operating` | elite | 18 | 22 | 240 | 280 | `career.roles`, `research.experiments` |

Core 2398 min (40.0 h) · spine 2086 min (34.8 h) · elite lessons 280 min (4.7 h) · electives 32 min (0.5 h).

## Labs

### Lab ids used that are not in the brief's seed list

| Id | Status | Used in | Reason |
| --- | --- | --- | --- |
| `clip-contrastive` | In `labs.md` (lab designer's addition) | `mm.clip` | The contrastive loss's dependence on temperature and batch size is the lesson's central idea, and no seed lab shows it. |
| `policy-gradient` | In `labs.md` (lab designer's addition) | `rl.ppo` (PPO clip controls) | The trust region that clipping keeps needs a policy you can watch move; replaces my earlier `ppo-clip` and the bandit mode of `rl-gridworld`. Its `positive-reward` and baseline controls teach the one-action case, which is now `llm.rlhf`'s (C15); `rl.policy-gradient` uses a worked prediction on reward-to-go variance instead, so `labs.md` §8 should list `llm.rlhf` as the anchor for that mode. |
| `batching-sim` | Proposed, not in `labs.md` | `sys.serving` | Continuous batching and paged allocation are dynamics over time (queues, admission, fragmentation); `roofline` gives the static capacity, not what happens to a request stream. |
| `activation-patching` | Proposed, not in `labs.md` | `safety.interp` | Activation patching is the causal method of interpretability and no lab covers it; sweeps would be precomputed on GPT-2 small so nothing runs a model in the browser. |

### Earlier ids I dropped to match `labs.md`

- `kv-cache-calculator`: merged into `roofline` by the lab designer. Its four uses became `roofline` (capacity numbers in `sys.serving`) or worked predictions with stated answers (`mm.vlm`, `sys.serving-fast`, `career.llm-system-design`).
- `vae-latent`: cut in `labs.md` (needs trained decoders). `gen.vae` now revisits `entropy-kl` (`which-kl`) and uses a worked prediction with provided β = 0, 1, 4 figures.
- `ppo-clip`: replaced by `policy-gradient` with its PPO clip controls.
- `attention-lab` image, DETR and repeated-sequence modes: these need trained vision or language models; `mm.vit` now uses `conv-kernel` (`vit-tokens`), and `mm.dense` and `safety.circuits` use worked predictions with provided attention maps.

### Modes requested on existing labs

| Lab | Mode | Lesson | What the mode adds |
| --- | --- | --- | --- |
| `diffusion-2d` | conditional (guidance slider) | `gen.guidance` | Two-class mixture; classifier-free guidance scale from 1 to 7. |
| `diffusion-2d` | flow | `gen.flow-matching` | Flow-matching model beside DDPM; step count from 1 to 50. |
| `rl-gridworld` | Q-learning, GAE λ, MCTS | `rl.td`, `rl.actor-critic`, `rl.search` | ε-greedy visit counts; an advantage heat-map with a λ slider; MCTS visit counts by simulation budget. Tier 3 in `labs.md`: until it ships, these lessons fall back to worked tables. |
| `roofline` | introduction | `sys.gpu` | Two ceilings and one operation, before the full model list. |
| `parallelism-planner` | data-parallel; full | `sys.distributed`; `sys.parallelism-planning` | ZeRO stages by bytes per GPU; the full layout search. `sys.training-memory` (one GPU, its memory bar) and `sys.model-parallel` (its pipeline timeline and `bubble` challenge) use controls the lab spec already has, so the `training-memory` and `pipeline-schedule` modes are no longer requested. |
| `eval-significance` | seed | `research.critique`, `research.experiments` | Best-of-k seed selection under zero true effect; paired seeds. |
| `eval-significance` | rollout | `sys.mlops` | Canary sample size against effect size and base rate. |
| `superposition` | SAE panel and `recover` challenge (exist) | `safety.sae` | Used as specified; the `sae-train` mode is no longer requested. |
| `agent-loop` | attack; control | `safety.red-teaming`; `safety.control` | Planted ticket injections; an untrusted agent under a trusted monitor with an audit budget. |
| `scaling-laws` | reproduction | `research.reproducing` | Where a shrunken reproduction sits on the paper's curve by tokens per parameter. |
| `attention-lab` | `scale` (exists) | `career.ml-theory` | Used as specified. |
| `rlhf-kl` | `collapse` (exists) | `safety.alignment` | Used as specified, followed by a best-of-n worked prediction. |
| `sampling-lab` | top-p (exists) | `career.coding` | Used as specified. |

Every lab reference in my files now opens with "Predict first:" and states what the learner commits to before touching the controls; worked predictions state the answer the reveal shows.

## Lessons whose facts date quickly (C14)

These lessons carry a Volatile field with `verified: 2026-12` and `volatile: true`, and name what dates in each: `mm.vlm`, `rl.llm`, `sys.serving-fast`, every `inf` lesson, `safety.control`, `career.roles`, `career.coding`, `career.llm-system-design`. The integration pass should move the field into frontmatter if lesson pages carry frontmatter.

## What these phases leave out

Each track file has its own list with reasons. The cuts people most often expect to find: GANs in depth (`gen.gan` is a short elective on why diffusion replaced them), classic computer vision beyond what ViTs need (`mm.dense` is an elective), tabular RL beyond what PPO and RLHF need (no SARSA variants, no eligibility traces, no model-based planning beyond the `rl.search` elective), and vendor-specific serving and training frameworks (the mechanisms are taught; the tools take an afternoon once the mechanisms are known).
