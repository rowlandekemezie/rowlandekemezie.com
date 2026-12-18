# Review of Phases 0–3 (`start`, `math`, `code`, `ml`, `dl`)

Reviewer pass, 2026-12-18. Files edited: `start.md`, `math.md`, `code.md`, `ml.md`, `dl.md`,
`phases-0-3-summary.md`.

## Verdict

The four tracks are strong. Lessons open on concrete numbers, the Socratic steps mostly ask for a
commitment the learner can make, and most expected answers survive recomputation. I recomputed
the numbers in every lesson and boss exam, by hand or in NumPy, and found ten wrong expected answers
or distractors. Four of them taught the opposite of the lesson's point: the bias–variance step where the "better" biased
estimator was worse, the collinear weights that did not give the same predictions, the reversed
cm/inch direction in `ml.linear-regression`, and a float example that returned `True` where the
follow-up needed `False`. `start.method` taught the FSRS-5 curve while decision 1 pins FSRS-6. 21
objectives had no practice item testing them, one lesson broke the half-non-recognition rule that
the summary says a script checked, and four ideas that later tracks lean on (importance sampling,
p-values, convexity, class-imbalance handling) were used without being taught. All of these are
fixed. Spine hours rise from 79.8 to 80.3. I found nothing to cut that the job and later phases do
not use, apart from one duplicated build and one duplicated objective.

## Changes, by lesson

### Wrong answers and broken steps

| Lesson | What changed | Why |
|---|---|---|
| `start.method` | Outline, practice 1–2, the workload card and boss-exam item 1 now use the FSRS-6 curve $R(t) = (1 + F t/S)^{-d}$ with $d = 0.1542$, $F = 0.9^{-1/d} - 1 \approx 0.980$. Answers: 66.3 days (was 47.96), 20 days (unchanged), 4.0 days (was 4.6). Card: 0.90 → 0.95 shrinks intervals to about 0.4 S, about 2.5× the reviews (was 0.46 S, "twice"). Added a source line for the `py-fsrs` 6.x defaults. | The lesson called the FSRS-5 curve ($d = 0.5$, factor 19/81) "the scheduler"; decision 1 and `learning-system.md` §4.3–4.4 fix FSRS-6. The lab's prediction ("more than triple" at 0.97) still holds: the interval falls to 0.22 S, about 4.5× the reviews. |
| `ml.generalization` | Step 2 uses λ = 0.9 (bias² 0.01 + variance 0.081 = 0.091 < 0.1) instead of λ = 0.8. | At λ = 0.8 the total is 0.04 + 0.064 = 0.104, worse than the unbiased 0.1, so the step "proved" its point with numbers that contradict it. |
| `ml.regularization` | Hook and step 1: the large solution is now $(1 + 10^6, -2.54\times10^6)$, and the hook names the null direction $(1, -2.54)$. Step 1's follow-up gives the answer: 0 for $(1, 0)$, 254,000 for the other. | $(10^6, -2.54\times10^6)$ predicts 0 for every person, not the same as $(1, 0)$. |
| `ml.linear-regression` | Step 4 follow-up: $w_\text{cm}$ rises by 1 and $w_\text{in}$ falls by 2.54. | The original direction (+2.54, −1) changes predictions; the step meant to show a direction that does not. |
| `ml.linear-regression` | Practice 3, distractor for line 2 reworded. | "Even `lstsq` cannot pick a unique answer" is false: `lstsq` returns the minimum-norm solution. The point that stands is that the weights are not identified. |
| `math.uncertainty` | Step 3: 151 right by both and 29 wrong by both (A alone right on 13, B alone on 7); the expected answer now states paired SE ≈ 2.2 points against 4.0 unpaired. Follow-up reworded. | 150 + 30 with a 3-point gap cannot give 82% and 79%. The new counts match the lab's "agree on 180 items". Paired z = 1.35 against unpaired 0.76; neither is significant, which the lab reveals. |
| `code.testing-numerics` | Step 1 follow-up now asks about `0.1 + 0.2 == 0.3` and `0.1 * 3 == 0.3` in float64. | `0.1 + 0.2 + 0.7 == 1.0` is `True` in both fp32 and float64, so the follow-up undercut the step. Both new comparisons are `False`. I avoided `sum([0.1] * 10)`: from Python 3.12 `sum` compensates for round-off and returns exactly 1.0. |
| `ml.gradient-descent` | Hook: κ about $10^5$ with an intercept column, close to a million steps for a 1,000-fold cut, about 50 after standardising. Lab prediction options and reveal changed to 50 / 50,000 / a million. | Simulating the stated data (area ≈ N(100, 30²), rooms ≈ area/35, intercept) gives κ ≈ 1.3×10⁵ (9×10⁵ steps for 1,000×) and κ ≈ 6.6 after standardising (≈46 steps). "Around 10⁴" and "50 or 50,000" did not match. |
| `ml.nearest-neighbors` | Hook says "dozens of times (median about 60)" for d = 2; lab reveal "about 60, 3.7, 1.4, 1.12", with a note that the d = 2 ratio varies widely. | 1,000 uniform points, 200 queries: median farthest/nearest ratio 61 (mean 92) at d = 2, 3.7 at d = 10, 1.43 at d = 100, 1.12 at d = 1,000. The old "about 100" and "120, 4" overstated the low-d values; the build's ±5% check would fail against them. |
| `math.vectors` | Practice 3 distractor: 0.001, not 0.0003. | $1/d$ at $d = 1{,}000$ is 0.001. |
| `ml.multiclass` | Practice 4 distractor: two labels can "never", not "rarely", both exceed 0.5. | Softmax outputs sum to 1. |
| `dl.tensor-backprop` | Step 1 rewritten as one question: given $\partial\ell_i/\partial\text{logits}_i = p_i - y_i$ and $L$ the batch mean, find $\partial L/\partial\text{logits}_i$ → $(p_i - y_i)/B$. | The old step asked two questions in one and its first expected answer ("it doubles") did not lead to the $1/B$ the lesson is about. |
| `math.hessian` | Outline: Adam divides by running gradient magnitudes, not by curvature. | "Not a curvature estimate" was stated too flatly; Adam's second moment is often read as a crude diagonal Fisher approximation. The new line says what Adam computes. |
| `dl.cnn-architectures` | `- Worked prediction:` became `- Lab: Worked prediction. Prediction first: …`. | The Lab field was missing, which breaks the lesson format. |
| `dl.normalization` | Added practice 3 [numeric]: BatchNorm in train mode on a batch of two gives ±1 whatever the inputs. Practice 15 → 17 min. | Only 2 of 5 items were non-recognition, below the half the format requires (and the summary says this was script-checked). The item also tests O2, the small-batch failure. |

### Objectives that no practice item tested

Each now has an item. Practice minutes rise by 2 per added item; headers and the summary are
recomputed.

| Objective | Item added |
|---|---|
| `math.matrices#o5` | [derivation-to-number] shape of $(AB)^\top$, which transpose product is defined, and `solve` vs `inv`. |
| `math.expectation#o5` | [numeric] covariance of four points and $v^\top\Sigma v = 2$ as a mean of squares. |
| `math.expectation#o6` (new) | [derivation-to-number] importance weights: one draw contributes 50, the estimator's std is 15 against 5. |
| `math.uncertainty#o3` | [find-the-bug] bootstrap drawn with `replace=False` gives a zero-width interval. |
| `math.entropy#o4` | [numeric] maximum entropy over 50,257 tokens, 15.62 bits; minimum 0. |
| `math.kl#o4` | [cloze] KL direction for the RLHF penalty, Hinton distillation and the VAE term. |
| `math.constrained#o4` | [choice] an L2 penalty as the penalty form of a norm budget. |
| `code.python#o4` | [choice] the `np.float` removal in NumPy 1.24 and a lock file as the prevention. |
| `code.numpy#o2` | [cloze] vectorise an MSE loop. |
| `code.training-loop#o3` | [choice] seeded GPU runs still differ: atomic-add reductions; `torch.use_deterministic_algorithms(True)`. |
| `code.training-loop#o5` | Reworded to "Log training and validation loss against step and explain the gap between them", which practice 5 tests. |
| `code.testing-numerics#o2` | [find-the-bug] `gradcheck` on a float32 input. |
| `code.profiling#o2` | [numeric] reading a profile: making layer norm 10× faster gives 91 ms; matmuls 2× gives 70 ms. |
| `ml.regularization#o5` | [choice] the validation optimum sits at the grid's edge: extend the grid. |
| `ml.evaluation#o5` | [short design answer] recall 0.80 on 100 positives with its interval (±0.078) and a segment breakdown. |
| `ml.calibration#o4` | [numeric] under shift, ECE ≥ \|mean confidence − accuracy\| = 0.13. |
| `ml.pca#o3` | Practice 3 extended: rank-2 squared reconstruction error = 50. |
| `ml.kmeans#o3` | [numeric] k-means++ picks 10 with probability 100/110. |
| `ml.kmeans#o4` | [numeric] GMM responsibility at $x = 3$ is 0.982. Objective now ends "and compute a responsibility". |
| `dl.mlp#o4` | Practice 4 replaced: construct $a, b$ for XOR from $\text{ReLU}(x_1 - x_2)$ and $\text{ReLU}(x_2 - x_1)$. The old item ran the hook's own network, which tests O2, not construction. |
| `dl.regularization#o6` (new) | [numeric] early stopping with patience 2; the counter resets at a new best. |
| `dl.transfer#o1` | [choice] which block to unfreeze on 2,000 X-rays, and why early layers transfer. |

### Depth added on the spine

- `math.gradients` outline: convexity (chord above the graph, PSD Hessian, every local minimum
  global). `ml.logistic-regression` and `ml.regularization` rely on "convex" without it being
  defined anywhere.
- `math.uncertainty` outline: what a p-value is, $z = \text{gap}/SE$, $|z| > 1.96 \Leftrightarrow
  p < 0.05$, and what a p-value is not. The lesson used $p = 0.04$ and Bonferroni without defining
  $p$.
- `math.expectation`: importance sampling (new O6, outline line, practice item, a what-if card,
  read 20 → 22 min). `rl.policy-gradient` lists `math.expectation` as a prerequisite and `rl.ppo`
  is built on importance ratios; nothing in Phases 0–3 taught the identity or its variance problem. The
  outline also now says why a covariance matrix is PSD, which O5 asks for.
- `ml.evaluation` outline: training on imbalanced data (class weights or resampling, after the split
  and on training rows only, then recalibrate or move the threshold). Boss-exam item 2
  (oversampling before the split) and the capstone rubric assume it.
- `code.pytorch` outline: `view` needs contiguous memory; after `transpose` use `.contiguous()` or
  `reshape`. Reshaping attention heads in Phase 4 hits this error.

### Noise

- `ml.gradient-descent` build duplicated the `math.gradients` build (find the divergence
  threshold). It now measures steps to converge before and after standardising, and SGD's loss
  spread against batch size, which are the two things this lesson adds.
- `dl.regularization#o4` (decoupled weight decay under Adam) duplicated `dl.optimizers#o3` and had
  no item here. Retired; the outline still points to `dl.optimizers`. Early stopping, which the
  promise and outline teach, became O6.
- The condition $\eta < 2/\lambda_{\max}$ appears in `math.gradients`, `math.hessian` and
  `ml.gradient-descent`. I kept all three: the first is one axis-aligned bowl, the second is elite,
  and the third applies it to a data matrix. Authors should keep the later two as references back,
  not re-derivations.
- Spine hours (80.3) are justified. Every spine lesson feeds a named later lesson or a §1 exit
  competence. I examined the likeliest candidates for demotion: `math.gaussian` is a prerequisite of
  `math.uncertainty` and `math.mle`, `ml.pca` is used in `llm`, and `dl.cnn` in `mm`.

### Voice

Fixed: "just before you forget" (`start.method`, twice), "how easy the text feels"
(`start.method`), "makes repeated evidence easy" (`math.bayes`), "really beats" (`math.uncertainty`
promise), "easy for both" (`math.uncertainty`), "just by looking" (`code.einsum`), "or just before
it" (`code.profiling`), "just absorb" and "fits easily" (`ml.features`). No banned words, openers or
exclamation marks remain in learner-facing text. Left as written: "just" inside quoted learner wrong
answers (five places) and "Easy" as an FSRS grade name; the lint must skip both, or it will flag
them.

### Hours

| Track | Spine h | Elite path h | Core h |
|---|---|---|---|
| `start` | 0.7 → 0.7 | 0.7 → 0.7 | 0.7 → 0.7 |
| `math` | 19.1 → 19.4 | 21.9 → 22.2 | 21.9 → 22.2 |
| `code` | 11.6 → 11.7 | 13.1 → 13.2 | 14.0 → 14.2 |
| `ml` | 19.7 → 19.7 | 22.2 → 22.3 | 24.7 → 24.9 |
| `dl` | 28.7 → 28.8 | 30.8 → 30.9 | 31.2 → 31.4 |
| Total | 79.8 → 80.3 | 88.7 → 89.2 | 92.5 → 93.3 |

Spine with exams and capstones: about 124 hours (was 123). Per-lesson minutes in the summary tables
match the track files (checked by script).

## Gaps

### Added
Importance sampling, p-values, convexity, imbalance handling and `view`/`contiguous`, as above.

### Deliberately left out (notes added to "What it leaves out")
- `math`: the change-of-variables formula for densities (`gen` introduces it where flows need it);
  exponential families and GLMs as a theory (`math.mle` derives the three losses that matter);
  LU, QR and Cholesky as topics (they appear as what `solve`, `lstsq` and `sample_mvn` call).
- `ml`: Gaussian processes and full Bayesian inference over weights (the MAP view and calibration
  cover what the target roles use).

### Flagged, not added
- Dataframes. `code.md` leaves pandas to the `ml` capstone "from documentation". Joins, group-bys and
  time-based filtering without leakage are daily work for an ML engineer. I suggest an elective `code.dataframes`
  (pandas or polars, about 75 minutes) before `ml.validation`. Not added because it needs a new lesson
  id and hours the lead should approve.

## Citations checked

Searched or fetched: every citation from 2023 on, plus the ones I doubted.

| Citation | Lesson | Result |
|---|---|---|
| DeepSeek-AI (2025), DeepSeek-R1, arXiv:2501.12948 | `start.map` | Confirmed. Added the peer-reviewed version: Guo et al. (2025), *Nature* 645, 633–638. |
| Kapoor & Narayanan (2023), leakage and reproducibility, *Patterns* 4(9) | `ml.validation` | Confirmed. |
| Chen et al. (2023), Symbolic discovery of optimization algorithms (Lion) | `dl.optimizers` | Confirmed; added *NeurIPS 2023*. |
| Hu et al. (2024), MiniCPM, arXiv:2404.06395 | `dl.schedules` | Confirmed (WSD schedule). |
| Godbole et al. (2023), *Deep Learning Tuning Playbook* | `dl.training-diagnostics`, `dl.recipe` | Confirmed authors and year. |
| Gu & Dao (2023), Mamba, arXiv:2312.00752 | `dl.rnn` | Confirmed as an arXiv citation; no venue added. |
| Rafailov et al. (2023), DPO, *NeurIPS 2023* | `math.constrained` | Confirmed. |
| `py-fsrs` 6.x default `w20 = 0.1542` and the curve's factor | `start.method` | Confirmed from source. |
| Malkov & Yashunin, HNSW | `ml.nearest-neighbors` | Year fixed: *IEEE TPAMI* 42(4), 824–836, 2020 (cited as 2018). |
| Johnson, Douze & Jégou, Faiss | `ml.nearest-neighbors` | Year fixed: *IEEE Transactions on Big Data* 7(3), 535–547, 2021 (online 2019; cited as 2019). |

No citation was removed. The pre-2023 citations I did not search are standard references whose
titles, authors and venues I know.

## Ids

- Lesson ids: none renamed or removed.
- Objective ids added: `math.expectation#o6`, `dl.regularization#o6`.
- Objective id retired: `dl.regularization#o4`. Any exam blueprint that lists it should drop it;
  `dl.optimizers#o3` covers the same competence.
- Objective wording changed, same competence (the lead should confirm these keep their ids):
  `code.training-loop#o5` ("log and plot" → "log and explain the gap"), `ml.kmeans#o4` (adds
  "compute a responsibility").

## Not fixed

- `[free recall]` is used in 55 practice items, but `learning-system.md` lists `recall` as a
  cards-only kind. These items need to map to `design` with a one-line rubric, or the kind table
  needs a practice `recall` kind. Either way they stay non-recognition, so the half rule holds.
- The `start.method` answers depend on the pinned FSRS-6 release's `w20`. If the pinned default is
  not 0.1542, recompute practice 1 and exam item 1 from the formula in the outline.
- The κ figures in `ml.gradient-descent` and the distance ratios in `ml.nearest-neighbors` hold for
  the data described. The lab must generate that data, or take the reveal numbers from its own
  simulation.
- Phase 0 has no capstone; the author already flagged it in the summary.

## Follow-up pass (lead's requests)

### `code.dataframes` added
- New elective lesson `code.dataframes` in `code.md`, placed after `code.profiling` (prerequisite
  `code.pytorch`), 77 minutes: read 18, practice 14, build 45. It uses pandas 3: most ML code,
  scikit-learn examples and data tooling a new hire reads use pandas, and the lesson's outline says
  that every operation carries over to polars. It covers typed loading, joins and `validate`,
  `groupby` with `agg` and `transform`, past-only features and time cutoffs, and the float32
  hand-off to NumPy and PyTorch. 5 Socratic steps, 6 practice items (5 non-recognition), 5 review
  cards, objectives O1–O5 each tested by an item.
- Every expected answer was run in pandas 3.0.5: the join row counts (4 and 5), the mean age of 25
  after the inner join, `size` returning 1 for a user with no orders after a left merge, `read_csv`
  giving `[2139, 10001]` and float64, a frame with mixed columns giving `object`, chained assignment
  leaving the frame unchanged, and the March feature of 65 against 15 from past rows only.
- `code.md`: header now 11 lessons, core 15.5 h (spine 11.7 h unchanged). The level paragraph
  names the elective, and the "leaves out" bullet on pandas now points to it.
- `phases-0-3-summary.md`: 63 lessons (52 / 6 / 5); `code` row 11 (8 / 1 / 2), core 15.5 h; total
  core 94.6 h (spine 80.3 h and elite path 89.2 h unchanged). Added the lesson row (77 min) and placed
  ◇`code.dataframes` in the recommended order, best taken before `ml.validation`.
- The "Flagged, not added" note on dataframes above is resolved.

### `dl.regularization#o4` in exams and rubrics
No exam blueprint or capstone rubric in `start.md`, `math.md`, `code.md`, `ml.md` or `dl.md` names
`dl.regularization#o4`. The `dl` boss exam covers "all `dl` spine objectives", which includes
`dl.optimizers#o3`, so nothing needed repointing. No other file under `learn/design` names it
either.

### Not changed
The `[free recall]` practice items stay as written. The lead has decided they become `design` items
with a short rubric when lessons are converted to their build format.
