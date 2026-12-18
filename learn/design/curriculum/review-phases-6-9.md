# Review of Phases 6–9: what changed in `gen`, `mm`, `rl`, `sys`, `safety`, `research` and `career`

Reviewed against the lesson format, `02-voice.md`, decisions C6, C8, C10, C14, C15 and C16, and the depth of CS285, Spinning Up, CS236, MIT 6.5940, CS329S, Huyen's *Designing Machine Learning Systems*, ARENA, Anthropic's interpretability papers, BlueDot and common ML interview loops. Date of review: 2026-12.

## Verdict

The tracks were accurate and well scoped before this review. They fell short of the brief in three places. First, `rl.policy-gradient` re-derived the one-action policy gradient that C15 moves into `llm.rlhf`, so a learner would have met the same derivation twice. Second, most Socratic sequences were answer chains: 178 steps had a question and an answer but no realistic wrong answer and no follow-up that exposes it. Third, 42 objectives had no practice item that tested them, and no item carried an objective tag, so coverage could not be checked. All three are fixed. Beyond those, this review corrected nine errors in numbers or statements, added about twenty pieces of 2023–2025 material where the reference courses go further, and checked every 2023+ citation; none had to be removed. Hours rose by 96 minutes across the four phases, all from new practice items. Career ends at 40.0 core hours, at C8's budget of about 40. The curriculum validator (`_check/validate.mjs`) reports 0 errors and 0 warnings for the seven track files.

## The C15 change: `rl` starts where `llm.rlhf` stops

- **`rl.policy-gradient`** (rewritten, same id). The bandit derivation is gone. Step 1 takes the one-action gradient from `llm.rlhf` as known and asks what changes over a trajectory: the dynamics drop out of $\nabla\log p(\tau)$. The lesson now teaches:
  - reward-to-go, derived from causality;
  - state-only baselines, and why a baseline may depend on s but not on a;
  - the token shift in an LLM implementation;
  - what reward-to-go buys when the only reward is terminal.

  New title: "The policy gradient over trajectories: reward-to-go and state baselines". Prerequisites add `llm.rlhf`. Minutes are unchanged (22 · 25, Build ~90 min). The lab changed from `policy-gradient` (`positive-reward`), which teaches the one-action case, to a worked prediction on reward-to-go variance.
- **`rl.mdp`.** Prerequisites add `llm.rlhf`. Step 1 now starts from "in `llm.rlhf` the whole answer was one action" and asks what changes when it is 400 actions. A new outline bullet covers behaviour cloning's compounding error, $O(\epsilon T^2)$ against $O(\epsilon T)$ (Ross, Gordon and Bagnell 2011), which explains why SFT is followed by on-policy RL.
- **`rl` header.** "Why this track exists", the leaves-out list and exit competence 1 now say that Phase 4 derived the one-action case and that this track begins with many steps, credit assignment and value functions. The Requires line adds `llm.test-time-compute` for `rl.search`. The capstone now states its time (about 20 hours).
- **`rl.actor-critic`.** Step 1 now follows from reward-to-go. The outline points to `llm.reasoning-rl` for GRPO and to `rl.llm` for its normalisations.
- **`rl.llm`** (rewritten, same id). It no longer repeats GRPO's definition from `llm.reasoning-rl`. Instead it teaches what Phase 4 and `rl.ppo` leave open:
  - the k1 and k3 KL estimators (k1 = −0.693 on one token; k3 = 0.307 and 0.193);
  - length normalisation (−0.01 against −0.001 per token);
  - standard-deviation normalisation: for a group of seven right answers and one wrong, the advantages are +0.378 and −2.646 with it, +0.125 and −0.875 without;
  - DAPO's clip-higher;
  - truncated importance weights for stale rollouts.

  New title: "RL on language models at scale: KL estimators, loss normalisation and stale rollouts". Volatile marker added. Minutes unchanged.
- **`rl.search`** (rewritten, same id). Adds the AlphaZero visit-count target with temperature, PUCT arithmetic, and the choice between process reward models and rollouts for valuing partial reasoning traces (Lightman et al. 2023). Prerequisites add `llm.test-time-compute`. Practice gains one item, on where the evidence for tree search over reasoning steps is strong and where it is thin (+2 min).
- **Boss exam.** "`rl.llm` O2–O3" became "O2–O4" to match the new objectives.

## Corrections to numbers and statements

| Lesson | Was | Now | Check |
| --- | --- | --- | --- |
| `gen.diffusion` step 4 | $\bar\alpha\approx0.0001$ at t = 900 | ≈ 0.0003 on the linear schedule | Product of $(1-\beta_t)$ for β from 1e-4 to 0.02: 2.75e-4 |
| `gen.flow-matching` step 5 | $x_1$ used both for data and for the endpoint of another path | Rewritten with $x_\text{data}$; the squared coefficients sum to 1, so the path is an arc | Notation clash |
| `gen.latent-diffusion` step 4, Lab, item 4, card, Build | "Attention FLOPs" grow 16× when the side doubles | Attention-score FLOPs ($QK^\top$, AV) grow 16×; projections and MLP grow 4× | Tokens ×4; score FLOPs scale with tokens² |
| `sys.gpu` step 3 | 64 MB | 64 MiB | Power-of-two size |
| `sys.training-memory` step 2, `sys.model-parallel` step 1 | 34 tensors of size s × h per layer; 18 GB per layer | Korthikanti et al. count 34 bytes per element of s × h, about 17 bf16 tensors; about 9.1 GB per layer | sbh(34 + 5as/h) bytes |
| `sys.roofline` Lab | Weight-only and full fp8 mixed together | Weight-only fp8 moves the decode crossover to B ≈ 148; full fp8 doubles the ridge to about 590 and the crossover stays near 295 | Ridge = 989 / 3.35 ≈ 295 |
| `sys.kernels` step 2 | Online softmax without the running sum's rescale | Running max and rescaled running sum | Derivation |
| `mm.audio` | 80 mel bins in Whisper | 80, and 128 in large-v3 | Whisper model card |
| `mm.self-supervised` step 3 | BYOL described as needing only a predictor | SimSiam: shared encoder, predictor and stop-gradient, collapsing without the stop-gradient; BYOL and DINO add an EMA teacher | Chen and He 2021 |

Two item types were retagged to match what the items ask: `sys.roofline` item 5 changed from [predict-output] to [numeric], and `research.debugging`'s checklist item from [free recall] to [ordering].

## Socratic sequences

178 steps gained a wrong answer a learner would give and a follow-up question that lets them find the flaw. By track: `gen` 14, `mm` 23, `rl` 23, `sys` 38, `safety` 31, `research` 28, `career` 21. Every step in every lesson now has both.

Some sequences were reordered or rewritten because a later question could be answered without the earlier one:

- `mm.self-supervised` step 5 now reasons from the objectives (DINO's class-like target against MAE's pixels) to predict which method probes better. Before, it asked the learner to recall a result.
- `rl.policy-gradient`, `rl.llm` and `rl.search` were rebuilt so that each step's number is needed by the next step.
- `sys.kernels` step 2 now has the learner derive the rescale factor before the outline states it.

## Objective tags and coverage

Every practice item in the seven tracks now carries the objectives it tests, in the form the Phase 4–5 files use (`1. [numeric] (O2) …`). Where no item tested an objective, an item was added. Practice minutes rose by 2 for a choice or recall item and by 3 for a numeric, derivation or design item.

| Lesson | Objective | Item added |
| --- | --- | --- |
| `gen.guidance` | O3 guidance scale | [choice] s from 3 to 12 |
| `gen.flow-matching` | O5 ε ↔ v | [derivation-to-number] $\hat x_1$ = 1.6, $\hat v$ = 1.2 |
| `gen.latent-diffusion` | O3 conditioning | [choice] MM-DiT joint attention |
| `mm.self-supervised` | O4 augmentations | [choice] SimCLR without colour jitter |
| `mm.clip` | O4, O5, O6 | [short design answer] counting test; [choice] SigLIP; [free recall] temperature clipped at 100 |
| `mm.vlm` | O2 connectors | Item 5's rubric now requires the connector choice |
| `rl.td` | O2 Monte Carlo against TD | [choice] bias and variance |
| `rl.search` | O4 evidence for tree search | [free recall] |
| `sys.gpu` | O4 tiling and tensor cores | [free recall] |
| `sys.roofline` | O5 what it ignores | [free recall] |
| `sys.profiling` | O1 attribute step time | [numeric] 72.5% compute, data loading 15% |
| `sys.distributed` | O3 overlap, O5 critical batch | [numeric] 5.4 ms exposed; [choice] doubling replicas past the critical batch |
| `sys.model-parallel` | O5 expert parallelism | [numeric] 3.2× load on a hot expert |
| `sys.parallelism-planning` | O4 budget with failures | [numeric] 5.08 million GPU-hours |
| `sys.serving` | O5 maximum concurrency | [numeric] 30 sequences |
| `sys.serving-fast` | O4 disaggregation, O5 quantisation | [free recall]; [choice] |
| `sys.training-ops` | O4 resume state | [free recall] |
| `sys.mlops` | O1 versioning | [free recall] |
| `safety.red-teaming` | O3 transfer, O4 judge error | [numeric] corrected rate 26.7%; [choice] transfer of optimised suffixes |
| `safety.superposition` | O5 real models | [free recall] |
| `safety.sae` | O5 transcoders and attribution graphs | [free recall] |
| `safety.circuits` | O1 QK and OV circuits | [derivation-to-number] scores, weights, written vector |
| `safety.oversight` | O1 debate and decomposition | [free recall] |
| `safety.control` | O2 alignment faking, O5 CoT monitoring | Two [choice] items |
| `research.reading` | O4 pseudocode, O5 deep, skim or drop | Two [short design answer] items |
| `research.experiments` | O5 baselines | Item 4's rubric now requires a baseline tuned with the same sweep budget |
| `research.reproducing` | O4 outcome label | [choice] partially reproduced |
| `research.debugging` | O4 property tests | [short design answer] |
| `research.problems` | O4 iteration rate | [numeric] 3.3 experiments per week |
| `career.roles` | O3 target role and gap list | [short design answer] |
| `career.portfolio` | O4 five-minute talk | [short design answer] |
| `career.interviews` | O1 rounds, O4 mock interview | [free recall]; [short design answer] |
| `career.offers` | O3 options against RSUs | [choice] |
| `career.operating` | O2 reading system | [numeric] 11.7 hours a week |

`gen.diffusion` O2 (derive the simplified loss) is tagged on the find-the-bug item about the training step's noise coefficient. That tests the closed-form forward process the derivation rests on, not the derivation itself.

## Labs and capstones

- `sys.training-memory`, `sys.model-parallel` and `safety.sae` requested new lab modes (`training-memory`, `pipeline-schedule`, `sae-train`) that the lab specs in `labs.md` do not have. Each now uses controls the spec already has:
  - `sys.training-memory`: `parallelism-planner` on one GPU, with a custom 1.3B shape, the micro-batch slider and the recomputation switch.
  - `sys.model-parallel`: the pipeline timeline and the `bubble` challenge.
  - `safety.sae`: the `superposition` lab's SAE panel (5 and 12 latents, within its 2–12 range) and its `recover` challenge.

  The summary's table of requested modes was updated to match.
- The `rl`, `sys`, `research` and `career` capstones now state their time: about 20, 24, 30 and 12 hours. The figures match `phases-6-9-summary.md`.

## Gaps added

- `gen.diffusion`: zero terminal SNR, and why common schedules never reach pure noise (Lin et al. 2023).
- `gen.guidance`: the EDM sampler and its roughly 35 network evaluations (Karras et al. 2022).
- `gen.latent-diffusion`: preference tuning of diffusion models with Diffusion-DPO (Wallace et al. 2023).
- `gen` leaves-out: discrete diffusion for text now cites LLaDA (Nie et al. 2025) as the current reference point.
- `mm.vlm`: native-resolution encoders (NaViT; Qwen2-VL's M-RoPE) and video token arithmetic. Ten minutes at 2 fps and 256 tokens a frame comes to 307,200 tokens.
- `sys.training-memory`: microscaling formats (one shared scale per 32-value block) and DeepSeek-V3's fine-grained fp8 scaling.
- `sys.serving`: multi-head latent attention, which cuts the KV cache by 93.3% against DeepSeek 67B.
- `sys.model-parallel`: H100-class NVLink at 900 GB/s against about 50 GB/s between nodes, labelled as reference values (C10).
- `sys.mlops`: retraining cadence (Huyen 2022, chapters 8–9).
- `rl.mdp`: behaviour cloning's compounding error (DAgger).
- `rl.llm`: KL estimators; Dr. GRPO's critique of length and standard-deviation normalisation; DAPO's clip-higher; asynchronous off-policy RL (IMPALA, Noukhovitch et al. 2024).
- `rl.search`: process reward models.
- `safety.alignment`: emergent misalignment from narrow fine-tuning (Betley et al. 2025).
- `safety.interp`: the refusal direction as a steering example (Arditi et al. 2024).
- `safety.sae`: JumpReLU SAEs, and evidence that SAE features can lose to linear probes on downstream tasks (Rajamanoharan et al. 2024; Kantamneni et al. 2025).
- `safety.control`: chain-of-thought monitoring under optimisation pressure (Baker et al. 2025), replacing "open empirical question".
- `career.coding`: companies' differing rules on AI coding assistants during interviews.

## Gaps left, and why

- **Offline RL algorithms** (CQL, IQL). DPO and rejection sampling are the offline methods LLM practitioners use; `rl.llm` names the rest.
- **Continuous control and exploration research** (SAC, TD3, curiosity). CS285 covers them, but they serve robotics more than post-training, and the track already says so.
- **Multi-agent RL, and model-based RL beyond MuZero.** Specialist topics.
- **AI governance and policy** (BlueDot's governance course). These fall outside a technical school's competences. `safety` teaches the technical evaluations that policy relies on.
- **Evaluation awareness** (models behaving differently when they detect a test). It is relevant to `safety.control`, but I did not verify a primary source in this pass, so nothing was added.
- **ARENA-scale hands-on interpretability.** ARENA spends weeks in TransformerLens; `safety.interp`, `safety.sae` and `safety.circuits` keep about 6 hours of builds. The Phase 8 capstone is the place to go deeper.

## Citations checked

Every 2023+ citation and every doubtful older one was searched in standard mode. All were confirmed with the titles, authors and years as cited, and none was removed.

- **Generative models:** Lin 2023 (zero terminal SNR), Karras 2022 (EDM), Nie 2025 (LLaDA), Wallace 2023 (Diffusion-DPO), Song 2023 (consistency models), Esser 2024 (SD3, rectified flow).
- **Multimodal:** Darcet 2023 (registers), Oquab 2023 (DINOv2), Zhai 2023 (SigLIP), Liu 2023 (LLaVA, LLaVA-1.5), Li 2023 (POPE), Mentzer 2023 (FSQ), Chameleon Team 2024, Kirillov 2023 (SAM), Dehghani 2023 (NaViT), Wang 2024 (Qwen2-VL).
- **RL:** Rafailov 2023 (DPO), Shao 2024 (DeepSeekMath), DeepSeek-AI 2025 (R1), Lightman 2023, Noukhovitch 2024, Liu 2025 (Dr. GRPO), Yu 2025 (DAPO, ε_high = 0.28), Ross 2011 (DAgger), Schulman 2020 (KL approximation note).
- **Systems:** DeepSeek-V2 and V3, Llama 3 (419 unexpected interruptions in 54 days), Austin et al. 2025 (*How to Scale Your Model*), Rouhani 2023 (MX), Dao 2023 (FlashAttention-2), Zhao 2023 (FSDP), Liu 2023 (Ring Attention), Ainslie 2023 (GQA), Kwon 2023 (PagedAttention), Chen 2023 (speculative sampling), Zheng 2023 (SGLang), Zhong 2024 (DistServe), Lin 2023 (AWQ).
- **Safety:** Sharma 2023, Zou 2023, Wei 2023, Greshake 2023, Turner 2023 (since retitled), Bricken 2023, Cunningham 2023, Templeton 2024, Gao 2024, Nanda 2023, Conmy 2023, Burns 2023, Shevlane 2023, Greenblatt 2023 and 2024, Hubinger 2024, Baker 2025, Betley 2025, Arditi 2024, Kantamneni 2025, Rajamanoharan 2024, Ameisen 2025.
- **Research:** Schaeffer 2023, Wortsman 2023, Langosco 2022, Krakovna 2020.

One source was considered and not cited: a 2025 blog post on mismatch between rollout engines and trainers, whose authorship I could not confirm. `rl.llm` states the point without it and cites IMPALA and Noukhovitch et al. for off-policy correction.

## Voice

Rule 10 words were removed from learner-facing text, including one the lead flagged in `research.reading`. The validator also flagged two comparative adverbs close to rule 10, in `mm.self-supervised` and `safety.oversight`, and both were reworded. One word from the banned list remains, in a wrong answer in `safety.red-teaming`, where it carries its technical sense of resistance to attack.

## Ids renamed or removed

None were renamed or removed. Three titles changed: `rl.policy-gradient`, `rl.llm` and `rl.search`.

## Hours

| Track | Core h before → after | Spine h before → after |
| --- | --- | --- |
| `gen` | 12.9 → 13.0 | 10.3 → 10.4 |
| `mm` | 10.9 → 11.1 | 6.8 → 7.0 |
| `rl` | 15.8 → 15.8 | 11.2 → 11.2 |
| `sys` | 29.1 → 29.6 | 21.9 → 22.2 |
| `safety` | 17.6 → 18.0 | 13.9 → 14.1 |
| `research` | 19.0 → 19.2 | 13.4 → 13.6 |
| `career` | 39.7 → 40.0 | 34.6 → 34.8 |

`phases-6-9-summary.md` now carries:
- the new per-lesson minutes and the totals (146.7 core hours, 113.2 spine);
- the `policy-gradient` lab change;
- the cross-phase prerequisites from C15;
- the updated table of requested lab modes;
- the list of volatile lessons.

## Not fixed

- **`labs.md` §8 (C16).** That section still anchors the `policy-gradient` lab's `positive-reward` and baseline modes to `rl.policy-gradient`. They teach the one-action case, so the integration pass should anchor them to `llm.rlhf`. The same section still lists the `training-memory`, `pipeline-schedule` and `sae-train` modes, which these lessons no longer request. `labs.md` is not in my scope.
- **Volatile field format (C14).** C14 asks for `verified` and `volatile` in frontmatter. The track files have no frontmatter, so seven lessons carry the values in a "Volatile:" field instead. The lead should standardise one form across all tracks.
- **`career` at 40.0 core hours.** This is the ceiling of C8's "about 40". Any further career item needs a cut elsewhere in the track.
