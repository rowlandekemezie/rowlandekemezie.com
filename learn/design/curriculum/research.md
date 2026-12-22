# Research skills (`research`)
Phase: 8 · Lessons: 8 · Core hours: 19.2 · Spine hours: 13.6

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-6-9-summary.md`.

## Why this track exists
Research engineers and scientists are paid to find out what is true about models faster than others, and to be right about it. That takes four skills the rest of the curriculum does not teach directly: reading a paper in half an hour and knowing exactly what it claims; designing experiments that can fail, with enough seeds to tell an effect from noise; reproducing a result at a scale you can afford; and writing it up so the claims match the evidence. Without them, an engineer ships a 0.5-point "improvement" that was seed noise, or spends a month reproducing a number that came from an under-tuned baseline.

## What it leaves out, and why
- **Academic career mechanics** (choosing a PhD, grant writing, reviewing for conferences as a service). Not the job this school prepares for; `career` covers how research roles hire.
- **Statistics beyond what ML experiments need.** Intervals, power, paired designs and multiple comparisons are taught; Bayesian hierarchical models, causal inference and sequential testing theory are cut. `evals.statistics` covers the basics this track builds on.
- **Literature-review tooling and reference managers.** Any tool works; the reading method does not depend on one.
- **Writing for publication venues** (LaTeX templates, rebuttal strategy). `research.writing` covers the part that matters everywhere: claims calibrated to evidence, figures that show variance, specific limitations.
- **Large-scale research infrastructure.** Experiment tracking and sweep orchestration appear only as requirements; building them is systems work (`sys`).

## Entry and exit
- Requires: `evals.statistics`, `evals.metrics`, `dl.training-diagnostics`, `dl.optimizers`, `llm.scaling-laws`, `llm.pretraining`, `code.pytorch`
- Exit competences:
  - Read a paper, extract its claims with the evidence for each, and say what would falsify the main one (§1 *Frontier*).
  - Reproduce a paper's main result at small scale, with a written spec and a success criterion fixed in advance (§1 *Frontier*).
  - Design an experiment with a pre-specified metric, enough seeds for the effect size, and an ablation table (§1 *Frontier*; *AI engineering*: measured baseline).
  - Write a result so every claim points to a figure or table with variance shown (§1 *Career*: capstones presented as evidence).

## Lessons

### `research.reading` — Read a paper in 30 minutes and know exactly what it claims
- Path: spine
- Promise: Extract a paper's claims, the evidence behind each, and what would falsify the main one, in 30 minutes, and decide whether it deserves a deeper read.
- Minutes: read 18 · practice 36
- Prerequisites: `evals.statistics`, `dl.training-diagnostics`
- Objectives:
  - O1: Apply a three-pass read and produce a claims ledger: claim, evidence location, evidence type, strength, falsifier.
  - O2: Find the headline result and the baseline it is compared against within 10 minutes.
  - O3: Name the first three things to check before believing a headline number.
  - O4: Rewrite a paper's method as pseudocode from the text alone and list what is unspecified.
  - O5: Decide deep read, skim or drop, using written criteria.
- Hook: arXiv's machine-learning categories receive hundreds of new papers a day. You will read a small fraction of them carefully; the skill is picking that fraction and getting the claim out of each in half an hour.
- Socratic sequence:
  1. Q: An abstract says "+2.1 points over the state of the art on benchmark X". Before reading further, which three numbers do you go looking for? → The seed-to-seed spread (or confidence interval); the baselines' tuning and compute budget; the benchmark's size or noise level. Wrong: "the model's parameter count" → Follow-up: if the run-to-run spread on X is 3 points, what does a 2.1-point gain from one run tell you?
  2. Q: You have 30 minutes. What do you read in the first five? → Title, abstract, every figure and table with its caption, and the conclusion. Why the figures before the method? → They show the claim and its evidence; the method matters only if the evidence holds. Wrong: "the method section first, to understand what they did" → Follow-up: if the main table shows a gain inside the noise, how much of the method do you need to read?
  3. Q: The main table's baseline numbers are copied from a paper published two years earlier. What question goes in your ledger? → Were the baselines rerun with the same data, compute and tuning budget as the new method? Wrong: "none; published numbers are the fairest comparison" → Follow-up: two years of better data, tuning tricks and compute separate the two runs. Which of those did the new method get and the baseline not?
  4. Q: Write the main claim as one sentence that could turn out false. What experiment would falsify it? → For example: "Method M improves X by ≥ 1 point at equal compute"; falsified by a compute-matched, equally tuned baseline across seeds that closes the gap. Wrong: "M is a better method" → Follow-up: what single result would show that sentence false? If none would, it is not yet a claim.
  5. Q: Thirty minutes are up. Deep read, skim or drop: on what basis? → Relevance to your work, strength of evidence, novelty of the method. Wrong: "deep-read anything from a well-known lab" → Follow-up: does the lab's name change the ledger entries you wrote about baselines and spread? The lesson then lays out the three passes and the ledger format.
- Outline:
  - Pass 1 (5 minutes): title, abstract, figures and tables, conclusion. Output: the claimed result and where its evidence is.
  - Pass 2 (15 minutes): method and main experiments. Output: pseudocode, the baselines, the evaluation protocol.
  - Pass 3 (only for papers that matter): re-derive key equations, read the appendix and the code; configuration files often state what the text omits.
  - The claims ledger: one row per claim, with evidence, type (empirical, theoretical, anecdotal), strength and falsifier.
  - First checks: variance across seeds, baseline tuning and compute parity, evaluation-set leakage or contamination.
  - Reading mathematics: skip proofs on the first pass, read the theorem statements and assumptions.
  - Keep a reading log; a year of ledgers is a map of your field.
- Lab: Worked prediction. Predict first: given only the abstract and main table of the LoRA paper, write which row is the key comparison and one thing the table does not tell you. Then compare with the instructor's ledger.
- Practice (hardest first):
  1. [short design answer] (O1) Produce a claims ledger for a provided paper's abstract and main table. Rubric: at least three claims; each with evidence location, type and strength; at least one falsifier that names a concrete experiment; at least one missing control identified.
  2. [short design answer] (O4) From a provided method section, write the training loop as pseudocode from the text alone and list what the text leaves unspecified. Rubric: the pseudocode runs top to bottom without guessing; every gap named (for example learning-rate schedule, warm-up, batch construction, data filtering, number of seeds); each gap marked as found in the appendix, found in the code, or found nowhere.
  3. [short design answer] (O5) Write your deep-read, skim or drop criteria, then apply them to three provided abstracts. Rubric: criteria written before reading (relevance to the current project, strength of the claim, code or data released, independent replication); each abstract classified with the criterion that decided it; at most one deep read.
  4. [choice] (O2, O3) A table shows the new method +1.2 points over a baseline; the baseline numbers are copied from a three-year-old paper; the new method used 4× the training compute. Biggest concern? → **Compute and tuning are not matched, so the gain may come from the extra compute.** Distractors: "1.2 points is too small to matter" — size is not the flaw. "Old benchmarks are saturated" — not shown here. "The method is too complex" — irrelevant to whether the claim holds.
  5. [ordering] (O1) Order these reading actions: read the appendix and code; read the abstract and figures; write pseudocode of the method; decide whether to continue; re-derive the key equation. → Abstract and figures → decide whether to continue → pseudocode → re-derive → appendix and code.
  6. [free recall] (O3) Three things to check before believing a headline number. → Variance across seeds; baseline tuning and compute parity; evaluation-set leakage or contamination.
- Review cards:
  - Three passes and their outputs → claim and evidence location; pseudocode and protocol; re-derivation and code check.
  - Claims ledger columns → claim, evidence location, type, strength, falsifier.
  - What would happen to your reading if you started with the method section? → You would spend time on methods whose evidence may not hold.
  - Why read configuration files? → They state hyperparameters and details the paper's text leaves out.
- Build: A reading log: claims ledgers for three assigned papers, one from `gen`, one from `safety`, one from `sys`. Self-graded against the rubric, with an optional peer review against the same rubric. (~180 min)
- Sources: Keshav 2007, "How to Read a Paper", ACM SIGCOMM Computer Communication Review 37(3). Hu et al. 2021, "LoRA: Low-Rank Adaptation of Large Language Models", arXiv:2106.09685 (used in the worked prediction).

### `research.critique` — Where results come from besides the method
- Path: elite
- Promise: Identify the non-method sources of a reported gain (tuning budget, seed selection, test-set tuning, contamination, multiple comparisons), size each one, and write a ranked critique.
- Minutes: read 20 · practice 25
- Prerequisites: `research.reading`, `evals.statistics`
- Objectives:
  - O1: Identify confounds: under-tuned baselines, compute mismatch, best-seed reporting, tuning on the test set, contamination, metric choice.
  - O2: Compute how much best-of-k seed reporting inflates a result.
  - O3: Compute the family-wise error rate for multiple comparisons and apply a Bonferroni correction.
  - O4: Write a referee-style critique that ranks concerns by how much each could change the conclusion.
- Hook: Melis et al. tuned a plain LSTM with the same hyperparameter-search budget as newer architectures, and it beat them on standard language-modelling benchmarks. Several published improvements had been improvements in tuning budget.
- Socratic sequence:
  1. Q: Five seeds of a method score normally around μ with standard deviation 0.5. You report the best one. Expected inflation over μ? → About 0.58 (the expected maximum of five standard normals is about 1.16). Wrong: "none, it is a real run" → Follow-up: if you reran with five new seeds and again took the best, would the best usually be above or below μ?
  2. Q: You run 20 ablations, none with a true effect, each tested at p < 0.05. Expected false positives? Probability of at least one? → 1; 1 − 0.95²⁰ ≈ 64%. Wrong: "none expected; each test is only 5% likely to be wrong" → Follow-up: 5% of 20 tests is how many? And what is the chance all 20 come back clean?
  3. Q: The new method got 100 hyperparameter trials; the baseline got 5, from its original paper. What could the gap be measuring? → Search budget, not the method. Wrong: "the method's advantage, since both were tuned" → Follow-up: give two identical methods 100 and 5 trials. Which scores higher?
  4. Q: A model scores 92% on a benchmark released two years before its training-data cut-off. What do you check before trusting the number? → Contamination: n-gram overlap with training data, canary strings, and performance on a freshly written equivalent set. Wrong: "nothing, 92% is a strong score" → Follow-up: the test set was public for two years before the training data were collected. Where might its questions have ended up? The lesson then catalogues the confounds and how to size them.
- Outline:
  - Under-tuned baselines and unequal search budgets (Melis et al.; Lipton and Steinhardt).
  - Seed variance and best-of-k reporting (Henderson et al. for RL; Dodge et al. on reporting expected validation performance as a function of budget).
  - Test-set tuning and early stopping on test data.
  - Multiple comparisons: with k tests at α, the family-wise error is $1-(1-\alpha)^k$.
  - Contamination of public benchmarks by web-scale training data.
  - Benchmark variance from the data split itself (Bouthillier et al.).
  - Rank concerns by how much each could move the conclusion, then ask for the specific experiment that would settle each.
- Lab: `eval-significance` in seed mode. Predict first: across 1,000 simulated "papers" that each report the best of 5 seeds for a method with zero true effect, what fraction will show a gain of at least 0.5 points over a single-seed baseline (σ = 0.5)? Then run the simulation.
- Practice (hardest first):
  1. [short design answer] (O1, O4) Write a five-point critique of a provided abstract and results table, ranked by how much each point could change the conclusion. Rubric: identifies compute or tuning mismatch if present; asks for variance; checks evaluation hygiene; ranks by impact with a sentence of reasoning each; proposes the experiment that would settle the top concern.
  2. [derivation-to-number] (O2) Seeds score N(μ, 0.5²). Expected inflation from reporting the best of 5? (E[max of 5 standard normals] ≈ 1.163.) → **0.58 points** (tolerance ±0.01).
  3. [numeric] (O3) 20 independent tests at α = 0.05, no true effects. P(at least one "significant")? Bonferroni per-test threshold? → **0.64; 0.0025.**
  4. [choice] (O1) A model's benchmark score drops from 92% to 71% on a freshly written set of equivalent difficulty. Most likely explanation? → **Contamination of the original benchmark in training data.** Distractors: "The new set is harder" — it was built to be equivalent; check that, but contamination fits the size of the drop. "Random variation" — 21 points on a full benchmark is not seed noise. "Prompt format change" — possible; test by holding the format fixed.
- Review cards:
  - Family-wise error for k tests → $1-(1-\alpha)^k$.
  - What would happen to reported gains if every paper took the best of 5 seeds? → They would be inflated by about 1.16 σ on average.
  - Melis et al.'s lesson → compare at equal tuning budget.
  - First check for a suspiciously high benchmark score → contamination.
- Build: none.
- Sources: Henderson et al. 2017, "Deep Reinforcement Learning that Matters", arXiv:1709.06560. Melis, Dyer, Blunsom 2017, "On the State of the Art of Evaluation in Neural Language Models", arXiv:1707.05589. Lipton, Steinhardt 2018, "Troubling Trends in Machine Learning Scholarship", arXiv:1807.03341. Dodge et al. 2019, "Show Your Work: Improved Reporting of Experimental Results", arXiv:1909.03004. Bouthillier et al. 2021, "Accounting for Variance in Machine Learning Benchmarks", arXiv:2103.03098.

### `research.experiments` — Design experiments that can fail
- Path: spine
- Promise: Write a falsifiable hypothesis with a pre-specified metric and threshold, choose the number of seeds for the effect you care about, and design an ablation table that isolates each component.
- Minutes: read 22 · practice 30
- Prerequisites: `research.reading`, `evals.statistics`
- Objectives:
  - O1: Write a hypothesis with a metric, comparison and decision threshold fixed before running.
  - O2: Compute the standard error of a difference between methods and the seeds needed to detect an effect with given power.
  - O3: Use paired designs (shared seeds and data order) to reduce variance and compute the reduction.
  - O4: Design an ablation table within a run budget, including what interactions it cannot detect.
  - O5: Choose baselines that are strong, compute-matched and tuned with equal budget, and plan a sweep.
- Hook: Method A beats B by 0.5 points over 3 seeds each, and the seed-to-seed standard deviation is 0.8. The standard error of that difference is 0.65; the result is indistinguishable from noise.
- Socratic sequence:
  1. Q: A beats B by 0.5 points, averaged over 3 seeds each; per-seed standard deviation 0.8 for both. Standard error of the difference? Is 0.5 convincing? → 0.8 × √(2/3) ≈ 0.65; no, it is less than one standard error. Wrong: "0.8/√3 ≈ 0.46, so 0.5 is over one standard error" → Follow-up: the difference has two noisy means, each with variance 0.64/3. What is the variance of their difference?
  2. Q: How many seeds per arm to detect a 0.5-point difference with 80% power at α = 0.05? → 2(1.96 + 0.84)² × 0.64 / 0.25 ≈ 41. Wrong: "10 is plenty" → Follow-up: with 10 per arm, compute the standard error of the difference and compare it with 0.5.
  3. Q: Run A and B with the same seeds and data order, and their per-seed scores correlate at ρ = 0.75. Variance of the difference per seed pair? Standard error at 3 pairs? → 2σ²(1 − ρ) = 0.32; √(0.32/3) ≈ 0.33. Wrong: "0.65 again, pairing changes nothing" → Follow-up: Var(A − B) = Var(A) + Var(B) − 2Cov(A, B). What is the covariance at ρ = 0.75? What did pairing buy? → Half the standard error, as if you had run four times as many unpaired seeds.
  4. Q: Your method has three components and you can afford 24 runs. Design the table. → Full method, three leave-one-out variants, baseline, plus one more configuration (e.g. the strongest single component added to the baseline), each with 4 seeds: 6 × 4 = 24. Wrong: "the full method and the baseline, 12 seeds each" → Follow-up: that shows the method beats the baseline. Which of the three components is responsible? What can the six-row design not tell you? → Interactions between pairs of components.
  5. Q: Why write the metric and threshold down before running? → Otherwise, among the metrics you compute, you will report the one that came out best. Wrong: "to save time later" → Follow-up: you compute five metrics and choose which to report afterwards. Which one will you choose, and what does its p-value then mean? The lesson then gives the design procedure.
- Outline:
  - Hypothesis first: a sentence that could be false, a metric, a comparison and a threshold, written down before the run.
  - Variance has sources: seed, data order, evaluation sampling. Estimate them before choosing the number of runs.
  - Standard error of a difference and power: $n\approx2(z_{\alpha/2}+z_\beta)^2\sigma^2/\delta^2$ per arm.
  - Pairing (common random numbers) cuts variance by $(1-\rho)$.
  - Ablations: leave-one-out shows what each component contributes given the others; add-one-in shows what it contributes alone; a factorial design shows interactions at a cost of $2^k$ configurations.
  - Baselines: the strongest reasonable one, same compute, same tuning budget.
  - Sweeps: random search beats grid search when few hyperparameters matter (Bergstra and Bengio); search on a log scale; fix a stopping rule in advance.
- Lab: `eval-significance` in seed mode. Predict first: for a true difference of 0.5 and σ = 0.8, what fraction of 3-seed comparisons will show A ahead of B at all, and what fraction will show it "significant"? Then run 1,000 simulated comparisons, then switch to paired seeds.
- Practice (hardest first):
  1. [derivation-to-number] (O2) σ = 0.8, δ = 0.5, α = 0.05 two-sided, 80% power, unpaired. Seeds per arm? → **41** (40.1, rounded up).
  2. [numeric] (O3) Paired design, σ = 0.8, ρ = 0.75, 3 pairs. Standard error of the mean difference? → **0.33** (tolerance ±0.01).
  3. [find-the-bug] (O1) Pick the step that invalidates this plan. 1: split data into train, validation and test. 2: sweep the learning rate on validation. 3: choose the best checkpoint by test accuracy. 4: report test accuracy of that checkpoint. 5: compare with the baseline's reported test accuracy. → **Step 3**: selecting on the test set makes the reported test accuracy optimistic. Distractors: step 5, "comparing with reported numbers" — a real weakness (rerun the baseline) but it does not invalidate the test number itself. Step 2 — tuning on validation is correct.
  4. [short design answer] (O4, O5) An ablation plan for a method with three components and a budget of 24 runs. Rubric: full model, leave-one-out for each component, baseline, at least 3 seeds per configuration, metric and threshold stated in advance, a baseline tuned with the same sweep budget as the method, and an explicit note of the interactions the design cannot detect.
  5. [free recall] (O3) Why does pairing seeds reduce the variance of a comparison? → Variance shared by both arms under the same seed cancels in the difference: Var = 2σ²(1 − ρ).
- Review cards:
  - Seeds per arm for power → $2(z_{\alpha/2}+z_\beta)^2\sigma^2/\delta^2$.
  - Standard error of a difference, unpaired → $\sigma\sqrt{2/n}$.
  - What would happen to the seeds you need if you halved the effect size? → Four times as many.
  - Leave-one-out vs add-one-in → contribution given the others vs contribution alone.
  - Why fix the metric before running? → To avoid choosing the metric that happened to look best.
- Build: Run a pre-registered experiment on a provided small task (does label smoothing improve a CIFAR-10 ResNet-18 trained for 10 epochs?): a pre-registration file committed before results, at least 5 paired seeds, and the difference with a confidence interval. Auto-check: the pre-registration's timestamp precedes the first result in the log; the grader recomputes the interval from the raw per-seed results. (~180 min)
- Sources: Bergstra, Bengio 2012, "Random Search for Hyper-Parameter Optimization", Journal of Machine Learning Research 13. Dodge et al. 2019, arXiv:1909.03004. Card et al. 2020, "With Little Power Comes Great Responsibility", arXiv:2010.06595. Bouthillier et al. 2021, arXiv:2103.03098.

### `research.reproducing` — Reproduce a result at a scale you can afford
- Path: spine
- Promise: Write a reproduction spec, choose what to shrink and what to hold fixed so the effect should survive, match a reference numerically before training, and report the outcome honestly.
- Minutes: read 20 · practice 27
- Prerequisites: `research.experiments`, `llm.pretraining`
- Objectives:
  - O1: Choose what to shrink (width, depth, data, steps) and what to hold fixed (ratios, schedule shape, the mechanism's preconditions).
  - O2: Write a reproduction spec: target claim, success criterion, compute budget, known unknowns.
  - O3: Match an implementation to a reference before training: loss at initialisation, a forward pass on a fixed batch, gradients.
  - O4: Report the outcome as reproduced, partially reproduced or not reproduced, with evidence and variance.
- Hook: Henderson et al. ran the same RL algorithms from different public codebases with the same hyperparameters and got results that differed as much as different algorithms did.
- Socratic sequence:
  1. Q: The paper trained on 1,024 GPUs; you have one. Which quantities must stay fixed for the effect to plausibly survive shrinking? → The ratios the claim depends on (tokens per parameter, relative schedule shape, the mechanism's preconditions), not absolute sizes. Wrong: "the learning rate, exactly as in the paper" → Follow-up: if the optimal learning rate depends on width, what happens when you keep it fixed while making the model 50× narrower?
  2. Q: Before any training run, how do you check that your implementation computes what the reference does? → Loss at initialisation, a forward pass on a fixed batch compared with the reference's outputs, and gradients on the same batch. Wrong: "train it and compare the loss curves" → Follow-up: a curve that differs after a day could have a dozen causes. Which checks find a bug within minutes?
  3. Q: Vocabulary 50,257 and a correctly initialised output layer. Expected loss at step 0? You see 27. What is wrong? → ln 50,257 ≈ 10.8; logits far too large, usually an initialisation or scaling bug. Wrong: "27 is fine, the loss falls quickly" → Follow-up: a uniform guess over 50,257 tokens costs ln 50,257 nats. How can a fresh model do much worse than uniform?
  4. Q: Your reproduction shows half the paper's effect. List three explanations before concluding the paper is wrong. → The effect depends on scale; a detail is missing from the paper; your bug; seed variance on either side. Wrong: "the paper is wrong" → Follow-up: list what differs between their run and yours. Which of those differences could halve the effect with no error in the paper?
  5. Q: How do you report it? → State the claim, your criterion fixed in advance, what you got with intervals, and the candidate explanations you could not rule out. Wrong: "we could not reproduce the result" → Follow-up: from that sentence, can a reader tell what you tried, what you got, or why? The lesson then gives the spec template.
- Outline:
  - Pick a claim that is testable small: grokking, induction-head formation, the superposition phase diagram, LoRA's rank sensitivity, μP learning-rate transfer.
  - Scale down with invariants; keep a sweep over at least three sizes when the claim is about scaling.
  - Numerics before curves: loss at init ≈ ln V, matched forward pass, gradient check, then matched loss curves for a few hundred steps.
  - Fix the success criterion before running, including the tolerance.
  - When it does not reproduce: list unknowns, read the code, ask the authors, and report all of it. A careful non-reproduction is a result.
- Lab: `scaling-laws` in reproduction mode. Predict first: when you shrink a model 50× and keep the paper's token count, does the tokens-per-parameter ratio move toward or away from the paper's regime, and by how much? Then set both and read where your run sits on the paper's curve.
- Practice (hardest first):
  1. [short design answer] (O2) Write a reproduction spec for "induction heads form in a phase change visible as a bump in the loss curve", with a budget of 2 GPU-hours. Rubric: states the claim and the observable (a bump in loss coinciding with a jump in prefix-matching score); model size and data chosen to fit the budget; success criterion and tolerance fixed in advance; at least 3 seeds; a list of known unknowns.
  2. [numeric] (O3) Loss at initialisation for vocabulary 50,257 with a correctly initialised output layer? → ln 50,257 = **10.825** (tolerance ±0.01).
  3. [choice] (O1) A scaling-law claim must be tested on one GPU. Which design keeps the test meaningful? → **At least three model sizes spanning an order of magnitude, with the paper's tokens-per-parameter ratio held fixed.** Distractors: "One small model trained for longer" — one size cannot show a trend. "The paper's largest size for fewer steps" — changes the regime the claim is about. "Same token count as the paper at small size" — shifts the ratio by orders of magnitude.
  4. [ordering] (O2, O3) Order the reproduction steps: write the spec and success criterion; claims ledger from a careful read; full small-scale run with seeds; match numerics on a fixed batch; short run compared with the reference curve; write-up. → Ledger → spec → numerics → short run → full run → write-up.
  5. [choice] (O4) Your reproduction scores 71.5 with a seed standard deviation of 0.8 over 5 seeds; the paper reports 73.0 from one run, and the trend across model sizes matches. Best label? → **Partially reproduced: the trend holds and the headline number falls about two seed standard deviations short; report both, with every difference in setup.** Distractors: "Reproduced" — the gap is outside your seed spread. "Not reproduced" — the qualitative claim holds. "Rerun until it matches" — stopping when a run matches is selective reporting.
- Review cards:
  - Loss at initialisation for vocabulary V → ln V.
  - What to hold fixed when shrinking → the ratios and preconditions the claim depends on.
  - What would happen if you fixed your success criterion after seeing results? → You would move it to match what you got.
  - Three outcomes to report → reproduced, partially reproduced, not reproduced, each with evidence.
- Build: A reproduction mini-project (≤ 4 GPU-hours) chosen from: grokking on modular addition; the induction-head bump; the toy superposition phase diagram; LoRA rank sensitivity. Auto-check: spec file matches the schema; numerics test passes (loss at init within 0.05 of ln V where applicable); results JSON with at least 3 seeds; write-up graded against the rubric by self or peer. (~300 min)
- Sources: Henderson et al. 2017, arXiv:1709.06560. Pineau et al. 2020, "Improving Reproducibility in Machine Learning Research (A Report from the NeurIPS 2019 Reproducibility Program)", arXiv:2003.12206. Power et al. 2022, "Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets", arXiv:2201.02177. Hu et al. 2021, arXiv:2106.09685.

### `research.debugging` — Debugging research code when nothing crashes
- Path: elite
- Promise: Find silent bugs in training and evaluation code from their symptoms, apply a fixed checklist that catches most of them, and bisect a regression efficiently.
- Minutes: read 18 · practice 28
- Prerequisites: `research.reproducing`, `dl.training-diagnostics`
- Objectives:
  - O1: Apply a checklist (loss at init, overfit one batch, shape and broadcast assertions, gradient check, look at the data) and predict which bug each step catches.
  - O2: Locate silent bugs (missing causal mask, label shift, wrong reduction, eval mode, leakage) from symptoms.
  - O3: Bisect a regression across commits or configurations in the minimum number of runs.
  - O4: Write property tests for numerical code using invariances.
- Hook: A causal language model reaches 0.3 nats per token on validation web text after one epoch. That is not a breakthrough: the attention mask is missing and every position can see the token it is predicting.
- Socratic sequence:
  1. Q: A small causal LM reaches 0.3 nats per token on held-out web text after one epoch. Celebrate or investigate? → Investigate; web text is far less predictable than that. What bug would produce it? → Information from the future: a missing causal mask or misaligned labels. Wrong: "the model is that good" → Follow-up: what loss do strong large models report on similar text, and is yours far below it?
  2. Q: You try to overfit a single batch of 8 examples and the loss will not go near zero. Name three causes. → A bug in the loss or labels, a learning rate far off, parameters not receiving gradients (frozen or detached). Wrong: "the model is too small to fit them" → Follow-up: even a tiny model has millions of parameters. How many numbers must it memorise to fit 8 examples?
  3. Q: A metric regressed somewhere between commit 1 and commit 200. With bisection, how many runs in the worst case? → ⌈log₂ 200⌉ = 8. Wrong: "up to 200, one per commit" → Follow-up: test commit 100 first. Whatever the result, how many commits remain suspect?
  4. Q: Your offline evaluation and the evaluation run inside training disagree by 4 points on the same checkpoint and data. What do you suspect first? → Train versus eval mode (dropout, batch norm), different preprocessing, or a different tokeniser configuration. Wrong: "the checkpoint was corrupted when saved" → Follow-up: both evaluations loaded the same file. What differs between them besides the weights? The lesson then gives the checklist.
- Outline:
  - Most research bugs do not crash; they make numbers plausible and wrong.
  - Checklist: loss at init; overfit one batch; assert shapes and dtypes; check gradients flow to every parameter; print and look at real inputs and labels; compare against a reference on a fixed batch.
  - Symptoms to causes: too-good loss → leakage; flat loss → no gradient or wrong labels; train/eval gap on the same data → mode or preprocessing.
  - Bisection over commits or config diffs; keep runs short and seeds fixed so a difference means something.
  - Property tests for numerical code: invariances (permutation, scaling), round trips, agreement with a slow reference.
- Lab: Worked prediction. Predict first: for each of five planted bugs in a provided training script, which checklist step will catch it. Then run the checklist and compare.
- Practice (hardest first):
  1. [find-the-bug] (O2) Pick the line.
     ```
     1 x, y = batch[:, :-1], batch[:, 1:]
     2 h = model.embed(x)
     3 for block in model.blocks:
     4     h = block(h, mask=None)
     5 logits = model.head(h)
     6 loss = F.cross_entropy(logits.flatten(0, 1), y.flatten())
     ```
     → **Line 4**: a causal model needs a causal mask; with `mask=None` each position attends to later tokens. Distractors: line 1, "labels are misaligned" — the shift is correct. Line 6, "should average per sequence" — token-level mean is standard.
  2. [short design answer] (O4) Write three property tests for a hand-written attention function. Rubric: each test states an invariance and a tolerance, for example (a) adding a constant to every score in a row leaves the output unchanged; (b) with a causal mask, changing tokens after position t leaves the output at t unchanged; (c) without a mask, permuting key–value pairs together leaves the output unchanged; plus a comparison against a reference implementation on random shapes, including sizes that are not powers of two.
  3. [numeric] (O3) Bisecting a regression across 200 commits. Worst-case number of test runs? → **8.**
  4. [choice] (O2) Validation accuracy measured inside training is 4 points higher than the standalone evaluation script on the same checkpoint and data. Most likely? → **A mode or preprocessing difference: dropout or batch norm in train mode, or different preprocessing in one path.** Distractors: "Overfitting" — the data and checkpoint are the same. "Random seed" — evaluation of a fixed checkpoint is deterministic up to small numerical noise. "The checkpoint is corrupt" — then both would be wrong.
  5. [numeric] (O1) A causal LM with a 50,257-token vocabulary and near-uniform outputs at initialisation. Expected cross-entropy on the first batch, in nats? → **$\ln 50{,}257 \approx 10.825$** (±0.01). A first loss far from this points to a bug in the head, the labels or the loss reduction.
  6. [ordering] (O1) Put the five checks of the checklist in the order you run them: overfit one batch; loss at initialisation; real inputs and labels; full training run; comparison with a reference on a fixed batch. → **Look at the data → loss at initialisation → compare with a reference → overfit one batch → full run.**
- Review cards:
  - A suspiciously low loss on held-out data usually means → information leakage, often a missing mask or shifted labels.
  - What would happen if you could not overfit one batch? → Something prevents learning: loss, labels, learning rate or gradient flow.
  - Bisection runs for N commits → ⌈log₂ N⌉.
  - Property tests for numerical code → invariances, round trips, agreement with a slow reference.
- Build: none.
- Sources: Karpathy 2019, "A Recipe for Training Neural Networks" (blog post).

### `research.scaling-proxies` — Small runs that predict big ones, and when they do not
- Path: elite
- Promise: Fit a power law to a size sweep and extrapolate with an uncertainty band, explain how μP makes hyperparameters transfer across width, and design a small-scale experiment whose answer is likely to hold at scale.
- Minutes: read 22 · practice 25
- Prerequisites: `research.experiments`, `llm.scaling-laws`, `dl.optimizers`
- Objectives:
  - O1: Fit a power law to losses at several sizes and extrapolate, with an uncertainty band from the fit.
  - O2: Explain why the optimal learning rate shifts with width under standard parameterisation and how μP keeps it fixed.
  - O3: Design a sweep that tests whether an architectural change helps at scale: compute-matched, at least three sizes over an order of magnitude.
  - O4: Identify when small-scale results do not transfer: threshold metrics, instabilities that appear only at scale, data repetition.
- Hook: Narang et al. reimplemented dozens of published Transformer modifications in one codebase and found that most did not meaningfully improve performance.
- Socratic sequence:
  1. Q: Loss is 4.0 at 10M parameters and 3.4 at 100M. Assume a pure power law L = aN^(−α). Predict the loss at 1B. → 3.4 × 3.4/4.0 ≈ 2.89. Wrong: "2.8, it drops 0.6 per tenfold" → Follow-up: a power law falls by the same ratio per tenfold, not the same amount. What ratio did 10M → 100M show?
  2. Q: Your new block lowers loss by 0.05 at 10M parameters. What experiment tells you whether it helps at 1B? → Fit loss-versus-compute curves for both architectures over at least three sizes and compare them where they would be used. Wrong: "repeat at 10M with more seeds" → Follow-up: more seeds at one size tell you the effect is real at that size. What do they tell you about the slope?
  3. Q: Under standard parameterisation the best learning rate at width 256 is 3 × 10⁻³. You widen to 4,096. Will the same learning rate still be best? → Usually not; it tends to shift lower. Wrong: "yes, the learning rate belongs to the optimiser, not the width" → Follow-up: at a fixed learning rate, how does the change in a layer's output per update grow as its fan-in grows from 256 to 4,096? μP rescales initialisation and per-layer learning rates so the optimum stays put, letting you tune small and transfer.
  4. Q: Per-token accuracy rises smoothly from 0.6 to 0.9 across model sizes. Exact match on 5-token answers goes from? → 0.6⁵ ≈ 0.08 to 0.9⁵ ≈ 0.59. Is that jump evidence of a new ability? → It can be a property of the metric (Schaeffer et al.). Wrong: "yes, exact match jumps sevenfold" → Follow-up: per-token accuracy rose smoothly. Compute exact match at 0.7 and 0.8 too. Does the jump need anything beyond the fifth power? The lesson then covers what transfers and what does not.
- Outline:
  - Power-law fits: work in log space, include an irreducible-loss term when the data demand it, report the fit's uncertainty, and extrapolate at most about an order of magnitude with stated error.
  - Compare architectures by loss versus compute, not versus parameters.
  - μP (Tensor Programs V): with the right scaling of initialisation and learning rates, hyperparameters tuned on a narrow model transfer to wide ones.
  - Threshold metrics turn smooth improvement into apparent jumps.
  - Instabilities (logit growth, attention entropy collapse) can appear only at scale; small-scale proxies that reproduce them exist (Wortsman et al.).
  - Most modifications that help small models do not survive careful comparison at scale; budget for the check.
- Lab: `scaling-laws`. Predict first: from three points at 10M, 30M and 100M parameters, how wide will the uncertainty band be at 1B and at 10B? Then fit, add points, and watch the band.
- Practice (hardest first):
  1. [derivation-to-number] (O1) L = 4.0 at N = 10⁷ and 3.4 at N = 10⁸, pure power law. α and the predicted loss at 10⁹? → α = log₁₀(4.0/3.4) = **0.0706**; L(10⁹) = **2.89** (tolerance ±0.01).
  2. [numeric] (O4) Per-token accuracy p; exact match on a 5-token answer needs all 5. Exact match at p = 0.6 and p = 0.9? → **0.078; 0.590.**
  3. [choice] (O2) What does μP make transferable across width? → **Optimal hyperparameters such as the learning rate and initialisation scale.** Distractors: "The loss value" — loss changes with size. "The weights" — μP is a parameterisation, not weight transfer. "The number of training steps" — not what it addresses.
  4. [short design answer] (O3) Design the experiment that decides whether a new attention variant is worth adopting for a 7B training run, with a budget of 200 GPU-hours. Rubric: at least three sizes spanning ≥ 10× compute, compute-matched baseline with equal tuning (or μP), loss-versus-compute curves with fit uncertainty, a stability check (logit and attention-entropy monitoring), a stated decision rule before running.
- Review cards:
  - Compare architectures by → loss versus compute across several sizes.
  - What would happen if you compared at one size only? → You would learn nothing about how the gap changes with scale.
  - μP → parameterisation under which tuned hyperparameters transfer across width.
  - Apparent emergence → can come from a threshold metric applied to smooth improvement.
- Build: none.
- Sources: Kaplan et al. 2020, arXiv:2001.08361. Hoffmann et al. 2022, arXiv:2203.15556. Narang et al. 2021, "Do Transformer Modifications Transfer Across Implementations and Applications?", arXiv:2102.11972. Yang et al. 2022, "Tensor Programs V: Tuning Large Neural Networks via Zero-Shot Hyperparameter Transfer", arXiv:2203.03466. Schaeffer, Miranda, Koyejo 2023, "Are Emergent Abilities of Large Language Models a Mirage?", arXiv:2304.15004. Wortsman et al. 2023, "Small-scale proxies for large-scale Transformer training instabilities", arXiv:2309.14322.

### `research.writing` — Write up results so the claims match the evidence
- Path: elite
- Promise: Write an abstract in which every claim points to a figure or table, draw figures that show variance and the comparison that matters, and write limitations specific enough to be tested.
- Minutes: read 18 · practice 25
- Prerequisites: `research.experiments`
- Objectives:
  - O1: Write an abstract whose every claim is supported by a named figure or table.
  - O2: Design figures that show variance (intervals or per-seed points) and put the key comparison side by side.
  - O3: Write a limitations section that names the conditions under which the result might fail.
  - O4: Calibrate claim language to evidence: "shows", "suggests", "is consistent with".
- Hook: "Our method significantly outperforms all baselines," over three seeds with no test. Readers who notice discount the whole paper; readers who do not repeat an unsupported claim.
- Socratic sequence:
  1. Q: "Our method significantly outperforms all baselines." Three seeds, no statistical test, four baselines. Which words claim more than the evidence shows? → "significantly" (no test) and "all" (four were tried). Wrong: "outperforms" → Follow-up: the mean is higher against every baseline tried, so "outperforms" is supported for those. Which words assert something the data did not test?
  2. Q: Rewrite it so every word is supported. → For example: "Across 3 seeds, our method's mean accuracy exceeds each of four baselines by 0.4–1.1 points (Table 2); intervals overlap for two of them." Wrong: "Our method outperforms the baselines." → Follow-up: which baselines, by how much, over how many seeds? Name the numbers the sentence needs.
  3. Q: A bar chart without error bars shows A at 71.2 and B at 70.8. What will most readers conclude, and what should they? → That A is better; that nothing can be concluded without the spread. Wrong: "that A is a little better" → Follow-up: if seed-to-seed spread is 1 point, can a 0.4-point gap be told from noise?
  4. Q: A limitations section says "our method may not generalise to all settings." What is wrong with that sentence? → It names no setting; a reader cannot test it. Wrong: "nothing; it is modest and honest" → Follow-up: which setting does it name? What would a reader do differently after reading it? What would a useful version say? → The specific condition, e.g. "untested above 1B parameters or on non-English data", and why it might matter. The lesson then gives the write-up template.
- Outline:
  - Lead with the claim and its strongest evidence; every sentence of the abstract maps to a figure or table.
  - Figures: show every seed or an interval; put the comparison the claim rests on side by side; label axes with units.
  - Claim verbs calibrated to evidence; reserve "significant" for a test you ran.
  - Limitations: specific conditions, the experiment that would test each, and the one result most likely to overturn the main claim.
  - Release what lets someone check you: code, configs, seeds, raw per-run results.
  - Model cards and similar documentation are the same discipline applied to released models.
- Lab: Worked prediction. Predict first: given per-seed results for A and B (A: 71.0, 71.9, 70.7; B: 70.9, 70.2, 71.3), will the 95% interval of the mean difference exclude zero? Then plot per-seed points and the interval.
- Practice (hardest first):
  1. [short design answer] (O1, O4) Rewrite a provided overclaiming abstract. Rubric: every claim cites a figure or table; claim verbs match evidence; variance stated; scope stated (model sizes, data, compute); no "significant" without a test.
  2. [derivation-to-number] (O2) Per-seed results A: 71.0, 71.9, 70.7; B: 70.9, 70.2, 71.3, paired by seed. Mean difference and its standard error? → Differences 0.1, 1.7, −0.6; mean **0.4**; sample standard deviation 1.18; standard error **0.68** (tolerance ±0.02). Interval excludes zero? → **No.**
  3. [choice] (O2) Which figure best supports "A beats B"? → **Per-seed points for A and B side by side with the mean difference and its interval.** Distractors: "A bar chart of the means" — hides variance. "A table of best seeds" — inflates both. "Training curves of the best run of each" — one run each, selected.
  4. [free recall] (O3) Rewrite "our method may not generalise to all settings" into a useful limitation. → Name a specific untested condition, why it might matter, and the experiment that would test it.
- Review cards:
  - Abstract rule → every claim maps to a figure or table.
  - When may you write "significantly"? → Only after a statistical test you report.
  - What would happen to a reader's conclusion from bars without error bars? → They would read any gap as real.
  - Useful limitation → specific condition + why it matters + test that would check it.
- Build: Write up the `research.experiments` build as a two-page report. Self- or peer-graded against the rubric; auto-check: every numeric claim in the abstract is found in a table or figure caption of the report. (~120 min)
- Sources: Lipton, Steinhardt 2018, arXiv:1807.03341. Dodge et al. 2019, arXiv:1909.03004. Mitchell et al. 2019, "Model Cards for Model Reporting", arXiv:1810.03993.

### `research.problems` — Choosing problems, and killing ideas fast
- Path: elite
- Promise: Choose a research problem with a written rationale, design the cheapest experiment that could kill an idea, and set a kill criterion and time box before starting.
- Minutes: read 15 · practice 23
- Prerequisites: `research.experiments`, `research.reading`
- Objectives:
  - O1: Score candidate problems on importance, tractability and your comparative advantage, and choose one with a written rationale.
  - O2: Design the cheapest experiment that could falsify an idea and run it first.
  - O3: Set a kill criterion and a time box before starting, and apply them.
  - O4: Estimate your iteration rate (experiments per week, time from idea to first number) and name what limits it.
- Hook: Most research ideas do not work. Two researchers with equally good ideas get very different results if one can test an idea in two days and the other needs a month.
- Socratic sequence:
  1. Q: Idea A takes three months to a first result and would matter a lot if it works. Idea B gives a signal in two days. Which do you start, and what would change your answer? → Usually B, or a two-day test of A's key assumption; the answer changes if A has no cheap proxy and is worth its cost. Wrong: "A, because it matters more" → Follow-up: three months to a first result is about four results a year. If A's key assumption is false, when do you find out?
  2. Q: Your idea is "this regulariser improves generalisation in small transformers". What is the cheapest experiment that could show it is wrong? → One small model, two settings, a few seeds, a pre-chosen metric, a day of compute. Wrong: "train a 1B model with and without it" → Follow-up: the question is whether the idea is wrong. Could a one-day run on a small model already show that?
  3. Q: Why set the kill criterion before you run, not after? → After you have invested, you will find reasons to continue. Wrong: "you can't know the right threshold in advance" → Follow-up: if you choose it afterwards, which threshold will you pick when the result is slightly below what you hoped?
  4. Q: You finished 3 experiments last week; the median took four days from idea to number. What is the first thing to shorten? → The slowest stage: usually waiting on runs (shrink them) or setup (reuse infrastructure). Wrong: "work longer hours" → Follow-up: the four days split into setup, waiting on runs and analysis. Which took most of them? The lesson then sets out the selection and kill procedure.
- Outline:
  - Choose problems by importance, tractability and your comparative advantage (data, skills, compute others lack); write the rationale down.
  - Find the assumption that would kill the idea and test it first, at the smallest scale that can show it.
  - Kill criteria and time boxes, fixed in advance.
  - Iteration rate is a measurable quantity: track experiments per week and time to first number.
  - Keep a research log: hypothesis, prediction, result, decision. Comparing predictions with results trains judgement.
  - Hamming's question: what are the important problems in your field, and why are you not working on them?
- Lab: Worked prediction. Predict first: for each of five candidate ideas in a provided list, write the probability it works and the days to a first signal. Rank them by expected value per day. Then reveal the instructor's estimates and outcomes from small runs.
- Practice (hardest first):
  1. [short design answer] (O1, O2) Given three candidate problems with descriptions, choose one and write a half-page rationale and a two-day kill experiment. Rubric: compares importance, tractability and comparative advantage explicitly; the kill experiment tests the idea's riskiest assumption; kill criterion and time box stated numerically.
  2. [numeric] (O1) Idea A: 10% chance of success, value 100, 60 days to know. Idea B: 30% chance, value 20, 3 days to know. Expected value per day? → **A: 10/60 ≈ 0.17; B: 6/3 = 2.0.**
  3. [numeric] (O4) Last month you ran 14 experiments. Idea to first number took 3 days on average, 2 of them waiting in the GPU queue. Experiments per week, and what limits the rate? → **About 3.3 per week** (14 / 4.3 weeks); the queue, two-thirds of each cycle, so a smaller proxy run or reserved capacity helps most.
  4. [choice] (O3) Two days into a four-week time box, the first experiment misses its pre-registered threshold by a wide margin. What do you do? → **Apply the kill criterion: stop or redesign the idea, and log why.** Distractors: "Run more seeds until it passes" — that is searching for noise. "Change the metric" — that is moving the goalposts. "Continue to the end of the time box" — the box is a maximum, not a commitment.
- Review cards:
  - Problem choice criteria → importance, tractability, comparative advantage.
  - Why fix the kill criterion in advance? → Afterwards you will rationalise continuing.
  - What would happen to your output if you halved time to first number? → Roughly twice as many ideas tested in the same time.
  - First experiment for any idea → the cheapest one that could kill it.
- Build: none.
- Sources: Hamming 1986, "You and Your Research", talk at Bell Communications Research (transcript). Schulman 2020, "An Opinionated Guide to ML Research" (blog post).

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `research` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `research` lessons, so there is one exam. Prerequisite tracks: `evals`, `dl`, `llm`.
  - Spine: 3 lessons; 7 items from prerequisite tracks, 17 from `research`.
  - Elite path: 8 lessons; 7 items from prerequisite tracks, 17 from `research`.
- Objectives covered: spine objectives of `research` (`research.reading`, `research.experiments`, `research.reproducing`); elite objectives for elite learners (`research.critique` O2–O3, `research.scaling-proxies` O1); earlier tracks: `evals.statistics` (intervals and power), `llm.scaling-laws` (power laws), `dl.training-diagnostics` (loss at initialisation), `safety.superposition` (as a reproduction target).
- Sample items:
  1. [derivation-to-number] σ = 1.0 across seeds; you want to detect a 0.25-point difference with 80% power at α = 0.05, unpaired. Seeds per arm? → 2 × 7.84 × 1 / 0.0625 = **251.**
  2. [find-the-bug] A reproduction plan fixes the success criterion as "the curve looks similar to Figure 3". What is wrong, and a fixed version? → **Not falsifiable; replace with a numeric criterion, e.g. final loss within 0.05 of the paper's at matched tokens, across 3 seeds.**
  3. [short design answer] A paper claims a new optimiser trains 2× faster, with one seed per method and a baseline learning rate copied from another paper. Write the three experiments you would ask for, ranked. Rubric: equal tuning budget for the baseline's learning rate first; multiple seeds with intervals second; at least two model sizes third; each with the outcome that would overturn the claim.

## Capstone (Phase 8)
**Brief.** Reproduce the main result of a published paper at small scale, test one thing the paper did not, and write it up so a sceptical reader trusts exactly as much as the evidence supports. Choose from a list kept current by maintainers, for example: the toy-model superposition phase diagram (Elhage et al. 2022); an SAE on a small model's residual stream with loss-recovered and interpretability checks; induction-head formation (Olsson et al. 2022); grokking on modular addition (Power et al. 2022); LoRA rank sensitivity (Hu et al. 2021); μP learning-rate transfer across width (Yang et al. 2022). Budget: ≤ 12 GPU-hours.

**Deliverables.**
1. A claims ledger for the paper and a reproduction spec with a numeric success criterion, committed before any results.
2. A repository: one command per figure; numerics tests against a reference where one exists; per-seed raw results.
3. A report of at most six pages: claim, spec, outcome (reproduced, partially, not), one new experiment the paper did not run with a prediction recorded beforehand, limitations specific enough to test.
4. A ten-minute talk, recorded or given to peers, followed by five questions from a reviewer using the `research.critique` checklist.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Reading | Claim misstated | Claim right, evidence locations missing | Ledger complete with falsifiers | Also identifies an unstated assumption the reproduction tests |
| Spec discipline | No criterion, or set after results | Criterion vague | Numeric criterion and tolerance committed first | Also a power or seed calculation justifying the run count |
| Implementation | Does not match reference numerics | Matches at init only | Matches forward pass and early curve | Also property tests for the core math |
| Experiment design | No new experiment | New experiment without a prediction | Prediction recorded, controls in place | Prediction wrong and the report explains why |
| Statistics | Single seed | Several seeds, no intervals | Intervals on every comparison | Paired design or power analysis used correctly |
| Writing | Claims exceed evidence | Mostly calibrated | Every claim mapped to a figure or table | Limitations name the experiment most likely to overturn the result |

**Time.** About 30 hours of learner working time, counted apart from the lesson hours.
