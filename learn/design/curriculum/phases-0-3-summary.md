# Phases 0–3: summary

Four tracks take a learner from "can program in some language" to "trains and debugs deep networks
from scratch": `start` (Phase 0), `math` and `code` (Phase 1), `ml` (Phase 2), `dl` (Phase 3).
63 lessons. Every lesson has a Socratic sequence, testable objectives, practice items ordered
hardest first, review cards, a build or a stated "none", and primary sources.

## Hours

Lesson hours count reading + practice + build. Core hours cover every lesson in a track; spine hours
cover spine lessons only; the elite path is spine plus elite lessons. Boss exams and capstones are
counted separately below.

| Phase | Track | Lessons (spine / elite / elective) | Spine h | Elite path h | Core h |
|---|---|---|---|---|---|
| 0 | `start` | 2 (2 / 0 / 0) | 0.7 | 0.7 | 0.7 |
| 1 | `math` | 18 (16 / 2 / 0) | 19.4 | 22.2 | 22.2 |
| 1 | `code` | 11 (8 / 1 / 2) | 11.7 | 13.2 | 15.5 |
| 2 | `ml` | 16 (12 / 2 / 2) | 19.7 | 22.3 | 24.9 |
| 3 | `dl` | 16 (14 / 1 / 1) | 28.8 | 30.9 | 31.4 |
| | **Total** | **63 (52 / 6 / 5)** | **80.3** | **89.2** | **94.6** |

Assessments, not in the table:

| Item | Time |
|---|---|
| Boss exams: `start` 10 min, `math` 70 min, `code` 75 min + 25-min coding task, `ml` 90 min + 30-min applied task, `dl` 90 min (diagnosis task included) | about 6.5 h |
| Capstone Phase 1, `tinynum` (in `code.md`) | about 10 h |
| Capstone Phase 2, a tabular model you can defend (in `ml.md`) | about 12 h |
| Capstone Phase 3, build the engine and break it on purpose (in `dl.md`) | about 15 h |

Spine through Phase 3 with exams and capstones: about 124 hours. At 10 hours a week, about three
months. Reviews (FSRS, target retention 0.9) add roughly 10–15 minutes a day on top.

## Lessons per track, in prerequisite order

Minutes = read + practice + build.

### `start` (Phase 0)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `start.method` | Rereading feels like learning; answering is what works | spine | 20 | — |
| `start.map` | Nine words in one model card, and the lesson that teaches each | spine | 23 | `start.method` |

### `math` (Phase 1)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `math.vectors` | Every input a model sees is a vector; the dot product compares two of them | spine | 60 | `start.map` |
| `math.matrices` | A matrix is a function: what $Wx$ does to space | spine | 79 | `math.vectors` |
| `math.eigen` | Eigenvectors: the directions a matrix only stretches | spine | 75 | `math.matrices` |
| `math.svd` | SVD: every matrix is a rotation, a stretch and a rotation | spine | 75 | `math.eigen` |
| `math.derivatives` | A derivative is the best linear guess for a small change | spine | 70 | `start.map` |
| `math.chain-rule` | The chain rule: multiply local slopes along the path | spine | 63 | `math.derivatives` |
| `math.gradients` | The gradient points uphill; training walks the other way | spine | 80 | `math.chain-rule`, `math.vectors` |
| `math.matrix-calculus` | Matrix calculus by shape-checking | spine | 100 | `math.gradients`, `math.matrices` |
| `math.hessian` | Curvature decides your learning rate | elite | 95 | `math.matrix-calculus`, `math.eigen` |
| `math.probability` | Probability is bookkeeping for uncertainty | spine | 62 | `start.map` |
| `math.bayes` | Bayes' rule: why a 99%-accurate test is usually wrong when it says yes | spine | 60 | `math.probability` |
| `math.expectation` | Expectation and variance: the two numbers behind every estimate | spine | 81 | `math.probability` |
| `math.gaussian` | The Gaussian: one curve behind noise, initialisation and diffusion | spine | 62 | `math.expectation`, `math.eigen` |
| `math.uncertainty` | Standard error: how much to trust a number from 200 examples | spine | 80 | `math.gaussian` |
| `math.mle` | Maximum likelihood: where MSE and cross-entropy come from | spine | 77 | `math.gaussian`, `math.derivatives` |
| `math.entropy` | Entropy: the average surprise, measured in bits | spine | 62 | `math.mle`, `math.expectation` |
| `math.kl` | KL divergence: the extra bits you pay for the wrong model | spine | 77 | `math.entropy` |
| `math.constrained` | Lagrange multipliers: optimise under a budget | elite | 72 | `math.gradients`, `math.kl` |

### `code` (Phase 1)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `code.python` | The Python you need for ML, and nothing more | spine | 92 | `start.map` |
| `code.numpy` | NumPy: stop writing loops over numbers | spine | 82 | `code.python`, `math.vectors` |
| `code.axes` | Axes, reductions and views: the shape bugs you will hit weekly | spine | 78 | `code.numpy` |
| `code.broadcasting` | Broadcasting: free outer products, and silent (N, N) bugs | spine | 81 | `code.axes` |
| `code.einsum` | `einsum`: one notation for every contraction | spine | 60 | `code.broadcasting`, `math.matrices` |
| `code.floating-point` | Floating point: why softmax subtracts the max | spine | 75 | `code.numpy` |
| `code.pytorch` | PyTorch: NumPy with a GPU and a gradient tape | spine | 105 | `code.broadcasting`, `math.chain-rule` |
| `code.training-loop` | A training loop you can trust: data, eval mode, seeds, checkpoints | spine | 129 | `code.pytorch`, `code.python` |
| `code.testing-numerics` | Testing numerical code: tolerances, gradient checks, properties | elite | 92 | `code.training-loop`, `math.derivatives` |
| `code.profiling` | Where the time goes: timing and profiling numerical code | elective | 57 | `code.training-loop` |
| `code.dataframes` | DataFrames: joins that do not multiply rows, features that do not see the future | elective | 77 | `code.pytorch` |

### `ml` (Phase 2)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `ml.linear-regression` | The least-squares line is a projection | spine | 85 | `math.mle`, `math.matrix-calculus`, `math.svd`, `code.numpy` |
| `ml.gradient-descent` | Step size is a stability limit, not a taste | spine | 100 | `ml.linear-regression`, `math.gradients`, `math.eigen`, `math.expectation` |
| `ml.logistic-regression` | A linear score squashed into a probability | spine | 100 | `ml.gradient-descent`, `math.mle`, `math.derivatives` |
| `ml.multiclass` | Softmax regression: K classes, one gradient | spine | 93 | `ml.logistic-regression`, `math.matrix-calculus` |
| `ml.features` | Scaling, encoding, and the basis-expansion trick | spine | 80 | `ml.gradient-descent` |
| `ml.generalization` | The only score that counts is on data you never touched | spine | 97 | `ml.features`, `math.uncertainty` |
| `ml.regularization` | Pay a little bias for a large cut in variance | spine | 97 | `ml.generalization`, `math.bayes` |
| `ml.validation` | Leakage: how a model scores 0.99 offline and fails in production | spine | 113 | `ml.generalization`, `ml.features` |
| `ml.evaluation` | Pick the metric before the model: accuracy lies on imbalanced data | spine | 102 | `ml.validation`, `math.bayes`, `math.uncertainty` |
| `ml.calibration` | When the model says 0.8, it should be right 80% of the time | elite | 77 | `ml.evaluation`, `ml.multiclass` |
| `ml.trees` | Decision trees and random forests: still the default for tables | spine | 127 | `ml.generalization` |
| `ml.boosting` | Gradient boosting: fit the residuals, repeat | spine | 110 | `ml.trees`, `ml.gradient-descent` |
| `ml.pca` | PCA: the directions where your data actually varies | spine | 80 | `math.svd`, `math.expectation`, `ml.features` |
| `ml.nearest-neighbors` | Why distance stops meaning anything in 1,000 dimensions | elite | 75 | `ml.generalization`, `code.broadcasting` |
| `ml.kmeans` | k-means and EM: clustering as alternating guesses | elective | 79 | `math.gaussian`, `code.broadcasting` |
| `ml.svm` | Support vector machines and the kernel trick, for interviews and intuition | elective | 77 | `ml.logistic-regression`, `ml.regularization` |

### `dl` (Phase 3)
| Lesson | Title | Path | Min | Requires |
|---|---|---|---|---|
| `dl.mlp` | Hidden layers: why stacking linear maps needs a bend | spine | 80 | `ml.multiclass`, `code.pytorch` |
| `dl.backprop` | Build autograd: reverse-mode differentiation in about 100 lines | spine | 165 | `dl.mlp`, `math.chain-rule` |
| `dl.tensor-backprop` | Backprop through a batch by hand | spine | 162 | `dl.backprop`, `math.matrix-calculus` |
| `dl.init` | Initialisation: keep the signal at variance one | spine | 95 | `dl.tensor-backprop`, `math.expectation` |
| `dl.optimizers` | Momentum, Adam, AdamW: what plain SGD gets wrong | spine | 118 | `dl.init`, `ml.gradient-descent`, `ml.regularization` |
| `dl.schedules` | Learning-rate schedules: warm up, then decay | spine | 72 | `dl.optimizers` |
| `dl.normalization` | Normalisation layers keep every layer's inputs on the same scale | spine | 114 | `dl.init` |
| `dl.residuals` | Residual connections: why a 56-layer network lost to a 20-layer one | spine | 93 | `dl.normalization` |
| `dl.training-diagnostics` | Read the loss curve: a field guide to broken runs | spine | 162 | `dl.residuals`, `dl.schedules`, `code.training-loop` |
| `dl.recipe` | The training recipe: baseline, overfit, regularise, tune | spine | 120 | `dl.training-diagnostics`, `ml.validation` |
| `dl.cnn` | Convolutions: one small filter, shared everywhere | spine | 163 | `dl.residuals`, `code.einsum` |
| `dl.regularization` | Dropout, augmentation, label smoothing: regularising a network | spine | 127 | `dl.cnn`, `dl.recipe`, `ml.regularization` |
| `dl.transfer` | Transfer learning: start from someone else's features | spine | 92 | `dl.regularization` |
| `dl.language-model` | A language model from counts to a neural network | spine | 163 | `dl.recipe`, `math.entropy`, `math.probability` |
| `dl.rnn` | Recurrence: one state, carried forward, and why its gradients vanish | elite | 125 | `dl.language-model`, `math.eigen` |
| `dl.cnn-architectures` | Landmark CNNs and the one problem each solved | elective | 30 | `dl.cnn`, `dl.residuals` |

## The spine path, in recommended order

`math` and `code` are interleaved, because math builds from `math.eigen` on are NumPy functions and
`code.pytorch` needs `math.chain-rule`. This order respects every prerequisite (checked by script).
Elite lessons, marked ◆, slot in where shown; electives, marked ◇, can be taken any time after their
prerequisites.

1. **Phase 0** — `start.method`, `start.map`. Placement test (designed elsewhere) may skip lessons
   from here on.
2. **Phase 1, linear algebra with NumPy** — `code.python`, `math.vectors`, `math.matrices`,
   `code.numpy`, `code.axes`, `math.eigen`, `code.broadcasting`, `math.svd`.
3. **Phase 1, calculus with PyTorch** — `math.derivatives`, `math.chain-rule`, `code.einsum`,
   `code.floating-point`, `math.gradients`, `code.pytorch`, `math.matrix-calculus`, ◆`math.hessian`,
   `code.training-loop`, ◆`code.testing-numerics`, ◇`code.profiling`, ◇`code.dataframes` (best
   taken before `ml.validation`).
4. **Phase 1, probability and information** — `math.probability`, `math.bayes`,
   `math.expectation`, `math.gaussian`, `math.uncertainty`, `math.mle`, `math.entropy`, `math.kl`,
   ◆`math.constrained`. Then the `math` and `code` boss exams and the Phase 1 capstone (`tinynum`).
5. **Phase 2** — `ml.linear-regression`, `ml.gradient-descent`, `ml.logistic-regression`,
   `ml.multiclass`, `ml.features`, `ml.generalization`, `ml.regularization`, `ml.validation`,
   `ml.evaluation`, ◆`ml.calibration`, `ml.trees`, `ml.boosting`, `ml.pca`,
   ◆`ml.nearest-neighbors`, ◇`ml.kmeans`, ◇`ml.svm`. Then the `ml` boss exam and the Phase 2
   capstone.
6. **Phase 3** — `dl.mlp`, `dl.backprop`, `dl.tensor-backprop`, `dl.init`, `dl.optimizers`,
   `dl.schedules`, `dl.normalization`, `dl.residuals`, `dl.training-diagnostics`, `dl.recipe`,
   `dl.cnn`, `dl.regularization`, `dl.transfer`, `dl.language-model`, ◆`dl.rnn`,
   ◇`dl.cnn-architectures`. Then the `dl` boss exam and the Phase 3 capstone.

The graph: every lesson in these four files is reachable from `start.method`; no spine lesson
depends on an elite or elective lesson; there are no cycles. Exit from Phase 3 into Phase 4 runs
through `dl.language-model` (→ `tf.tokenization`, `tf.attention`), `dl.residuals` and
`dl.normalization` (→ `tf.transformer-block`), and `dl.optimizers` and `dl.schedules`
(→ `llm.pretraining`).

## Labs

### New lab ids (not in the seed list)
| Id | Used by | Why it is needed |
|---|---|---|
| `forgetting-curve` | `start.method` | Shows recall decaying and resetting under spaced reviews, so the learner sees why the review queue exists before trusting it. |
| `svd-compress` | `math.svd` | Rank-$k$ image reconstruction makes "singular values are energy" visible; no seed lab covers SVD. |
| `sampling-distribution` | `math.expectation`, `math.gaussian` | Draws repeated samples and builds the distribution of the mean, the picture behind standard errors and the central limit theorem. |
| `broadcast-visualizer` | `code.broadcasting` | Animates shape alignment and stretching; broadcasting bugs are the most common silent error in ML code. |
| `float-precision` | `code.floating-point` | Shows the representable numbers near a value in fp32/fp16/bf16, overflow and absorption; needed for stable softmax and mixed precision. |
| `threshold-explorer` | `ml.evaluation` | Moves a threshold along score distributions and updates the confusion matrix, precision–recall and ROC together. |
| `boosting-stepper` | `ml.trees`, `ml.boosting` | Grows a tree split by split, then adds trees fit to residuals; neither is covered by `decision-boundary`. |
| `pca-3d` | `ml.pca` | A rotatable 3-D point cloud with its principal axes and the 2-D projection; the seed `linear-transform` is 2-D only. |
| `signal-propagation` | `dl.init`, `dl.normalization`, `dl.residuals` | Per-layer activation and gradient histograms through depth under different inits, normalisation and shortcuts: the core evidence of Phase 3. |
| `training-doctor` | `dl.training-diagnostics`, `dl.schedules` (recorded runs) | Hidden sabotages (learning rate, init, shuffling, label noise) to diagnose from curves and layer statistics; the exit competence "diagnose a broken run" rests on it. |

### Modes requested of seed labs
- `linear-transform`: eigen mode (`math.eigen`).
- `gradient-descent-3d`: quadratic mode (`math.hessian`), optimizer-race mode (`dl.optimizers`).
- `regression-fit`: likelihood (`math.mle`), projection (`ml.linear-regression`), basis
  (`ml.features`), resample (`ml.generalization`), penalty (`ml.regularization`).
- `entropy-kl`: fitting mode, forward vs reverse KL (`math.kl`).
- `decision-boundary`: multiclass (`ml.multiclass`), MLP mode with dropout and weight-decay toggles
  (`dl.mlp`, `dl.regularization`).
- `backprop-stepper`: tensor mode (`dl.tensor-backprop`), sequence mode for unrolled recurrences
  (`dl.rnn`).
- Also used as seeded: `bayes-update`, `eval-significance`, `conv-kernel`.

Every lab reference in the track files states the learner's prediction before the lab is touched.

## Conventions used in these files
- Builds are Python scripts checked by hidden pytest cases and Hypothesis properties; each Build line
  ends with its time, "(~N min)".
- Practice item types are limited to those in the brief; at least half of each lesson's items are
  non-recognition (checked by script).
- Sources list only works whose existence and venue are certain; some lessons cite fewer sources
  rather than guess.
- The voice lint should skip Sources: the title of He et al. (2015), cited in `dl.init`, contains a
  banned word.
