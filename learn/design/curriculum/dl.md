# Neural networks (`dl`)
Phase: 3 · Lessons: 16 · Core hours: 31.4 · Spine hours: 28.8

## Why this track exists
Everything in Phases 4–8 is a neural network trained by backpropagation, and most of the job is
making training work: initialising so signals survive depth, choosing an optimizer and schedule,
normalising, adding residual paths, and diagnosing a run that diverges, stalls or overfits. An
engineer who has built autograd by hand and broken training on purpose can read a loss curve the way
a doctor reads an X-ray. Without that, transformers and LLM training are recipes followed on faith.

## What it leaves out, and why
- **RNNs and LSTMs in depth.** One elite lesson (`dl.rnn`) covers recurrence, backprop through time,
  vanishing gradients, gating, and how linear recurrences and state-space models revisit the idea.
  Attention replaced RNNs for most sequence work; `tf.attention` starts from the bottleneck they had.
- **The CNN architecture zoo** (Inception, DenseNet, EfficientNet variants). One elective lesson
  covers what each landmark fixed; `mm.vit` covers vision transformers.
- **GANs and autoencoders.** Generative models are in `gen` (`gen.vae`, `gen.diffusion`).
- **Embeddings and word vectors** beyond the lookup-table idea. `tf.embeddings` owns them.
- **Mixed precision internals, distributed training, `torch.compile`.** `sys.gpu`, `sys.distributed`.
- **Deep learning theory** (NTK, mean-field limits, generalisation bounds) and **μP-style
  hyperparameter transfer**. Mentioned where they explain a practice; left to `research` and
  `llm.scaling-laws`.
- **Graph neural networks, detection and segmentation.** Valuable in some roles, outside the path to
  the target jobs.

## Entry and exit
- Requires: `ml.multiclass`, `ml.gradient-descent`, `ml.regularization`, `ml.validation`,
  `math.chain-rule`, `math.matrix-calculus`, `math.expectation`, `math.entropy`, `math.eigen`,
  `code.pytorch`, `code.training-loop`, `code.einsum` (per lesson below).
- Exit competences (Deep learning row of `01-outcomes.md` §1):
  - Implement reverse-mode autodiff (scalar and tensor) and train an MLP with it (`dl.backprop`,
    `dl.tensor-backprop`).
  - Diagnose a broken run from its loss curve and layer statistics: learning rate too high or too
    low, dead units, bad initialisation, data bugs (`dl.training-diagnostics`, `dl.init`).
  - Explain, with numbers, why residual connections and normalisation make depth trainable
    (`dl.residuals`, `dl.normalization`).
  - Supporting Phase 4: a character-level language model from bigram to MLP (`dl.language-model`),
    the bridge to `tf.tokenization` and `tf.attention`.

## Lessons

### `dl.mlp` — Hidden layers: why stacking linear maps needs a bend
- Path: spine
- Promise: You can show why depth without nonlinearity adds nothing, compute an MLP's forward pass by
  hand, count its parameters, and build a network that solves XOR.
- Minutes: read 20 · practice 15
- Prerequisites: `ml.multiclass`, `code.pytorch`
- Objectives:
  - O1: Show that a stack of linear layers equals one linear layer.
  - O2: Compute an MLP's forward pass by hand for given weights.
  - O3: Count parameters and activation memory for an MLP.
  - O4: Construct weights for a two-hidden-unit ReLU network that computes XOR.
  - O5: State what universal approximation guarantees and what it does not.
- Hook: XOR on four points: (0,0)→0, (1,1)→0, (0,1)→1, (1,0)→1. No line separates them, so logistic
  regression gets at most 3 of 4 right. Two ReLU units fix it exactly:
  $h_1 = \text{ReLU}(x_1 + x_2)$, $h_2 = \text{ReLU}(x_1 + x_2 - 1)$, $y = h_1 - 2h_2$.
- Socratic sequence:
  1. Q: Draw the four XOR points. Can one straight line put both 1s on one side and both 0s on the
     other? → No; the best line gets 3 of 4. Wrong: "yes, a diagonal" → Follow-up: draw it. Which side
     is (1, 1) on, and which side is (0, 0)?
  2. Q: Stack two linear layers: $W_2(W_1x)$. Can this solve XOR? → No: $W_2W_1$ is one matrix, so the
     stack is still linear. Wrong: "yes, two layers are more powerful" → Follow-up: multiply out
     $W_2(W_1x)$. What single matrix does the same thing?
  3. Q: Insert $\text{ReLU}$ between the layers. With $h_1 = \text{ReLU}(x_1 + x_2)$ and
     $h_2 = \text{ReLU}(x_1 + x_2 - 1)$, compute $(h_1, h_2)$ for all four points. → (0,0), (1,0),
     (1,0), (2,1). Wrong: "(2, 2) for (1, 1)" → Follow-up: what is $1 + 1 - 1$, and what does ReLU do
     to it?
  4. Q: Find $a, b$ with $y = ah_1 + bh_2$ giving XOR. → $a = 1$, $b = -2$. Wrong: "impossible, the
     output layer is linear" → Follow-up: in the $(h_1, h_2)$ coordinates from step 3, are the 0s and
     1s now separable by a line?
  5. Q: A theorem says one hidden layer with enough units can approximate any continuous function.
     Does that mean one wide layer is all you need in practice? → No: it says nothing about how many
     units, or whether gradient descent finds the weights. Wrong: "yes, depth is unnecessary" →
     Follow-up: how many units might "enough" be, and does the theorem tell you?
- Outline:
  - $W_2(W_1x) = (W_2W_1)x$: depth without a nonlinearity adds nothing.
  - A nonlinearity between layers lets the network bend space; hidden units are learned features,
    replacing the hand-built ones of `ml.features`.
  - Forward pass: $h = \phi(W_1x + b_1)$, logits $= W_2h + b_2$.
  - Activations: ReLU (cheap; units can die), GELU and SiLU (smooth; transformer defaults), sigmoid and
    tanh (saturate; avoid in hidden layers).
  - Universal approximation (Cybenko 1989; Hornik et al. 1989): existence only.
  - Depth can be exponentially more efficient than width for some functions (Telgarsky 2016).
  - Parameters $\sum(n_{\text{in}}n_{\text{out}} + n_{\text{out}})$; activation memory grows with batch
    × width × depth (`dl.backprop`).
- Lab: `decision-boundary` in MLP mode. Predict first: "How many hidden ReLU units does this
  spiral need before the training boundary follows both arms: 2, 8 or 64?" Then the learner adds units
  and trains; each hidden unit's half-plane is drawn under the boundary.
- Practice (hardest first):
  1. [derivation-to-number] (O2) $W_1 = \begin{pmatrix}1 & -1\\ 2 & 1\end{pmatrix}$, $b_1 = (0, -1)$,
     ReLU, $W_2 = (2, 1)$, $b_2 = 0.5$, input $x = (1, 2)$. Output? → $W_1x + b_1 = (-1, 3)$, ReLU
     $(0, 3)$, output $3.5$.
  2. [numeric] (O3) Parameters of an MLP 784 → 512 → 512 → 10 with biases. → 669,706.
  3. [choice] (O1) Ten linear layers, no activations, trained on XOR. Best training accuracy? → 75%.
     Distractors: 100% — depth without nonlinearity is still linear. 50% — a line can get 3 of 4.
     Depends on width — width does not change linearity.
  4. [derivation-to-number] (O4) Hidden units $h_1 = \text{ReLU}(x_1 - x_2)$ and
     $h_2 = \text{ReLU}(x_2 - x_1)$. Find $a$ and $b$ so that $y = ah_1 + bh_2$ computes XOR on the
     four points. → $a = b = 1$: (0, 0) and (1, 1) give $h = (0, 0)$ and $y = 0$; (1, 0) gives
     $h = (1, 0)$ and (0, 1) gives $h = (0, 1)$, so $y = 1$ for both.
  5. [free recall] (O5) What does the universal approximation theorem not promise?
- Review cards:
  - Why do MLPs need nonlinearities? → Without them the stack collapses to one linear map.
  - Parameters of a linear layer? → $n_{\text{in}}n_{\text{out}} + n_{\text{out}}$.
  - Default activation in transformers? → GELU or SiLU.
  - What would happen if every hidden ReLU unit received negative input for all training data? → It
    outputs 0, gets zero gradient, and never recovers: a dead unit.
- Build: an MLP in PyTorch for a 3-class 2-D spiral, plus a NumPy forward pass that must match it.
  Auto-checked: hidden test accuracy ≥ 95%; the NumPy forward matches PyTorch to $10^{-6}$; reported
  parameter count matches the model. (~45 min)
- Sources:
  - Minsky, M., & Papert, S. (1969). *Perceptrons*. MIT Press.
  - Cybenko, G. (1989). Approximation by superpositions of a sigmoidal function. *Mathematics of
    Control, Signals and Systems*, 2.
  - Hornik, K., Stinchcombe, M., & White, H. (1989). Multilayer feedforward networks are universal
    approximators. *Neural Networks*, 2(5).
  - Telgarsky, M. (2016). Benefits of depth in neural networks. *COLT 2016*.
  - Hendrycks, D., & Gimpel, K. (2016). Gaussian error linear units (GELUs). arXiv:1606.08415.
  - Goodfellow, I., et al. (2016). *Deep Learning*. Ch. 6.

### `dl.backprop` — Build autograd: reverse-mode differentiation in about 100 lines
- Path: spine
- Promise: You can implement a scalar autograd engine with a topological backward pass, train a small
  MLP with it, and match PyTorch's gradients.
- Minutes: read 25 · practice 20
- Prerequisites: `dl.mlp`, `math.chain-rule`
- Objectives:
  - O1: Implement a `Value` class with `+`, `*`, `**`, `exp`, `tanh`, `relu` and their backward rules.
  - O2: Implement the backward pass: topological sort, seed gradient, reverse traversal with
    accumulation.
  - O3: Train an MLP with the engine and match PyTorch's gradients.
  - O4: Compute the memory needed to store activations for the backward pass.
- Hook: micrograd (Karpathy) implements reverse-mode autodiff for scalars in about 100 lines, plus a
  small neural-network library on top. PyTorch is the same idea, vectorised and fused. After this
  lesson, `loss.backward()` hides nothing from you.
- Socratic sequence:
  1. Q: $a = 2$, $b = -3$, $c = 10$, $e = ab$, $d = e + c$, $f = -2$, $L = df$. Compute $L$. Then:
     which gradient can you write down first without computing any other? → $\partial L/\partial L =
     1$, then $\partial L/\partial d = f = -2$ and $\partial L/\partial f = d = 4$. Wrong: "start with
     $\partial L/\partial a$" → Follow-up: to know how $a$ affects $L$, what must you know about how
     $e$ affects $L$?
  2. Q: What does each node need to store so the backward pass can run later? → Its value, its
     parents, its gradient, and a rule mapping its gradient to its parents' gradients. Wrong: "just its
     value" → Follow-up: the backward rule for $e = ab$ needs which numbers?
  3. Q: In what order must nodes be processed backwards? → Reverse topological order: a node only
     after every node that uses it has passed its gradient back. Wrong: "any order, each node has its
     own rule" → Follow-up: run $a$'s rule before $e$'s. What value of $\partial L/\partial e$ does
     $a$'s rule multiply by at that moment?
  4. Q: In `_backward` for multiplication, should you write `self.grad = ...` or `self.grad += ...`?
     → `+=`, because a node can feed several others. Wrong: "`=`, each gradient is computed once" →
     Follow-up: compute the gradient of $y = a\cdot a$ at $a = 3$ with `=`. Is it 6?
- Outline:
  - A `Value` holds `data`, `grad`, its parents and a `_backward` closure.
  - Each operation's `_backward` applies the local chain rule: `parent.grad += out.grad * local`.
  - `backward()`: build a topological order, set `self.grad = 1`, call `_backward` in reverse.
  - Accumulate with `+=`; zero gradients before each step.
  - Memory: every intermediate the backward pass needs is kept until it runs, so activation memory
    grows with depth and batch; activation checkpointing trades compute for it (`sys.distributed`).
  - From scalars to tensors: the same algorithm on arrays (`dl.tensor-backprop`).
- Lab: `backprop-stepper`. Predict first: "Which node's gradient is filled in second, and with what
  value?" Then the learner steps through the topological order on the step-1 expression; a toggle
  injects `=` instead of `+=` and the learner watches a reused node's gradient go wrong.
- Practice (hardest first):
  1. [derivation-to-number] (O1, O2) The step-1 graph. $\partial L/\partial a$ and $\partial L/\partial b$? →
     6 and −4.
  2. [find-the-bug] (O1)
     ```python
     def __mul__(self, other):
         out = Value(self.data * other.data, (self, other))
         def _backward():
             self.grad += out.grad * other.data     # line 1
             other.grad = out.grad * self.data      # line 2
         out._backward = _backward
         return out
     ```
     → Line 2: `=` must be `+=`. Distractor: line 1 — correct accumulation.
  3. [predict-output] (O1) With that bug, the gradient of `y = a * a` at `a = 3`. → 3.0 (line 1 adds 3,
     line 2 overwrites with 3), instead of 6.0.
  4. [ordering] (O2) Order the steps of `backward()`: call each node's `_backward` in reverse order; build
     the topological order; set `self.grad = 1.0`. → Build the order; set the seed; call in reverse.
  5. [numeric] (O4) A 4-layer MLP of width 4,096, batch 64, keeps pre- and post-activation tensors in fp32
     for backward. Memory in MiB? → $2\cdot4\cdot64\cdot4096\cdot4$ bytes $= 8$ MiB.
  6. [find-the-bug] (O3) Your engine's gradients match PyTorch's on the first step, but your MLP's loss
     starts to blow up after a few steps while the PyTorch version trains.
     ```python
     for step in range(100):
         loss = mse(model(xs), ys)          # line 1
         loss.backward()                    # line 2
         for p in model.parameters():
             p.data -= 0.05 * p.grad        # line 3
     ```
     → Line 2: nothing resets `p.grad`, so each step's gradient is added to every earlier one. Set
     `p.grad = 0.0` for every parameter before `backward()`; the first step matched because the
     gradients started at zero. Distractors: line 1 — the forward pass is fine. Line 3 — updating
     `.data` is correct; updating the `Value` itself would add the update to the graph.
  7. [free recall] (O2) Why must the backward pass visit nodes in reverse topological order?
- Review cards:
  - What does a node store for autograd? → Value, gradient, parents, local backward rule.
  - Why `+=` in backward rules? → A node used by several others receives the sum of their gradients.
  - Seed of the backward pass? → $\partial L/\partial L = 1$.
  - What would happen to memory if you doubled the batch size? → Stored activations double.
- Build: a micrograd-style engine and an MLP on the two-moons dataset. Auto-checked: gradients of 50
  random expressions match PyTorch to $10^{-6}$; the trained MLP reaches ≥ 95% on held-out moons.
  (~120 min)
- Sources:
  - Rumelhart, D. E., Hinton, G. E., & Williams, R. J. (1986). Learning representations by
    back-propagating errors. *Nature*, 323.
  - Griewank, A., & Walther, A. (2008). *Evaluating Derivatives*, 2nd ed. SIAM.
  - Baydin, A. G., et al. (2018). Automatic differentiation in machine learning: a survey. *JMLR*.
    arXiv:1502.05767.
  - Karpathy, A. (2020). micrograd. GitHub repository; and *Neural Networks: Zero to Hero*, lecture 1
    (2022).

### `dl.tensor-backprop` — Backprop through a batch by hand
- Path: spine
- Promise: You can derive and implement the backward pass of an MLP over a batch, verify every
  gradient numerically, and match PyTorch.
- Minutes: read 22 · practice 20
- Prerequisites: `dl.backprop`, `math.matrix-calculus`
- Objectives:
  - O1: Derive and implement backward for linear, ReLU, softmax-cross-entropy and the batch mean.
  - O2: Verify each gradient against finite differences.
  - O3: Implement a two-layer MLP with a manual backward pass in NumPy that matches PyTorch.
  - O4: Locate the bug when gradients are off by a factor of the batch size or have the wrong shape.
- Hook: Your manual gradients match PyTorch at batch size 1 and are 32 times too large at batch 32:
  the loss is a mean over the batch and the backward pass forgot the $1/B$. The scalar engine never
  had this bug, because it had no batch.
- Socratic sequence:
  1. Q: For one example, the gradient of its loss $\ell_i$ with respect to its own logits is
     $p_i - y_i$. The batch loss is the mean, $L = \frac1B\sum_i\ell_i$. What is
     $\partial L/\partial\text{logits}_i$? → $(p_i - y_i)/B$: every row carries the $1/B$, so the
     upstream gradient is $(P - Y)/B$. Wrong: "$p_i - y_i$, the mean doesn't affect gradients" →
     Follow-up: $L = \frac1B\sum_i\ell_i$. What is $\partial L/\partial\ell_3$?
  2. Q: $W_2$ is shared by all $B$ examples. Each example contributes a gradient for it. How do you
     combine them? → Sum them (the $1/B$ is already in the upstream gradient). Wrong: "average them
     again" → Follow-up: then where would the $1/B$ end up being applied, once or twice?
  3. Q: ReLU's backward: which upstream gradients pass through? → Those where the pre-activation was
     positive; the rest become 0. Wrong: "where the upstream gradient is positive" → Follow-up: the
     ReLU's local derivative depends on its input or on the gradient arriving at it?
  4. Q: How do you know your hand-derived gradients are right without PyTorch? → Compare with
     central finite differences on a few entries (relative error ~$10^{-7}$ in float64). Wrong: "check
     that the loss goes down" → Follow-up: a gradient with the right sign and half the size also makes
     the loss go down. Would you notice?
- Outline:
  - Upstream gradient for mean softmax-cross-entropy: $(P - Y)/B$.
  - Parameter gradients sum over the batch (they are shared); activation gradients keep the batch
    axis.
  - Linear: $\partial L/\partial W = h^\top G$, $\partial L/\partial h = GW^\top$, bias = column sums
    (with $h$ as (B, H) and $W$ as (H, K)).
  - ReLU: multiply by the mask of positive pre-activations.
  - Gradient-check protocol: float64, a few random entries per tensor, relative error.
  - LayerNorm's backward is the next level of difficulty; it is the build's stretch goal.
- Lab: `backprop-stepper` in tensor mode. Predict first: "What shape is the gradient arriving at
  the first linear layer's weights, and which axis was summed to get it?" Then the learner steps a
  batch of 4 through the network with shapes shown on every edge.
- Practice (hardest first):
  1. [derivation-to-number] (O1) $B = 2$, logits $\begin{pmatrix}2 & 0\\ 0 & 0\end{pmatrix}$, labels
     $(0, 1)$, mean cross-entropy. $\partial L/\partial\text{logits}[0, 0]$? → $(0.881 - 1)/2 = -0.0596$
     (tolerance 0.0005).
  2. [find-the-bug] (O3, O4) Forward: `logits = h @ W2`, loss = mean cross-entropy; `P`, `Y` are (B, K).
     ```python
     dlogits = (P - Y)              # line 1
     dW2 = h.T @ dlogits            # line 2   h: (B, H)
     dh = dlogits @ W2.T            # line 3
     dh[h <= 0] = 0                 # line 4
     ```
     → Line 1: missing `/ B`. Distractors: line 2 — (H, B)(B, K) = (H, K), correct. Line 3 — correct.
     Line 4 — masking on the post-ReLU `h` is equivalent to masking on the pre-activation, correct.
  3. [numeric] (O2) Gradient check on one weight in float64 with central differences, $h = 10^{-5}$:
     analytic 0.25000, numerical 0.25050. Relative error $|a - n|/\max(|a|, |n|)$? Does it pass the
     build's $10^{-6}$ threshold, and what does an error this size usually mean? → $2.0\times10^{-3}$
     (tolerance $10^{-4}$). It fails: central differences in float64 agree to about $10^{-9}$ or
     better on smooth code, so this is a real bug, or a ReLU input within $h$ of its kink. Check
     that float32 is not in use either: at this $h$ its rounding alone gives errors of $10^{-2}$ to
     $10^{-1}$ on a softmax cross-entropy loss.
  4. [cloze] (O1) For `logits = h @ W2 + b2`: `db2 = dlogits.____(axis=__)`. → `sum`, `0`.
  5. [choice] (O1) ReLU's backward mask comes from: → the sign of its input (pre-activation). Distractors:
     the sign of the upstream gradient — confuses local derivative with incoming signal. The sign of
     the weights — weights belong to the next layer. A random mask — that is dropout.
  6. [free recall] (O1, O4) Why do parameter gradients sum over the batch while activation gradients do not?
- Review cards:
  - Upstream gradient of mean softmax-CE? → $(P - Y)/B$.
  - Bias gradient? → Upstream gradient summed over the batch axis.
  - ReLU backward? → Upstream gradient times (input > 0).
  - What would happen if you forgot the $1/B$? → Gradients scale with batch size; the effective
    learning rate changes whenever $B$ does.
- Build: a two-layer NumPy MLP with a manual backward pass on MNIST. Auto-checked: test accuracy ≥ 97%;
  gradient check on every parameter tensor with relative error < $10^{-6}$ in float64. Stretch:
  LayerNorm backward, also gradient-checked. (~120 min)
- Sources:
  - Karpathy, A. (2022). *Neural Networks: Zero to Hero*, "Becoming a backprop ninja". Video.
  - Stanford CS231n course notes: "Backpropagation, intuitions". cs231n.github.io.
  - Goodfellow, I., et al. (2016). *Deep Learning*. §6.5.

### `dl.init` — Initialisation: keep the signal at variance one
- Path: spine
- Promise: You can derive Xavier and He initialisation from the variance of a sum, predict activation
  scale after many layers, and set final-layer weights and biases so training starts sensibly.
- Minutes: read 20 · practice 15
- Prerequisites: `dl.tensor-backprop`, `math.expectation`
- Objectives:
  - O1: Derive the Xavier/Glorot and He (Kaiming) weight variances.
  - O2: Predict the activation scale after $L$ layers for a given weight scale and activation.
  - O3: Compute the expected initial loss of a classifier and diagnose a bad initialisation from it.
  - O4: Initialise the output bias of an imbalanced binary classifier to the log-odds of the base rate.
- Hook: A 50-layer ReLU MLP of width 512 with weights from $\mathcal{N}(0, 1)$: each layer multiplies
  the activation scale by about $\sqrt{512/2} = 16$, so fp32 overflows after about 32 layers
  ($16^{32} = 2^{128}$). With standard deviation $\sqrt{2/512} = 0.0625$, activations stay near 1 at
  layer 50.
- Socratic sequence:
  1. Q: A unit computes $\sum_{i=1}^{512} w_ix_i$ with $x_i$ of variance 1 and $w_i \sim \mathcal{N}(0,
     1)$. Output standard deviation? → $\sqrt{512} \approx 22.6$. Wrong: "1" → Follow-up: from
     `math.expectation`, what is the variance of a sum of 512 independent terms of variance 1?
  2. Q: Feed that output through the next identical layer, 50 times. What happens? → The scale
     multiplies every layer: overflow, or saturated units. Wrong: "it averages out" → Follow-up:
     layer 2's inputs now have variance 512. What is its output variance?
  3. Q: Which weight variance keeps the output variance at 1 for a linear layer with $n$ inputs? →
     $1/n$. And after ReLU, which zeroes half the signal? → $2/n$ (He). Wrong: "$1/n$ still" →
     Follow-up: if $x$ has variance 1 and mean 0, what is $E[\text{ReLU}(x)^2]$?
  4. Q: A fresh 10-class classifier starts with loss 7.8. What does that tell you? → Logits are too
     large, so it is confidently wrong at step 0; expected is $\ln 10 = 2.30$. Wrong: "nothing, it
     hasn't trained yet" → Follow-up: from `math.mle`, what loss do uniform predictions give?
  5. Q: Only 1% of examples are positive. What should the output bias be at step 0? → $\ln(0.01/0.99)
     = -4.6$, so the first prediction is the base rate. Wrong: "0" → Follow-up: with bias 0, the
     model predicts 0.5 for everything. What loss does that cost on 99% negatives, and what will the
     first hundred steps spend their time doing?
- Outline:
  - $\operatorname{Var}(\sum_i w_ix_i) = n\operatorname{Var}(w)E[x^2]$ for independent zero-mean
    weights.
  - Linear or tanh near 0: forward wants $\operatorname{Var}(w) = 1/n_{\text{in}}$, backward
    $1/n_{\text{out}}$; Glorot's compromise is $2/(n_{\text{in}} + n_{\text{out}})$.
  - ReLU halves the second moment: $\operatorname{Var}(w) = 2/n_{\text{in}}$ (He et al. 2015).
  - Too small: activations and gradients vanish geometrically. Too large: they explode, or tanh and
    sigmoid saturate.
  - Initial-loss check $\approx \ln K$; initialise the last layer small or zero.
  - Bias init for imbalance: $b = \ln(p/(1-p))$.
  - Normalisation and residuals reduce sensitivity to init (`dl.normalization`, `dl.residuals`);
    GPT-2 scales residual-branch output weights by $1/\sqrt{N}$ for $N$ residual layers (Radford et
    al. 2019).
- Lab: `training-doctor` (`depth-init`), clinic mode. Predict first: a 20-layer ReLU network of
  width 64 starts with weights from $\mathcal N(0, 0.01^2)$. Will layer-20 activations be larger than,
  about equal to, or smaller than layer 1's? → Smaller by far more than a million: each layer scales
  the signal by $0.01\sqrt{64/2} \approx 0.057$, so about $10^{-24}$ by layer 20. The learner then
  switches the initialisation until every layer's standard deviation sits between 0.5 and 2 (He
  passes) and tries tanh and the σ field.
- Practice (hardest first):
  1. [numeric] (O2) Width 1,024, ReLU, weight std 0.03 instead of He. Ratio of activation standard deviation
     after 20 layers to the input's? → $(1024\cdot0.0009/2)^{10} = 4.3\times10^{-4}$ (tolerance 5%).
  2. [derivation-to-number] (O1) He standard deviation for a ReLU layer with 1,024 inputs. → 0.0442
     (tolerance 0.0005).
  3. [numeric] (O4) Binary classifier, positive rate 1%. Initial output bias? → −4.595 (tolerance 0.01).
  4. [numeric] (O3) Expected initial loss for 10 classes and near-uniform outputs. → 2.303.
  5. [choice] (O2) tanh network, width 500, weights $\mathcal{N}(0, 1)$. At initialisation: → most hidden
     units saturate near ±1 and gradients vanish. Distractors: activations explode to infinity — tanh
     is bounded. Activations collapse to 0 — weights are too large, not too small. Training is fine
     because tanh is zero-centred — centring does not prevent saturation.
  6. [free recall] (O1) Why does He initialisation use $2/n$ instead of $1/n$?
- Review cards:
  - He variance? → $2/n_{\text{in}}$.
  - Glorot variance? → $2/(n_{\text{in}} + n_{\text{out}})$.
  - Initial loss sanity check? → About $\ln K$.
  - What would happen to a 50-layer ReLU MLP initialised with variance $1/n$? → Activations shrink by
    $\sqrt{1/2}$ per layer, about $3\times10^{-8}$ by layer 50.
- Build: in PyTorch, measure per-layer activation std at initialisation for four schemes × two
  activations at depth 50, and write `init_weights(model)`. Auto-checked: reported stds within 10% of
  the grader's seeded runs; `init_weights` gives initial loss within 0.1 of $\ln K$ on three
  architectures. (~60 min)
- Sources:
  - Glorot, X., & Bengio, Y. (2010). Understanding the difficulty of training deep feedforward neural
    networks. *AISTATS 2010*.
  - He, K., Zhang, X., Ren, S., & Sun, J. (2015). Delving deep into rectifiers: Surpassing human-level
    performance on ImageNet classification. *ICCV 2015*. arXiv:1502.01852.
  - Saxe, A. M., McClelland, J. L., & Ganguli, S. (2014). Exact solutions to the nonlinear dynamics of
    learning in deep linear neural networks. *ICLR 2014*. arXiv:1312.6120.
  - Radford, A., et al. (2019). Language models are unsupervised multitask learners. OpenAI technical
    report.
  - Karpathy, A. (2019). A recipe for training neural networks. Blog post.

### `dl.optimizers` — Momentum, Adam, AdamW: what plain SGD gets wrong
- Path: spine
- Promise: You can implement SGD with momentum, Adam and AdamW, compute their updates by hand, size
  their memory, and pick one with sensible defaults.
- Minutes: read 25 · practice 18
- Prerequisites: `dl.init`, `ml.gradient-descent`, `ml.regularization`
- Objectives:
  - O1: Implement SGD with momentum and explain how it damps zigzag on ill-conditioned losses.
  - O2: Implement Adam with bias correction and compute its first update by hand.
  - O3: Explain why an L2 penalty in the loss differs from decoupled weight decay under Adam.
  - O4: Compute optimizer-state memory for a model.
  - O5: Choose an optimizer and starting hyperparameters for MLPs, CNNs and transformers.
- Hook: Training a 7B-parameter model with Adam stores two extra fp32 numbers per parameter: 56 GB of
  optimizer state before weights, gradients or activations. It is the default anyway, because plain
  SGD handles the very different gradient scales inside a transformer badly.
- Socratic sequence:
  1. Q: On $x^2 + 100y^2$, gradient descent zigzags across $y$ and crawls along $x$. Average the last
     few gradients. What happens to the $y$ components and to the $x$ components? → $y$ alternates
     sign and cancels; $x$ points the same way and adds up. That is momentum. Wrong: "both shrink" →
     Follow-up: average $+5, -5, +5, -5$, then average $1, 1, 1, 1$.
  2. Q: With momentum $v \leftarrow \beta v + g$ and a constant gradient $g$, what does $v$ approach?
     → $g/(1-\beta)$: ten times the gradient at $\beta = 0.9$. Wrong: "$g$" → Follow-up: iterate
     $v = 0.9v + 1$ from 0 a few times. Where is it heading?
  3. Q: One parameter's gradients are around 100, another's around 0.001. With one learning rate, what
     goes wrong? → Either the first diverges or the second barely moves. Fix: divide each by a running
     estimate of its own gradient size, $\sqrt{v}$. Wrong: "nothing, the gradient tells each how far
     to go" → Follow-up: with $\eta = 10^{-3}$, how far does each parameter move per step?
  4. Q: Adam's first step is $\eta\,\hat m/(\sqrt{\hat v} + \epsilon)$. If the first gradient is 0.002,
     how big is the step? If it is 200? → About $\eta$ both times. Wrong: "proportional to the
     gradient" → Follow-up: with bias correction, $\hat m = g$ and $\hat v = g^2$ at step 1. Compute
     $g/\sqrt{g^2}$.
  5. Q: You add $\lambda\|w\|^2$ to the loss under Adam. Its gradient $2\lambda w$ is then divided by
     $\sqrt{\hat v}$. Which weights get decayed less? → Those with large gradient history. AdamW
     applies decay directly to the weights instead. Wrong: "all equally" → Follow-up: two weights of
     the same size; one has $\sqrt{\hat v} = 10$, the other 0.01. Compare their effective decay.
- Outline:
  - SGD zigzags in ravines (`math.eigen`); momentum $v \leftarrow \beta v + g$,
    $w \leftarrow w - \eta v$ averages out oscillation and accelerates consistent directions.
  - Parameter groups differ in gradient scale by orders of magnitude; RMSProp divides by
    $\sqrt{\text{EMA}(g^2)}$.
  - Adam = momentum + RMSProp + bias correction; early steps are about $\eta$ per coordinate.
  - Common starting points: $\beta_1 = 0.9$, $\beta_2 = 0.999$ (0.95 is common for LLM pretraining),
    $\epsilon = 10^{-8}$.
  - L2 in the loss under Adam is rescaled per coordinate; AdamW decouples weight decay (Loshchilov &
    Hutter 2019).
  - Memory: Adam keeps 2 states per parameter (8 bytes in fp32); SGD with momentum keeps 1.
  - Newer optimizers: Lion, Shampoo and Muon have shown gains in some settings; as of late 2026 AdamW
    is still the most common default and the evidence on the others is still being sorted out.
- Lab: `gradient-descent-3d` in optimizer-race mode. Predict first: "On this narrow valley, which
  reaches the minimum first in 200 steps: SGD, SGD with momentum, or Adam?" Then the learner races the
  three on an ill-conditioned quadratic and on Rosenbrock.
- Practice (hardest first):
  1. [find-the-bug] (O2)
     ```python
     m = b1 * m + (1 - b1) * g                    # line 1
     v = b2 * v + (1 - b2) * g * g                # line 2
     m_hat = m / (1 - b1 ** t)                    # line 3
     v_hat = v / (1 - b2)                         # line 4
     w -= lr * m_hat / (np.sqrt(v_hat) + eps)     # line 5
     ```
     → Line 4: it must divide by `1 - b2 ** t`. At $t = 1$ the two agree, so the bug hides; at
     $t = 100$, `v_hat` is about 95× too large and steps about 9.8× too small. Distractors: line 3 —
     correct bias correction. Line 5 — correct update.
  2. [derivation-to-number] (O2) Adam, one coordinate, $g_1 = 0.002$, $\beta_1 = 0.9$, $\beta_2 = 0.999$,
     $\eta = 10^{-3}$, $\epsilon = 10^{-8}$. Size of the first step? → $\approx 1.0\times10^{-3}$
     (tolerance $10^{-6}$).
  3. [numeric] (O4) Memory for AdamW's two state tensors on a 1.3B-parameter model in fp32, in GB. → 10.4.
  4. [numeric] (O1) Momentum $\beta = 0.9$, constant gradient: steady-state step is how many times $\eta g$?
     → 10.
  5. [short design answer] (O5) Give an optimizer and starting hyperparameters, with one reason each,
     for (a) a ResNet-50 on ImageNet at batch 256, (b) a 125M-parameter transformer pretrained from
     scratch, (c) a small MLP on tabular data. → Rubric: (a) SGD with momentum 0.9, learning rate
     0.1 (scaled linearly with batch size), weight decay $10^{-4}$, a decaying schedule (Goyal et al.
     2017); AdamW is also accepted. (b) AdamW, $\beta_1 = 0.9$, $\beta_2 = 0.95$, learning rate about
     $6\times10^{-4}$, weight decay 0.1, warmup then decay, gradient clipping at 1.0 (the GPT-3 Small
     settings). (c) Adam or AdamW at $10^{-3}$ with default betas. Zero credit for one learning rate
     for all three or for plain SGD without momentum on the transformer.
  6. [choice] (O3) Adam with L2 in the loss vs AdamW: → with L2, decay is divided by $\sqrt{\hat v}$, so
     parameters with large gradients are decayed less; AdamW decays all at the same rate.
     Distractors: they are identical — true only for plain SGD. AdamW removes regularisation — it
     keeps it, decoupled. AdamW applies decay twice — it applies it once, outside the adaptive scaling.
  7. [free recall] (O3) What does AdamW change relative to Adam, and why does it matter?
- Review cards:
  - Adam's state per parameter? → First and second moment estimates (2 numbers).
  - Size of Adam's early steps? → About $\eta$ per coordinate, independent of gradient scale.
  - Why AdamW? → Weight decay should not be rescaled by the adaptive denominator.
  - What would happen if you dropped Adam's bias correction for $v$? → Early $\hat v$ would be far too
    small, so the first steps would be far too large.
- Build: SGD-momentum, Adam and AdamW as `torch.optim.Optimizer` subclasses. Auto-checked: parameter
  trajectories match `torch.optim` implementations to $10^{-6}$ over 100 steps on a fixed model,
  including weight decay. (~75 min)
- Sources:
  - Polyak, B. T. (1964). Some methods of speeding up the convergence of iteration methods. *USSR
    Computational Mathematics and Mathematical Physics*, 4(5).
  - Sutskever, I., Martens, J., Dahl, G., & Hinton, G. (2013). On the importance of initialization and
    momentum in deep learning. *ICML 2013*.
  - Kingma, D. P., & Ba, J. (2015). Adam: A method for stochastic optimization. *ICLR 2015*.
    arXiv:1412.6980.
  - Loshchilov, I., & Hutter, F. (2019). Decoupled weight decay regularization. *ICLR 2019*.
    arXiv:1711.05101.
  - Gupta, V., Koren, T., & Singer, Y. (2018). Shampoo: Preconditioned stochastic tensor optimization.
    *ICML 2018*. arXiv:1802.09568.
  - Chen, X., et al. (2023). Symbolic discovery of optimization algorithms. *NeurIPS 2023*.
    arXiv:2302.06675.
  - Goyal, P., et al. (2017). Accurate, large minibatch SGD: Training ImageNet in 1 hour.
    arXiv:1706.02677.
  - Brown, T., et al. (2020). Language models are few-shot learners. *NeurIPS 2020*.
    arXiv:2005.14165.
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Which optimizer is the common default (AdamW as of late 2026) and the evidence on Lion, Shampoo and Muon change; momentum, Adam's bias correction and decoupled weight decay do not.

### `dl.schedules` — Learning-rate schedules: warm up, then decay
- Path: spine
- Promise: You can implement warmup with cosine decay, pick a peak learning rate with a range test,
  and adjust it when the batch size changes.
- Minutes: read 15 · practice 12
- Prerequisites: `dl.optimizers`
- Objectives:
  - O1: Implement linear warmup plus cosine decay and compute the learning rate at any step.
  - O2: Explain why warmup prevents early instability with Adam.
  - O3: Run a learning-rate range test and choose a peak value from its curve.
  - O4: Adjust the learning rate for a new batch size and say where the scaling rules stop holding.
- Hook: Start a transformer at its peak learning rate on step 1 and a common outcome is a loss spike
  in the first hundred steps that the run never recovers from. A linear ramp over the first 1–2% of
  training usually prevents it.
- Socratic sequence:
  1. Q: SGD with a constant learning rate gets near the minimum and then keeps bouncing. Why, and what
     would shrink the bounce? → Minibatch noise times $\eta$ sets the bounce size; decaying $\eta$
     shrinks it. Wrong: "it needs more steps" → Follow-up: does running longer at the same $\eta$
     reduce the noise in each step?
  2. Q: At step 1, Adam's $\hat v$ comes from a single gradient. How reliable is it as an estimate of
     typical gradient size? → Very noisy; combined with large early gradients, full-size steps can
     throw the model somewhere bad. Wrong: "reliable, bias correction fixes it" → Follow-up: bias
     correction fixes the scale of the average. Does it make an average of one sample less noisy?
  3. Q: Warmup 1,000 steps to $3\times10^{-4}$, then cosine decay to $3\times10^{-5}$ over 100,000
     steps. Learning rate halfway through the decay? → $3\times10^{-5} + \tfrac12(2.7\times10^{-4})(1 +
     \cos\tfrac\pi2) = 1.65\times10^{-4}$. Wrong: "$1.5\times10^{-4}$, half the peak" → Follow-up:
     the decay ends at $3\times10^{-5}$, not 0. What is the midpoint between start and end?
  4. Q: You multiply the batch size by 8. Should the learning rate stay the same? → For SGD, roughly
     scale it up (linear rule) until the critical batch size; beyond that, larger batches buy little.
     Wrong: "same rate, same model" → Follow-up: with 8× the batch, each step's gradient is 8× less
     noisy and you take 8× fewer steps per epoch. What does the same $\eta$ do to progress per epoch?
- Outline:
  - Constant learning rate leaves you bouncing at the noise floor; decay narrows it.
  - Warmup: ramp from about 0 over hundreds to thousands of steps (Goyal et al. 2017 for large-batch
    SGD; Liu et al. 2020 analyse Adam's early variance).
  - Cosine decay to about 10% of peak is common for LLMs; warmup-stable-decay (WSD) schedules hold the
    peak and decay at the end, which lets training be extended (Hu et al. 2024).
  - Range test (Smith 2017): raise the learning rate exponentially over a short run; pick a value below
    where the loss turns up.
  - Batch-size scaling: linear for SGD up to a point; square-root is a heuristic for Adam; the
    critical batch size bounds both (McCandlish et al. 2018).
- Lab: Worked prediction. Predict first: "Same model, peak $10^{-3}$, with and without 1,000 warmup
  steps: which run spikes?" The reveal plays two recorded loss curves from `training-doctor`.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Linear warmup over 1,000 steps from 0 to $3\times10^{-4}$, then cosine to
     $3\times10^{-5}$ over 100,000 steps. Learning rate at step 500 and at step 51,000? →
     $1.5\times10^{-4}$ and $1.65\times10^{-4}$.
  2. [numeric] (O4) Linear scaling: learning rate 0.1 at batch 256. At batch 2,048? → 0.8.
  3. [choice] (O3) Range test: loss falls from $10^{-5}$ to $3\times10^{-3}$, is flat to $10^{-2}$, explodes
     at $3\times10^{-2}$. Peak learning rate? → About $3\times10^{-3}$. Distractors: $3\times10^{-2}$ —
     the explosion point. $10^{-5}$ — far too timid. $10^{-2}$ — at the edge; little margin for noise.
  4. [free recall] (O2) Why does Adam benefit from warmup?
- Review cards:
  - Warmup prevents what? → Large, poorly scaled early updates that can destabilise training.
  - Cosine schedule formula? → $\eta_{\min} + \tfrac12(\eta_{\max} - \eta_{\min})(1 + \cos(\pi t/T))$.
  - Linear scaling rule? → Scale $\eta$ with batch size, up to the critical batch size.
  - What would happen if you resumed training without restoring the scheduler? → The learning rate
    would restart from warmup.
- Build: a scheduler function and a range test on a small MLP. Auto-checked: schedule values match the
  reference at 20 steps; chosen peak within 3× of the grader's. (~45 min)
- Sources:
  - Loshchilov, I., & Hutter, F. (2017). SGDR: Stochastic gradient descent with warm restarts.
    *ICLR 2017*. arXiv:1608.03983.
  - Goyal, P., et al. (2017). Accurate, large minibatch SGD: Training ImageNet in 1 hour.
    arXiv:1706.02677.
  - Smith, L. N. (2017). Cyclical learning rates for training neural networks. *WACV 2017*.
    arXiv:1506.01186.
  - Liu, L., et al. (2020). On the variance of the adaptive learning rate and beyond. *ICLR 2020*.
    arXiv:1908.03265.
  - Hu, S., et al. (2024). MiniCPM: Unveiling the potential of small language models with scalable
    training strategies. arXiv:2404.06395.
  - McCandlish, S., et al. (2018). An empirical model of large-batch training. arXiv:1812.06162.

### `dl.normalization` — Normalisation layers keep every layer's inputs on the same scale
- Path: spine
- Promise: You can compute BatchNorm, LayerNorm and RMSNorm by hand, say which axes each uses, and
  choose one and its placement for a given architecture.
- Minutes: read 22 · practice 17
- Prerequisites: `dl.init`
- Objectives:
  - O1: Compute LayerNorm and RMSNorm outputs by hand and name the axes BatchNorm and LayerNorm use.
  - O2: Explain BatchNorm's train/eval difference and its failure at small batch sizes.
  - O3: Explain why transformers use LayerNorm or RMSNorm rather than BatchNorm.
  - O4: Compare pre-norm and post-norm placement and predict which trains more stably at depth.
- Hook: Ioffe & Szegedy (2015) reported that adding BatchNorm let an Inception network reach the same
  accuracy in 14 times fewer training steps. A decade later every large model normalises, and the
  argument about why it works is still not settled.
- Socratic sequence:
  1. Q: `dl.init` kept activations at variance 1 at step 0. After 1,000 updates, is that still
     guaranteed? → No: weights change, and each layer's input scale drifts. Wrong: "yes, the init
     fixed it" → Follow-up: does the init formula know what the weights will be after training?
  2. Q: Cheapest fix: at every layer, subtract the mean and divide by the standard deviation of its
     inputs. Over which numbers do you take the mean? Two choices for a (B, D) activation. → Over the
     batch for each feature (BatchNorm), or over features for each example (LayerNorm). Wrong: "over
     everything" → Follow-up: if you normalise over the whole (B, D) block, does one example's output
     depend on the others?
  3. Q: At inference you predict one example at a time. Which of the two needs special handling? →
     BatchNorm: a batch of 1 has no batch statistics, so it uses running averages from training. Wrong:
     "neither" → Follow-up: what are the mean and variance over the batch axis when B = 1?
  4. Q: Normalising forces mean 0 and variance 1. What if a layer works best with a different scale?
     → Add a learned scale γ and shift β after normalising. Wrong: "then normalisation is wrong for
     that layer" → Follow-up: with γ and β free, can the layer recover its original output?
  5. Q: Pre-norm $x + F(\text{LN}(x))$ vs post-norm $\text{LN}(x + F(x))$. In which does the input $x$
     reach the output untouched? → Pre-norm: the residual path bypasses normalisation, so gradients
     reach early layers directly. Wrong: "both" → Follow-up: in post-norm, what operation sits on the
     path from $x$ to the output at every layer?
- Outline:
  - Normalise $(x - \mu)/\sqrt{\sigma^2 + \epsilon}$, then apply learnable γ and β.
  - BatchNorm: statistics over the batch (and spatial positions) per channel; running averages at
    eval; fails at tiny batches, couples examples, awkward for sequences.
  - LayerNorm: statistics over features per example; identical in train and eval.
  - RMSNorm: skips the mean, divides by the root mean square; cheaper and as good in LLMs (Zhang &
    Sennrich 2019).
  - Why it helps: stable activation scales and a smoother loss surface (Santurkar et al. 2018 argue
    smoothness rather than "internal covariate shift"); the full explanation is still debated.
  - Pre-norm trains deep transformers more stably than post-norm (Xiong et al. 2020).
  - GroupNorm for vision with small batches (Wu & He 2018).
- Lab: `training-doctor`, clinic mode. Predict first: "The 20-layer network from `dl.init` with its
  bad init, $\mathcal N(0, 0.01^2)$: with pre-norm LayerNorm on, will layer-20 activations still
  collapse?" → No: the activation strip stays level, because each layer's input is rescaled to unit
  variance, so the 0.057 factor no longer compounds. The learner then trains both versions for 200
  steps and compares the loss curves.
- Practice (hardest first):
  1. [derivation-to-number] (O1) $x = (1, 2, 3, 6)$, γ = 1, β = 0, ε = 0. First entry of LayerNorm$(x)$ and
     last entry of RMSNorm$(x)$? → −1.069 and 1.697 (tolerances 0.002).
  2. [choice] (O2) Trained with batch 256, a BatchNorm model gives garbage on single examples. Likely cause?
     → It ran in train mode, so it normalised with the statistics of a batch of one; call
     `model.eval()`. Distractors: BatchNorm cannot run at batch size 1 — it can, with running
     statistics. The learning rate was too high — training was fine. LayerNorm would have the same
     problem — it does not use batch statistics.
  3. [numeric] (O2) BatchNorm in train mode, one feature, a batch of two examples with values 3 and 5
     (γ = 1, β = 0, ε = 0). What are the two outputs? Now the second value becomes 100: what is the
     first output? → −1 and 1; still −1. With two examples every output is ±1 whatever the inputs,
     so the layer erases the information it was meant to rescale: the small-batch failure.
  4. [multi-select] (O3) Which normalise each example independently of the others? LayerNorm, RMSNorm,
     BatchNorm, GroupNorm. → LayerNorm, RMSNorm, GroupNorm. Distractor BatchNorm — its statistics mix
     examples.
  5. [cloze] (O1) For activations (B, T, D) in a transformer, LayerNorm computes statistics over axis __;
     for (B, C, H, W) in a CNN, BatchNorm computes them over axes __. → D; B, H, W (per channel C).
  6. [free recall] (O4) Why do pre-norm transformers train more stably at depth than post-norm ones?
- Review cards:
  - BatchNorm vs LayerNorm axes? → Batch (per feature) vs features (per example).
  - RMSNorm? → $x/\text{RMS}(x)\cdot\gamma$, no mean subtraction.
  - Why γ and β? → So normalisation never removes a scale or offset the layer needs.
  - What would happen if you evaluated a BatchNorm model in train mode? → Predictions would depend on
    the other examples in the batch, and running statistics would be overwritten.
- Build: LayerNorm and RMSNorm forward and backward by hand in NumPy, gradient-checked; then a 30-layer
  MLP with and without LayerNorm. Auto-checked: gradient checks pass; the grader's rerun of the
  ablation shows lower final loss with LayerNorm at a fixed step budget. (~75 min)
- Sources:
  - Ioffe, S., & Szegedy, C. (2015). Batch normalization: Accelerating deep network training by
    reducing internal covariate shift. *ICML 2015*. arXiv:1502.03167.
  - Ba, J. L., Kiros, J. R., & Hinton, G. E. (2016). Layer normalization. arXiv:1607.06450.
  - Zhang, B., & Sennrich, R. (2019). Root mean square layer normalization. *NeurIPS 2019*.
    arXiv:1910.07467.
  - Santurkar, S., Tsipras, D., Ilyas, A., & Madry, A. (2018). How does batch normalization help
    optimization? *NeurIPS 2018*. arXiv:1805.11604.
  - Xiong, R., et al. (2020). On layer normalization in the transformer architecture. *ICML 2020*.
    arXiv:2002.04745.
  - Wu, Y., & He, K. (2018). Group normalization. *ECCV 2018*. arXiv:1803.08494.

### `dl.residuals` — Residual connections: why a 56-layer network lost to a 20-layer one
- Path: spine
- Promise: You can explain the degradation problem, show how a residual connection gives gradients a
  direct path, and predict gradient flow at depth with and without it.
- Minutes: read 18 · practice 15
- Prerequisites: `dl.normalization`
- Objectives:
  - O1: State the degradation problem with He et al.'s evidence and distinguish it from overfitting.
  - O2: Compute the gradient through a residual block and identify the identity term.
  - O3: Predict gradient magnitude at early layers of a deep network with and without residuals.
  - O4: Count parameters of a residual MLP block and explain projection shortcuts and zero-initialised
    branches.
- Hook: He et al. (2016) trained plain networks on CIFAR-10: the 56-layer one had higher training error
  than the 20-layer one. Not overfitting: worse on the training set itself. With identity shortcuts
  they trained 110 layers, and 1,202.
- Socratic sequence:
  1. Q: A 56-layer network could copy a 20-layer network and set its extra 36 layers to the identity.
     So it should never do worse on training data. Why did it? → The optimiser could not find that
     solution: learning an exact identity with stacked nonlinear layers is hard. Wrong: "it overfit" →
     Follow-up: overfitting means low training error and high test error. Which error was higher here?
  2. Q: Make the identity the default: compute $y = x + F(x)$. What must $F$ learn for the block to do
     nothing? → $F = 0$, which small weights already approximate. Wrong: "the identity" → Follow-up:
     with $F(x) = 0$, what is $y$?
  3. Q: Backward through $y = x + F(x)$: $\partial y/\partial x = ?$ → $I + \partial F/\partial x$.
     Wrong: "$\partial F/\partial x$" → Follow-up: differentiate $x$ with respect to $x$.
  4. Q: Fifty plain layers, each with local derivative 0.8: the gradient reaching layer 1 is scaled by
     what? Fifty residual blocks whose branches have derivative 0.01 at init? → $0.8^{50} =
     1.4\times10^{-5}$ vs $1.01^{50} = 1.64$. Wrong: "the same, both are products of 50 factors" →
     Follow-up: what is each factor in the residual case?
- Outline:
  - Degradation: deeper plain networks reach higher training error; it is an optimisation failure.
  - Residual block $y = x + F(x)$: layers learn corrections; the identity is free.
  - $\partial y/\partial x = I + \partial F/\partial x$: the identity term carries gradient straight
    back; the network behaves like an ensemble of paths of many lengths (Veit et al. 2016).
  - Initialise each branch's last layer near zero (e.g. zero-init the last BatchNorm γ, as in Goyal et
    al. 2017) so every block starts as the identity.
  - Projection shortcuts (a linear map on $x$) when the shape changes.
  - The residual stream is the transformer's main highway (`tf.transformer-block`) and the object that
    interpretability reads (`safety.interp`).
  - Residuals plus normalisation are why 100-layer transformers train.
- Lab: `training-doctor`, clinic mode with the `bad-init` setup. Predict first: "Keep the bad init
  and turn residual connections on. Does the layer-1 gradient norm go up, down, or stay the same?" →
  Up, and the run trains: the identity path carries the gradient past every layer. The learner then
  trains 200 steps with and without shortcuts and reads the orders-of-magnitude gap between layers 1
  and 20 in the heat strip.
- Practice (hardest first):
  1. [derivation-to-number] (O3) Fifty layers with local derivative 0.8 each, vs fifty residual blocks whose
     branch derivative is 0.01. Gradient scale at the first layer, each case? → $1.43\times10^{-5}$ and
     1.64 (tolerance 1%).
  2. [choice] (O1) He et al.'s plain 56-layer network had higher training error than the 20-layer one.
     Cause? → Optimisation difficulty (degradation). Distractors: overfitting — training error would
     be lower, not higher. Vanishing gradients alone — they used BatchNorm and still saw it, so the
     paper argues against this as the whole story. Too little data — the comparison is on training
     error.
  3. [numeric] (O4) Parameters of a residual MLP block $x + W_2\,\text{ReLU}(W_1x + b_1) + b_2$ with
     $d = 512$ and hidden size 2,048. → 2,099,712.
  4. [cloze] (O2) For $y = x + F(x)$: $\partial y/\partial x =$ __. → $I + \partial F/\partial x$.
  5. [free recall] (O4) Why zero-initialise the last layer of each residual branch?
- Review cards:
  - Degradation problem? → Deeper plain nets train to higher training error: an optimisation failure.
  - Residual Jacobian? → $I + \partial F/\partial x$.
  - Projection shortcut? → A linear map on the skip path when shapes differ.
  - What would happen to a 100-layer plain network's early-layer gradients? → They would typically
    vanish or explode; with residuals they stay usable.
- Build: train MLPs at depth 4, 16 and 64 with and without residual connections on a fixed task and
  step budget. Auto-checked by the grader's seeded rerun: plain-64 trains worse than plain-4;
  residual-64 trains at least as well as residual-4. (~60 min)
- Sources:
  - He, K., Zhang, X., Ren, S., & Sun, J. (2016). Deep residual learning for image recognition.
    *CVPR 2016*. arXiv:1512.03385.
  - He, K., Zhang, X., Ren, S., & Sun, J. (2016). Identity mappings in deep residual networks.
    *ECCV 2016*. arXiv:1603.05027.
  - Srivastava, R. K., Greff, K., & Schmidhuber, J. (2015). Highway networks. arXiv:1505.00387.
  - Veit, A., Wilber, M., & Belongie, S. (2016). Residual networks behave like ensembles of relatively
    shallow networks. *NeurIPS 2016*.
  - Goyal, P., et al. (2017). Accurate, large minibatch SGD: Training ImageNet in 1 hour.
    arXiv:1706.02677.

### `dl.training-diagnostics` — Read the loss curve: a field guide to broken runs
- Path: spine
- Promise: You can name the likely cause of a broken run from its loss curve and layer statistics in
  under a minute, and choose the experiment that confirms it.
- Minutes: read 22 · practice 20
- Prerequisites: `dl.residuals`, `dl.schedules`, `code.training-loop`
- Objectives:
  - O1: Diagnose from a loss curve: learning rate too high, too low, bad initialisation, overfitting,
    data-pipeline bugs, and loss spikes.
  - O2: Compute and interpret per-layer gradient norms, the update-to-weight ratio, and the fraction of
    dead ReLUs.
  - O3: Check the initial loss against $\ln K$ and run the overfit-one-batch test.
  - O4: Choose the next experiment that separates two hypotheses.
- Hook: Four runs. One sits at 2.303 forever. One falls, then goes `nan` at step 800. One drives
  training loss toward zero while validation climbs. One drops in a sawtooth at every epoch boundary.
  Four causes, four fixes; this lesson teaches you to name them on sight.
- Socratic sequence:
  1. Q: A 10-class model's loss sits at exactly 2.303 for 3 epochs. What has it learned? → Nothing: it
     predicts uniform probabilities ($\ln 10$). Wrong: "it is learning slowly" → Follow-up: what loss
     does a model that ignores its input and outputs uniform probabilities get?
  2. Q: Gradient norms are about $10^{-9}$ in layers 1–8 and normal in the last layer. Where does the
     signal die, and what are the suspects? → Between the loss and layer 8: vanishing gradients from
     bad init, saturating activations or dead ReLUs. Wrong: "the learning rate is too low" →
     Follow-up: a low learning rate scales every layer's update equally. Would it make layer 9's
     gradient normal and layer 8's tiny?
  3. Q: Before changing anything, which single test tells you whether the model and loss can learn at
     all? → Overfit one small batch to near-zero loss. Wrong: "train for longer on all data" →
     Follow-up: if the model cannot memorise 32 examples, will more data help?
  4. Q: Loss falls normally, then over 50 steps the gradient norm climbs from 1 to $10^4$ and the loss
     becomes `nan`. Cause and first fix? → Instability from too large a learning rate; lower it, add
     warmup, clip gradients. Wrong: "a bad batch of data" → Follow-up: a bad batch gives one spike.
     Does a steady 50-step climb look like one batch?
  5. Q: Training loss drops in a sawtooth that resets at each epoch boundary. What is the data loader
     doing? → Not shuffling: the model sees the same order every epoch and the batches within an
     epoch differ systematically. Wrong: "the learning rate schedule restarts each epoch" →
     Follow-up: does the schedule in this run depend on the epoch, or on the step?
- Outline:
  - Before training: initial loss ≈ $\ln K$; overfit one batch. If that fails, the bug is in the model,
    loss or labels, not the data volume.
  - Learning rate too high: fast early drop then a high plateau, spikes or `nan`. Too low: a slow,
    nearly straight decline.
  - Dead ReLUs: fraction of never-active units rises; their layers stop learning.
  - Update-to-weight ratio $\|\Delta w\|/\|w\|$ around $10^{-3}$ per step is a common heuristic
    (CS231n notes); far below means too timid, far above means unstable.
  - Loss spikes in long runs: lower learning rate, gradient clipping, check the data at the spike.
  - Gap between training and validation: overfitting. Validation below training: dropout or
    augmentation active only in training, or leakage.
  - Plateaus that later drop sharply exist (grokking, Power et al. 2022); compare against a baseline
    before killing a run.
  - Log loss (train and validation), learning rate, gradient norm, per-layer statistics and throughput,
    every N steps.
- Lab: `training-doctor`. Predict first: for each of four hidden sabotages (high learning rate,
  bad init, unshuffled data, label noise), the learner predicts the loss-curve shape before pressing
  run; afterwards they diagnose a mystery run from its curves and statistics and the lab reveals the
  knob.
- Practice (hardest first):
  1. [short design answer] (O2, O4) CIFAR-10: training and validation loss stuck at 2.30 for 3 epochs; gradient
     norms near $10^{-9}$ in layers 1–8 and normal in the last layer. Diagnosis and next two
     experiments. → Rubric: vanishing gradients (bad init or saturating activations or dead units);
     check per-layer activation statistics; re-initialise with He; add normalisation or residuals;
     confirm with the overfit-one-batch test.
  2. [find-the-bug] (O3) An overfit-one-batch test that never overfits.
     ```python
     xb, yb = next(iter(loader))
     for step in range(500):
         opt.zero_grad()                          # line 1
         loss = F.cross_entropy(model(xb), yb)    # line 2
         loss.backward()                          # line 3
         xb, yb = next(iter(loader))              # line 4
         opt.step()                               # line 5
     ```
     → Line 4: it draws a new batch every step, so there is no single batch to memorise. Distractors:
     lines 1, 3, 5 — the step order is correct. Line 2 — the loss is computed on the current batch.
  3. [numeric] (O1) Labels randomly permuted relative to images on balanced 10-class data. Validation loss
     plateau? → $\ln 10 = 2.303$.
  4. [numeric] (O2) SGD with $\|w\| = 20$, $\eta = 0.01$, $\|g\| = 0.5$. Update-to-weight ratio? →
     $2.5\times10^{-4}$.
  5. [choice] (O1) Loss rising steadily with gradient norm, then `nan`. First fix? → Lower the learning rate
     (and add warmup or clipping). Distractors: add dropout — targets overfitting. Larger model — adds
     instability. More data — does not address the update size.
  6. [multi-select] (O1) Which point to a data-pipeline bug rather than an optimisation problem? Initial loss
     far below $\ln K$; a sawtooth aligned with epoch boundaries; `nan` after raising the learning
     rate; a slow, smooth decline. → First two. Distractors: `nan` after raising the learning rate —
     optimisation. Slow decline — learning rate or capacity.
- Review cards:
  - Initial loss check? → About $\ln K$ for $K$ balanced classes.
  - First test when nothing learns? → Overfit one small batch.
  - Healthy update-to-weight ratio, roughly? → About $10^{-3}$ per step.
  - What would happen to the loss curve if the data were never shuffled and sorted by class? → It
    would oscillate within each epoch as batches switch classes.
- Build: six sabotaged training scripts are provided. For each, name the bug and patch it.
  Auto-checked: each patched run reaches its target loss within the step budget; the six diagnosis
  labels match. (~120 min)
- Sources:
  - Karpathy, A. (2019). A recipe for training neural networks. Blog post.
  - Godbole, V., Dahl, G. E., Gilmer, J., Shallue, C. J., & Nado, Z. (2023). *Deep Learning Tuning
    Playbook*. GitHub: google-research/tuning_playbook.
  - Stanford CS231n course notes: "Neural networks part 3: Learning and evaluation".
  - Power, A., Burda, Y., Edwards, H., Babuschkin, I., & Misra, V. (2022). Grokking: Generalization
    beyond overfitting on small algorithmic datasets. arXiv:2201.02177.

### `dl.recipe` — The training recipe: baseline, overfit, regularise, tune
- Path: spine
- Promise: You can run a new training project in the right order, search hyperparameters efficiently,
  and report ablations that would convince a sceptic.
- Minutes: read 18 · practice 12
- Prerequisites: `dl.training-diagnostics`, `ml.validation`
- Objectives:
  - O1: Order and justify the steps of a training project: inspect data, baselines, overfit one batch,
    fit, regularise, tune.
  - O2: Design a hyperparameter search: random over log scales, learning rate first.
  - O3: Run an ablation that changes one thing at a time and report it with several seeds.
  - O4: Decide the next step from a described state (underfitting, overfitting, noisy comparison).
- Hook: With 9 trials, a 3×3 grid tests only 3 values of the hyperparameter that matters; random
  search tests 9. Bergstra & Bengio (2012) showed random search matching or beating grid search with a
  fraction of the trials when only a few hyperparameters matter.
- Socratic sequence:
  1. Q: Two hyperparameters, learning rate (matters a lot) and a second one (barely matters). Nine
     trials. A 3×3 grid tries how many distinct learning rates? Random search? → 3 vs 9. Wrong:
     "the same, nine trials either way" → Follow-up: list the learning-rate values the grid uses.
  2. Q: A new trick gives +0.3% accuracy on one seed. Seed-to-seed standard deviation is 0.4%. Is the
     trick better? → Unknown: the gain is inside the noise; run several seeds and compare means with
     standard errors. Wrong: "yes, it's higher" → Follow-up: run the baseline twice with different
     seeds. How far apart might they land?
  3. Q: Day one on a new problem. Do you start with the biggest model you can afford? → No: start with
     a dumb baseline and a small model you can overfit, then grow. Wrong: "yes, bigger is better" →
     Follow-up: if the big model fails, how many things could be wrong, and how long does each test
     take?
- Outline:
  - Look at the data first: label noise, duplicates, class balance, inputs as the model sees them.
  - Baselines: majority class, a linear model, a published number.
  - Overfit one batch; then fit the training set; then regularise toward validation.
  - Tune the learning rate first, on a log scale; then batch size, weight decay, schedule.
  - Random search over log-uniform ranges beats grids; budget early-stopped trials.
  - Seeds: report means and standard errors over 3–5 seeds for any claimed gain (Bouthillier et al.
    2021).
  - Ablations change one thing at a time; keep a results table.
- Lab: Worked prediction. Predict first: "Grid vs random search, 9 trials each, on a surface where
  only the learning rate matters: which finds the lower loss?" The reveal plots both sets of trials on
  the surface.
- Practice (hardest first):
  1. [short design answer] (O1, O2) 20,000 labelled images, 10 classes, 8 GPU-hours. Plan the first day. →
     Rubric: inspect samples and label distribution; majority and linear-probe baselines; a pretrained
     backbone (`dl.transfer`) as the first real model; overfit one batch; short learning-rate sweep
     on a log scale; full run with validation monitoring; keep compute for 3 seeds of the final
     configuration.
  2. [ordering] (O1) Order: tune weight decay and augmentation; overfit one batch; inspect data; fit the full
     training set; build a baseline. → Inspect data; baseline; overfit one batch; fit the training
     set; tune regularisation.
  3. [choice] (O3, O4) Seed std 0.4%; new trick +0.3% on one seed. Conclusion? → Not yet evidence; run 3–5
     seeds each and compare means with standard errors. Distractors: ship it — the gain is inside the
     noise. Reject it — absence of evidence is not evidence of absence. Run one more seed — two
     samples still cannot estimate the spread.
  4. [numeric] (O2) Distinct learning-rate values tried by a 3×3 grid and by 9 random trials. → 3 and 9.
- Review cards:
  - First hyperparameter to tune? → The learning rate, on a log scale.
  - Why random search over grids? → More distinct values of each important hyperparameter per trial.
  - Minimum evidence for a small gain? → Means over several seeds with standard errors.
  - What would happen if you tuned on validation for weeks and reported the validation score? → An
    optimistic number; the test set must decide.
- Build: a search script (log-uniform random search, seeds, results table) on a provided task.
  Auto-checked: target validation accuracy reached within the compute budget; the final configuration
  reported over at least 3 seeds with standard error. (~90 min)
- Sources:
  - Karpathy, A. (2019). A recipe for training neural networks. Blog post.
  - Bergstra, J., & Bengio, Y. (2012). Random search for hyper-parameter optimization. *JMLR*, 13.
  - Godbole, V., et al. (2023). *Deep Learning Tuning Playbook*. GitHub.
  - Bouthillier, X., et al. (2021). Accounting for variance in machine learning benchmarks.
    *MLSys 2021*.

### `dl.cnn` — Convolutions: one small filter, shared everywhere
- Path: spine
- Promise: You can compute a convolution by hand, size its output, count its parameters and
  multiply-adds, and explain why weight sharing beats a dense layer on images.
- Minutes: read 25 · practice 18
- Prerequisites: `dl.residuals`, `code.einsum`
- Objectives:
  - O1: Compute a 2-D convolution (cross-correlation, as frameworks define it) by hand.
  - O2: Compute output size from input size, kernel, stride and padding.
  - O3: Count a conv layer's parameters and multiply-adds and compare with a dense layer.
  - O4: Compute the receptive field of stacked convolutions.
  - O5: Explain translation equivariance, pooling and why stacked 3×3 kernels replaced large ones.
- Hook: A dense layer from a 32×32×3 image to a 32×32×64 feature map needs 201,326,592 weights. A
  3×3 convolution producing the same shape needs 1,728. Same input, same output shape, 116,508 times
  fewer parameters, and it generalises better.
- Socratic sequence:
  1. Q: A detector for vertical edges is useful in the top-left of an image. Is it useful in the
     bottom-right? → Yes: an edge is an edge anywhere. Wrong: "it depends on the image" → Follow-up:
     if you shift a cat 10 pixels right, should the edge detector's weights change?
  2. Q: So use one small set of weights and slide it over every position. A 3×3 filter on 3 input
     channels: how many weights per output channel? → 27. Wrong: "9" → Follow-up: the filter reads
     red, green and blue at each of 9 positions. How many numbers does it multiply?
  3. Q: Shift the input one pixel right. What happens to the output feature map? → It shifts one pixel
     right too (equivariance). Wrong: "it stays the same" → Follow-up: the filter fires where the edge
     is. Where is the edge now?
  4. Q: One 3×3 layer sees a 3×3 patch. Two stacked 3×3 layers (stride 1): how much of the input does
     one output pixel depend on? → 5×5. Wrong: "3×3" → Follow-up: each of the 3×3 inputs to layer 2
     came from its own 3×3 window. How far apart are the outermost input pixels?
  5. Q: Two 3×3 layers see 5×5, like one 5×5 layer. Which has fewer weights for $C$ channels in and
     out? → Two 3×3: $18C^2$ vs $25C^2$, plus an extra nonlinearity. Wrong: "the same" → Follow-up:
     count $3\cdot3\cdot C\cdot C$ twice and $5\cdot5\cdot C\cdot C$ once.
- Outline:
  - Locality and weight sharing: one filter applied at every position; translation equivariance.
  - Frameworks compute cross-correlation and call it convolution; the kernel is learned, so the flip
    does not matter.
  - Output size $\lfloor (n + 2p - k)/s \rfloor + 1$; padding keeps size, stride downsamples.
  - Parameters $k^2 C_\text{in} C_\text{out}$ (+ $C_\text{out}$ bias); multiply-adds
    $H_\text{out}W_\text{out}\,k^2 C_\text{in} C_\text{out}$.
  - Receptive field grows by $k - 1$ per stride-1 layer, faster with stride and pooling.
  - Pooling and strided convs trade resolution for channels; global average pooling before the
    classifier.
  - Convolution as a matrix multiply over unfolded patches (im2col); `einsum` expresses it.
  - Modern CNNs: stacked 3×3 convs, BatchNorm, residual blocks (`dl.residuals`).
- Lab: `conv-kernel`. Predict first: "Before applying the filter [[−1, 0, 1], [−2, 0, 2],
  [−1, 0, 1]] to the photo, sketch where the output is bright and where it is dark." Then the learner
  edits kernels and checks the sketch.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Input $X$ (4×4) and kernel $K$ (2×2), stride 1, no padding,
     cross-correlation:
     ```math
     X = \begin{pmatrix}1&0&2&1\\0&1&1&0\\2&1&0&1\\1&0&1&2\end{pmatrix},\quad
     K = \begin{pmatrix}1&-1\\0&1\end{pmatrix}
     ```
     Output (3×3)? → [[2, −1, 1], [0, 0, 2], [1, 2, 1]].
  2. [numeric] (O3) Multiply-adds of a 3×3 conv, 64 input channels, 128 output channels, output 56×56. →
     231,211,008.
  3. [numeric] (O2) Output width: input 224, kernel 7, stride 2, padding 3. → 112.
  4. [numeric] (O4) Receptive field of five stacked 3×3 stride-1 convs. → 11.
  5. [choice] (O5) Why do CNNs generalise better than MLPs on images of the same size? → Weight sharing and
     locality build in translation structure, so far fewer parameters are fit. Distractors: they are
     deeper — an MLP can be as deep. Convolution is nonlinear — it is linear; the ReLU is the
     nonlinearity. They see the whole image at once — each unit sees a local window.
  6. [cloze] (O3) Conv params, 3×3 kernel, 3 → 64 channels, with bias: __. → 1,792.
- Review cards:
  - Output size formula? → $\lfloor (n + 2p - k)/s \rfloor + 1$.
  - Conv parameters? → $k^2 C_\text{in} C_\text{out}$ + $C_\text{out}$ bias.
  - Why two 3×3 over one 5×5? → Same receptive field, $18C^2$ vs $25C^2$ weights, one more
    nonlinearity.
  - What would happen to a conv layer's output if you shifted the input image by 4 pixels? → The
    feature map shifts by 4 pixels (equivariance); global pooling then makes the class score
    nearly invariant.
- Build: conv2d forward and backward in NumPy via im2col and `einsum`, checked against
  `torch.nn.functional.conv2d`; then a small CNN on CIFAR-10. Auto-checked: max abs difference
  < 1e-5 on random shapes (Hypothesis-generated sizes, strides and padding); test accuracy ≥ 70%.
  (~120 min)
- Sources:
  - LeCun, Y., Bottou, L., Bengio, Y., & Haffner, P. (1998). Gradient-based learning applied to
    document recognition. *Proceedings of the IEEE*, 86(11).
  - Krizhevsky, A., Sutskever, I., & Hinton, G. E. (2012). ImageNet classification with deep
    convolutional neural networks. *NeurIPS 2012*.
  - Simonyan, K., & Zisserman, A. (2015). Very deep convolutional networks for large-scale image
    recognition. *ICLR 2015*. arXiv:1409.1556.
  - Dumoulin, V., & Visin, F. (2016). A guide to convolution arithmetic for deep learning.
    arXiv:1603.07285.
  - Goodfellow, I., Bengio, Y., & Courville, A. (2016). *Deep Learning*. MIT Press. Chapter 9.

### `dl.regularization` — Dropout, augmentation, label smoothing: regularising a network
- Path: spine
- Promise: You can apply dropout, weight decay, data augmentation, label smoothing and early stopping,
  compute what each does to a number, and pick the ones that fit a given overfitting run.
- Minutes: read 20 · practice 17
- Prerequisites: `dl.cnn`, `dl.recipe`, `ml.regularization`
- Objectives:
  - O1: Compute inverted-dropout outputs at train and eval time.
  - O2: Compute label-smoothed targets and explain their effect on confidence.
  - O3: Choose augmentations that preserve the label for a given task.
  - O5: Rank regularisers by expected effect for a described overfitting run.
  - O6: Apply early stopping with patience to a validation curve and choose the checkpoint to keep.
- Hook: Large networks can fit CIFAR-10 with every label replaced by random noise, reaching 100%
  training accuracy (Zhang et al. 2017). The same networks generalise on real labels. Whatever keeps
  them honest, parameter count is not it.
- Socratic sequence:
  1. Q: During training you zero each hidden unit with probability 0.5. At test time you keep all
     units. What happens to the expected input of the next layer? → It doubles, unless you rescale.
     Wrong: "nothing, the weights adapt" → Follow-up: the weights were learned while half the inputs
     were zero. With all of them present, how big is the sum?
  2. Q: Fix: divide surviving activations by $1 - p$ during training. Why train time rather than test
     time? → Inference stays a plain forward pass with nothing to remember. Wrong: "it is more
     accurate" → Follow-up: compare the expected values. Do the two choices give different
     expectations, or the same?
  3. Q: You flip images horizontally as augmentation. For which task would this corrupt the labels? →
     Reading digits or text (a flipped 2 is not a 2), left/right tasks. Wrong: "none, flips are
     always safe" → Follow-up: flip a photo of the letter "b". What letter is it now?
  4. Q: One-hot targets push the correct logit toward infinity. What target stops that, for
     $K = 10$ and smoothing 0.1? → 0.91 on the true class and 0.01 elsewhere. Wrong: "0.9 and 0.1"
     → Follow-up: add up ten probabilities of 0.9 and 0.1. Is it a distribution?
- Outline:
  - Diagnose first (`dl.training-diagnostics`): regularise only when training beats validation.
  - Data augmentation is often the strongest regulariser for vision; it must preserve the label.
  - Dropout (Srivastava et al. 2014): drop units with probability $p$, scale survivors by
    $1/(1-p)$; off at eval. Less common in modern LLM pretraining, still used in fine-tuning.
  - Weight decay: under Adam, decouple it (AdamW, `dl.optimizers`).
  - Label smoothing: targets $(1-\varepsilon)$ on the true class plus $\varepsilon/K$ everywhere;
    curbs overconfidence (Szegedy et al. 2016; Müller et al. 2019).
  - Early stopping on validation; checkpoint the best model.
  - Random-label experiments show capacity is not the whole story of generalisation (Zhang et al.
    2017).
- Lab: `decision-boundary` in MLP mode. Predict first: "A 3-layer MLP fits 40 noisy points. With
  dropout 0.5, will the boundary get smoother or more jagged, and will training accuracy rise or
  fall?" Then the learner toggles dropout, weight decay and augmentation-by-jitter.
- Practice (hardest first):
  1. [find-the-bug] (O1) Inverted dropout, written by hand.
     ```python
     def dropout(x, p, train):
         if not train:                                  # line 1
             return x                                   # line 2
         mask = (np.random.rand(*x.shape) > p)          # line 3
         return x * mask                                # line 4
     ```
     → Line 4: survivors must be divided by $1 - p$, or eval-time activations are $1/(1-p)$ times
     larger in expectation. Distractors: line 2 — returning $x$ at eval is correct for inverted
     dropout. Line 3 — keeps each unit with probability $1 - p$, as intended.
  2. [numeric] (O1) Inverted dropout, $p = 0.4$, a surviving activation of 1.5 during training becomes? →
     2.5.
  3. [numeric] (O2) Label smoothing $\varepsilon = 0.1$, $K = 10$: target on the true class and on each
     other class. → 0.91 and 0.01.
  4. [short design answer] (O3, O5) A ResNet on 10,000 X-ray images: training accuracy 99%, validation 81%,
     validation loss rising since epoch 12. Three changes, in order. → Rubric: early stopping or best
     checkpoint; label-preserving augmentation (small rotations and crops; no flips if laterality
     matters); weight decay or more of it; a pretrained backbone (`dl.transfer`); dropout before the
     classifier.
  5. [multi-select] (O1) Which are switched off or changed at eval time? Dropout, BatchNorm statistics,
     weight decay, data augmentation. → Dropout, BatchNorm (uses running statistics), augmentation.
     Distractor weight decay — it only changes training updates; nothing to switch off.
  6. [numeric] (O6) Validation loss after epochs 1–9: 1.20, 0.95, 0.83, 0.79, 0.80, 0.78, 0.81, 0.83,
     0.86. Early stopping with patience 2 stops after two epochs in a row without a new best. After
     which epoch does training stop, and which epoch's checkpoint do you keep? → Stops after epoch
     8; keeps epoch 6 (0.78). Anticipated wrong answer: "stops after 6, keeps 4" — epoch 6 set a new
     best, which resets the count.
- Review cards:
  - Inverted dropout scaling? → Divide survivors by $1 - p$ at train time; identity at eval.
  - Label-smoothed target? → $1 - \varepsilon + \varepsilon/K$ on the true class, $\varepsilon/K$
    elsewhere.
  - Augmentation rule? → Only transforms that leave the label unchanged.
  - What would happen if you forgot `model.eval()` with dropout? → Predictions would be noisy and
    each forward pass different.
- Build: from an overfitting CIFAR-10 baseline, add augmentation, dropout, weight decay and label
  smoothing one at a time and record an ablation table over 3 seeds. Auto-checked: the final model's
  validation accuracy beats the baseline's by at least 5 points; the table has 3 seeds per row.
  (~90 min)
- Sources:
  - Srivastava, N., Hinton, G., Krizhevsky, A., Sutskever, I., & Salakhutdinov, R. (2014). Dropout:
    A simple way to prevent neural networks from overfitting. *JMLR*, 15.
  - Szegedy, C., Vanhoucke, V., Ioffe, S., Shlens, J., & Wojna, Z. (2016). Rethinking the inception
    architecture for computer vision. *CVPR 2016*. arXiv:1512.00567.
  - Müller, R., Kornblith, S., & Hinton, G. (2019). When does label smoothing help? *NeurIPS 2019*.
    arXiv:1906.02629.
  - Zhang, C., Bengio, S., Hardt, M., Recht, B., & Vinyals, O. (2017). Understanding deep learning
    requires rethinking generalization. *ICLR 2017*. arXiv:1611.03530.
  - Loshchilov, I., & Hutter, F. (2019). Decoupled weight decay regularization. *ICLR 2019*.
    arXiv:1711.05101.

### `dl.transfer` — Transfer learning: start from someone else's features
- Path: spine
- Promise: You can choose between a linear probe, partial fine-tuning and full fine-tuning for a given
  data size and domain gap, and set it up without the classic preprocessing bugs.
- Minutes: read 18 · practice 14
- Prerequisites: `dl.regularization`
- Objectives:
  - O1: Explain why early layers transfer and later layers specialise.
  - O2: Count the trainable parameters of a linear probe.
  - O3: Choose probe, partial or full fine-tuning given data size and domain gap.
  - O4: Set up fine-tuning correctly: matching preprocessing, lower learning rate for pretrained
    layers, BatchNorm handling.
- Hook: Yosinski et al. (2014) cut networks at each layer and transplanted them between tasks. Features
  from the first layers transferred with almost no loss; the higher the layer, the more performance
  dropped. The same idea, at scale, is why you fine-tune an LLM instead of training one.
- Socratic sequence:
  1. Q: You have 500 labelled photos of 5 bird species. Training a ResNet-50 from scratch: what will
     happen? → It overfits badly; 25 M parameters, 500 examples. Wrong: "it will be fine with
     augmentation" → Follow-up: how many parameters per training example is that?
  2. Q: A network trained on ImageNet has first-layer filters that detect edges and colour blobs. Are
     those useful for birds? → Yes: edges are generic. Wrong: "no, it was trained on other classes" →
     Follow-up: do bird photos have edges?
  3. Q: Freeze the whole backbone and train only a new linear layer on its 2,048 features for 5
     classes. How many parameters do you train? → 10,245. Wrong: "25 M" → Follow-up: which weights
     receive gradients if the backbone is frozen?
  4. Q: Now you have 200,000 medical scans, very unlike ImageNet. Probe or full fine-tune? → Full
     fine-tune (or train longer from the pretrained start): lots of data and a big domain gap. Wrong:
     "probe, it is safer" → Follow-up: are ImageNet's last-layer features (dog breeds, car parts)
     likely to separate tumour types?
- Outline:
  - Features go from generic (edges, textures) to task-specific with depth.
  - Linear probe: freeze the backbone, train a linear head; fast, strong with little data.
  - Fine-tuning: unfreeze some or all layers; use a smaller learning rate for pretrained layers than
    for the new head; consider freezing BatchNorm statistics with small batches.
  - Match the pretraining preprocessing exactly: resolution, normalisation mean and std, colour order.
  - Decision rule: little data and small gap → probe; more data or bigger gap → fine-tune more
    layers.
  - Same pattern in LLMs: probes, full fine-tuning and parameter-efficient methods (`llm.lora`).
- Lab: Worked prediction. Predict first: "Probe vs full fine-tune on 500 bird photos, and again on
  50,000: which wins each time?" The reveal shows recorded accuracy curves for both regimes.
- Practice (hardest first):
  1. [find-the-bug] (O4) Fine-tuning a torchvision ResNet gives 30% accuracy where a probe should give 85%.
     ```python
     model = resnet50(weights="IMAGENET1K_V2")                       # line 1
     model.fc = nn.Linear(2048, 5)                                   # line 2
     tf = T.Compose([T.Resize((224, 224)), T.ToTensor(),
                     T.Normalize([0.5]*3, [0.5]*3)])                 # line 3
     for p in model.parameters(): p.requires_grad = False            # line 4
     for p in model.fc.parameters(): p.requires_grad = True          # line 5
     ```
     → Line 3: the weights expect ImageNet mean (0.485, 0.456, 0.406) and std (0.229, 0.224, 0.225).
     Distractors: line 2 — replacing the head is correct. Lines 4–5 — freeze everything, then unfreeze
     the head: the right order.
  2. [numeric] (O2) Linear probe on 2,048-dimensional features for 5 classes, with bias: trainable
     parameters? → 10,245.
  3. [choice] (O3) 300 labelled satellite images, ImageNet-pretrained backbone. Best first move? → Linear
     probe, then try unfreezing the last block with a small learning rate. Distractors: train from
     scratch — far too little data. Full fine-tune at the original learning rate — overwrites the
     pretrained features. Collect 1 M images first — try the cheap method first.
  4. [choice] (O1, O3) 2,000 chest X-rays, ImageNet-pretrained ResNet; the budget allows unfreezing one block.
     Which? → The last block: early blocks hold generic edge and texture detectors that already suit
     X-rays, while the last block holds ImageNet-specific features the new task must replace.
     Distractors: the first block — its edge filters are the part that transfers as it is. A middle
     block — leaves the most task-specific features frozen. Any block, they are equivalent —
     Yosinski et al. found transferability falls with depth.
  5. [free recall] (O4) Why use a smaller learning rate on pretrained layers than on the new head?
- Review cards:
  - Linear probe? → Frozen backbone plus a trained linear head.
  - Which layers transfer best? → Early, generic ones.
  - Preprocessing rule? → Match the pretraining resolution and normalisation exactly.
  - What would happen if you fine-tuned all layers at a high learning rate on 300 images? → Pretrained
    features are destroyed and the model overfits.
- Build: probe and fine-tune a pretrained ResNet-18 on a provided 5-class subset; report both with 3
  seeds. Auto-checked: probe accuracy ≥ 85%; fine-tune beats probe on the larger split; preprocessing
  matches the weights' expected transform. (~60 min)
- Sources:
  - Yosinski, J., Clune, J., Bengio, Y., & Lipson, H. (2014). How transferable are features in deep
    neural networks? *NeurIPS 2014*. arXiv:1411.1792.
  - Kornblith, S., Shlens, J., & Le, Q. V. (2019). Do better ImageNet models transfer better?
    *CVPR 2019*. arXiv:1805.08974.
  - Kumar, A., Raghunathan, A., Jones, R., Ma, T., & Liang, P. (2022). Fine-tuning can distort
    pretrained features and underperform out-of-distribution. *ICLR 2022*. arXiv:2202.10054.

### `dl.language-model` — A language model from counts to a neural network
- Path: spine
- Promise: You can build a character-level language model twice, as a count table and as a neural
  network with embeddings, evaluate both by negative log-likelihood, and sample from them.
- Minutes: read 25 · practice 18
- Prerequisites: `dl.recipe`, `math.entropy`, `math.probability`
- Objectives:
  - O1: Estimate a bigram model from counts and compute the NLL of a sequence under it.
  - O2: Explain why smoothing is needed and what an unseen pair does to the loss.
  - O3: Build an MLP language model with an embedding table and count its parameters.
  - O4: Convert between NLL in nats and perplexity, and check the initial loss against $\ln V$.
  - O5: Sample autoregressively and say what the samples reveal that the loss hides.
- Hook: A table of character-pair counts, 27 × 27 numbers, writes names that look almost like names.
  Replace the table with 11,897 learned weights that see three characters back, and the samples start
  to sound right. That step, counts to learned embeddings, is where every LLM begins (Bengio et al.
  2003).
- Socratic sequence:
  1. Q: In English names, what character follows "q", and how sure are you? → "u", almost always.
     Wrong: "any vowel" → Follow-up: list names with "q". How many continue with something other than
     "u"?
  2. Q: In the training names, "a" is followed by "b" 6 times, by "n" 3 times and by end-of-name 3
     times. Estimate $P(b \mid a)$ and the loss on predicting "b" after "a". → 0.5 and $\ln 2 =
     0.693$ nats. Wrong: "6" → Follow-up: probabilities sum to 1. What do the three counts sum to?
  3. Q: The test set contains the pair "zq", never seen in training. What probability does the count
     model assign, and what is the loss on that name? → Zero, so infinite loss. Wrong: "a very small
     number" → Follow-up: compute $-\ln 0$. What fixes it? (Add a pseudo-count to every cell.)
  4. Q: To condition on the previous 3 characters with counts, how many cells does the table need for
     27 symbols? → $27^4 = 531{,}441$, most of them empty. Wrong: "81" → Follow-up: for each of the
     $27^3$ contexts you need a full distribution over 27 next characters. Multiply.
  5. Q: A neural model maps each character to a learned vector and feeds the 3 vectors to an MLP. If
     "a" and "e" behave alike in names, what happens to their vectors, and why does that help the
     unseen contexts? → They move close together, so what is learned about one context transfers to
     similar ones. Wrong: "nothing, each character is separate" → Follow-up: the MLP is a smooth
     function of its inputs. What does it output for two nearly equal inputs?
- Outline:
  - A language model assigns $P(x_1, \dots, x_T) = \prod_t P(x_t \mid x_{<t})$; train by minimising
    average NLL, which is cross-entropy against the data (`math.entropy`).
  - Bigram by counting is the MLE; add-one smoothing removes zero probabilities.
  - Count tables explode with context length: $V^{n}$ cells for an $n$-gram.
  - Neural LM: embedding table $C$ ($V \times d$), concatenated context, hidden layer, softmax over
    $V$. Parameters are shared across contexts; similar tokens get similar vectors.
  - Initial loss should be about $\ln V$; much higher means overconfident initial logits.
  - Perplexity $= e^{\text{NLL}}$: the effective number of choices per step.
  - Sampling: draw from the predicted distribution, append, repeat; temperature and top-$k$ belong to
    `tf.sampling`.
  - Next: replace the fixed window with attention over the whole prefix (`tf.attention`) and
    characters with subword tokens (`tf.tokenization`).
- Lab: Worked prediction. Predict first: "Before sampling 10 names from the bigram model, predict:
  how many will look like real names, and what will go wrong with the rest?" The reveal shows the
  samples from the bigram and the MLP model side by side with their validation NLLs.
- Practice (hardest first):
  1. [derivation-to-number] (O3) MLP LM: vocabulary 27, embedding size 10, context 3, hidden layer 200
     (tanh), output 27, biases on both layers. Total parameters? → 11,897 (embedding 270; hidden
     6,200; output 5,427).
  2. [find-the-bug] (O3) The loss starts near 3.3 and falls far more slowly than the reference model's.
     ```python
     emb = C[xb]                                     # line 1: (B, 3, 10)
     h = torch.tanh(emb.view(-1, 30) @ W1 + b1)      # line 2
     logits = h @ W2 + b2                            # line 3
     probs = logits.softmax(dim=1)                   # line 4
     loss = F.cross_entropy(probs, yb)               # line 5
     ```
     → Line 5: `cross_entropy` applies log-softmax itself; it must receive `logits`, not `probs`.
     Distractors: line 1 — indexing the embedding table by token id is correct. Line 2 — `view(-1, 30)`
     concatenates the three 10-d vectors, as intended. Line 4 — harmless on its own; the bug is
     feeding its output to the loss.
  3. [short design answer] (O5) Your MLP model's validation NLL fell from 2.45 to 2.17 nats. Before you
     report it, you sample 20 names. Name two failures the samples can show that the average loss
     cannot, and the check for each. → Rubric, any two: copies of training names (memorisation;
     check samples against the training set); names that never end or stop after one letter (the
     end token is mishandled; check the length distribution); the same name every time (the sampler
     uses argmax instead of drawing; check how many samples are distinct); garbage from a sampling
     loop that feeds the wrong context (the loss never runs that loop; read a few samples).
  4. [numeric] (O2) In training, "z" is followed by other characters 973 times in total and never by
     "q". With add-one smoothing over 27 symbols, what is $P(\text{q} \mid \text{z})$ and the loss
     on that pair in nats? And without smoothing? → $1/(973 + 27) = 0.001$, loss $\ln 1000 = 6.91$
     nats (tolerance 0.01). Without smoothing the probability is 0 and the loss is infinite, so one
     unseen pair makes the whole test loss infinite.
  5. [numeric] (O1) Counts after "a": "b" 6, "n" 3, end 3. NLL in nats of predicting "b" after "a". →
     0.693.
  6. [numeric] (O4) Validation NLL 2.1 nats per character. Perplexity? → 8.17 (tolerance 0.01).
  7. [numeric] (O4) Expected loss at initialisation for 27 symbols if the outputs are uniform. → 3.296.
  8. [choice] (O4) Initial loss is 19.4 on 27 symbols. Most likely cause? → Output logits too large at
     init, so the model is confidently wrong; scale down the last layer. Distractors: a data bug —
     possible, but check the init first; the expected value is 3.3. Learning rate too high — no
     update has happened yet. Too few parameters — capacity does not affect the step-0 loss this way.
- Review cards:
  - Language-model training objective? → Average NLL of the next token, i.e. cross-entropy.
  - Why smoothing? → Unseen pairs otherwise get probability 0 and infinite loss.
  - Perplexity? → $e^{\text{NLL}}$, the effective number of choices per step.
  - What would happen to an $n$-gram table as $n$ grows from 2 to 6 with 27 symbols? → It grows from
    729 to $27^6 \approx 3.9\times10^8$ cells, almost all empty.
- Build: (1) bigram model by counts with smoothing; (2) the same bigram trained by gradient descent,
  matching the count model; (3) an MLP language model on a provided names dataset. Auto-checked:
  count and gradient bigrams agree within 0.01 nats; MLP validation NLL ≤ 2.3 nats on the grader's
  split; the sampler returns strings over the vocabulary ending in the end token. (~120 min)
- Sources:
  - Bengio, Y., Ducharme, R., Vincent, P., & Jauvin, C. (2003). A neural probabilistic language
    model. *JMLR*, 3.
  - Shannon, C. E. (1948). A mathematical theory of communication. *Bell System Technical Journal*,
    27.
  - Jurafsky, D., & Martin, J. H. *Speech and Language Processing* (3rd ed. draft). Chapter on
    n-gram language models.

### `dl.rnn` — Recurrence: one state, carried forward, and why its gradients vanish
- Path: elite
- Promise: You can run a recurrent network by hand, explain why its gradients vanish or explode over
  long sequences, and say how gating, clipping and modern linear recurrences respond.
- Minutes: read 20 · practice 15
- Prerequisites: `dl.language-model`, `math.eigen`
- Objectives:
  - O1: Compute an RNN's hidden states by hand for a short sequence.
  - O2: Derive the gradient through time as a product of Jacobians and relate its growth to the
    recurrent matrix's largest eigenvalue magnitude.
  - O3: Explain how the LSTM's additive cell update keeps gradients alive.
  - O4: Explain why transformers displaced RNNs for training at scale and what state-space models
    bring back.
- Hook: Through 100 steps of a recurrence that scales its input by 0.9, a gradient shrinks to
  0.000027 of its size. At 1.1 it grows 13,781 times. For a decade, that one fact decided which
  sequence models could learn long dependencies.
- Socratic sequence:
  1. Q: The MLP language model sees exactly 3 characters back. How could a model with a fixed number
     of parameters use the whole prefix, however long? → Keep a state vector and update it with each
     new character. Wrong: "make the window bigger" → Follow-up: a window of 1,000 characters needs
     how many input weights, and what about character 1,001?
  2. Q: Scalar RNN $h_t = \tanh(0.5\,h_{t-1} + x_t)$, $h_0 = 0$, inputs $x = (1, -1, 0.5)$. What is
     $h_3$? → 0.221. Wrong: "0.5" (ignoring the state) → Follow-up: what is $h_2$, and how much of it
     enters step 3?
  3. Q: Ignore the tanh: $h_t = w\,h_{t-1}$. What is $\partial h_{100}/\partial h_0$ for $w = 0.9$
     and $w = 1.1$? → $2.66\times10^{-5}$ and 13,781. Wrong: "100w" → Follow-up: write $h_2$ in terms
     of $h_0$. Now $h_3$.
  4. Q: With a matrix $W$ instead of $w$, what plays the role of $|w|$? → The largest eigenvalue
     magnitude (spectral radius) of $W$, times the tanh derivatives. Wrong: "the largest entry" →
     Follow-up: apply $W^{100}$ to an eigenvector with eigenvalue 0.9. What comes out?
  5. Q: Change the update to $c_t = f\,c_{t-1} + (\text{new input})$ with $f$ near 1, chosen by the
     network. What is $\partial c_t/\partial c_{t-1}$, and what did `dl.residuals` do that looks the
     same? → $f$, close to 1; the residual connection's identity path. Wrong: "the same product as
     before" → Follow-up: differentiate $f\,c_{t-1} + g$ with respect to $c_{t-1}$.
- Outline:
  - Elman RNN: $h_t = \tanh(W h_{t-1} + U x_t + b)$; the same weights at every step.
  - Backprop through time: unroll and apply `dl.backprop`; truncate to a fixed window in practice.
  - Gradients are products of Jacobians: vanish when the spectral radius times the tanh slope is below
    1, explode when above (Bengio et al. 1994; Pascanu et al. 2013).
  - Clip the gradient norm against explosions.
  - LSTM and GRU: gated, additive state updates keep a path with derivative near 1.
  - The bottleneck: one fixed-size state must hold the whole past, and steps run in sequence, so
    training does not parallelise over time; attention removes both limits (`tf.attention`).
  - Linear recurrences and state-space models (e.g. Mamba, Gu & Dao 2023) return with parallel scans
    and input-dependent gates.
- Lab: `backprop-stepper` in sequence mode. Predict first: "Unroll 20 steps with recurrent weight
  0.9. Will the gradient at step 1 be larger or smaller than at step 20, and by roughly how much?"
  Then the learner changes the weight and watches the per-step gradients.
- Practice (hardest first):
  1. [derivation-to-number] (O1) $h_t = \tanh(0.5\,h_{t-1} + x_t)$, $h_0 = 0$, $x = (1, -1, 0.5)$. $h_3$?
     → 0.221 (tolerance 0.002; $h_1 = 0.762$, $h_2 = -0.551$).
  2. [numeric] (O2) Linear recurrence, 100 steps. $\partial h_{100}/\partial h_0$ for $w = 0.9$? → $2.66
     \times 10^{-5}$ (tolerance 1%).
  3. [choice] (O2) An RNN's loss turns to `nan` after long sequences are added. First fix? → Clip the
     gradient norm. Distractors: add dropout — targets overfitting. Remove the tanh — makes explosion
     worse. Lengthen the sequences — adds more factors to the product.
  4. [cloze] (O3) LSTM cell update: $c_t =$ __ $\odot\, c_{t-1} +$ __ $\odot\, \tilde c_t$. → Forget gate
     $f_t$; input gate $i_t$.
  5. [free recall] (O4) Give two reasons transformers displaced RNNs for large-scale training.
- Review cards:
  - BPTT gradient over $k$ steps? → A product of $k$ Jacobians.
  - Vanishing condition, linear case? → Spectral radius of $W$ below 1.
  - Why LSTMs help? → Additive, gated cell update with derivative $f \approx 1$.
  - What would happen if you trained a plain RNN on 1,000-step sequences without clipping? → Likely
    exploding gradients and `nan`, or vanishing gradients that ignore early inputs.
- Build: a character RNN in PyTorch with truncated BPTT and gradient clipping on the names dataset.
  Auto-checked: a hand-written BPTT for a scalar RNN matches finite differences (Hypothesis-generated
  sequences); RNN validation NLL ≤ 2.3 nats. (~90 min)
- Sources:
  - Elman, J. L. (1990). Finding structure in time. *Cognitive Science*, 14(2).
  - Bengio, Y., Simard, P., & Frasconi, P. (1994). Learning long-term dependencies with gradient
    descent is difficult. *IEEE Transactions on Neural Networks*, 5(2).
  - Hochreiter, S., & Schmidhuber, J. (1997). Long short-term memory. *Neural Computation*, 9(8).
  - Pascanu, R., Mikolov, T., & Bengio, Y. (2013). On the difficulty of training recurrent neural
    networks. *ICML 2013*. arXiv:1211.5063.
  - Cho, K., et al. (2014). Learning phrase representations using RNN encoder–decoder for
    statistical machine translation. *EMNLP 2014*. arXiv:1406.1078.
  - Gu, A., & Dao, T. (2023). Mamba: Linear-time sequence modeling with selective state spaces.
    arXiv:2312.00752.

### `dl.cnn-architectures` — Landmark CNNs and the one problem each solved
- Path: elective
- Promise: You can name what LeNet, AlexNet, VGG, Inception, ResNet, MobileNet, EfficientNet and
  ConvNeXt each changed, and compute the savings of bottleneck and depthwise-separable blocks.
- Minutes: read 20 · practice 10
- Prerequisites: `dl.cnn`, `dl.residuals`
- Objectives:
  - O1: State the problem each landmark architecture addressed and the idea it introduced.
  - O2: Compute the cost ratio of a depthwise-separable convolution to a standard one.
  - O3: Count the parameters of a ResNet bottleneck block and compare with two 3×3 convolutions.
  - O4: Explain what a 1×1 convolution computes.
- Hook: A standard 3×3 convolution with 256 output channels costs about 8.7 times more than a
  depthwise-separable one with the same input and output shapes. That one change is why image models
  run on phones (Howard et al. 2017).
- Socratic sequence:
  1. Q: A 1×1 convolution with 256 input and 64 output channels: what does it compute at each pixel?
     → A linear map from 256 to 64 numbers, the same at every pixel. Wrong: "nothing, the kernel is
     one pixel" → Follow-up: how many weights does it have, and what do they multiply?
  2. Q: A ResNet bottleneck runs 1×1 (256→64), 3×3 (64→64), 1×1 (64→256). Count the weights, and
     compare with two 3×3 convolutions at 256 channels. → 69,632 vs 1,179,648. Wrong: "about the
     same" → Follow-up: compute $9 \cdot 256 \cdot 256$ once.
  3. Q: Split a 3×3 convolution into a per-channel 3×3 filter (depthwise) then a 1×1 mix (pointwise).
     Cost ratio to a standard conv with $C_\text{out}$ outputs? → $1/C_\text{out} + 1/9$; 0.115 for
     256. Wrong: "1/9" → Follow-up: you still pay for the pointwise mix. What does it cost per pixel?
- Outline:
  - LeNet (1998): convolutions, pooling and backprop for digits.
  - AlexNet (2012): ReLU, dropout, GPUs and ImageNet scale.
  - VGG (2014): uniform stacks of 3×3 convolutions.
  - Inception (2014): parallel branches and 1×1 bottlenecks to cut cost.
  - ResNet (2015): residual connections and bottleneck blocks (`dl.residuals`).
  - MobileNet (2017): depthwise-separable convolutions for cheap inference.
  - EfficientNet (2019): scale depth, width and resolution together.
  - ConvNeXt (2022): a ResNet modernised with transformer-era choices matches ViTs of similar size
    (`mm.vit`).
- Lab: Worked prediction. Predict first: "Depthwise-separable vs standard 3×3 conv, 256 → 256
  channels on 56×56: guess the ratio of multiply-adds before computing it." Reveal: 0.115, about 8.7×
  cheaper.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Cost ratio, depthwise-separable to standard 3×3 conv, $C_\text{out} =
     256$. → 0.115 (tolerance 0.002).
  2. [numeric] (O3) Weights in a bottleneck 1×1 (256→64), 3×3 (64→64), 1×1 (64→256), no biases. →
     69,632.
  3. [ordering] (O1) By year: ResNet, AlexNet, ConvNeXt, LeNet-5, MobileNet, VGG. → LeNet-5, AlexNet, VGG,
     ResNet, MobileNet, ConvNeXt.
  4. [choice] (O4) What does a 1×1 convolution do? → Mixes channels at each pixel with the same linear map.
     Distractors: nothing — it has $C_\text{in} C_\text{out}$ weights. Spatial blurring — it sees one
     pixel. Downsampling — only with stride > 1.
- Review cards:
  - 1×1 conv? → A per-pixel linear map across channels.
  - Depthwise-separable cost ratio? → $1/C_\text{out} + 1/k^2$.
  - What did ResNet add? → Identity shortcuts that make 100+ layers trainable.
  - What would happen to a MobileNet's accuracy and speed if you replaced every separable conv with a
    standard one? → Somewhat higher accuracy, roughly 8× more compute in those layers.
- Build: none.
- Sources:
  - Szegedy, C., et al. (2015). Going deeper with convolutions. *CVPR 2015*. arXiv:1409.4842.
  - Howard, A. G., et al. (2017). MobileNets: Efficient convolutional neural networks for mobile
    vision applications. arXiv:1704.04861.
  - Tan, M., & Le, Q. V. (2019). EfficientNet: Rethinking model scaling for convolutional neural
    networks. *ICML 2019*. arXiv:1905.11946.
  - Liu, Z., Mao, H., Wu, C.-Y., Feichtenhofer, C., Darrell, T., & Xie, S. (2022). A ConvNet for the
    2020s. *CVPR 2022*. arXiv:2201.03545.
  - He, K., Zhang, X., Ren, S., & Sun, J. (2016). Deep residual learning for image recognition.
    *CVPR 2016*. arXiv:1512.03385.

## Boss exam
- Format: two exams of 24 items, 80 minutes in all (about 40 minutes each), one per half of the track, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `dl` lesson on the learner's path (`learning-system.md` §5.3); every path has more than 12, so every learner takes two exams. Prerequisite tracks: `ml`, `code`, `math`.
  - Spine: 14 lessons. First exam `dl.mlp` to `dl.normalization` (7 lessons), second `dl.residuals` to `dl.language-model` (7 lessons). Each: at least 2 items per lesson, 7 from prerequisite tracks, 17 from `dl`.
  - Elite path: 15 lessons. `dl.residuals` moves to the first exam (8 lessons) and `dl.rnn` joins the second (7). With `dl.cnn-architectures` started too: 16 lessons, 8 in each exam. Each: at least 2 items per lesson, 7 from prerequisite tracks, 17 from `dl`.
  - Any other mix of started lessons follows the same rule.
- Objectives covered: all `dl` spine objectives, plus `math.matrix-calculus` (batched gradients),
  `math.expectation` (variance through layers), `math.entropy` (NLL, perplexity), `code.broadcasting`
  and `code.floating-point` (shapes, memory, precision), `ml.validation` and `ml.regularization`
  (what to tune on, what regularises).
- Not in this exam: the diagnosis of three sabotaged runs from their curves. The Phase 3 capstone assesses it in Part D, the diagnosis log.
- Sample items:
  1. [derivation-to-number] Batch of 2, mean cross-entropy loss. Example 1 has logits $(2, 1, 0)$ and
     label 0. Give $\partial L/\partial z_{1}$ for example 1, all three components. → $(p - y)/2 =
     (-0.167, 0.122, 0.045)$ (tolerance 0.002 each). Common wrong answers: $(-0.335,
     0.245, 0.090)$ forgets the $1/B$ from the mean; $(0.665, 0.245, 0.090)$ forgets to subtract the
     one-hot label.
  2. [numeric] `nn.Linear(4096, 4096)` with bias, trained in fp32 with AdamW. Bytes for weights,
     gradients and both Adam moments? → $16{,}781{,}312 \times 16 = 268{,}500{,}992$ bytes (256 MiB).
     Distractor: 67,125,248 counts the weights only.
  3. [short design answer] A 32-layer plain CNN without normalisation, He-initialised, reaches higher
     training loss than an 8-layer one under the same budget. Layer 1's gradient norm is $10^{-6}$
     of layer 32's. Cause, two fixes, and the number each fix changes. → Rubric (4 points): names
     vanishing gradient / optimisation degradation, not overfitting (1); residual connections, with
     the block Jacobian $I + \partial F/\partial x$ keeping layer-1 gradients near layer-32's (1);
     normalisation (BatchNorm) keeping per-layer activation variance near 1 (1); proposes the check —
     re-measure the layer-1/layer-32 gradient-norm ratio and training loss at equal steps (1).

## Capstone (Phase 3)
- Brief: **Build the engine, then train with it and break it on purpose.** You write a small tensor
  autograd library, train real models, run the ablation that shows why residuals and normalisation
  matter, and diagnose three sabotaged runs. The result is a public repository a hiring manager can
  read in ten minutes and rerun in one hour.
- Deliverables:
  - **Part A — `minigrad`.** A NumPy tensor autograd library: a `Tensor` with `+`, `*`, `@`, `sum`,
    `mean`, `reshape`, `relu`, `tanh`, `log_softmax` and a fused cross-entropy, all with broadcasting
    in the backward pass; `Linear` and `MLP` modules; SGD with momentum and AdamW. Train an MLP on
    MNIST to at least 97% test accuracy with it. Auto-checked: every op's gradient matches central
    finite differences and PyTorch within 1e-5 on Hypothesis-generated shapes, including broadcast
    shapes; the grader reruns the MNIST script with its seed.
  - **Part B — a ResNet-style CNN in PyTorch** on CIFAR-10, at least 90% test accuracy within one
    GPU-hour on a single GPU; learning-rate schedule, augmentation and weight decay chosen and
    justified. Auto-checked: the grader reruns the provided config and checks accuracy and wall time
    on its reference GPU.
  - **Part C — the depth ablation.** Depths 8 and 32 × {plain, residual} × {no normalisation,
    BatchNorm}, 2 seeds each, at a fixed short budget. Report final training loss, test accuracy and
    the layer-1/last-layer gradient-norm ratio at step 0 and at the end, in one table and one figure.
  - **Part D — diagnosis log.** Three provided training scripts each contain one hidden sabotage. For
    each: the evidence (which plot, which statistic), the hypothesis, the experiment that confirmed
    it, and the patch. Auto-checked: patched runs reach their target loss; the three cause labels
    match.
  - **A two-page report** (README): results, the ablation's conclusion in one paragraph with numbers,
    what you would try next, and how to reproduce everything with one command per part.
- **Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

  | Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
  |---|---|---|---|---|
  | Autograd correctness | Ops missing or gradients wrong | Gradients right for fixed shapes; broadcasting backward wrong | All property tests pass | All pass, plus their own Hypothesis tests for edge cases (size-1 axes, zeros, large logits) |
  | Training results | Neither target met | One of MNIST ≥ 97% or CIFAR-10 ≥ 90% | Both met | Both met, with 3-seed mean ± standard error and wall time reported |
  | Ablation | Missing or confounded (more than one change per comparison) | Runs present, no gradient statistics | Complete table and figure; claims follow from them | As 2, plus a stated prediction made before running, compared with the outcome |
  | Diagnosis | Fewer than 2 causes found | 2–3 causes found, evidence thin | 3 found, each with the plot or statistic that shows it | As 2, plus the confirming experiment separates the cause from its closest alternative |
  | Reproducibility | Results cannot be rerun | Reruns with manual steps | One command per part; seeds and configs fixed | As 2, plus pinned environment and a check that reproduces the headline numbers within the stated noise |
  | Report | Missing | Describes what was done, not what was found | Findings with numbers; next steps | A reader who skips the code can state the ablation's result and its uncertainty |

- Estimated time: about 15 hours. Not counted in the track's core hours.
