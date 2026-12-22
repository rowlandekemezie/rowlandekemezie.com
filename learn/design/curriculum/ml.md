# Learning from data (`ml`)
Phase: 2 · Lessons: 16 · Core hours: 24.9 · Spine hours: 19.7

## Why this track exists
Before any neural network, an ML engineer must be able to frame a prediction problem, build an
honest baseline, design a validation that predicts production, pick a metric that matches the cost
of mistakes, and notice when a score is too good to be true. Those skills decide whether a model
ships and works, and they carry straight into LLM evaluation (`evals`). This track teaches them on
models small enough to implement from scratch: linear and logistic regression, trees and boosting,
PCA. Gradient-boosted trees also remain the default for tabular data, which is a large share of
industry ML.

## What it leaves out, and why
- **SVMs and kernel methods as core material.** Kernel SVMs are rarely deployed in 2026 (the kernel
  matrix is $n^2$), but interviewers still ask and the kernel idea returns in attention and the
  neural tangent kernel. One elective lesson (`ml.svm`) covers margin, hinge loss and the kernel
  trick.
- **Naive Bayes, LDA/QDA, the perceptron's history.** Naive Bayes appears as a worked example in
  `math.bayes`; the others add nothing the spine models do not.
- **Learning theory (VC dimension, PAC bounds).** Classical bounds do not explain why large networks
  generalise; `ml.generalization` teaches bias–variance, learning curves and double descent, and says
  plainly where theory is incomplete.
- **Classical time series (ARIMA), survival analysis, causal inference, graphical models, HMMs,
  recommender-specific methods.** Real fields, outside the target roles; `ml.validation` teaches the
  time-ordered splits every forecasting job needs.
- **Gaussian processes and full Bayesian inference over weights.** `ml.regularization` gives the
  MAP view (L2 as a Gaussian prior) and `ml.calibration` covers the uncertainty that deployed
  models report; posterior sampling is rare in the target roles.
- **Clustering beyond k-means and EM; t-SNE/UMAP internals.** k-means is an elective; `ml.pca` warns
  how to read (and not read) t-SNE/UMAP plots.
- **A scikit-learn tour.** Builds compare against scikit-learn, and its API is learned by using it.

## Entry and exit
- Requires: `math.mle`, `math.matrix-calculus`, `math.eigen`, `math.svd`, `math.bayes`,
  `math.uncertainty`, `math.entropy`, `code.numpy`, `code.broadcasting` (per lesson below).
- Exit competences (Machine learning row of `01-outcomes.md` §1):
  - Fit linear and logistic regression from scratch with gradient descent, and verify against a
    closed form or a library (`ml.linear-regression`, `ml.gradient-descent`, `ml.logistic-regression`).
  - Pick a metric and threshold for a problem from the costs of its errors, and defend it with a
    confidence interval (`ml.evaluation`).
  - Spot leakage and overfitting from validation curves and from a validation design
    (`ml.generalization`, `ml.validation`).
  - Supporting: choose between boosting, a linear model and a neural net for a dataset
    (`ml.boosting`); reduce dimension with PCA and read its output (`ml.pca`).

## Lessons

### `ml.linear-regression` — The least-squares line is a projection
- Path: spine
- Promise: You can derive and solve the normal equations, read the solution as a projection, and
  say when the closed form breaks and what to use instead.
- Minutes: read 22 · practice 18
- Prerequisites: `math.mle`, `math.matrix-calculus`, `math.svd`, `code.numpy`
- Objectives:
  - O1: Derive the normal equations $X^\top Xw = X^\top y$ from the squared loss.
  - O2: Fit a line to a few points by hand.
  - O3: Show that the residual is orthogonal to every column of $X$ and explain the projection.
  - O4: Compute $R^2$ and read a residual plot.
  - O5: Identify when the closed form fails (collinear features, $n < d$) and choose `lstsq` or ridge.
- Hook: Three points, (0, 1), (1, 3), (2, 4). The line that minimises squared error is
  $y = 1.5x + 1.167$, and one 2×2 solve finds it. Put a column of duplicated units next to it
  (height in cm and in inches) and the same solve blows up.
- Socratic sequence:
  1. Q: Points (0, 1), (1, 3), (2, 4). The line $y = wx + c$ can't hit all three. Write the error you
     want to minimise as a function of $w$ and $c$. → $\sum_i (y_i - wx_i - c)^2$. Wrong: "the sum of
     errors $\sum (y_i - \hat y_i)$" → Follow-up: a line far above one point and far below another
     can make that sum 0. Is that a good fit?
  2. Q: Stack the points as $y \in \mathbb{R}^3$ and the inputs as $X$ with a column of ones. As $w$
     and $c$ vary, the predictions $Xw$ trace out what shape inside $\mathbb{R}^3$? → A plane (the
     column space of $X$). Wrong: "a line" → Follow-up: how many free parameters are there, and how
     many dimensions does that give the set of predictions?
  3. Q: The closest point on a plane to $y$ is found how? → Drop a perpendicular: the residual
     $y - Xw$ is orthogonal to the plane, so $X^\top(y - Xw) = 0$, the normal equations. Wrong: "move
     straight down along the last axis" → Follow-up: in 2D, is the closest point on a line to a point
     found by moving vertically or by moving perpendicular to the line?
  4. Q: Now add a column that is exactly 2.54 times another. How many solutions do the normal
     equations have? → Infinitely many: $X^\top X$ is singular. Wrong: "one, it just has more
     columns" → Follow-up: height in cm is 2.54 times height in inches. If $w_{\text{cm}}$ rises by 1
     and $w_{\text{in}}$ falls by 2.54, do the predictions change?
- Outline:
  - Model $\hat y = Xw$ with a column of ones for the intercept; loss is mean squared error, which is
    Gaussian maximum likelihood (`math.mle`).
  - Gradient $\frac{2}{n}X^\top(Xw - y)$; setting it to zero gives the normal equations.
  - Geometry: $Xw^*$ is the projection of $y$ onto the column space of $X$; the residual is
    orthogonal to every column (`math.vectors`).
  - Solve with `np.linalg.lstsq` (QR or SVD), never `inv(X.T @ X)`: $\kappa(X^\top X) = \kappa(X)^2$.
  - Features enter linearly but can be any functions of the input (`ml.features`).
  - $R^2 = 1 - SS_{\text{res}}/SS_{\text{tot}}$; residual plots reveal structure the model missed.
  - Collinear features make $X^\top X$ singular; the pseudoinverse picks the minimum-norm solution;
    ridge (`ml.regularization`) makes it unique.
- Lab: Worked prediction. Predict first: "Where will the least-squares line pass for $(0, 1)$,
  $(1, 3)$, $(2, 4)$, and will the residuals sum to zero?" → $y = 1.5x + 1.167$; residuals
  $(-0.167, 0.333, -0.167)$ sum to zero and are orthogonal to $x$, because the fit has an intercept.
  A 3D figure shows $y$, the plane spanned by $X$'s columns, and the perpendicular drop.
- Practice (hardest first):
  1. [derivation-to-number] (O1, O2) Points (0, 1), (1, 2), (2, 2), (3, 4). Least-squares slope and intercept?
     → 0.9 and 0.9.
  2. [numeric] (O4) $R^2$ of that fit. → $1 - 0.70/4.75 = 0.853$ (tolerance 0.003).
  3. [find-the-bug] (O5) Which line makes the fit ill-posed?
     ```python
     X = np.column_stack([np.ones(n), height_cm, height_in])   # line 1
     w = np.linalg.inv(X.T @ X) @ X.T @ y                      # line 2
     pred = X @ w                                               # line 3
     ```
     → Line 1: `height_in = height_cm / 2.54`, so the columns are collinear and $X^\top X$ is singular.
     Line 2 then fails or returns huge cancelling weights. Distractors: line 2 — `inv` is the wrong
     tool, but swapping in `lstsq` only picks the minimum-norm solution among infinitely many; the
     weights are still not identified until line 1 drops a column. Line 3 — computing predictions is
     fine.
  4. [numeric] (O5) $X$ has condition number 1,000. Condition number of $X^\top X$? → $10^6$.
  5. [multi-select] (O3) Least-squares residuals with an intercept column: sum to zero; are orthogonal to
     every feature column; are normally distributed; are all smaller than 1. → First two.
     Distractors: normally distributed — an assumption you may check, not a consequence. Smaller than
     1 — depends on the units of $y$.
  6. [free recall] (O1, O3) Why is the residual orthogonal to the columns of $X$?
- Review cards:
  - Normal equations? → $X^\top Xw = X^\top y$.
  - Geometric meaning of least squares? → Projection of $y$ onto the column space of $X$.
  - Why not `inv(X.T @ X)`? → It squares the condition number and loses accuracy; use `lstsq`.
  - What would happen to the fit if two features were exactly proportional? → Infinitely many weight
    vectors give the same predictions; the closed form is singular.
- Build: `fit_ols(X, y)` via `lstsq` and `r2(y, yhat)`. Auto-checked against scikit-learn's
  `LinearRegression` on five datasets; property: $\|X^\top r\| < 10^{-8}\cdot\|X\|\|y\|$. (~45 min)
- Sources:
  - Hastie, T., Tibshirani, R., & Friedman, J. (2009). *The Elements of Statistical Learning*, 2nd ed.
    Springer. Ch. 3.
  - Strang, G. (2016). *Introduction to Linear Algebra*, 5th ed. Ch. 4 (projections and least
    squares).
  - Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. §3.1.

### `ml.gradient-descent` — Step size is a stability limit, not a taste
- Path: spine
- Promise: You can implement batch and minibatch gradient descent, compute the largest stable
  learning rate for a quadratic loss, and predict how feature scaling and batch size change
  convergence.
- Minutes: read 22 · practice 18
- Prerequisites: `ml.linear-regression`, `math.gradients`, `math.eigen`, `math.expectation`
- Objectives:
  - O1: Implement batch gradient descent for linear regression and verify it reaches the closed-form
    solution.
  - O2: Compute the largest stable learning rate $2/\lambda_{\max}$ from the loss Hessian, and the
    steps needed from $\lambda_{\min}$.
  - O3: Predict the effect of standardising features on the condition number and on convergence.
  - O4: Implement minibatch SGD and compute how gradient noise scales with batch size.
  - O5: Tell divergence from slow convergence from a loss curve.
- Hook: House prices from area in m² (around 100) and number of rooms (around 3), plus an intercept
  column. Unscaled, the Hessian's condition number is about $10^5$: gradient descent needs on the
  order of $10^5$ steps per factor-of-$e$ reduction in error, close to a million for a 1,000-fold
  cut. Standardise both features and the same fit takes about 50 steps.
- Socratic sequence:
  1. Q: For MSE, $L(w)$ is a quadratic bowl with Hessian $H = \frac2n X^\top X$. Along an eigenvector
     with eigenvalue $\lambda$, one gradient step multiplies the error by what? → $(1 - \eta\lambda)$.
     Wrong: "by $\eta$" → Follow-up: in 1D, $L = \tfrac\lambda2 e^2$ and the gradient is $\lambda e$.
     Write $e - \eta\lambda e$.
  2. Q: Eigenvalues 8 and 0.5. Which one limits the learning rate, and to what? → 8: $|1 - 8\eta| < 1$
     gives $\eta < 0.25$. Wrong: "0.5, it's the slow one" → Follow-up: with $\eta = 1$, what is
     $1 - 8\eta$? What happens to that error after three steps?
  3. Q: With $\eta = 0.2$, how many steps to shrink the error along the $\lambda = 0.5$ direction
     1,000-fold? → $(0.9)^t = 10^{-3}$, so about 66. Wrong: "a few, the learning rate is near its
     maximum" → Follow-up: compute $1 - 0.2\cdot0.5$. How fast is that?
  4. Q: The two eigenvalues come from features measured on very different scales. What could you do
     to the features, before training, to bring them together? → Standardise: zero mean and unit
     variance shrink $\kappa$ toward 1. Wrong: "lower the learning rate" → Follow-up: does lowering
     $\eta$ speed up the slow direction or slow it further?
  5. Q: Instead of all $n$ examples, you estimate the gradient from 64. Is the estimate right on
     average? How noisy is it? → Unbiased; its standard deviation falls as $1/\sqrt{64}$. Wrong:
     "biased, it ignores most of the data" → Follow-up: what is the expected value of the mean of a
     random sample?
- Outline:
  - Update $w \leftarrow w - \eta\nabla L$; for MSE the loss is quadratic with Hessian
    $\frac2nX^\top X$.
  - Each eigen-direction evolves as $(1 - \eta\lambda_i)^t$: diverge unless $\eta < 2/\lambda_{\max}$;
    the slowest direction needs about $\kappa$ steps per factor of $e$.
  - Standardising features shrinks $\kappa$; this is why you scale inputs, and part of why
    normalisation layers help deep nets (`dl.normalization`).
  - Minibatch gradients are unbiased Monte Carlo estimates with variance $\propto 1/B$
    (`math.expectation`).
  - With constant $\eta$, SGD keeps bouncing near the minimum; decay $\eta$ or average iterates
    (Robbins & Monro 1951).
  - Larger batches cut noise; the linear-scaling rule for the learning rate holds up to a critical
    batch size (Goyal et al. 2017; McCandlish et al. 2018).
  - Stop on validation loss, not training loss (`ml.generalization`).
- Lab: `gradient-descent-3d` (`house-prices`). Predict first: "Unscaled house-price features, plain
  gradient descent from zero at $\eta = 1/\lambda_{\max}$: how many steps to cut the error
  1,000-fold: 50, 50,000 or a million? And after standardising?" → About a million (763,814;
  $\kappa = 1.12\times10^5$), then about 50 (47; $\kappa = 10$). Then the learner toggles
  standardisation, sets $\eta$ and the gradient-noise level, and watches the path across the MSE
  surface.
- Practice (hardest first):
  1. [derivation-to-number] (O2) MSE with $\frac1nX^\top X = \operatorname{diag}(4, 0.25)$. Largest stable
     $\eta$, and the steps needed at $\eta = 0.2$ to cut the error along the flat direction 1,000-fold?
     → $H = \operatorname{diag}(8, 0.5)$; $\eta < 0.25$; 66 steps (tolerance ±1).
  2. [find-the-bug] (O4) `X` is sorted by class label.
     ```python
     for epoch in range(E):
         for i in range(0, n, B):                 # line 2
             xb, yb = X[i:i+B], y[i:i+B]          # line 3
             w -= lr * grad(w, xb, yb)            # line 4
     ```
     → Line 2: it walks the data in sorted order, so each batch holds one class and the gradient
     swings between classes. Iterate over `rng.permutation(n)` each epoch. Distractors: line 3 —
     slicing is fine once the order is shuffled. Line 4 — the update is correct.
  3. [numeric] (O1) Points $(0, 1)$, $(1, 3)$, $(2, 4)$. Fit $y = wx + c$ by batch gradient descent on
     $L = \frac1n\sum_i (wx_i + c - y_i)^2$ from $w = c = 0$ with $\eta = 0.1$. What are $w$ and $c$
     after one step, and what values must your loop reach? → Gradients $-7.333$ and $-5.333$, so
     $w = 0.733$, $c = 0.533$ (tolerance 0.001). The loop must reach the `lstsq` solution
     $w = 1.5$, $c = 1.167$ (within $10^{-3}$ after 71 steps; $\eta = 0.1$ is below
     $2/\lambda_{\max} = 0.419$).
  4. [numeric] (O4) Per-example gradient standard deviation 1.0. Batch size for a standard deviation of
     0.0625? → 256.
  5. [choice] (O5) A loss curve oscillates with growing amplitude and reaches `inf`. Cause? → $\eta$ above
     $2/\lambda_{\max}$. Distractors: $\eta$ too small — that gives a slow, smooth decline. Normal SGD
     noise — noise does not grow without bound. A bad batch — gives one spike, then recovery.
  6. [choice] (O3) Why standardise features before gradient descent on linear regression? → It reduces the
     condition number, so one learning rate suits all directions. Distractors: it changes the optimal
     predictions — ordinary least squares predictions are unchanged by rescaling. It prevents
     overfitting — scaling is not regularisation. The closed form requires it — `lstsq` does not.
  7. [free recall] (O4) Why does SGD with a constant learning rate never settle exactly at the minimum?
- Review cards:
  - Stability bound for gradient descent on a quadratic? → $\eta < 2/\lambda_{\max}(H)$.
  - Steps needed, roughly? → On the order of $\kappa = \lambda_{\max}/\lambda_{\min}$ per factor of $e$.
  - Minibatch gradient noise vs batch size? → Standard deviation $\propto 1/\sqrt B$.
  - What would happen if you trained on unshuffled, class-sorted data? → Each batch pulls toward one
    class; the loss oscillates and convergence suffers.
- Build: `gd_fit` and `sgd_fit` for linear regression, plus two experiments: steps to reach within
  1% of the `lstsq` loss before and after standardising, and the spread of the loss over the last
  100 steps of constant-$\eta$ SGD at batch sizes 1, 16 and 256. Auto-checked: gradient descent
  matches `lstsq` to $10^{-6}$; the standardised run needs at least 100× fewer steps; the reported
  spread falls as the batch grows. (`math.gradients` already has the learner find the divergence
  threshold.) (~60 min)
- Sources:
  - Robbins, H., & Monro, S. (1951). A stochastic approximation method. *Annals of Mathematical
    Statistics*, 22(3).
  - Bottou, L., Curtis, F. E., & Nocedal, J. (2018). Optimization methods for large-scale machine
    learning. *SIAM Review*, 60(2). arXiv:1606.04838.
  - Goyal, P., et al. (2017). Accurate, large minibatch SGD: Training ImageNet in 1 hour.
    arXiv:1706.02677.
  - McCandlish, S., Kaplan, J., Amodei, D., & OpenAI Dota Team (2018). An empirical model of
    large-batch training. arXiv:1812.06162.

### `ml.logistic-regression` — A linear score squashed into a probability
- Path: spine
- Promise: You can derive the logistic-regression gradient, implement it from scratch, and predict
  its behaviour on outliers and on separable data.
- Minutes: read 22 · practice 18
- Prerequisites: `ml.gradient-descent`, `math.mle`, `math.derivatives`
- Objectives:
  - O1: Derive $\partial L/\partial z = p - y$ for binary cross-entropy with a sigmoid output.
  - O2: Implement logistic regression with gradient descent and run one update by hand.
  - O3: Compute a predicted probability, a loss and the decision boundary for given weights.
  - O4: Explain why squared error is a poor loss for classification.
  - O5: Predict what happens to the weights on linearly separable data without regularisation.
- Hook: Fit least squares to 0/1 labels, then add one correctly labelled point far out at $x = 100$.
  The line tilts and now misclassifies points near the boundary that it got right before. Logistic
  regression barely moves: a confident, correct prediction has almost no loss left to reduce.
- Socratic sequence:
  1. Q: A linear model outputs $z = w^\top x + b$, any real number. You need a probability in
     $(0, 1)$. Name a function that maps the reals onto $(0, 1)$, increasing, with 0 mapping to 0.5. →
     The sigmoid $\sigma(z)$. Wrong: "clip $z$ to $[0, 1]$" → Follow-up: after clipping, what is the
     gradient for every $z > 1$?
  2. Q: Which loss? From `math.mle`, labels are Bernoulli. Write the negative log-likelihood of one
     example. → $-[y\ln p + (1 - y)\ln(1 - p)]$. Wrong: "$(y - p)^2$" → Follow-up: squared error is
     the NLL of which noise model? Are 0/1 labels Gaussian?
  3. Q: Differentiate that loss with respect to $z$, using $\sigma' = \sigma(1 - \sigma)$. → $p - y$.
     Wrong: "$(p - y)\,p(1 - p)$" → Follow-up: that is the gradient of squared error through a
     sigmoid. Evaluate it at $p = 0.001$, $y = 1$. Will a confidently wrong model learn?
  4. Q: The data are perfectly separable. Can the loss reach exactly 0? What happens to $\|w\|$? →
     Only as $\|w\| \to \infty$: gradient descent keeps growing the weights. Wrong: "it stops at a
     finite $w$ with zero loss" → Follow-up: for any finite $w$, is $\sigma(w^\top x)$ ever exactly 1?
- Outline:
  - Score $z = w^\top x + b$; probability $p = \sigma(z)$; the log-odds are linear in $x$.
  - Loss: Bernoulli NLL, binary cross-entropy (`math.mle`).
  - Gradient $(p - y)x$, the same form as linear regression's; the sigmoid derivative cancels.
  - The loss is convex in $w$, so gradient descent finds the global optimum when one exists.
  - Decision boundary $w^\top x + b = 0$ is a hyperplane; the 0.5 threshold is a choice
    (`ml.evaluation`).
  - On separable data the optimum is at infinity; regularisation or early stopping keeps $w$ finite.
  - Compute in logits with a log-sigmoid / BCE-with-logits for stability (`code.floating-point`).
- Lab: `decision-boundary`. Predict first: "Add a correctly labelled point at $x = 100$. Which
  boundary moves more, least squares or logistic?" Then the learner adds the point and runs both fits
  on a 2-D dataset with a probability heat map.
- Practice (hardest first):
  1. [derivation-to-number] (O1, O2) $w = (0, 0)$, $b = 0$, one example $x = (1, 2)$, $y = 1$, $\eta = 0.5$.
     After one gradient step, what probability does the model give this example? → $w = (0.25, 0.5)$,
     $b = 0.25$, $p = \sigma(1.5) = 0.818$ (tolerance 0.002).
  2. [numeric] (O3) $w = (2, -1)$, $b = -0.5$, $x = (1, 1)$, $y = 0$. Binary cross-entropy? →
     $-\ln(1 - \sigma(0.5)) = 0.974$ (tolerance 0.003).
  3. [choice] (O4) Why is squared error with a sigmoid a poor classification loss? → Its gradient
     $(p - y)p(1 - p)x$ vanishes when the model is confidently wrong. Distractors: it can't be
     computed on 0/1 labels — it can. It isn't differentiable — it is. It always overfits — the loss
     choice doesn't decide that.
  4. [predict-output] (O5) Logistic regression, no regularisation, perfectly separable data, 10,000
     gradient steps. Training loss and $\|w\|$? → Loss approaches 0 slowly; $\|w\|$ keeps growing.
  5. [cloze] (O3) $\ln\frac{p}{1-p} =$ __. → $w^\top x + b$.
  6. [free recall] (O1, O2) Write the batch gradient of logistic regression.
- Review cards:
  - Gradient of BCE with respect to the logit? → $p - y$.
  - What is linear in logistic regression? → The log-odds.
  - Why not squared error for classification? → Vanishing gradient when confidently wrong; wrong
    noise model.
  - What would happen to the weights on separable data with no regularisation? → They grow without
    bound.
- Build: `LogisticRegression` in NumPy with BCE-with-logits and optional L2. Auto-checked: within
  $10^{-4}$ of scikit-learn's coefficients at matched regularisation (intercept unpenalised) on three
  datasets; held-out accuracy above a per-dataset threshold. (~60 min)
- Sources:
  - Cox, D. R. (1958). The regression analysis of binary sequences. *Journal of the Royal
    Statistical Society, Series B*, 20(2).
  - Hastie, T., et al. (2009). *The Elements of Statistical Learning*, 2nd ed. §4.4.
  - Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. §4.3.2.

### `ml.multiclass` — Softmax regression: K classes, one gradient
- Path: spine
- Promise: You can compute softmax probabilities and cross-entropy for $K$ classes, implement softmax
  regression, and predict the effect of temperature.
- Minutes: read 18 · practice 15
- Prerequisites: `ml.logistic-regression`, `math.matrix-calculus`
- Objectives:
  - O1: Compute softmax probabilities, the cross-entropy and its gradient for given logits.
  - O2: Implement softmax regression with the batch gradient $X^\top(P - Y)/n$.
  - O3: Show that softmax with two classes reduces to the sigmoid of the logit difference.
  - O4: Predict the effect of dividing logits by a temperature, and choose between softmax and
    independent sigmoids.
- Hook: Softmax regression on MNIST (784 pixels, 10 classes, 7,850 parameters, no hidden layer) gets
  about 92% test accuracy. Every MNIST network in Phase 3 has to beat that.
- Socratic sequence:
  1. Q: You have one score per class, $z = (1, 2, 3)$. Turn them into probabilities that are positive,
     sum to 1, and keep the order. → $e^{z_k}/\sum_j e^{z_j}$: (0.09, 0.24, 0.67). Wrong: "divide by
     the sum, (1/6, 2/6, 3/6)" → Follow-up: what does that give for $z = (-1, 0, 1)$?
  2. Q: Add 100 to every logit. Do the probabilities change? → No: the shared factor $e^{100}$
     cancels. Wrong: "yes, the largest grows" → Follow-up: write $e^{z_k+100}/\sum_j e^{z_j+100}$ and
     factor out $e^{100}$.
  3. Q: With two classes, logits $(z_0, z_1)$. Write $p_1$ in terms of $z_1 - z_0$ only. →
     $\sigma(z_1 - z_0)$: logistic regression is softmax regression with $K = 2$. Wrong: "you need
     both logits" → Follow-up: by step 2, you may subtract $z_0$ from both. What is left?
  4. Q: Divide every logit by 2. Sharper or flatter? → Flatter: (0.19, 0.31, 0.51). Wrong:
     "unchanged, softmax normalises" → Follow-up: compute softmax of (1, 0) and of (0.5, 0). Equal?
- Outline:
  - Logits $z = Wx + b \in \mathbb{R}^K$; $p = \operatorname{softmax}(z)$.
  - Loss $-\ln p_y$; gradient with respect to logits $p - \text{onehot}(y)$ (`math.matrix-calculus`).
  - Batch gradient $\partial L/\partial W = (P - Y)^\top X/n$.
  - Shift invariance: one logit's worth of parameters is redundant; with $K = 2$ this is logistic
    regression.
  - Temperature $\operatorname{softmax}(z/T)$: $T \to 0$ gives argmax, $T \to \infty$ uniform
    (`tf.sampling`).
  - Multi-label problems need $K$ independent sigmoids, not one softmax.
- Lab: `decision-boundary` in multiclass mode. Predict first: "With three classes and a linear
  model, what shape are the regions: curved, or straight-edged wedges?" Then the learner trains
  softmax regression on three 2-D clusters and sees piecewise-linear boundaries.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Logits $(1, 2, 3)$, true class index 1 (the middle one). Loss and the
     gradient entry for the third logit? → Loss $= 1.408$; gradient $= 0.665$ (tolerances 0.003).
  2. [numeric] (O4) Logits $(1, 2, 3)$ at temperature $T = 2$. Probability of the third class? → 0.506
     (tolerance 0.003).
  3. [numeric] (O2) Parameters of softmax regression on 32×32×3 images with 100 classes. →
     $3072\cdot100 + 100 = 307{,}300$.
  4. [choice] (O4) Labels can co-occur (an image is both "cat" and "outdoor"). Output layer? → $K$ sigmoids
     with binary cross-entropy. Distractors: softmax — forces classes to compete for one unit of
     probability. Softmax then threshold at 0.5 — the probabilities sum to 1, so two labels can never both
     exceed 0.5. Softmax with MSE —
     still forces competition.
  5. [free recall] (O3) Why can you subtract any constant from all logits?
- Review cards:
  - Softmax-cross-entropy gradient with respect to logits? → $p - \text{onehot}(y)$.
  - Softmax with $K = 2$? → Sigmoid of the logit difference.
  - Effect of temperature $T > 1$? → Flatter distribution.
  - What would happen if you used a softmax for a multi-label task? → Labels would compete; the model
    could not say "both" with high confidence.
- Build: softmax regression in NumPy on MNIST. Auto-checked: test accuracy ≥ 91%; gradient check
  passes at a random parameter setting. (~60 min)
- Sources:
  - Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. §4.3.4.
  - Goodfellow, I., et al. (2016). *Deep Learning*. §6.2.2.3.
  - LeCun, Y., Bottou, L., Bengio, Y., & Haffner, P. (1998). Gradient-based learning applied to
    document recognition. *Proceedings of the IEEE*, 86(11).

### `ml.features` — Scaling, encoding, and the basis-expansion trick
- Path: spine
- Promise: You can prepare numeric and categorical features without leaking information, and fit
  nonlinear relationships with a linear model by expanding features.
- Minutes: read 20 · practice 15
- Prerequisites: `ml.gradient-descent`
- Objectives:
  - O1: Standardise features with training-set statistics only and apply them to new data.
  - O2: Encode categorical variables (one-hot, hashing, target encoding) and state each one's risks.
  - O3: Expand features (polynomials, interactions) and count the resulting features.
  - O4: Handle missing values with imputation plus an indicator, and log-transform heavy tails.
- Hook: A linear model can fit $y = x^2$ exactly if you give it $x^2$ as a feature. Degree-3
  polynomial features on 100 raw inputs give $\binom{103}{3} = 176{,}851$ features. That count is why
  learned features (neural networks) replaced hand-built ones.
- Socratic sequence:
  1. Q: Data follow $y = x^2$. Can "linear regression" fit them exactly? → Yes, with $x^2$ as a
     feature: linear means linear in the weights. Wrong: "no, the relationship is curved" →
     Follow-up: write $\hat y = w_1 x + w_2 x^2$. Is $\hat y$ linear in $w_1$ and $w_2$?
  2. Q: How many features does a full degree-2 expansion of 20 inputs have, counting the bias? →
     $\binom{22}{2} = 231$. And degree 3 of 100 inputs? → 176,851. Wrong: "$20 \times 2 = 40$" →
     Follow-up: you forgot the cross terms. How many products $x_ix_j$ with $i \le j$ are there?
  3. Q: You compute the mean and standard deviation for scaling on the whole dataset, then split.
     What has the training set learned about the test set? → Its mean and spread: a leak. Wrong:
     "nothing, it's only two numbers" → Follow-up: the test set contains a few extreme values from
     next month. Whose statistics did your training features absorb?
  4. Q: A "city" column has 50,000 values. You encode it as integers 0–49,999 for a linear model.
     What does the model now believe about city 40,000 versus city 2? → That city 40,000 has 20,000
     times the effect: a false order. Wrong: "nothing, it's just a label" → Follow-up: the model
     multiplies the feature by one weight. What does that weight do to city 40,000?
- Outline:
  - Linear in parameters, not in inputs: $\phi(x)$ can be any fixed functions.
  - Standardise with training mean and standard deviation; apply the same transform to validation and
    test (`ml.validation`).
  - One-hot for nominal categories (drop one level when there is an intercept); hashing or learned
    embeddings for high cardinality (`tf.embeddings`).
  - Target encoding leaks the label unless computed out-of-fold.
  - Missing values: impute and add a missing-indicator; missingness is often signal.
  - Polynomial expansion grows as $\binom{d+k}{k}$. The two escapes are kernels (`ml.svm`) and
    learned features (`dl.mlp`).
  - Log-transform heavy-tailed positive features such as prices and counts.
- Lab: Worked prediction with a code cell. Predict first: "15 points from $\sin 2\pi x$ plus noise
  ($\sigma = 0.2$). Raise the polynomial degree from 1 to 12. Which degree gives the lowest error on
  200 held-out points?" → Degrees 3–6 tie (held-out RMSE 0.22–0.24, against 0.62 at degree 1); past
  them the error climbs to 0.49 at 7, 0.91 at 9 and 6.06 at 12, while training RMSE keeps falling to
  0.045. Over 200 seeds the best degree is 3 in 124 and lies in 3–6 in 193. The learner then
  changes the seed and the number of points (setting up `ml.generalization`).
- Practice (hardest first):
  1. [find-the-bug] (O1)
     ```python
     mu, sd = X.mean(0), X.std(0)                    # line 1
     X_std = (X - mu) / sd                            # line 2
     X_tr, X_te, y_tr, y_te = split(X_std, y)         # line 3
     ```
     → Line 1: statistics computed on all rows before the split leak test information into
     training; split first, fit `mu`, `sd` on `X_tr`. Distractors: line 2 — the formula is right.
     Line 3 — splitting is right, but it happens too late.
  2. [numeric] (O3) Features in a full degree-2 expansion of 20 inputs, including the bias. → 231.
  3. [choice] (O2) Why is encoding a 50,000-value "city" column as an integer wrong for a linear model? →
     It imposes an order and a proportional effect that do not exist. Distractors: integers overflow —
     50,000 fits in any integer type. Linear models cannot take integer inputs — they can. It uses too much memory
     — it uses less than one-hot.
  4. [predict-output] (O1) After standardising with training statistics, the mean of each test feature
     is: → close to 0 but not exactly 0. Distractors: exactly 0 — only the data used to compute the
     mean is centred exactly. Exactly 1 — confuses mean with standard deviation.
  5. [free recall] (O4) Why add a missing-value indicator instead of only imputing the mean?
- Review cards:
  - Count of features in a degree-$k$ polynomial expansion of $d$ inputs (with bias)? →
    $\binom{d+k}{k}$.
  - Where do scaling statistics come from? → The training split only.
  - Target encoding risk? → Leaks the label unless computed out-of-fold.
  - What would happen if a high-cardinality category were one-hot encoded and a new value appeared
    at test time? → It needs a rule (all zeros or an "unknown" column); otherwise the pipeline breaks.
- Build: `Standardizer.fit/transform`, `OneHot.fit/transform` (unknown category → all zeros) and
  `poly_features(X, k)`. Auto-checked: `transform` never refits; unknown categories handled; feature
  count equals $\binom{d+k}{k}$. (~45 min)
- Sources:
  - Hastie, T., et al. (2009). *The Elements of Statistical Learning*, 2nd ed. Ch. 5.
  - Weinberger, K., Dasgupta, A., Langford, J., Smola, A., & Attenberg, J. (2009). Feature hashing for
    large scale multitask learning. *ICML 2009*.
  - scikit-learn documentation: *Preprocessing data*.

### `ml.generalization` — The only score that counts is on data you never touched
- Path: spine
- Promise: You can split data for its purpose, diagnose underfitting and overfitting from curves,
  decompose error into bias and variance, and say what double descent does and does not change.
- Minutes: read 22 · practice 15
- Prerequisites: `ml.features`, `math.uncertainty`
- Objectives:
  - O1: State what the training, validation and test sets are each for, and what reusing the test set
    does.
  - O2: Diagnose underfitting and overfitting from training and validation curves.
  - O3: Decompose expected squared error into bias², variance and noise for a simple estimator, and
    find the shrinkage that minimises it.
  - O4: Predict how training-set size and model capacity move validation error.
  - O5: Describe double descent and why it does not remove the need for validation.
- Hook: A degree-15 polynomial through 16 noisy points has zero training error: it passes through
  every point and swings wildly between them. The straight line misses every point and predicts new
  ones better.
- Socratic sequence:
  1. Q: Two models: A has training error 0.02 and validation error 0.45; B has 0.28 and 0.30. Which do
     you ship, and what is wrong with A? → B; A memorised the training data (overfitting). Wrong:
     "A, it learned the data better" → Follow-up: which number estimates the error on next month's
     data?
  2. Q: Estimate a quantity whose true value is 1 from 10 noisy readings (noise variance 1). You
     report $\lambda\bar y$. With $\lambda = 1$, what are the bias and variance? With $\lambda = 0.9$?
     → $\lambda = 1$: bias 0, variance 0.1, total 0.1. $\lambda = 0.9$: bias −0.1 (squared 0.01),
     variance $0.81\times0.1 = 0.081$, total 0.091: the biased estimator wins. Wrong: "unbiased is
     always best" → Follow-up: add bias² and variance for each. Which is smaller?
  3. Q: Which $\lambda$ minimises $(\lambda - 1)^2 + 0.1\lambda^2$? → $\lambda = 1/1.1 = 0.909$:
     accepting a little bias buys a larger cut in variance. That is what regularisation does. Wrong:
     "1" → Follow-up: differentiate and set to zero.
  4. Q: You tune 200 configurations on the validation set and the best scores 3 points above the test
     score. Why? → You selected the luckiest configuration on that validation set; its score is
     biased upward. Wrong: "the test set is harder" → Follow-up: if all 200 configurations were
     equally good, would the best validation score still exceed their true score?
- Outline:
  - The goal is low error on the deployment distribution, estimated on held-out data.
  - Train to fit; validate to choose; test once at the end. A reused test set becomes a validation set.
  - Underfitting: both errors high. Overfitting: training low, validation rising. The gap estimates
    variance.
  - For squared error: expected error = bias² + variance + noise.
  - Learning curves: more data shrinks variance and does nothing for bias.
  - Parameter count is a weak proxy for capacity: deep nets can fit random labels (Zhang et al. 2017)
    and still generalise on real labels. The classical story is incomplete.
  - Double descent: test error can fall again past the interpolation threshold (Belkin et al. 2019;
    Nakkiran et al. 2020). Explanations are partial; validate anyway.
  - Distribution shift: the validation set must look like deployment, not like what was convenient
    to collect.
- Lab: Worked prediction with a code cell. Predict first: "16 evenly spaced points from
  $\sin 2\pi x$; draw fresh noise ($\sigma = 0.2$) 20 times and refit. Which degree's curves spread
  out the most: 1, 3 or 15?" → Degree 15, by far: averaged over $[0, 1]$, its variance is about 88
  and its curves reach about ±80 near the ends. Degree 1 misses consistently (squared bias 0.21,
  variance 0.006); degree 3 is close on both (0.006 and 0.010). A figure overlays the 20 fits per
  degree.
- Practice (hardest first):
  1. [derivation-to-number] (O3) Estimator $\lambda\bar y$ from $n = 10$ readings of a true value 1 with
     noise variance 1. Find the $\lambda$ that minimises expected squared error against the true
     value. → 0.909 (tolerance 0.002).
  2. [short design answer] (O1) You tuned 200 configurations on validation; test accuracy is 3 points
     below the best validation score. Explain and fix. → Rubric: selection bias (the maximum of many
     noisy scores overestimates); keep the test set untouched until the end; use a second held-out
     set or nested cross-validation for model selection; report the test score as the estimate.
  3. [short design answer] (O5) A colleague fits minimum-norm regressions on $p$ random ReLU features
     to $n = 100$ noisy points. Median test MSE over 10 seeds: 0.61 at $p = 20$, 36 at $p = 100$,
     0.87 at $p = 1{,}000$. They propose always using the largest $p$ and dropping the validation
     set. Respond. → Rubric: the peak sits at the interpolation threshold $p \approx n$, where the
     fit is forced through the noise by a nearly singular system; past it, the minimum-norm solution
     gets smoother and error falls again (double descent). But here the second descent still loses
     to $p = 20$, its depth depends on noise, data size and regularisation, and tuned ridge removes
     the peak; so choose $p$ and $\lambda$ on validation. Zero credit for "bigger is always better"
     or for treating the peak as a bug.
  4. [multi-select] (O4) Which reduce variance? More training data; L2 regularisation; a bigger model;
     bagging; training longer. → More data, L2, bagging. Distractors: bigger model — adds capacity and
     usually variance (outside the double-descent regime). Training longer — moves further toward
     fitting noise.
  5. [choice] (O2) Training error 0.02 and falling, validation 0.45 and rising. Next step? → Regularise,
     get more data, or stop earlier. Distractors: a bigger model — makes overfitting worse. Train
     longer — validation is already rising. Raise the learning rate — does not address the gap.
  6. [free recall] (O1) What is each of the train, validation and test sets for?
- Review cards:
  - Bias–variance decomposition? → Expected squared error = bias² + variance + noise.
  - What does more data fix? → Variance, not bias.
  - Why touch the test set only once? → Every decision made on it biases it upward.
  - What would happen if you picked the best of 200 configurations by test score? → The reported score
    would be optimistically biased; you would ship on luck.
- Build: polynomial degrees 1–15 × five training-set sizes; produce validation and learning curves.
  Auto-checked: best degree within ±1 of the grader's on a hidden seed; curve data logged as JSON with
  labelled axes. (~60 min)
- Sources:
  - Hastie, T., et al. (2009). *The Elements of Statistical Learning*, 2nd ed. Ch. 7.
  - Geman, S., Bienenstock, E., & Doursat, R. (1992). Neural networks and the bias/variance dilemma.
    *Neural Computation*, 4(1).
  - Zhang, C., Bengio, S., Hardt, M., Recht, B., & Vinyals, O. (2017). Understanding deep learning
    requires rethinking generalization. *ICLR 2017*. arXiv:1611.03530.
  - Belkin, M., Hsu, D., Ma, S., & Mandal, S. (2019). Reconciling modern machine-learning practice and
    the classical bias–variance trade-off. *PNAS*, 116(32). arXiv:1812.11118.
  - Nakkiran, P., et al. (2020). Deep double descent: Where bigger models and more data hurt.
    *ICLR 2020*. arXiv:1912.02292.

### `ml.regularization` — Pay a little bias for a large cut in variance
- Path: spine
- Promise: You can add L2 and L1 penalties, solve ridge in closed form, predict which penalty gives
  sparse weights, and choose the penalty strength by validation.
- Minutes: read 20 · practice 17
- Prerequisites: `ml.generalization`, `math.bayes`
- Objectives:
  - O1: Add L2 (ridge) and L1 (lasso) penalties to a loss and compute their gradients or
    subgradients.
  - O2: Derive ridge's closed form $(X^\top X + \lambda I)^{-1}X^\top y$ and show it removes
    collinearity.
  - O3: Predict that L1 produces exact zeros and L2 does not, and explain why from the geometry.
  - O4: Interpret L2 as a Gaussian prior (MAP) and early stopping as implicit regularisation.
  - O5: Choose λ on a log-spaced validation grid.
- Hook: Height in cm and height in inches as two features: least squares has infinitely many
  solutions: if $(1, 0)$ fits, so does $w = (1 + 10^6,\ -2.54\times10^6)$, because adding any
  multiple of $(1, -2.54)$ leaves every prediction unchanged. Add $0.01\|w\|^2$ and the solution
  becomes unique and small.
- Socratic sequence:
  1. Q: With collinear cm and inch columns, the weights $(1 + 10^6, -2.54\times10^6)$ and $(1, 0)$
     give the same predictions on the training data. Which would you trust on slightly noisy new
     data? → $(1, 0)$: huge cancelling weights amplify any noise. Wrong: "they are equivalent" →
     Follow-up: a new person's inch measurement is off by 0.1 inch. How much does each weight
     vector's prediction move? (Not at all for $(1, 0)$; by 254,000 for the other.)
  2. Q: Add $\lambda\|w\|^2$ to the loss. Among all weight vectors giving the same predictions, which
     does the penalty pick? → The smallest. Wrong: "it doesn't change which one" → Follow-up: compare
     the penalty on the two vectors in step 1.
  3. Q: 1-D ridge with no intercept: minimise $\sum(y_i - wx_i)^2 + \lambda w^2$. Solve for $w$. →
     $w = \sum x_iy_i/(\sum x_i^2 + \lambda)$. Wrong: "$\sum x_iy_i/\sum x_i^2 - \lambda$" →
     Follow-up: set the derivative to zero and collect the $w$ terms. Where does $\lambda$ land?
  4. Q: Penalties $|w_1| + |w_2| \le t$ and $w_1^2 + w_2^2 \le t^2$ draw a diamond and a circle. The
     loss contours are ellipses. Where does an ellipse usually first touch a diamond? → At a corner,
     where one weight is exactly 0. Wrong: "anywhere on the edge, like the circle" → Follow-up: a
     circle has no corners. Which shape has points sticking out along the axes?
- Outline:
  - Penalised loss $L(w) + \lambda\|w\|_2^2$ (ridge) or $+\lambda\|w\|_1$ (lasso).
  - Ridge closed form; $X^\top X + \lambda I$ is always invertible. In the SVD basis each direction is
    shrunk by $\sigma_i^2/(\sigma_i^2 + \lambda)$: weak directions most (`math.svd`).
  - L1's corners give exact zeros: feature selection.
  - MAP view: a Gaussian prior gives L2, a Laplace prior gives L1 (`math.bayes`).
  - Weight decay $w \leftarrow (1 - \eta\lambda)w - \eta\nabla L$ equals L2 for plain SGD, but not
    for Adam (`dl.optimizers`, AdamW).
  - Do not penalise the intercept; standardise features first or the penalty treats units unfairly.
  - Early stopping acts like L2 for gradient descent on a quadratic: cheap and common.
  - Choose λ on validation over a log grid such as $10^{-4}$ to $10^{2}$.
- Lab: Worked prediction with a code cell. Predict first: "On scikit-learn's diabetes data (442
  rows, 10 standardised features), as λ grows, which coefficients reach exactly zero: under L1, under
  L2, or neither?" → Only L1. Lasso sets its first coefficient to zero at λ ≈ 0.063, three by λ = 1,
  six by λ = 10, and all ten once λ passes $\|X^\top y\|_\infty/n = 45.2$. Ridge has no zero even at
  λ = $10^5$, where its largest coefficient is 0.20. A figure plots both coefficient paths.
- Practice (hardest first):
  1. [derivation-to-number] (O2) $x = (1, 2, 3)$, $y = (2, 4, 7)$, no intercept, loss
     $\sum(y - wx)^2 + w^2$ (λ = 1). Ridge $w$? → $31/15 = 2.067$ (least squares gives 2.214).
     Tolerance 0.003.
  2. [numeric] (O2) Ridge shrink factor along a direction where $X^\top X$ has eigenvalue 0.01, with
     λ = 1. → $0.01/1.01 = 0.0099$.
  3. [find-the-bug] (O1)
     ```python
     Xb = np.column_stack([np.ones(n), X])           # line 1: bias column first
     w = np.zeros(d + 1)                              # line 2
     loss = mse(Xb @ w, y) + lam * (w ** 2).sum()     # line 3
     ```
     → Line 3: the penalty includes the intercept `w[0]`, pulling predictions toward 0; use
     `(w[1:] ** 2).sum()`. Distractors: line 1 — a bias column is the right way to fit an intercept.
     Line 2 — zero initialisation is fine for a convex problem.
  4. [choice] (O3) Which penalty sets weights exactly to zero? → L1. Distractors: L2 with large λ — shrinks
     toward zero but never reaches it. Dropout — a different mechanism, no exact zeros in weights.
     Early stopping — stops movement; does not zero weights.
  5. [choice] (O5) You search λ over $10^{-4}, 10^{-3}, \dots, 10$ and validation error is lowest at
     λ = 10, the largest value tried. Next step? → Extend the grid upward (100, 1,000) until
     validation error rises again. Distractors: ship λ = 10 — the minimum may lie beyond the edge of
     the grid. Refine with a linear grid between 1 and 10 — λ acts on a log scale and the optimum may
     be above 10. Pick λ by training error — training error always prefers the smallest λ.
  6. [free recall] (O4) What prior does L2 correspond to, and what does λ say about it?
- Review cards:
  - Ridge closed form? → $(X^\top X + \lambda I)^{-1}X^\top y$.
  - Why does L1 give sparse solutions? → Its constraint region has corners on the axes.
  - L2 as a prior? → Gaussian, with variance inversely proportional to λ.
  - What would happen if you penalised the intercept? → Predictions would be pulled toward 0 even
    when the target's mean is far from 0.
- Build: ridge (closed form and gradient descent) and lasso (coordinate descent with
  soft-thresholding). Auto-checked against scikit-learn's `Ridge` and `Lasso` to $10^{-4}$;
  properties: the ridge weight norm decreases as λ grows; lasso returns all zeros once λ exceeds
  $\|X^\top y\|_\infty/n$ (with the scikit-learn objective scaling, standardised features). (~60 min)
- Sources:
  - Hoerl, A. E., & Kennard, R. W. (1970). Ridge regression: Biased estimation for nonorthogonal
    problems. *Technometrics*, 12(1).
  - Tibshirani, R. (1996). Regression shrinkage and selection via the lasso. *Journal of the Royal
    Statistical Society, Series B*, 58(1).
  - Friedman, J., Hastie, T., & Tibshirani, R. (2010). Regularization paths for generalized linear
    models via coordinate descent. *Journal of Statistical Software*, 33(1).
  - Hastie, T., et al. (2009). *The Elements of Statistical Learning*, 2nd ed. §3.4.

### `ml.validation` — Leakage: how a model scores 0.99 offline and fails in production
- Path: spine
- Promise: You can design a validation scheme that predicts production performance, run
  cross-validation correctly, and find leakage before it ships.
- Minutes: read 20 · practice 18
- Prerequisites: `ml.generalization`, `ml.features`
- Objectives:
  - O1: Run k-fold cross-validation and report the mean and its standard error.
  - O2: Choose a split for i.i.d., grouped (users, patients) and time-ordered data.
  - O3: Detect leakage from a suspicious score, a dominant feature or a pipeline that fits on all
    data.
  - O4: Put every fitted transform inside the cross-validation loop.
  - O5: Design a holdout that matches how the model will be used.
- Hook: A churn model reaches AUC 0.99. Its top feature is `days_since_last_login`, which the database
  fills in after a customer cancels. In production that field is empty for every customer you need to
  score, and the model is close to useless.
- Socratic sequence:
  1. Q: 500 patients, 20 scans each. You split the 10,000 scans randomly 80/20. Can the model score
     well on validation without learning anything about disease? → Yes: the same patient appears on
     both sides, and it can recognise the patient. Wrong: "no, the scans are different images" →
     Follow-up: if the model memorised "patient 37 is sick", how would it score on patient 37's other
     scans in validation?
  2. Q: Predicting next month's sales from three years of history, you shuffle days randomly into
     folds. What does the model get to see that it never will in production? → The future: days after
     the ones it is predicting. Wrong: "nothing, every day is one example" → Follow-up: in production,
     on 1 March, which days' data exist?
  3. Q: You pick the 20 features (of 10,000) most correlated with the label on the full dataset, then
     cross-validate a model on those 20. Labels and features are pure noise. What accuracy do you
     expect? → Well above chance, because the selection saw the validation labels. Wrong: "50%, it's
     noise" → Follow-up: in which step did the validation folds' labels influence the model?
  4. Q: A feature alone predicts the label with AUC 0.98 and the domain experts are surprised. What
     do you check before celebrating? → When the feature is recorded relative to the label (after the
     outcome?), and whether it is available at prediction time. Wrong: "nothing, that's a great
     feature" → Follow-up: could you compute this feature for a customer today, before you know
     whether they churn?
- Outline:
  - k-fold cross-validation: each point validated once; report the mean and the fold standard error
    (an underestimate, because folds share data; Bengio & Grandvalet 2004).
  - Group k-fold: all rows of one user or patient in one fold.
  - Time-ordered data: train on the past, validate on the future (rolling origin), with a gap if
    features use lags.
  - Leakage types: target leakage (features recorded after the label), train–test contamination
    (duplicates, near-duplicates), preprocessing leakage (scalers or feature selection fit on all
    data).
  - Smells: a too-good score, one dominant feature, validation far above production.
  - Pipelines: fit every transform inside each fold (Hastie et al. 2009, §7.10.2, "the wrong and right
    way").
  - In the LLM era the same failure is benchmark contamination (`evals.why`).
- Lab: Worked prediction. Predict first: for the 500-patient dataset, the learner ranks four split
  strategies by how inflated their score will be; the reveal shows simulated scores for each.
- Practice (hardest first):
  1. [short design answer] (O2, O5) Design validation for a model that forecasts next month's demand per store
     from three years of daily sales across 200 stores, for existing stores and for stores opening
     next year. → Rubric: time-based splits (train on earlier months, validate on later ones, rolling);
     a group split by store to estimate new-store performance; no feature using information from
     after the forecast date (e.g. rolling means that include the target day); a gap between training
     and validation windows if features use lags.
  2. [find-the-bug] (O3, O4)
     ```python
     top = select_k_best(X, y, k=20)                          # line 1: top 20 of 10,000 by corr with y
     scores = cross_val_score(model, X[:, top], y, cv=5)      # line 2
     print(scores.mean())                                     # line 3
     ```
     → Line 1: selection used every row's label, including the future validation folds; move it
     inside each fold (a pipeline). Distractors: line 2 — cross-validation is right once selection is
     inside it. Line 3 — reporting the mean is fine.
  3. [numeric] (O1) 5-fold accuracies 0.81, 0.84, 0.79, 0.83, 0.83. Standard error of the mean (sample
     standard deviation / $\sqrt5$)? → 0.0089 (tolerance 0.0005).
  4. [choice] (O2, O3) 500 patients × 20 images, random image-level split. The validation score is: →
     optimistic, because the model sees each patient's other images in training. Distractors:
     pessimistic, because each patient's data is split up — the opposite. Unbiased, because images
     are different — they share the patient. Unaffected — patient identity is a strong cue.
  5. [free recall] (O3) Name three kinds of leakage with an example of each.
- Review cards:
  - Split for repeated measurements per user? → Group k-fold by user.
  - Split for forecasting? → Train on the past, validate on the future.
  - Where must feature selection happen? → Inside each fold.
  - What would happen if a feature were recorded after the outcome? → Superb offline scores; useless
    in production, where the feature is missing.
- Build: a leakage hunt. A provided dataset hides three leaks (a post-outcome column, duplicate rows
  across splits, a scaler fit on all data). Find and fix them. Auto-checked: the submitted leak list
  matches exactly, and the corrected pipeline's hidden test score is within 1 point of the reference.
  (~75 min)
- Sources:
  - Hastie, T., et al. (2009). *The Elements of Statistical Learning*, 2nd ed. §7.10.
  - Kaufman, S., Rosset, S., Perlich, C., & Stitelman, O. (2012). Leakage in data mining:
    Formulation, detection, and avoidance. *ACM Transactions on Knowledge Discovery from Data*, 6(4).
  - Kapoor, S., & Narayanan, A. (2023). Leakage and the reproducibility crisis in machine-learning-based
    science. *Patterns*, 4(9).
  - Bengio, Y., & Grandvalet, Y. (2004). No unbiased estimator of the variance of K-fold
    cross-validation. *JMLR*, 5.
  - Roberts, D. R., et al. (2017). Cross-validation strategies for data with temporal, spatial,
    hierarchical, or phylogenetic structure. *Ecography*, 40(8).

### `ml.evaluation` — Pick the metric before the model: accuracy lies on imbalanced data
- Path: spine
- Promise: You can compute and choose classification and regression metrics, set a threshold from the
  costs of errors, and report a metric with its uncertainty.
- Minutes: read 22 · practice 20
- Prerequisites: `ml.validation`, `math.bayes`, `math.uncertainty`
- Objectives:
  - O1: Compute precision, recall, F1, false positive rate and specificity from a confusion matrix.
  - O2: Choose a metric and threshold from stated error costs, and compute the expected cost.
  - O3: Compute ROC-AUC as a ranking probability, and say when PR-AUC or precision at a fixed recall
    should be reported instead.
  - O4: Choose between MAE and RMSE for a regression problem.
  - O5: Report a metric with a confidence interval and a per-segment breakdown.
- Hook: With 1% fraud, a model that always answers "not fraud" is 99% accurate and catches nothing.
- Socratic sequence:
  1. Q: 10,000 transactions, 100 fraudulent. Model A flags nothing. Model B flags 300, of which 80 are
     fraud. Accuracy of each? → A: 99.0%. B: $(80 + 9{,}680)/10{,}000 = 97.6\%$. Wrong: "B is more
     accurate, it catches fraud" → Follow-up: count B's correct answers, including the 9,680
     legitimate transactions it left alone.
  2. Q: So accuracy prefers A. What two numbers describe what you care about? → Recall (fraction of
     fraud caught: B 0.8) and precision (fraction of flags that are fraud: B 0.27). Wrong: "true
     positives alone" → Follow-up: a model that flags everything has 100 true positives. Is it good?
  3. Q: A missed fraud costs \$500; a false alarm costs \$10 of review. Expected cost of A and of B?
     → A: \$50,000. B: $20\cdot500 + 220\cdot10 = \$12{,}200$. Wrong: "compare F1" → Follow-up: does
     F1 know that a miss costs 50 times a false alarm?
  4. Q: Fraud becomes ten times rarer, and the model's scores for each class do not change. Which of
     recall, precision and ROC-AUC change? → Precision falls; recall and ROC-AUC do not (`math.bayes`).
     Wrong: "all three fall" → Follow-up: recall is computed only over fraud cases. Did their scores
     change?
- Outline:
  - Confusion matrix; precision $= TP/(TP + FP)$; recall $= TP/(TP + FN)$.
  - Precision depends on the base rate; recall and false positive rate do not.
  - The threshold is a business decision: minimise $c_{FP}\cdot FP + c_{FN}\cdot FN$.
  - ROC curve (TPR vs FPR) is base-rate invariant; AUC is the probability that a random positive
    outscores a random negative.
  - Under heavy imbalance, PR curves and precision at the operating recall show what ROC hides (Davis &
    Goadrich 2006; Saito & Rehmsmeier 2015).
  - F1 is the harmonic mean of precision and recall; $F_\beta$ weights recall; macro vs micro
    averaging for multiclass.
  - Regression: MAE targets the median and tolerates outliers; RMSE targets the mean and punishes large
    errors.
  - Training on imbalanced data: keep the true base rate in validation and test sets. Class weights
    or resampling (oversample positives, undersample negatives) change only the training loss, are
    applied after the split and to training rows only, and shift predicted probabilities, so move
    the threshold or recalibrate afterwards (`ml.calibration`).
  - Ranking metrics (recall@k, NDCG) preview `eng.rag`.
  - Report with a confidence interval (`math.uncertainty`) and by segment.
- Lab: `base-rate` (`roc-or-pr`), scores mode. Predict first: "Drop the positive rate from 10% to
  0.5% without changing the model. Which curve moves, ROC or precision–recall?" → Only PR: ROC's
  rates are computed within each class, so prevalence cancels. The learner then moves the threshold
  and prevalence sliders and watches the confusion matrix and both curves; challenge `fraud` asks
  for the best precision at recall ≥ 0.6 when positives are 0.5% (0.196).
- Practice (hardest first):
  1. [derivation-to-number] (O1) 10,000 transactions, 100 fraud; the model flags 300, 80 of them fraud.
     F1 and false positive rate? → Precision 0.267, recall 0.8, F1 = 0.40; FPR $= 220/9{,}900 =
     0.0222$.
  2. [numeric] (O3) Positive scores (0.9, 0.6), negative scores (0.7, 0.2, 0.1). ROC-AUC? → 5 of 6 pairs
     ranked correctly: 0.833.
  3. [numeric] (O2) Missed fraud \$500, false alarm \$10. Expected cost of the model in item 1? → \$12,200.
  4. [choice] (O3) Imbalance 1:1,000; two models have ROC-AUC 0.97 and 0.98. What should decide between
     them? → Precision (or PR-AUC) at the recall you will operate at. Distractors: the ROC-AUC gap —
     tiny FPR differences hide large precision differences at this imbalance. Accuracy — dominated by
     negatives. Log loss alone — says nothing about the chosen operating point.
  5. [choice] (O4) Delivery-time model; rare 3-hour delays matter much more than many 5-minute errors.
     Metric? → RMSE. Distractors: MAE — weights a 3-hour miss only 36× a 5-minute miss. MAPE —
     unstable for short deliveries. $R^2$ — a relative measure, not a cost.
  6. [short design answer] (O5) The fraud model catches 80 of the 100 fraud cases in the test set. Write
     the line you would put in the report. → Rubric: recall 0.80 with a 95% interval of about 0.72
     to 0.88 (half-width $1.96\sqrt{0.8\cdot0.2/100} = 0.078$); says the interval is wide because it
     rests on 100 positives, not 10,000 transactions; breaks recall down by at least one segment that
     matters (merchant type, country, amount) with per-segment counts. Fails if it reports 0.8 bare
     or computes the interval over all 10,000 rows.
  7. [free recall] (O1) Why does precision depend on the base rate while recall does not?
- Review cards:
  - Precision and recall formulas? → $TP/(TP+FP)$ and $TP/(TP+FN)$.
  - ROC-AUC as a probability? → $P(\text{score}(+) > \text{score}(-))$.
  - When to prefer PR curves? → Heavy class imbalance.
  - What would happen to precision if the positive class became much rarer? → It would fall; false
    positives would dominate the flags.
- Build: `metrics.py` with confusion matrix, precision/recall/F1, ROC curve and AUC (ties handled), PR
  curve and average precision, and cost-optimal threshold. Auto-checked against scikit-learn on hidden
  data including ties and single-class edge cases; property: $\text{AUC}(s) = 1 - \text{AUC}(-s)$.
  (~60 min)
- Sources:
  - Fawcett, T. (2006). An introduction to ROC analysis. *Pattern Recognition Letters*, 27(8).
  - Davis, J., & Goadrich, M. (2006). The relationship between precision-recall and ROC curves.
    *ICML 2006*.
  - Saito, T., & Rehmsmeier, M. (2015). The precision-recall plot is more informative than the ROC
    plot when evaluating binary classifiers on imbalanced datasets. *PLOS ONE*, 10(3).
  - Hand, D. J. (2009). Measuring classifier performance: a coherent alternative to the area under the
    ROC curve. *Machine Learning*, 77.

### `ml.calibration` — When the model says 0.8, it should be right 80% of the time
- Path: elite
- Promise: You can measure calibration with a reliability diagram and ECE, fix it with temperature
  scaling, and evaluate probabilities with proper scoring rules.
- Minutes: read 18 · practice 14
- Prerequisites: `ml.evaluation`, `ml.multiclass`
- Objectives:
  - O1: Read a reliability diagram and compute expected calibration error (ECE) from bins.
  - O2: Fit temperature scaling on a validation set and predict its effect on accuracy (none) and on
    NLL.
  - O3: Compute the Brier score and explain why log loss and Brier are proper scoring rules.
  - O4: Predict calibration under distribution shift and for LLM confidence (`evals.llm-judge`).
- Hook: Guo et al. (2017) found modern deep networks markedly worse calibrated than older, smaller
  ones, and that a single scalar, a temperature on the logits, fixes most of the gap.
- Socratic sequence:
  1. Q: A model said "90%" on 200 cases and was right on 140. Is 90% honest? → No: it should say
     about 70%; the model is overconfident. Wrong: "yes, it's accurate on most" → Follow-up: if you
     bet at the odds it states, do you win or lose money?
  2. Q: You divide all logits by $T = 2$. Does any prediction's argmax change? → No: dividing by a
     positive constant preserves the order. So accuracy is unchanged. Wrong: "some flip" →
     Follow-up: if $z_a > z_b$, is $z_a/2 > z_b/2$?
  3. Q: Can a model be well calibrated and useless? → Yes: always predicting the base rate is
     calibrated and ranks nothing. Wrong: "no, calibration means good" → Follow-up: 30% of emails are
     spam. A model says 0.3 for every email. What fraction of its 0.3 predictions are spam?
- Outline:
  - Reliability diagram: bin predictions by confidence, plot observed accuracy per bin.
  - ECE $= \sum_b \frac{n_b}{N}|\text{acc}_b - \text{conf}_b|$; sensitive to binning.
  - Proper scoring rules (log loss, Brier) are minimised in expectation by the true probabilities;
    accuracy is not proper.
  - Fixes: Platt scaling, temperature scaling (one parameter, keeps argmax), isotonic regression.
  - Calibration and accuracy are separate; calibration degrades under distribution shift.
  - LLM judges and verbalised confidences need the same check (`evals.llm-judge`).
- Lab: Worked prediction. Predict first: "This network's reliability diagram: above or below the
  diagonal at high confidence?" The reveal plots it before and after temperature scaling.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Bins: (confidence 0.9, accuracy 0.7, $n = 200$), (0.6, 0.6, 300),
     (0.3, 0.4, 500). ECE? → $(200\cdot0.2 + 0 + 500\cdot0.1)/1000 = 0.09$.
  2. [numeric] (O3) Brier score of predictions 0.9 ($y = 1$), 0.2 ($y = 0$), 0.7 ($y = 0$). → 0.18.
  3. [choice] (O2) Temperature scaling changes: → confidence values and NLL, not accuracy. Distractors:
     accuracy — argmax is unchanged. Nothing — confidences do change. The predicted class of
     low-confidence examples — dividing every logit by the same $T > 0$ never changes an argmax.
  4. [numeric] (O4) A model calibrated on last year's data has mean confidence 0.85 on this month's
     traffic, and its accuracy there is 0.72. What is the smallest ECE it can have this month? →
     0.13: ECE is at least $|\text{mean confidence} - \text{accuracy}|$, because the absolute value
     of a weighted sum is at most the weighted sum of absolute values. Refit the temperature on
     labelled data from the new traffic.
  5. [free recall] (O3) What is a proper scoring rule, and why is accuracy not one?
- Review cards:
  - ECE? → Weighted average gap between confidence and accuracy over bins.
  - Does temperature scaling change accuracy? → No.
  - Proper scoring rules? → Log loss, Brier: minimised by reporting true probabilities.
  - What would happen to a calibrated model's reliability under distribution shift? → It usually
    becomes overconfident; recalibrate on data from the new distribution.
- Build: temperature scaling fit by minimising validation NLL (1-D search), plus ECE. Auto-checked:
  fitted $T$ within 0.02 of the reference on provided logits; NLL improves; accuracy unchanged.
  (~45 min)
- Sources:
  - Guo, C., Pleiss, G., Sun, Y., & Weinberger, K. Q. (2017). On calibration of modern neural
    networks. *ICML 2017*. arXiv:1706.04599.
  - Niculescu-Mizil, A., & Caruana, R. (2005). Predicting good probabilities with supervised learning.
    *ICML 2005*.
  - Platt, J. (1999). Probabilistic outputs for support vector machines and comparisons to regularized
    likelihood methods. In *Advances in Large Margin Classifiers*. MIT Press.
  - Brier, G. W. (1950). Verification of forecasts expressed in terms of probability. *Monthly Weather
    Review*, 78(1).
  - Gneiting, T., & Raftery, A. E. (2007). Strictly proper scoring rules, prediction, and estimation.
    *Journal of the American Statistical Association*, 102(477).

### `ml.trees` — Decision trees and random forests: still the default for tables
- Path: spine
- Promise: You can grow a decision tree by hand, predict how depth trades bias for variance, and
  explain why a forest of decorrelated trees beats one deep tree.
- Minutes: read 22 · practice 15
- Prerequisites: `ml.generalization`
- Objectives:
  - O1: Compute Gini impurity and the best split for a small dataset.
  - O2: Predict how maximum depth and minimum leaf size move bias and variance.
  - O3: Compute the variance of an average of correlated trees and explain bagging and feature
    subsampling.
  - O4: Use out-of-bag error, and say why impurity-based feature importance is biased.
- Hook: On typical business tables (a few thousand to tens of thousands of rows, mixed numeric and
  categorical columns), tuned tree ensembles still beat tuned deep networks in most of the benchmark of
  Grinsztajn et al. (2022). An ML engineer who reaches for a neural net first on such data usually
  loses.
- Socratic sequence:
  1. Q: Ten customers, six churn. One question splits them into (4 churn, 0 stay) and (2 churn, 4
     stay). Another gives (3, 2) and (3, 2). Which question is more useful? → The first: one side is
     pure. Wrong: "the second, it is balanced" → Follow-up: after the second question, do you know
     more about any customer than before?
  2. Q: Put a number on "purity": Gini $= 1 - \sum_k p_k^2$. Parent (6, 4): 0.48. After the first
     split, weighted Gini? → $0.4\cdot0 + 0.6\cdot0.444 = 0.267$. Wrong: "0.444, the impure side" →
     Follow-up: 4 of the 10 customers landed on the pure side. Should its zero count?
  3. Q: Keep splitting until every leaf is pure. Training accuracy? Test accuracy? → 100% (if no
     duplicates conflict) and usually much worse: high variance. Wrong: "both 100%" → Follow-up: a
     leaf holding one customer. How confident should you be in its prediction for a new customer?
  4. Q: Average 100 trees, each with variance 1. If they were independent, the average's variance would
     be 0.01. Trained on bootstrap samples of the same data, their predictions correlate at 0.3. What
     is the variance now? → $0.3 + 0.7/100 = 0.307$. Wrong: "0.01" → Follow-up: if all 100 trees were
     identical (correlation 1), what would averaging achieve?
  5. Q: Given step 4, how could you make the trees less alike without making each much worse? →
     Consider only a random subset of features at each split (random forests). Wrong: "train them
     longer" → Follow-up: if one feature is very strong, which split will every bagged tree choose
     first?
- Outline:
  - A tree cuts feature space into axis-aligned boxes; a leaf predicts the majority class or the mean.
  - Greedy splits maximise impurity decrease (Gini, entropy, or variance for regression).
  - Trees need no scaling, handle mixed types and capture interactions; deep trees overfit; they
    cannot extrapolate beyond the training range.
  - Bagging averages trees grown on bootstrap samples; the variance of the average is
    $\rho\sigma^2 + (1-\rho)\sigma^2/B$.
  - Random forests lower $\rho$ by sampling features per split (Breiman 2001).
  - Out-of-bag predictions give free validation.
  - Impurity importance favours high-cardinality features; use permutation importance on held-out
    data (Strobl et al. 2007).
- Lab: Worked prediction with a code cell. Predict first: "Grow a tree to depth 10 on 300 noisy
  two-moons points (noise 0.3). Training accuracy? Test accuracy? And for forests of 1, 10 and 100
  such trees?" → The tree scores 100% on training and 88.2% on 5,000 test points, with 29 leaves, 13
  of them holding two points or fewer: the islands. One random-forest tree scores 84–88% depending
  on the seed, 10 trees about 89.5%, 100 trees 90.3–90.6%. A figure shows the boundaries.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Parent (6 positive, 4 negative). Split into (4, 0) and (2, 4). Weighted
     Gini after the split? → 0.267 (tolerance 0.003); decrease 0.213.
  2. [numeric] (O3) Trees with variance 1 and pairwise correlation 0.3. Variance of the average of 100
     trees? → 0.307.
  3. [multi-select] (O2) Properties of decision trees: need no feature scaling; cannot extrapolate beyond
     the training range in regression; model interactions natively; require one-hot encoding for every
     categorical. → First three. Distractor: one-hot everywhere — implementations such as LightGBM
     split categoricals natively.
  4. [choice] (O4) A random forest ranks `customer_id` (unique per row) as the most important feature by
     impurity. Why? → Impurity importance favours features with many split points; the forest used
     the IDs to memorise. Distractors: IDs carry real signal — they are arbitrary. The forest is
     broken — it is doing what impurity rewards. Random feature sampling picked it more — sampling is
     uniform.
  5. [free recall] (O3) Why does bagging reduce variance but not bias?
- Review cards:
  - Gini impurity? → $1 - \sum_k p_k^2$.
  - Variance of an average of $B$ trees with correlation ρ? → $\rho\sigma^2 + (1-\rho)\sigma^2/B$.
  - What do random forests add to bagging? → Random feature subsets per split, lowering correlation.
  - What would happen if a regression tree had to predict above the largest training target? → It
    cannot; it predicts at most the largest leaf mean.
- Build: CART classification from scratch (Gini, `max_depth`, `min_samples_leaf`) and a random-forest
  wrapper. Auto-checked: accuracy within 2 points of scikit-learn's with the same settings on three
  hidden datasets; property: unlimited depth reaches 100% training accuracy on data without conflicting
  duplicates. (~90 min)
- Sources:
  - Breiman, L., Friedman, J., Olshen, R., & Stone, C. (1984). *Classification and Regression Trees*.
    Wadsworth.
  - Breiman, L. (1996). Bagging predictors. *Machine Learning*, 24.
  - Breiman, L. (2001). Random forests. *Machine Learning*, 45.
  - Strobl, C., Boulesteix, A.-L., Zeileis, A., & Hothorn, T. (2007). Bias in random forest variable
    importance measures. *BMC Bioinformatics*, 8.
  - Grinsztajn, L., Oyallon, E., & Varoquaux, G. (2022). Why do tree-based models still outperform deep
    learning on typical tabular data? *NeurIPS 2022, Datasets and Benchmarks*. arXiv:2207.08815.

### `ml.boosting` — Gradient boosting: fit the residuals, repeat
- Path: spine
- Promise: You can run gradient boosting by hand, explain it as gradient descent on predictions, tune
  its three main knobs, and decide when it beats a neural network.
- Minutes: read 20 · practice 15
- Prerequisites: `ml.trees`, `ml.gradient-descent`
- Objectives:
  - O1: Run a round of gradient boosting with squared loss by hand and compute the new error.
  - O2: Show that each tree fits the negative gradient of the loss with respect to the current
    predictions.
  - O3: Predict the effect of learning rate, number of trees and depth, and use early stopping.
  - O4: Choose between boosting, a random forest, a linear model and a neural network for a described
    dataset.
- Hook: Targets (3, 5, 10). Predict the mean, 6, and the residuals are (−3, −1, 4). Fit a small tree
  to those residuals, add half of it, and the mean squared error falls from 8.67 to 2.67. Repeat a few
  hundred times with smaller steps and you have the model that wins most tabular competitions.
- Socratic sequence:
  1. Q: Your model predicts 6 for targets (3, 5, 10). What should the next model learn to predict, so
     that adding it fixes the first? → The residuals (−3, −1, 4). Wrong: "the targets again" →
     Follow-up: if the second model predicted the targets perfectly and you added it, what would the
     sum predict?
  2. Q: For squared loss $\tfrac12(y - F)^2$, what is $-\partial L/\partial F$? → $y - F$, the
     residual. So fitting residuals is a gradient step on the predictions. Wrong: "$F - y$" →
     Follow-up: the negative gradient points toward lower loss. Which way should $F = 6$ move for
     $y = 10$?
  3. Q: For log loss with $p = \sigma(F)$, what does each new tree fit? → $y - p$. Wrong: "the
     residual $y - F$" → Follow-up: $F$ is a logit, any real number; $y$ is 0 or 1. Does $y - F$ make
     sense?
  4. Q: Adding the full tree each round (step 1.0) vs 10% of it (0.1). Which generalises better, and
     what does the smaller step cost? → The small step, usually, at roughly ten times as many trees
     (Friedman 2001). Wrong: "the full step, it learns faster" → Follow-up: with step 1.0 and deep
     trees, how many rounds until training error is near 0, and what is the model fitting by then?
- Outline:
  - Additive model $F_M(x) = F_0 + \eta\sum_m f_m(x)$; each $f_m$ fits the negative gradient of the
    loss at the current predictions.
  - Squared loss: negative gradient is the residual. Log loss: $y - p$.
  - Shrinkage $\eta \approx 0.01$–$0.1$ plus more trees generalises better (Friedman 2001).
  - Shallow trees (depth 3–8), row and column subsampling, early stopping on validation.
  - XGBoost, LightGBM and CatBoost add second-order steps, histogram splits and native categorical
    handling.
  - When to use: tabular, heterogeneous features, up to millions of rows → start with boosting.
    Images, audio, text → neural networks. Combined: feed learned embeddings to a booster.
- Lab: Worked prediction with a code cell. Predict first: "Boost depth-3 trees on 200 noisy points of
  $\sin 2\pi x$ ($\sigma = 0.3$) with η = 0.3. Will validation error keep falling, flatten, or turn
  back up by tree 200?" → Turn back up: validation MSE bottoms at 0.102 at tree 10 and rises to
  0.173 by tree 200, while training MSE falls to 0.001. At η = 0.03 the minimum is 0.101 at tree
  109. The learner then steps the ensemble in the cell and plots the residuals.
- Practice (hardest first):
  1. [derivation-to-number] (O1) $x = (1, 2, 3)$, $y = (3, 5, 10)$. $F_0 = 6$. A stump splits $x \le 2$ /
     $x > 2$ and fits residual means; $\eta = 0.5$. MSE after one round? → Predictions (5, 5, 8); MSE
     $= 2.667$ (from 8.667). Tolerance 0.005.
  2. [numeric] (O2) Log-loss boosting: $y = 1$, current $p = 0.2$. Target for the next tree at this
     example? → 0.8.
  3. [choice] (O3) Validation loss bottoms at 300 trees with η = 0.1. With η = 0.01, expect the best at:
     → around 3,000 trees, usually with slightly lower loss. Distractors: 300 — ignores that each tree
     now moves predictions a tenth as far. 30 — inverts the relationship. Never — smaller steps still
     converge.
  4. [short design answer] (O4) Choose a first model and say why: (a) 50,000 loan applications, 80 mixed
     columns, predict default; (b) 2 million product photos, predict category. → Rubric: (a) gradient
     boosting, with a logistic-regression baseline; trees handle mixed types and interactions without
     scaling. (b) a pretrained CNN or ViT, fine-tuned (`dl.transfer`); trees cannot use raw pixels.
  5. [free recall] (O2) What does each new tree fit, in one sentence?
- Review cards:
  - What does a boosting tree fit under squared loss? → The residuals, the negative gradient.
  - Effect of a smaller learning rate? → Needs more trees; usually generalises better.
  - Tabular default in 2026? → Gradient-boosted trees, with a linear baseline.
  - What would happen if you boosted with deep trees and η = 1 for 1,000 rounds? → Training error near
    0 and heavy overfitting; validation error rises early.
- Build: gradient-boosting regressor with squared loss on top of the learner's `ml.trees` code,
  shrinkage and early stopping. Auto-checked: test RMSE within 2% of scikit-learn's
  `GradientBoostingRegressor` with matched settings; the logged validation curve has its minimum
  before the last round on a provided noisy dataset. (~75 min)
- Sources:
  - Friedman, J. H. (2001). Greedy function approximation: A gradient boosting machine. *Annals of
    Statistics*, 29(5).
  - Chen, T., & Guestrin, C. (2016). XGBoost: A scalable tree boosting system. *KDD 2016*.
    arXiv:1603.02754.
  - Ke, G., et al. (2017). LightGBM: A highly efficient gradient boosting decision tree. *NeurIPS
    2017*.
  - Prokhorenkova, L., Gusev, G., Vorobev, A., Dorogush, A. V., & Gulin, A. (2018). CatBoost: unbiased
    boosting with categorical features. *NeurIPS 2018*.
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Library features (XGBoost, LightGBM, CatBoost) and the 2026 tabular default change; fitting residuals with shrinkage does not.

### `ml.pca` — PCA: the directions where your data actually varies
- Path: spine
- Promise: You can compute principal components from the SVD of centred data, choose how many to
  keep, reconstruct from them, and say when PCA misleads.
- Minutes: read 20 · practice 15
- Prerequisites: `math.svd`, `math.expectation`, `ml.features`
- Objectives:
  - O1: Compute principal components via the SVD of centred data and relate them to the covariance's
    eigenvectors.
  - O2: Compute explained-variance ratios and choose $k$.
  - O3: Project, reconstruct, and compute the reconstruction error from discarded singular values.
  - O4: Predict PCA's failure modes: uncentred data, unscaled features, nonlinear structure, and
    variance that is not relevant to the label.
- Hook: Embedding vectors with 4,096 dimensions show nothing when you plot two arbitrary coordinates.
  Project them onto their top two principal components and clusters appear. PCA finds the rotation
  that puts the most variance in the fewest coordinates.
- Socratic sequence:
  1. Q: A cloud of 3-D points lies almost flat on a tilted plane. If you could keep only two
     coordinates, which two directions would you keep? → The two that span the plane: they carry
     almost all the spread. Wrong: "$x$ and $y$" → Follow-up: the plane is tilted 40°. How much of the
     spread do $x$ and $y$ miss?
  2. Q: "Most spread along direction $u$" means maximising what quantity over unit vectors $u$? →
     The variance of the projections, $u^\top\Sigma u$, maximised by $\Sigma$'s top eigenvector
     (`math.eigen`). Wrong: "the largest coordinate" → Follow-up: projecting onto $u$ gives one number
     per point. What statistic of those numbers measures spread?
  3. Q: You run SVD on the raw data without subtracting the mean, and the data's mean is far from
     the origin. Where does the first component point? → Toward the mean, not along the spread. Wrong:
     "same as centred" → Follow-up: the SVD finds the direction of largest $\sum (u^\top x_i)^2$. For
     points clustered around (100, 100), which $u$ wins?
  4. Q: Features: income in dollars (std 30,000) and age in years (std 12). Unscaled PCA's first
     component is? → Almost exactly the income axis. Wrong: "a mix of both" → Follow-up: compare the
     two variances. Which one dominates $u^\top\Sigma u$?
- Outline:
  - Centre the data. Covariance $C = X^\top X/(n-1)$; principal axes are its eigenvectors, which are
    the right singular vectors of $X$.
  - Variance along component $i$ is $\sigma_i^2/(n-1)$; explained-variance ratio
    $\sigma_i^2/\sum_j\sigma_j^2$.
  - Project $Z = XV_k$; reconstruct $\hat X = ZV_k^\top$; squared error = sum of discarded $\sigma^2$
    (Eckart–Young, `math.svd`).
  - Standardise when units differ.
  - Uses: visualisation, compression, denoising, decorrelation; inspecting embeddings and activations
    (`safety.interp`).
  - Limits: linear; high variance is not the same as relevance to the label; component signs are
    arbitrary.
  - t-SNE and UMAP plots distort distances and cluster sizes; read neighbourhoods, not geometry
    (Wattenberg et al. 2016).
- Lab: `linear-transform` (`pca-axis`), with the point cloud on. Predict first: "Rotate the
  projection axis through the cloud. Where is the variance along the axis largest, and what happens
  to the residual at that angle?" → Along the cloud's long direction, and the residual is smallest
  there: the two bars always sum to the same total, so maximising one minimises the other. The
  learner then attempts challenge `principal-axis`.
- Practice (hardest first):
  1. [find-the-bug] (O1, O4)
     ```python
     U, S, Vt = np.linalg.svd(X, full_matrices=False)   # line 1
     Z = X @ Vt[:k].T                                   # line 2
     ratio = S[:k]**2 / (S**2).sum()                    # line 3
     ```
     → Line 1: `X` was never centred; subtract `X.mean(0)` first, or the first component points at the
     mean. Distractors: line 2 — projecting onto the first $k$ right singular vectors is right.
     Line 3 — the ratio formula is right for centred data.
  2. [derivation-to-number] (O1, O2) Centred data $\{(2, 0), (0, 1), (-2, 0), (0, -1)\}$. Explained-variance
     ratio of the first component? → Covariance $\operatorname{diag}(8/3, 2/3)$; ratio 0.8.
  3. [numeric] (O2, O3) Singular values of the centred data (20, 10, 5, 5). Fraction of variance kept by two
     components, and the squared reconstruction error $\|X - \hat X_2\|_F^2$ of the rank-2
     reconstruction? → $500/550 = 0.909$; $5^2 + 5^2 = 50$.
  4. [choice] (O4) Unscaled PCA on income (std 30,000) and age (std 12). First component? → Almost the
     income axis. Distractors: the age axis — reverses which variance dominates. A 45° mix — assumes
     equal scales. Undefined — PCA runs on any data.
  5. [free recall] (O1) How do the SVD of $X$ and the eigendecomposition of its covariance relate?
- Review cards:
  - Principal axes from the SVD? → Right singular vectors of the centred data.
  - Explained-variance ratio of component $i$? → $\sigma_i^2/\sum_j\sigma_j^2$.
  - Why standardise before PCA on mixed units? → Otherwise the largest-unit feature dominates.
  - What would happen if you skipped centring? → The first component would point toward the mean.
- Build: `PCA.fit/transform/inverse_transform` via SVD. Auto-checked against scikit-learn's `PCA` up
  to component sign; properties: components orthonormal; reconstruction error zero at $k = d$ and
  non-increasing in $k$. (~45 min)
- Sources:
  - Pearson, K. (1901). On lines and planes of closest fit to systems of points in space.
    *Philosophical Magazine*, 2(11).
  - Hotelling, H. (1933). Analysis of a complex of statistical variables into principal components.
    *Journal of Educational Psychology*, 24.
  - Jolliffe, I. T. (2002). *Principal Component Analysis*, 2nd ed. Springer.
  - Shlens, J. (2014). A tutorial on principal component analysis. arXiv:1404.1100.
  - Wattenberg, M., Viégas, F., & Johnson, I. (2016). How to use t-SNE effectively. *Distill*.

### `ml.nearest-neighbors` — Why distance stops meaning anything in 1,000 dimensions
- Path: elite
- Promise: You can implement k-nearest neighbours, predict distance concentration in high dimension,
  and say why learned embeddings and approximate search make neighbour methods work anyway.
- Minutes: read 18 · practice 12
- Prerequisites: `ml.generalization`, `code.broadcasting`
- Objectives:
  - O1: Implement k-NN classification and predict how $k$ moves bias and variance.
  - O2: Predict how the ratio of farthest to nearest distance shrinks with dimension for random data.
  - O3: Explain why embeddings with low intrinsic dimension rescue nearest-neighbour search.
  - O4: State the cost of exact search and when approximate indexes (HNSW, IVF) are needed
    (`eng.rag`).
- Hook: Take 1,000 random points in a unit cube and a random query. In 2 dimensions the farthest point
  is typically dozens of times farther than the nearest (the median ratio is about 70). In 1,000
  dimensions it is about 1.12 times farther: every point is roughly equally far away.
- Socratic sequence:
  1. Q: Squared distance between two random points in the unit cube is a sum of $d$ independent terms,
     each with mean 1/6. As $d$ grows, how do the sum's mean and standard deviation grow? → Mean like
     $d$, standard deviation like $\sqrt d$. Wrong: "both like $d$" → Follow-up: from
     `math.expectation`, what is the variance of a sum of $d$ independent terms?
  2. Q: So the relative spread of distances behaves like $\sqrt d/d$. What happens to "nearest" and
     "farthest" at $d = 1{,}000$? → They become nearly equal (ratio ≈ 1.12). Wrong: "the nearest gets
     relatively nearer" → Follow-up: compute $1/\sqrt{1000}$.
  3. Q: Retrieval over 768-dimensional text embeddings works well in practice. Why doesn't step 2 kill
     it? → Real embeddings are not uniform noise; they lie near low-dimensional structure, so
     distances still separate related from unrelated items. Wrong: "cosine similarity avoids the
     problem" → Follow-up: for random Gaussian vectors in 768 dimensions, what did `math.vectors` say
     about their cosines?
- Outline:
  - k-NN: predict by majority (or mean) of the $k$ closest training points; small $k$ = high variance,
    large $k$ = high bias.
  - Distance concentration: for i.i.d. coordinates, $\max/\min$ distance → 1 as $d$ grows (Beyer et al.
    1999).
  - Learned embeddings concentrate data near low-dimensional structure; neighbour search works there.
  - Exact search costs $O(nd)$ per query; at millions of vectors use approximate indexes (HNSW, IVF,
    product quantisation).
  - k-NN as a diagnostic: nearest training neighbours of a test point reveal duplicates and leakage.
- Lab: Worked prediction. Predict first: the learner guesses the farthest/nearest ratio for
  $d = 2, 10, 100, 1000$; the reveal shows simulated median values (about 70, 3.7, 1.4, 1.12; the $d = 2$ ratio swings
  widely from query to query).
- Practice (hardest first):
  1. [derivation-to-number] (O2) Coordinates uniform on [0, 1]. Each squared coordinate difference has mean
     1/6 and variance 7/180. For $d = 1{,}000$, the coefficient of variation (std/mean) of the squared
     distance? → $\sqrt{1000\cdot7/180}/(1000/6) = 6.24/166.7 = 0.037$ (tolerance 0.002).
  2. [choice] (O1) Increasing $k$ in k-NN mostly: → raises bias and lowers variance. Distractors: lowers
     both — no free lunch. Raises variance — small $k$ does. No effect — it is the main knob.
  3. [numeric] (O4) Exact search over 10 million 768-dimensional float32 vectors: multiply-adds per query?
     → $7.68\times10^9$.
  4. [free recall] (O3) Why does nearest-neighbour retrieval work on embeddings despite distance
     concentration?
- Review cards:
  - Distance concentration? → In high dimension with i.i.d. coordinates, all pairwise distances become
    nearly equal.
  - k-NN bias–variance knob? → $k$: larger $k$, more bias, less variance.
  - Cost of exact search? → $O(nd)$ per query.
  - What would happen to k-NN on raw 1,000-dimensional noise features? → Neighbours would be close to
    random; accuracy near chance.
- Build: vectorised k-NN (reusing `code.broadcasting`) and a distance-concentration experiment.
  Auto-checked: k-NN accuracy matches scikit-learn's exactly on three datasets; reported ratios within
  5% of the grader's simulation. (~45 min)
- Sources:
  - Cover, T., & Hart, P. (1967). Nearest neighbor pattern classification. *IEEE Transactions on
    Information Theory*, 13(1).
  - Beyer, K., Goldstein, J., Ramakrishnan, R., & Shaft, U. (1999). When is "nearest neighbor"
    meaningful? *ICDT 1999*.
  - Malkov, Y. A., & Yashunin, D. A. (2020). Efficient and robust approximate nearest neighbor search
    using hierarchical navigable small world graphs. *IEEE TPAMI*, 42(4), 824–836. arXiv:1603.09320.
  - Johnson, J., Douze, M., & Jégou, H. (2021). Billion-scale similarity search with GPUs. *IEEE
    Transactions on Big Data*, 7(3), 535–547. arXiv:1702.08734.

### `ml.kmeans` — k-means and EM: clustering as alternating guesses
- Path: elective
- Promise: You can run k-means by hand, explain why it converges and where it fails, and describe EM
  for Gaussian mixtures as its soft version.
- Minutes: read 18 · practice 16
- Prerequisites: `math.gaussian`, `code.broadcasting`
- Objectives:
  - O1: Run two iterations of k-means by hand and compute the objective.
  - O2: Show each step cannot increase the objective, and why the result is only a local optimum.
  - O3: Use k-means++ initialisation and choose $k$ with held-out criteria, knowing their limits.
  - O4: Describe EM for a Gaussian mixture as soft assignments plus weighted updates, and compute a
    responsibility.
- Hook: Two long, thin, parallel clusters. k-means with $k = 2$ cuts them across the middle, because it
  assumes round clusters of similar size. Knowing the assumption tells you when not to use it.
- Socratic sequence:
  1. Q: Points 1, 2, 9, 10, 11 on a line; start centres at 1 and 2. Assign each point to its nearest
     centre, then move each centre to the mean of its points. Where are the centres? → 1 and 8. Wrong:
     "1 and 10" → Follow-up: which centre is 9 closer to at the start, 1 or 2?
  2. Q: Repeat once more. → Assignments {1, 2} and {9, 10, 11}; centres 1.5 and 10; objective 2.5.
     Wrong: "unchanged" → Follow-up: is 2 closer to 1 or to 8 now?
  3. Q: Can either step increase the sum of squared distances? → No: reassignment picks the nearest
     centre; the mean minimises squared distance to a set. So it converges, but maybe to a local
     optimum. Wrong: "yes, moving centres can hurt" → Follow-up: for fixed assignments, which point
     minimises $\sum(x_i - c)^2$?
- Outline:
  - Objective: sum of squared distances to assigned centres; alternate assign and update (Lloyd 1982).
  - Monotone, convergent, local; restarts and k-means++ seeding (Arthur & Vassilvitskii 2007).
  - Assumes round, similar-size clusters; fails on elongated or nested shapes.
  - Choosing $k$: elbow and silhouette are heuristics; prefer a downstream task metric.
  - EM for Gaussian mixtures: soft responsibilities, then weighted means and covariances (Dempster et
    al. 1977); latent-variable thinking returns in `gen.vae`.
  - Uses in 2026: deduplicating and stratifying data, inspecting embedding clusters.
- Lab: Worked prediction. Predict first: steps 1–2 of the sequence; then an animation shows the
  same run and the two-thin-clusters failure.
- Practice (hardest first):
  1. [derivation-to-number] (O1) The run from steps 1–2. Centres and objective after iteration 2? → 1.5
     and 10; objective 2.5.
  2. [choice] (O2) k-means on two long parallel clusters returns: → a cut across both clusters.
     Distractors: the two true clusters — requires round shapes. One cluster — $k = 2$ forces two.
     It fails to converge — it always converges.
  3. [numeric] (O3) k-means++ has placed its first centre at 0. The remaining points are 1, 3 and 10. With
     what probability is 10 chosen as the second centre? → Weights are squared distances 1, 9, 100,
     so $100/110 = 0.909$ (tolerance 0.002).
  4. [numeric] (O4) A 1-D Gaussian mixture has two components with means 0 and 4, variance 1 each and
     equal weights. Responsibility of the second component for $x = 3$? → The log-ratio is
     $-\tfrac12(3-4)^2 + \tfrac12\cdot3^2 = 4$, so $1/(1 + e^{-4}) = 0.982$ (tolerance 0.002). At
     $x = 2$ it would be 0.5.
  5. [free recall] (O2) Why can't a k-means iteration increase the objective?
- Review cards:
  - k-means objective? → Sum of squared distances from points to their assigned centres.
  - What does EM add? → Soft assignments and per-cluster covariances.
  - Why k-means++? → Spread-out seeds reduce bad local optima.
  - What would happen with k-means on concentric rings? → It cuts the rings into wedges.
- Build: k-means with k-means++ seeding. Auto-checked: the objective never increases across iterations
  (property); best-of-10 inertia within 1% of scikit-learn's. (~45 min)
- Sources:
  - Lloyd, S. (1982). Least squares quantization in PCM. *IEEE Transactions on Information Theory*,
    28(2).
  - Arthur, D., & Vassilvitskii, S. (2007). k-means++: The advantages of careful seeding. *SODA 2007*.
  - Dempster, A. P., Laird, N. M., & Rubin, D. B. (1977). Maximum likelihood from incomplete data via
    the EM algorithm. *Journal of the Royal Statistical Society, Series B*, 39(1).
  - Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. Ch. 9.

### `ml.svm` — Support vector machines and the kernel trick, for interviews and intuition
- Path: elective
- Promise: You can write the soft-margin SVM objective, compute margins and hinge losses, apply the
  kernel trick, and explain why kernel SVMs gave way to neural networks at scale.
- Minutes: read 20 · practice 12
- Prerequisites: `ml.logistic-regression`, `ml.regularization`
- Objectives:
  - O1: Write the hinge loss and soft-margin objective and compare them with logistic loss.
  - O2: Compute the margin $2/\|w\|$ and hinge losses for given points.
  - O3: Compute an RBF kernel value and explain why kernels act as inner products in a feature space.
  - O4: Compute the memory of a kernel matrix and say what replaced kernel methods and where the idea
    survives.
- Hook: The kernel matrix for one million examples has $10^{12}$ entries, 4 TB in fp32. That is why
  kernel SVMs lost to neural networks on large data, while the idea of similarity as an inner product
  in a feature space reappears in attention scores and the neural tangent kernel.
- Socratic sequence:
  1. Q: Two classes are separable by many lines. Which line would you trust most on new points? → The
     one with the widest gap to the nearest points (maximum margin). Wrong: "any separating line" →
     Follow-up: a line that grazes one training point: where will a slightly shifted test point land?
  2. Q: Logistic loss keeps rewarding a correct point as its score grows. Hinge loss
     $\max(0, 1 - yz)$ stops at $yz = 1$. Which points then shape the solution? → Only those inside
     or on the margin: the support vectors. Wrong: "all points equally" → Follow-up: what is the hinge
     gradient for a point with $yz = 5$?
  3. Q: An algorithm uses the data only through dot products $x_i\cdot x_j$. Replace each with
     $k(x_i, x_j) = (x_i\cdot x_j)^2$. What feature map have you used without computing it? → All
     pairwise products of coordinates. Wrong: "none, it's just a different similarity" → Follow-up:
     expand $(x\cdot z)^2$ for 2-D $x, z$ and write it as a dot product of two vectors.
- Outline:
  - Soft-margin SVM: minimise $\tfrac12\|w\|^2 + C\sum_i\max(0, 1 - y_iz_i)$; margin $2/\|w\|$.
  - Hinge vs logistic: hinge is flat past the margin, so the solution depends on support vectors only.
  - The dual uses only dot products; kernels swap in $k(x, x')$: polynomial, RBF.
  - Kernel matrices cost $O(n^2)$ memory and up to $O(n^3)$ time; random features approximate them
    (Rahimi & Recht 2007).
  - Where the idea survives: attention as a learned similarity, the neural tangent kernel (Jacot et
    al. 2018).
  - Interview note: know the margin, hinge loss, kernel trick and why the dual matters.
- Lab: Worked prediction. Predict first: "Which training points will remain support vectors if you
  drag this far-away point even farther?" The reveal shows the fitted margin unchanged.
- Practice (hardest first):
  1. [numeric] (O2) $w = (3, 4)$. Margin width? → $2/5 = 0.4$.
  2. [numeric] (O1, O2) Hinge loss for $y = +1$ with score 0.3, and for $y = -1$ with score 0.3. → 0.7 and 1.3.
  3. [numeric] (O3) RBF kernel $\exp(-\gamma\|x - z\|^2)$ with $x = (0, 0)$, $z = (1, 1)$, $\gamma = 0.5$.
     → $e^{-1} = 0.368$.
  4. [choice] (O4) Why did kernel SVMs fall out of use on large datasets? → The $n\times n$ kernel matrix:
     memory and time grow at least quadratically. Distractors: they cannot model nonlinearity —
     kernels exist for that. They overfit more than nets — not the main reason. They need GPUs —
     they mostly ran on CPUs.
  5. [free recall] (O3) What is the kernel trick?
- Review cards:
  - Hinge loss? → $\max(0, 1 - yz)$.
  - Margin of a linear SVM? → $2/\|w\|$.
  - Kernel trick? → Replace dot products with $k(x, x')$, an inner product in an implicit feature space.
  - What would happen to a kernel SVM's memory at $10^6$ examples? → About 4 TB for the kernel matrix.
- Build: linear SVM by subgradient descent on the hinge loss. Auto-checked: accuracy within 1 point of
  scikit-learn's `LinearSVC` on three datasets. (~45 min)
- Sources:
  - Cortes, C., & Vapnik, V. (1995). Support-vector networks. *Machine Learning*, 20.
  - Schölkopf, B., & Smola, A. J. (2002). *Learning with Kernels*. MIT Press.
  - Rahimi, A., & Recht, B. (2007). Random features for large-scale kernel machines. *NeurIPS 2007*.
  - Jacot, A., Gabriel, F., & Hongler, C. (2018). Neural tangent kernel: Convergence and generalization
    in neural networks. *NeurIPS 2018*. arXiv:1806.07572.

## Boss exam
- Format: each exam has 24 items and takes about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). Spine learners take one exam, elite learners two (below). This section gives the blueprint only.
- Blueprint: the scope is every `ml` lesson on the learner's path (`learning-system.md` §5.3). Prerequisite tracks: `math`, `code`.
  - Spine: 12 lessons, at least 2 items each; no room for prerequisite items, so all 24 come from `ml`. One exam.
  - Elite path: 14 lessons, so two exams. First half `ml.linear-regression` to `ml.regularization` (7 lessons), second half `ml.validation` to `ml.nearest-neighbors` (7 lessons); each at least 2 items per lesson, 7 from `math` and `code`, 17 from `ml`.
  - Elite path with both electives started: 16 lessons; the first half runs to `ml.validation` and the second from `ml.evaluation` to `ml.svm` (8 each), with the same counts.
  - Any other mix of started lessons follows the same rule.
- Objectives covered: all spine objectives of `ml`; `math.bayes`, `math.uncertainty`,
  `math.matrix-calculus`, `code.broadcasting`.
- Not in this exam: the applied task (a dataset with a planted leak, a validation plan and an interval). The Phase 2 capstone assesses it: its validation design note and leakage check.
- Sample items:
  1. [derivation-to-number] Logistic regression, $w = (1, -2)$, $b = 0.5$, example $x = (2, 1)$,
     $y = 0$, learning rate 0.1. After one gradient step, what is $w$? → $z = 0.5$, $p = 0.622$;
     $w \leftarrow w - 0.1\cdot0.622\cdot(2, 1) = (0.876, -2.062)$ (tolerance 0.002).
  2. [find-the-bug] Which line inflates the reported recall?
     ```python
     X, y = oversample_minority(X, y)                                   # line 1
     X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2)     # line 2
     model.fit(X_tr, y_tr); print(recall(y_te, model.predict(X_te)))    # line 3
     ```
     → Line 1: oversampling before the split puts copies of the same minority rows in both training
     and test sets, so the test set rewards memorisation. Oversample after splitting, training set
     only. Distractors: line 2 — the split itself is fine. Line 3 — fitting on train and scoring on
     test is the right protocol; it is the data that is contaminated.
  3. [numeric] A model with recall 0.6 and FPR 0.01 at prevalence 2%. Precision? →
     $0.012/(0.012 + 0.0098) = 0.550$ (tolerance 0.003).

## Capstone (Phase 2)
**Brief:** ship a tabular model you can defend to a sceptical reviewer. Use a dataset from the
school's shortlist (chosen by the content team for licence, realistic mess and at least one leakage
trap). The model's job, its error costs and its deployment setting are given in the dataset's card.

**Deliverables**
1. A from-scratch logistic regression (the learner's `ml.logistic-regression` code) and a
   gradient-boosted model (library allowed), both inside one leakage-safe pipeline.
2. A validation design note: split strategy and why it matches deployment; what was checked for
   leakage and what was found.
3. A metric and threshold chosen from the stated costs, with the expected cost at that threshold, a
   95% bootstrap interval for the headline metric, and a paired comparison of the two models.
4. Error analysis: performance by at least three segments, the worst segment explained with examples.
5. A calibration check (reliability diagram) and, if needed, temperature or isotonic calibration.
6. A one-page decision memo: ship or not, which model, what would change the decision, what to
   monitor after launch.
7. Reproducibility: one command rebuilds every number from raw data with a fixed seed.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Validation design | Random split regardless of structure | Right split type, poorly justified | Split matches deployment, justified | Also quantifies how much a naive split would have inflated the score |
| Leakage | Leak present in final model | Leak found, not fully removed | All planted leaks found and removed | Also finds and documents an unplanted risk |
| Baselines and models | No baseline | Baseline only, or models not comparable | Baseline, from-scratch LR and boosting compared on the same folds | Adds an ablation that shows which features carry the signal |
| Metric and threshold | Accuracy on imbalanced data | Reasonable metric, threshold left at 0.5 | Metric and threshold derived from costs, expected cost reported | Sensitivity of the decision to the cost estimates shown |
| Uncertainty | Point estimates only | Intervals, wrong method | Correct bootstrap intervals and paired comparison | Discusses what sample size would settle remaining doubt |
| Error analysis | None | Aggregate only | Segment breakdown with examples | Finds a fixable failure and shows the fix's effect |
| Memo | Missing | Restates results | Clear decision with conditions | A reviewer could act on it without asking a question |
| Reproducibility | Cannot rerun | Reruns with manual steps | One command, fixed seed | Also pinned environment and data checksum |

Estimated time: about 12 hours. Not counted in the track's core hours.
