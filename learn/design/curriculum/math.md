# Math for ML (`math`)
Phase: 1 · Lessons: 18 · Core hours: 22.2 · Spine hours: 19.4

## Why this track exists
Every later lesson computes with four things: shapes and products of matrices, derivatives pushed
through compositions, probability distributions, and the losses built from them (cross-entropy, KL).
An engineer who cannot do these by hand cannot check a gradient, size a layer, read a loss curve as
a number of nats, or follow the derivation in a paper. This track teaches exactly that math, each
piece introduced by the place it is used later, and nothing that is not used later.

## What it leaves out, and why
- Proof-driven linear algebra (abstract vector spaces, Jordan form, determinants beyond 2×2 and
  their meaning). Nothing downstream needs them; Strang and Axler are listed for those who want them.
- Integration techniques. Integrals appear only as expectations and normalising constants, and those
  are taught as such.
- Measure-theoretic probability and stochastic calculus. `gen.diffusion` introduces the SDE view at
  the depth it needs.
- The zoo of classical hypothesis tests (t-tests, ANOVA, chi-square). `math.uncertainty` teaches
  standard errors, confidence intervals, the bootstrap and paired comparisons, which cover nearly
  every decision an ML engineer makes; `evals.statistics` adds power analysis and clustered errors.
- Convex optimisation theory and duality beyond Lagrange multipliers. One elite lesson
  (`math.constrained`) covers what DPO and trust-region methods need.
- Mutual information and the rest of information theory beyond entropy, cross-entropy and KL.
  Later lessons that need more introduce it locally.
- The change-of-variables formula for densities (the Jacobian determinant). Only normalising flows
  and parts of diffusion use it, and `gen` introduces it in one dimension first, where it is needed.
- Exponential families and generalised linear models as a theory. `math.mle` derives the three
  losses that matter (squared error, binary and categorical cross-entropy) directly; the shared
  structure explains nothing a later lesson computes.
- Matrix factorisations other than eigen and SVD (LU, QR, Cholesky as topics). They appear as what
  `solve`, `lstsq` and `sample_mvn` call, which is all the job asks.
- Many "math for ML" courses spend weeks on linear algebra before any use. Here each concept arrives
  with the later lesson that needs it named in its outline.

## Entry and exit
- Requires: `start.map`. Builds in this track are small Python/NumPy functions checked by hidden
  tests, so every lesson from `math.eigen` on lists `code.numpy` as a prerequisite;
  `phases-0-3-summary.md` gives the order that results.
- Exit competences (all from the Foundations row of `01-outcomes.md` §1):
  - Compute a matrix-vector product by hand and say what it does geometrically (`math.matrices`).
  - Differentiate a composite function with the chain rule, including variables used twice
    (`math.chain-rule`, `math.matrix-calculus`).
  - Derive cross-entropy from maximum likelihood (`math.mle`, `math.entropy`).
  - Explain KL divergence as extra bits, compute it, and say which direction a method uses
    (`math.kl`).
  - Supporting later rows: eigen/SVD for PCA and LoRA, variance of sums for initialisation,
    standard errors for evaluation.

## Lessons

### `math.vectors` — Every input a model sees is a vector; the dot product compares two of them
- Path: spine
- Promise: You can compute dot products, norms, cosine similarities and projections by hand and say
  what each means geometrically.
- Minutes: read 18 · practice 12
- Prerequisites: `start.map`
- Objectives:
  - O1: Compute the dot product, L2 norm and L1 norm of given vectors.
  - O2: Compute cosine similarity and predict how it and the dot product change when a vector is
    scaled.
  - O3: Compute the projection of one vector onto another and its length.
  - O4: Predict the typical cosine between two random vectors in $d$ dimensions.
- Hook: A search engine scores documents by their dot product with the query. Query $q = (3, 4)$;
  document $d_1 = (3, 4)$ points the same way, $d_2 = (10, 0)$ does not. The dot product ranks $d_2$
  first (30 vs 25). Cosine similarity ranks $d_1$ first (1.0 vs 0.6).
- Socratic sequence:
  1. Q: Query $q = (3, 4)$. Which document should rank higher, $d_1 = (3, 4)$ or $d_2 = (10, 0)$?
     Now compute $q \cdot d_1$ and $q \cdot d_2$. Do the numbers agree with you? → 25 vs 30: the dot
     product prefers $d_2$. Wrong: "the dot product measures similarity, so $d_1$ wins" → Follow-up:
     compute $q \cdot (2 d_1)$. Did doubling a document make it more relevant?
  2. Q: What would you divide by so that doubling a vector stops changing the score? → The lengths:
     $\cos\theta = \frac{q\cdot d}{\|q\|\|d\|}$. Wrong: "divide by the number of dimensions" →
     Follow-up: $d_1$ and $2d_1$ have the same number of dimensions. Does that division make their
     scores equal?
  3. Q: $a = (1, 0)$, $b = (2, 2)$. How far along $a$'s direction does $b$ reach? → 2, the length of
     the projection $\frac{a\cdot b}{\|a\|}$. Wrong: "$\|b\| = 2.83$" → Follow-up: shine a light
     straight down onto the $x$-axis. Where does the tip of $b$'s shadow land?
  4. Q: Pick two random directions in 2D. Is the angle between them usually near 90°? Now in 1,000
     dimensions? → In 2D any angle is common; in 1,000D almost every pair is within a few degrees of
     90° (cosine std ≈ $1/\sqrt{d} \approx 0.03$). Wrong: "same as 2D" → Follow-up: the cosine is a
     sum of 1,000 products of independent random signs, divided by 1,000. What happens to an average
     of many independent signs?
- Outline:
  - A vector is a list of numbers (what the code uses) and an arrow (what intuition uses).
  - Addition and scaling are elementwise; every input, embedding and weight row lives in
    $\mathbb{R}^d$.
  - $a\cdot b = \sum_i a_i b_i = \|a\|\|b\|\cos\theta$: alignment times lengths.
  - L2 norm is length; L1 sums magnitudes. Both return as penalties in `ml.regularization`.
  - Cosine similarity removes length. Retrieval in `eng.rag` uses it, or uses the dot product on
    normalised vectors, which is the same thing.
  - Projection of $b$ onto $a$ is $\frac{a\cdot b}{\|a\|^2}a$; least squares (`ml.linear-regression`)
    is projection.
  - Random high-dimensional vectors are nearly orthogonal, which is why models can store many
    features in few dimensions (`safety.superposition`).
- Lab: Worked prediction. Predict first: "Rank $d_1 = (3,4)$ and $d_2 = (10,0)$ against
  $q = (3,4)$ by dot product, then by cosine." The reveal plots the three arrows with both scores.
- Practice (hardest first):
  1. [derivation-to-number] (O1, O3) $a = (1, 2, 2)$, $b = (3, 0, 4)$. What is the length of the projection
     of $b$ onto $a$? → $\frac{a\cdot b}{\|a\|} = 11/3 = 3.667$ (tolerance 0.01).
  2. [numeric] (O2) Cosine similarity of the same $a$ and $b$. → $11/15 = 0.733$ (tolerance 0.001).
  3. [choice] (O4) Two vectors with i.i.d. $\mathcal{N}(0,1)$ entries in $d = 1{,}000$. Typical $|\cos|$?
     → About 0.03. Distractors: 0.5 — carries the 2D picture, where all angles are equally likely,
     into high dimension. 0.001 — uses $1/d$ instead of $1/\sqrt{d}$. 0.7 — assumes random vectors
     share a direction.
  4. [cloze] (O1) For $x = (-3, 4)$: $\|x\|_2 =$ __ and $\|x\|_1 =$ __. → 5; 7.
  5. [choice] (O2) You multiply a document vector by 3. Its dot product with the query and its cosine
     similarity become: → ×3 and unchanged. Distractors: unchanged and unchanged — treats the dot
     product as length-free. ×9 and ×3 — squares the scale. ×3 and ×3 — treats cosine like a dot
     product.
  6. [free recall] (O1, O2) Write both formulas for $a\cdot b$ and say what the second one tells you that the
     first hides.
- Review cards:
  - $a\cdot b$ in geometric form? → $\|a\|\|b\|\cos\theta$.
  - Projection of $b$ onto $a$? → $\frac{a\cdot b}{\|a\|^2}a$.
  - Why do random vectors in 1,000 dimensions have cosine near 0? → The cosine averages many
    independent terms; its standard deviation is about $1/\sqrt{d}$.
  - What would happen to a dot-product search if one document's vector were 10× longer? → It would
    outrank better-aligned documents; cosine or normalisation removes the effect.
- Build: `rank(query, docs, metric)` returning document indices by dot product or cosine; raises
  `ValueError` on a zero vector. Auto-checked by hidden pytest cases plus a Hypothesis property:
  cosine ranking is unchanged when any document is multiplied by a positive constant. (~30 min)
- Sources:
  - Strang, G. (2016). *Introduction to Linear Algebra*, 5th ed. Wellesley-Cambridge Press. Ch. 1.
  - 3Blue1Brown (2016). *Essence of Linear Algebra*, video series (chapters on vectors and dot
    products).
  - Deisenroth, M. P., Faisal, A. A., & Ong, C. S. (2020). *Mathematics for Machine Learning*.
    Cambridge University Press. Ch. 2–3.

### `math.matrices` — A matrix is a function: what $Wx$ does to space
- Path: spine
- Promise: You can compute $Wx$ by hand in two ways, read a 2×2 matrix as a geometric map, and
  check the shape and cost of any matrix product.
- Minutes: read 22 · practice 17
- Prerequisites: `math.vectors`
- Objectives:
  - O1: Compute a matrix-vector product as row dot products and as a combination of columns.
  - O2: Predict the geometric effect of a 2×2 matrix (rotation, scaling, shear, projection) from
    its columns.
  - O3: Determine which products of given matrices are defined, their shapes, and their cost in
    FLOPs.
  - O4: Compute a 2×2 determinant and state what a zero determinant means for the map.
  - O5: Apply $(AB)^\top = B^\top A^\top$ and say why you solve rather than invert.
- Hook: One layer of a mid-sized model computes $y = Wx$ with $W$ of shape 4096×4096: 16,777,216
  numbers and as many multiply-adds per token. Each column of $W$ is where one input direction lands.
- Socratic sequence:
  1. Q: $W = \begin{pmatrix}2 & 0\\ 1 & 1\end{pmatrix}$. Where does $e_1 = (1, 0)$ go? Where does
     $e_2 = (0, 1)$ go? → $(2, 1)$ and $(0, 1)$: the columns. Wrong: "$(2, 0)$, the first row" →
     Follow-up: compute $We_1$ entry by entry. Which entries of $W$ did you multiply by the 1?
  2. Q: Using only those two answers, where does $x = (3, 2)$ go? → $3(2,1) + 2(0,1) = (6, 5)$.
     Wrong: "I need to redo the multiplication" → Follow-up: $x = 3e_1 + 2e_2$. If $W$ maps sums to
     sums and scales to scales, what is $W(3e_1 + 2e_2)$?
  3. Q: Apply $B$ (rotate 90°) then $A$ (stretch $x$ by 2). Is that the same map as $A$ then $B$? →
     No: matrix products do not commute; $AB$ means $B$ first. Wrong: "yes, multiplication commutes"
     → Follow-up: send $e_1$ through both orders. Where does it land each time?
  4. Q: $W = \begin{pmatrix}1 & 2\\ 2 & 4\end{pmatrix}$. Draw where the unit square goes. What area
     does it have, and can you undo the map? → Both columns lie on one line, area 0, no inverse:
     $\det W = 0$. Wrong: "it is invertible, the entries are non-zero" → Follow-up: find two
     different inputs that map to the same output.
- Outline:
  - $Wx$ is a weighted sum of $W$'s columns with weights $x_i$; columns are the images of the basis
    vectors.
  - Row view: each output is a dot product of one row with $x$, which is how a unit "detects" a
    pattern.
  - Shapes: $(m\times n)(n\times p) \to m\times p$, costing $mnp$ multiply-adds ($2mnp$ FLOP). A shape
    error is a math error.
  - A product is a composition; $AB$ applies $B$ first.
  - The determinant is the signed area (volume) scale; 0 means a dimension is crushed and no inverse
    exists.
  - Never form $A^{-1}$ to solve $Ax = b$; call a solver. Inverses lose accuracy (`code.floating-point`).
  - $(AB)^\top = B^\top A^\top$ appears in every backward pass (`math.matrix-calculus`).
  - Rank counts independent output directions; low rank means compressible (`math.svd`, `llm.lora`).
- Lab: `linear-transform`. Predict first: "This matrix has columns $(1, 2)$ and $(2, 4)$. What
  will the grid look like after the map?" Then the learner drags the two column vectors and watches
  the grid, the unit square's area (the determinant) and a test vector move; the plane collapses to a
  line when the columns align.
- Practice (hardest first):
  1. [numeric] (O3) $X$ is 1024×4096 and $W$ is 4096×4096. How many FLOPs does $XW$ take, counting
     multiplies and adds separately? → $2\cdot1024\cdot4096\cdot4096 = 3.44\times10^{10}$
     (tolerance 1%).
  2. [derivation-to-number] (O1) $W = \begin{pmatrix}1 & 2 & 0\\ -1 & 0 & 3\end{pmatrix}$,
     $x = (2, -1, 1)$. Compute $Wx$. → $(0, 1)$.
  3. [multi-select] (O3) $A$ is 3×4, $B$ is 4×2, $C$ is 2×3. Which products are defined? $AB$, $BA$,
     $ABC$, $CAB$, $BCA$. → $AB$ (3×2), $ABC$ (3×3), $CAB$ (2×2), $BCA$ (4×4). Distractor $BA$ —
     assumes multiplication commutes; 4×2 times 3×4 does not chain.
  4. [derivation-to-number] (O5) $A$ is 3×5 and $B$ is 5×2. What shape is $(AB)^\top$, and which of
     $A^\top B^\top$ and $B^\top A^\top$ equals it? Then: you need $x$ from $Ax = b$ for a square
     $A$. Which call do you make? → 2×3; $B^\top A^\top$ (2×5 times 5×3), while $A^\top B^\top$ is
     5×3 times 2×5 and is not even defined; `np.linalg.solve(A, b)`, not `np.linalg.inv(A) @ b`,
     because the solver does fewer operations and loses less accuracy.
  5. [numeric] (O4) Area of the unit square after $\begin{pmatrix}3 & 1\\ 2 & 4\end{pmatrix}$. → 10.
  6. [choice] (O2) $M = \begin{pmatrix}0 & -1\\ 1 & 0\end{pmatrix}$ does what? → Rotates 90°
     counter-clockwise. Distractors: reflects across $y = x$ — that is
     $\begin{pmatrix}0&1\\1&0\end{pmatrix}$. Rotates clockwise — reads the rows as the images of
     the basis vectors. Scales by −1 — confuses the minus sign with negation of the whole vector.
  7. [free recall] (O1) Give the two ways to compute $Wx$ and say when each is the better mental model.
- Review cards:
  - What are the columns of $W$? → The images of the basis vectors under $x \mapsto Wx$.
  - Cost of $(m\times n)(n\times p)$? → $mnp$ multiply-adds, $2mnp$ FLOP.
  - $(AB)^\top$? → $B^\top A^\top$.
  - What would happen if you tried to invert a matrix with determinant 0? → There is no inverse; two
    different inputs give the same output, so the input cannot be recovered.
  - Why solve instead of invert? → Fewer operations and less round-off error.
- Build: `matmul(A, B)` in plain Python with a shape check, and `apply(W, x)`. Auto-checked by
  hidden tests and Hypothesis properties: $(AB)C = A(BC)$ within tolerance, $(AB)^\top = B^\top
  A^\top$, identity is neutral, mismatched shapes raise. (~40 min)
- Sources:
  - Strang, G. (2016). *Introduction to Linear Algebra*, 5th ed. Ch. 2.
  - 3Blue1Brown (2016). *Essence of Linear Algebra* (linear transformations, matrix multiplication,
    determinant).

### `math.eigen` — Eigenvectors: the directions a matrix only stretches
- Path: spine
- Promise: You can find eigenvalues and eigenvectors of a 2×2 matrix, predict what repeated
  multiplication does, and compute a condition number.
- Minutes: read 20 · practice 15
- Prerequisites: `math.matrices`, `code.numpy`
- Objectives:
  - O1: Compute the eigenvalues and eigenvectors of a 2×2 matrix.
  - O2: Predict the long-run direction and growth of $x_{t+1} = Ax_t$ from the eigenvalues.
  - O3: State the spectral theorem for symmetric matrices and use $A = Q\Lambda Q^\top$.
  - O4: Compute the condition number of a symmetric positive definite matrix and say what it does
    to gradient descent.
- Hook: Multiply a vector by the same matrix 50 times, as a 50-layer linear network or an RNN over 50
  steps does. If the matrix's largest eigenvalue is 1.1, the vector grows about $1.1^{50} \approx 117$
  times; if it is 0.9, it shrinks to $0.9^{50} \approx 0.005$. Exploding and vanishing gradients in
  one line.
- Socratic sequence:
  1. Q: $A = \begin{pmatrix}2 & 0\\ 0 & 0.5\end{pmatrix}$. Apply it 10 times to $(1, 1)$. What do you
     get, and which way does it point? → $(1024, 0.00098)$: almost exactly along the $x$-axis.
     Wrong: "it still points along (1, 1)" → Follow-up: compute the ratio of the two coordinates
     after 1, 2, 3 applications. What is happening to it?
  2. Q: For which input vectors does $A$ not change the direction at all? → Those along the axes:
     $(1, 0)$ is stretched by 2, $(0, 1)$ by 0.5. These are eigenvectors; 2 and 0.5 are eigenvalues.
     Wrong: "none, every vector moves" → Follow-up: compute $A(1, 0)$. Is it a multiple of $(1, 0)$?
  3. Q: Now $A = \begin{pmatrix}4 & 1\\ 2 & 3\end{pmatrix}$. Try $(1, 1)$. Is it an eigenvector? →
     Yes: $A(1,1) = (5, 5)$, eigenvalue 5. Wrong: "no, the matrix is not diagonal" → Follow-up: is
     $(5, 5)$ a multiple of $(1, 1)$?
  4. Q: In step 1, almost any start ended along the $x$-axis. For a general matrix, which eigenvector
     wins after many applications? → The one with the largest $|\lambda|$; this is power iteration.
     Wrong: "the one closest to the starting vector" → Follow-up: in step 1 you started at 45°,
     equally close to both axes. Which one won, and by what factor per step?
  5. Q: A loss surface is the bowl $f = 50x^2 + 0.5y^2$. Its curvatures are 100 and 1. Why might one
     learning rate be wrong for both directions? → A step safe for curvature 100 is 100 times too
     timid for curvature 1. The ratio $\kappa = 100$ is the condition number. Wrong: "pick the
     average learning rate" → Follow-up: with that average, what happens to $x$, the steep
     direction? (Preview of `ml.gradient-descent`.)
- Outline:
  - $Av = \lambda v$: eigenvectors keep their direction; $\lambda$ is the stretch.
  - For 2×2: $\lambda^2 - \operatorname{tr}(A)\lambda + \det A = 0$. In practice call `eigh`;
    power iteration finds the top pair.
  - $A^t x$ is dominated by the eigenvalue of largest magnitude, which is why deep linear chains and
    RNNs explode or vanish (`dl.init`, `dl.rnn`).
  - Symmetric matrices (covariances, Hessians) have real eigenvalues and orthogonal eigenvectors:
    $A = Q\Lambda Q^\top$.
  - Positive definite: every $\lambda > 0$; $x^\top A x > 0$; a bowl.
  - Condition number $\kappa = \lambda_{\max}/\lambda_{\min}$: how stretched the bowl is; gradient
    descent needs on the order of $\kappa$ steps (`ml.gradient-descent`).
  - Some real matrices (rotations) have no real eigenvectors. The SVD (`math.svd`) covers every
    matrix.
- Lab: `linear-transform` in eigen mode. Predict first: "Start a vector at 80° and press
  'apply A' ten times. Where will it point?" Then the learner iterates $A^t x$ and sees eigenvector
  lines that map onto themselves while other vectors swing toward the top eigenvector.
- Practice (hardest first):
  1. [derivation-to-number] (O1) $A = \begin{pmatrix}4 & 1\\ 2 & 3\end{pmatrix}$. Give both eigenvalues
     and the eigenvector of the larger one. → $\lambda = 5, 2$; eigenvector $(1, 1)$ for 5.
  2. [numeric] (O4) Condition number of $S = \begin{pmatrix}5 & 3\\ 3 & 5\end{pmatrix}$. → Eigenvalues
     8 and 2, $\kappa = 4$.
  3. [choice] (O2) Start at $(1, 0)$ and repeat $x \leftarrow Ax/\|Ax\|$ with the $A$ of item 1. Where does
     $x$ end up? → $(0.707, 0.707)$. Distractors: $(1, 0)$ — assumes the direction is preserved.
     $(1, -2)/\sqrt5$ — picks the eigenvector of the smaller eigenvalue. $(0, 1)$ — assumes the
     iteration rotates by 90°.
  4. [numeric] (O2) A 50-step linear recurrence has top eigenvalue 0.95. By what factor does the
     component along its eigenvector shrink? → $0.95^{50} = 0.0769$ (tolerance 0.002).
  5. [multi-select] (O3) For a real symmetric matrix: real eigenvalues; orthogonal eigenvectors for
     distinct eigenvalues; always invertible; all eigenvalues positive. → First two. Distractors:
     always invertible — a zero eigenvalue is allowed. All positive — that is positive definite,
     a stronger condition.
  6. [free recall] (O4) What does $\kappa$ measure and why does gradient descent care?
- Review cards:
  - Characteristic equation of a 2×2 $A$? → $\lambda^2 - \operatorname{tr}(A)\lambda + \det A = 0$.
  - Why does $A^t x$ line up with one direction? → Every component is multiplied by its $\lambda^t$;
    the largest $|\lambda|$ dominates.
  - Spectral theorem? → Real symmetric $A = Q\Lambda Q^\top$, $Q$ orthogonal, $\Lambda$ real diagonal.
  - What would happen to gradient descent on a bowl with $\kappa = 10^4$? → Either it diverges along
    the steep direction or it crawls along the flat one, needing on the order of $10^4$ steps.
- Build: `power_iteration(A, iters, tol)` returning the top eigenpair. Auto-checked against
  `numpy.linalg.eigh` on random symmetric matrices; property: $\|Av - \lambda v\| < 10^{-6}$ whenever
  the spectral gap is at least 0.1. (~40 min)
- Sources:
  - Strang, G. (2016). *Introduction to Linear Algebra*, 5th ed. Ch. 6.
  - Trefethen, L. N., & Bau, D. (1997). *Numerical Linear Algebra*. SIAM.
  - 3Blue1Brown (2016). *Essence of Linear Algebra* (eigenvectors and eigenvalues).

### `math.svd` — SVD: every matrix is a rotation, a stretch and a rotation
- Path: spine
- Promise: You can state the SVD, compute the best rank-$k$ approximation and its error from the
  singular values, and count what a low-rank factorisation saves.
- Minutes: read 20 · practice 15
- Prerequisites: `math.eigen`, `code.numpy`
- Objectives:
  - O1: State $A = U\Sigma V^\top$ with the shapes of each factor for an $m\times n$ matrix.
  - O2: Compute the relative error of the best rank-$k$ approximation from the singular values
    (Eckart–Young).
  - O3: Count the parameters of a rank-$k$ factorisation and compare with the full matrix.
  - O4: Compute singular values as square roots of the eigenvalues of $A^\top A$.
- Hook: A 4096×4096 weight matrix holds 16.8M numbers. If its singular values fall off fast, a
  rank-64 factorisation stores $2\cdot4096\cdot64 = 524{,}288$ numbers, 3.1% of the original, and
  loses little. LoRA (`llm.lora`) bets that fine-tuning updates have this shape.
- Socratic sequence:
  1. Q: $A = \begin{pmatrix}3 & 0\\ 4 & 5\end{pmatrix}$ maps the unit circle to an ellipse. Is that
     ellipse's longest axis along a column of $A$? → No; the column $(3, 4)$ has length 5, but the
     longest axis is 6.71. Wrong: "yes, the longest column" → Follow-up: compute $\|Ax\|$ for
     $x = (0.6, 0.8)$. Is it longer than 5?
  2. Q: Any linear map sends a circle to an ellipse. Describe the map as three moves: what happens
     before the stretch, the stretch, what happens after? → Rotate (pick the input axes $V$),
     stretch along those axes ($\Sigma$), rotate into the output axes ($U$). Wrong: "just a stretch" →
     Follow-up: a pure axis-aligned stretch maps the circle to an ellipse aligned with $x$ and $y$.
     Is this ellipse aligned?
  3. Q: An image matrix has singular values 100, 40, 3, 1, 0.5, … If you keep only the first two
     stretch directions, roughly how much of the matrix survives? → Most of it: the energy is
     $\sum\sigma_i^2$, and the first two dominate. Wrong: "2 of $n$ directions, so $2/n$" →
     Follow-up: compare $100^2 + 40^2$ with $3^2 + 1^2 + 0.5^2$.
  4. Q: Storing a rank-$k$ version of an $m\times n$ matrix: how many numbers? → $k(m + n)$ (plus $k$
     singular values, usually folded in). Wrong: "$k\cdot m\cdot n$" → Follow-up: a rank-1 matrix is
     $uv^\top$. How many numbers are in $u$ and $v$ together?
- Outline:
  - Every matrix of any shape factors as $U\Sigma V^\top$: rotate, stretch along axes, rotate.
  - Singular values are the stretch factors, sorted; $\sigma_i^2$ are the eigenvalues of $A^\top A$.
  - Truncating to the top $k$ terms gives the best rank-$k$ approximation in Frobenius and spectral
    norm (Eckart & Young 1936); the Frobenius error is $\sqrt{\sum_{i>k}\sigma_i^2}$.
  - A rank-$k$ factor costs $k(m+n)$ numbers instead of $mn$.
  - Singular values near zero mean redundant directions: effective rank.
  - The pseudoinverse via SVD solves least squares even when $A^\top A$ is singular
    (`ml.linear-regression`).
  - Used later in PCA (`ml.pca`), LoRA (`llm.lora`), compression and analysing activations.
- Lab: `lora-rank` (`which-compresses`). Predict first: three 128×128 matrices: rank 4 plus small
  noise; singular values falling as $i^{-1.5}$; i.i.d. Gaussian entries. A rank-8 factorisation
  stores 2,048 of their 16,384 numbers. Which can rank 8 reproduce within 10% relative error? → The
  first two: they need rank 4 (2.2% error) and rank 6 (9.9%). The Gaussian matrix needs rank 99,
  because its spectrum is flat. The learner then loads the photograph, moves the rank slider and
  reads the error and the numbers stored at each rank.
- Practice (hardest first):
  1. [derivation-to-number] (O2) A matrix has singular values $(10, 5, 2, 1)$. What is the relative
     Frobenius error of its best rank-2 approximation? → $\sqrt{4+1}/\sqrt{100+25+4+1} = 0.196$
     (tolerance 0.002).
  2. [numeric] (O4) Largest singular value of $\begin{pmatrix}3 & 0\\ 4 & 5\end{pmatrix}$. →
     $A^\top A = \begin{pmatrix}25 & 20\\ 20 & 25\end{pmatrix}$, eigenvalues 45 and 5,
     $\sigma_1 = \sqrt{45} = 6.708$ (tolerance 0.01).
  3. [numeric] (O3) Numbers stored by a rank-16 factorisation of a 1024×4096 matrix. → $16\cdot5120 =
     81{,}920$ (1.95% of 4,194,304).
  4. [predict-output] (O1) $A$ is 768×3072. Give the shapes of $U$, $\Sigma$ and $V$ in
     `np.linalg.svd(A)` and in `np.linalg.svd(A, full_matrices=False)`. → Full: $U$ 768×768,
     $\Sigma$ 768×3072 (NumPy returns its 768 diagonal entries as a vector), $V$ 3072×3072. Thin: $U$
     768×768, $\Sigma$ 768×768, $V$ 3072×768 (NumPy returns $V^\top$, 768×3072). There are at most
     $\min(m, n) = 768$ singular values.
  5. [choice] (O2) Which 1000×1000 matrix compresses worst at rank 10? → A matrix of i.i.d. Gaussian
     entries. Distractors: a photograph — natural images have fast-decaying spectra. A user–movie
     ratings matrix — a few tastes explain most ratings. An outer product $uv^\top$ — rank 1,
     compressed exactly.
  6. [cloze] (O4) $\sigma_i(A)^2$ are the eigenvalues of __. → $A^\top A$ (or $AA^\top$).
  7. [free recall] (O2) State the Eckart–Young theorem and the error formula.
- Review cards:
  - Shapes in the thin SVD of an $m\times n$ matrix ($m\ge n$)? → $U$: $m\times n$, $\Sigma$:
    $n\times n$, $V^\top$: $n\times n$.
  - Error of the best rank-$k$ approximation? → $\sqrt{\sum_{i>k}\sigma_i^2}$ in Frobenius norm.
  - Storage of a rank-$k$ factorisation? → $k(m+n)$.
  - What would happen if you compressed a random Gaussian matrix to rank 10? → Most of its energy
    is lost; its singular values do not decay fast.
- Build: `low_rank(A, k)` and `rank_for_energy(A, frac)` (smallest $k$ keeping a fraction of
  $\sum\sigma^2$). Auto-checked against NumPy's SVD; properties: error is non-increasing in $k$, the
  approximation's rank is at most $k$, $k = n$ reconstructs to $10^{-8}$. (~40 min)
- Sources:
  - Eckart, C., & Young, G. (1936). The approximation of one matrix by another of lower rank.
    *Psychometrika*, 1.
  - Strang, G. (2016). *Introduction to Linear Algebra*, 5th ed. Ch. 7.
  - Trefethen, L. N., & Bau, D. (1997). *Numerical Linear Algebra*. SIAM.

### `math.derivatives` — A derivative is the best linear guess for a small change
- Path: spine
- Promise: You can differentiate the functions ML uses, predict a small change from a derivative,
  and check a derivative numerically with the right step size.
- Minutes: read 18 · practice 12
- Prerequisites: `start.map`, `code.numpy`
- Objectives:
  - O1: Compute derivatives of polynomial, exponential, logarithmic and quotient expressions.
  - O2: Predict $f(x+h)$ with $f(x) + f'(x)h$ and say how the error scales with $h$.
  - O3: Derive $\sigma'(x) = \sigma(x)(1-\sigma(x))$ and evaluate it.
  - O4: Estimate a derivative with central differences and choose $h$ given floating-point limits.
- Hook: A model's loss is 2.30 at weight $w = 1.0$ and the derivative there is −4. Move $w$ to
  1.01 and you can predict the new loss, 2.26, without running the model. Every training step makes
  this bet.
- Socratic sequence:
  1. Q: $f(w) = w^3 - 2w$. At $w = 2$, $f = 4$. Guess $f(2.1)$ without computing a cube. → Use the
     slope: $f'(2) = 10$, so $f(2.1) \approx 4 + 10\cdot0.1 = 5.0$ (true: 5.061). Wrong: "I can't
     without computing" → Follow-up: if $f$ were a straight line with slope 10 through $(2, 4)$, what
     would it give at 2.1?
  2. Q: Your guess was off by 0.061. Now step only 0.01. Predict the new error: 10 times smaller,
     100 times smaller, or the same? → About 100 times smaller (0.0006): the error grows like $h^2$.
     Wrong: "10 times smaller" → Follow-up: the error comes from the curve bending away from the
     line. If bending is quadratic, what does shrinking $h$ by 10 do to $h^2$?
  3. Q: You can't differentiate a function by hand but you can evaluate it. How would you estimate
     $f'(x)$? → $(f(x+h) - f(x-h))/2h$. Wrong: "use $h = 10^{-15}$ to be exact" → Follow-up:
     float64 stores about 16 significant digits. If $f(x+h)$ and $f(x-h)$ agree in their first 15
     digits, how many correct digits does their difference keep?
  4. Q: The sigmoid $\sigma(x) = 1/(1+e^{-x})$ is 0.98 at $x = 4$. Is its slope there large or
     small? → Small: $\sigma'(4) = 0.98 \cdot 0.02 \approx 0.018$. Wrong: "large, the value is
     near 1" → Follow-up: look at the curve at $x = 4$ and $x = 5$. How much does the value change?
- Outline:
  - The derivative is the slope of the best linear approximation: $f(x+h) \approx f(x) + f'(x)h$.
  - The approximation error is $O(h^2)$ and grows with curvature (`math.hessian`).
  - The rules you will use: power, exp, log, product, quotient. $\sigma' = \sigma(1-\sigma)$, at most
    0.25, tiny when $|x|$ is large: saturated units pass almost no gradient (`dl.init`).
  - Central differences have $O(h^2)$ truncation error, forward differences $O(h)$. Too small an $h$
    loses to round-off; for float64 central differences, $h \approx 10^{-5}$ is near the sweet spot.
  - Gradient checking compares analytic and numeric derivatives by relative error; around $10^{-7}$
    in float64 means agreement, above $10^{-4}$ usually means a bug.
  - Kinks such as ReLU at 0 use a subgradient; frameworks pick 0 there and nothing breaks in practice.
- Lab: Worked prediction. Predict first: steps 1 and 2 of the sequence, committed before a plot
  shows the curve, the tangent line and the gap at $h = 0.1$ and $h = 0.01$.
- Practice (hardest first):
  1. [derivation-to-number] (O3) Derive $\sigma'(x)$ in terms of $\sigma(x)$, then evaluate $\sigma'(4)$.
     → $\sigma(4)(1-\sigma(4)) = 0.0177$ (tolerance 0.0002).
  2. [predict-output] (O4) In float64, `(exp(h) - exp(-h)) / (2*h)` estimates $\frac{d}{dx}e^x$ at 0
     (true value 1). Which $h$ gives the smallest error: $10^{-1}$, $10^{-5}$ or $10^{-12}$? →
     $10^{-5}$ (error ~$10^{-11}$). Distractors: $10^{-12}$ — "smaller is always better" ignores
     round-off; its error is ~$3\times10^{-5}$. $10^{-1}$ — truncation dominates; error ~$1.7\times10^{-3}$.
  3. [numeric] (O1) $f(x) = x^2e^{-x}$. Compute $f'(1)$. → $(2x - x^2)e^{-x}$ at 1 $= e^{-1} = 0.368$
     (tolerance 0.001).
  4. [numeric] (O2) Loss 2.30, $dL/dw = -4$, one gradient step $w \leftarrow w - 0.05\,dL/dw$. Predicted
     new loss to first order? → $2.30 - 0.05\cdot16 = 1.50$.
  5. [choice] (O1) What does PyTorch return for the gradient of `relu(x)` at exactly $x = 0$? → 0.
     Distractors: 0.5 — averages the two one-sided slopes; frameworks do not. NaN — the kink is
     handled by convention, not left undefined. 1 — that is the slope for $x > 0$.
  6. [free recall] (O2) Write the linear approximation and the order of its error.
- Review cards:
  - Linear approximation of $f$ near $x$? → $f(x+h) \approx f(x) + f'(x)h$, error $O(h^2)$.
  - $\sigma'(x)$? → $\sigma(x)(1-\sigma(x))$; maximum 0.25 at 0.
  - Why not use $h = 10^{-15}$ in a finite difference? → Round-off: the two function values agree in
    almost every digit, so the difference is mostly noise.
  - What would happen to gradients through a sigmoid whose input is 10? → They shrink by
    $\sigma'(10) \approx 4.5\times10^{-5}$; the unit is saturated.
- Build: `numeric_grad(f, x, h)` and `grad_check(f, grad_f, x)` returning the relative error.
  Auto-checked on 20 hidden functions, three with deliberately wrong analytic gradients that must be
  flagged; property: relative error below $10^{-7}$ for correct gradients at random float64 points.
  (~40 min)
- Sources:
  - 3Blue1Brown (2017). *Essence of Calculus*, video series.
  - Goodfellow, I., Bengio, Y., & Courville, A. (2016). *Deep Learning*. MIT Press. Ch. 4.
  - Baydin, A. G., Pearlmutter, B. A., Radul, A. A., & Siskind, J. M. (2018). Automatic
    differentiation in machine learning: a survey. *JMLR*, 18. arXiv:1502.05767.

### `math.chain-rule` — The chain rule: multiply local slopes along the path
- Path: spine
- Promise: You can differentiate any composite expression by drawing its computational graph and
  walking it backwards, including variables used more than once.
- Minutes: read 18 · practice 15
- Prerequisites: `math.derivatives`, `code.numpy`
- Objectives:
  - O1: Differentiate a composite function of three or more nested pieces.
  - O2: Draw the computational graph of an expression and compute every gradient by a backward pass.
  - O3: Sum the contributions when a variable feeds more than one node.
  - O4: Explain why reverse mode gives all parameter gradients for about the cost of one forward
    pass.
- Hook: $L = (\sigma(wx + b) - y)^2$ with $w = 2$, $x = 1$, $b = -1$, $y = 1$. Expanding the whole
  expression to get $\partial L/\partial w$ is slow and error-prone. Walking the graph backward gives
  it in three multiplications: $-0.538 \times 0.197 \times 1 = -0.106$.
- Socratic sequence:
  1. Q: A car's fuel use rises 0.06 litres per km; its distance rises 80 km per hour. How fast does
     fuel use rise per hour? → $0.06 \times 80 = 4.8$ litres per hour: rates multiply. Wrong:
     "$0.06 + 80$" → Follow-up: check units. What are the units of a sum of L/km and km/h?
  2. Q: Write $L = (\sigma(wx+b) - y)^2$ as a chain $z = wx + b$, $a = \sigma(z)$, $L = (a - y)^2$.
     What is the local derivative of each link? → $\partial z/\partial w = x$, $\partial a/\partial z
     = a(1-a)$, $\partial L/\partial a = 2(a-y)$. Wrong: "$\partial L/\partial a = 2a$" →
     Follow-up: if $a = y$ the loss is at its minimum. What should the slope be there?
  3. Q: Which order is cheaper if you want $\partial L/\partial w$ and $\partial L/\partial b$:
     start at $w$ and go forward for each, or start at $L$ and go backward once? → Backward once:
     $\partial L/\partial z$ is shared and computed once. Wrong: "same cost" → Follow-up: now the
     model has a billion weights and one loss. How many forward sweeps would the first approach need?
  4. Q: $f = x\cdot x + x$. In the graph, $x$ feeds two nodes. At $x = 3$, what is $df/dx$, and how
     do you get it from the graph? → 7: add the gradient arriving from each use ($2x$ from the
     product, 1 from the sum). Wrong: "6, from the $x\cdot x$ node" → Follow-up: change $x$ by
     0.001 and recompute $f$. By how much did it move?
- Outline:
  - $(f\circ g)'(x) = f'(g(x))\,g'(x)$: rates multiply along a path.
  - Any expression is a graph of primitive operations; each node needs only its own local derivative.
  - Backward pass: seed $\partial L/\partial L = 1$ and multiply by local derivatives walking back.
    This is reverse-mode differentiation, which `dl.backprop` turns into code.
  - A variable used twice receives the sum of the gradients from each use. Forgetting the sum is the
    most common hand-derivation bug.
  - Reverse mode costs a small constant times one forward pass for all gradients of one scalar;
    forward mode costs one pass per input. Training has one loss and many parameters.
  - Long chains multiply many factors: below 1 they vanish, above 1 they explode (`math.eigen`,
    `dl.init`).
- Lab: `backprop-stepper`. Predict first: "Before stepping: which node's gradient do you need
  before you can compute $\partial L/\partial w$?" Then the learner steps through the forward and
  backward pass of the hook expression; each edge shows its local derivative and the accumulated
  gradient.
- Practice (hardest first):
  1. [derivation-to-number] (O1) $L = (\sigma(wx + b) - y)^2$ with $w = 0.5$, $x = 2$, $b = 0$, $y = 0$.
     Compute $\partial L/\partial w$. → $2a \cdot a(1-a) \cdot x$ with $a = \sigma(1) = 0.731$:
     0.575 (tolerance 0.002).
  2. [find-the-bug] (O3) Manual backward for `a = x*x; f = a + x`:
     ```python
     f_grad = 1.0
     a_grad = f_grad            # line 1
     x_grad = f_grad            # line 2
     x_grad = a_grad * 2 * x    # line 3
     ```
     → Line 3: it overwrites the contribution from line 2; it must be `x_grad += a_grad * 2 * x`.
     At $x = 3$ the buggy code returns 6 instead of 7. Distractors: line 1 — the gradient of a sum
     passes through unchanged. Line 2 — same rule; correct.
  3. [numeric] (O1) $\frac{d}{dx}\ln(1 + e^{3x})$ at $x = 0$. → $3\sigma(3x) = 1.5$.
  4. [ordering] (O2) Order the backward computations for $L = (\sigma(wx+b)-y)^2$: $\partial L/\partial z$;
     $\partial L/\partial w$ and $\partial L/\partial b$; $\partial L/\partial L = 1$; $\partial
     L/\partial a$. → $\partial L/\partial L$, $\partial L/\partial a$, $\partial L/\partial z$, then
     $\partial L/\partial w$ and $\partial L/\partial b$.
  5. [choice] (O4) Why does training use reverse mode? → It yields all parameter gradients of one scalar
     loss for a small multiple of one forward pass. Distractors: more accurate — both modes are exact.
     Less memory — reverse mode stores intermediates, so it uses more. Works on non-differentiable
     functions — neither does.
  6. [free recall] (O3) What happens to the gradient of a variable that feeds two nodes, and why?
- Review cards:
  - Chain rule in one line? → $(f\circ g)' = f'(g)\,g'$; along a graph, multiply local derivatives.
  - A variable used twice gets what gradient? → The sum of the gradients from each use.
  - Why reverse mode for training? → One scalar output, many inputs: one backward pass gives all.
  - What would happen to the gradient after 30 links that each have derivative 0.25? →
    $0.25^{30} \approx 10^{-18}$: it vanishes.
- Build: `forward_backward(w, x, b, y)` returning $L$ and both gradients for the hook expression,
  plus a version for `x*x + x`. Auto-checked with the learner's own `grad_check` from
  `math.derivatives` at 1,000 random points. (~30 min)
- Sources:
  - Rumelhart, D. E., Hinton, G. E., & Williams, R. J. (1986). Learning representations by
    back-propagating errors. *Nature*, 323.
  - Baydin, A. G., et al. (2018). Automatic differentiation in machine learning: a survey. *JMLR*.
    arXiv:1502.05767.
  - Olah, C. (2015). Calculus on computational graphs: Backpropagation. colah.github.io.
  - Karpathy, A. (2022). *Neural Networks: Zero to Hero*, lecture 1 (micrograd). Video.

### `math.gradients` — The gradient points uphill; training walks the other way
- Path: spine
- Promise: You can compute gradients and directional derivatives of functions of several variables
  and run gradient descent by hand on a 2D surface.
- Minutes: read 20 · practice 15
- Prerequisites: `math.chain-rule`, `math.vectors`, `code.numpy`
- Objectives:
  - O1: Compute the partial derivatives and gradient of a function of several variables.
  - O2: Compute a directional derivative and show the gradient is the direction of steepest ascent.
  - O3: Run gradient descent steps by hand on a 2D quadratic and predict whether the loss falls.
  - O4: Compute the largest stable learning rate for an axis-aligned quadratic.
- Hook: $f(x, y) = x^2 + 10y^2$ at $(1, 1)$ has gradient $(2, 20)$. One step with learning rate 0.1
  lands at $(0.8, -1)$: $y$ overshot to the other side, $x$ barely moved, and $f$ fell only from 11 to
  10.64. The gradient gives the steepest direction, not the best one.
- Socratic sequence:
  1. Q: You stand on a hillside at $(1, 1)$ where height is $f = x^2 + 10y^2$. Step 0.01 east: how
     much does height change? Step 0.01 north? → East: about $2\cdot0.01 = 0.02$. North: about
     $20\cdot0.01 = 0.2$. These are the partial derivatives. Wrong: "the same, the step is the same"
     → Follow-up: compute $f(1.01, 1)$ and $f(1, 1.01)$.
  2. Q: You may step 0.01 in any direction $u$ (a unit vector). Which direction raises the height
     most? → Along $(2, 20)$ normalised: the gradient. Wrong: "straight north, it has the biggest
     partial" → Follow-up: compute the change for $u = (0, 1)$ and for $u = (2, 20)/\|(2,20)\|$.
     Which is larger?
  3. Q: To go downhill fastest, step along $-\nabla f$. Take one step of size $\eta = 0.1$ from
     $(1, 1)$. Where do you land? → $(0.8, -1)$: $y$ jumped across the valley. Wrong: "near $(0, 0)$,
     the minimum" → Follow-up: compute $1 - 0.1\cdot20$. What happened to $y$?
  4. Q: Along $y$ alone, each step does $y \leftarrow y(1 - 20\eta)$. For which $\eta$ does $y$ shrink
     instead of grow? → $|1 - 20\eta| < 1$, so $\eta < 0.1$. Wrong: "any small $\eta$ works, and
     0.15 is small" → Follow-up: run three steps with $\eta = 0.15$ from $y = 1$. What sequence do you
     get?
- Outline:
  - A partial derivative varies one input and freezes the rest; the gradient stacks them.
  - $\nabla f$ has the shape of the input, a rule frameworks enforce: `p.grad.shape == p.shape`.
  - Directional derivative $D_u f = \nabla f\cdot u$, largest when $u$ points along $\nabla f$, with
    value $\|\nabla f\|$.
  - The gradient is perpendicular to the contour through the point.
  - Gradient descent $\theta \leftarrow \theta - \eta\nabla L$ lowers $L$ by about $\eta\|\nabla L\|^2$
    for small $\eta$.
  - On elongated bowls the steepest direction zigzags; momentum and Adam (`dl.optimizers`) exist for
    this.
  - Convexity: $f$ is convex when every chord lies on or above its graph; for a twice-differentiable
    $f$ that means a positive semidefinite Hessian everywhere (`math.hessian`). On a convex loss every
    local minimum is global, so gradient descent with a small enough step finds the best fit. Linear
    and logistic regression losses are convex (`ml.logistic-regression`); neural-network losses are
    not.
  - For a vector-valued function the derivative is a Jacobian matrix (`math.matrix-calculus`).
- Lab: `gradient-descent-3d`. Predict first: "On $x^2 + 10y^2$, with $\eta = 0.09$, then
  $\eta = 0.11$: which run converges?" Then the learner sets $\eta$ and watches the path; above
  $\eta = 0.1$ the $y$ coordinate diverges while $x$ still crawls.
- Practice (hardest first):
  1. [derivation-to-number] (O3) $f(x,y) = x^2 + 10y^2$, start $(1,1)$, $\eta = 0.09$. What is $f$ after
     two steps? → $x = 0.82^2 = 0.6724$, $y = (-0.8)^2 = 0.64$; $f = 0.452 + 4.096 = 4.548$
     (tolerance 0.005).
  2. [numeric] (O4) Largest learning rate for which gradient descent on $f$ converges from any start. →
     0.1 (strictly less than).
  3. [numeric] (O2) Directional derivative of $f(x,y) = x^2y$ at $(1, 2)$ along $u = (3, 4)/5$. →
     $\nabla f = (4, 1)$, $D_u f = 16/5 = 3.2$.
  4. [cloze] (O1) $f(W) = \mathbf{1}^\top W \mathbf{1}$ for $W$ of shape 3×4. $\nabla_W f$ has shape __
     and every entry equals __. → 3×4; 1.
  5. [choice] (O2) On a contour plot, the gradient at a point is: → perpendicular to the contour,
     pointing toward higher values. Distractors: tangent to the contour — the function does not
     change along the contour. Pointing at the minimum — it points uphill, and even $-\nabla f$ need
     not point at the minimum. Perpendicular toward lower values — that is $-\nabla f$.
  6. [free recall] (O2) Why is the steepest direction not always the fastest route to the minimum?
- Review cards:
  - Shape of $\nabla_W L$? → Same as $W$.
  - Steepest-ascent direction and rate? → $\nabla f/\|\nabla f\|$, rate $\|\nabla f\|$.
  - Stability bound for gradient descent on $a x^2$? → $\eta < 1/a$ (curvature $2a$, bound $2/2a$).
  - What would happen if you doubled $\eta$ past the bound on a quadratic? → The iterate flips sign
    and grows every step: divergence.
- Build: `gd(f, grad, x0, lr, steps)` and an experiment that finds the largest stable learning rate
  on $x^2 + \kappa y^2$ for $\kappa \in \{1, 10, 100\}$. Auto-checked: reported thresholds within 2%
  of $1/\kappa$. (~45 min)
- Sources:
  - Goodfellow, I., et al. (2016). *Deep Learning*. Ch. 4.3.
  - Boyd, S., & Vandenberghe, L. (2004). *Convex Optimization*. Cambridge University Press. Ch. 9.
  - Nocedal, J., & Wright, S. J. (2006). *Numerical Optimization*, 2nd ed. Springer. Ch. 2–3.

### `math.matrix-calculus` — Matrix calculus by shape-checking
- Path: spine
- Promise: You can derive the gradients of linear layers, softmax-cross-entropy and least squares,
  and recover a forgotten formula from shapes alone.
- Minutes: read 22 · practice 18
- Prerequisites: `math.gradients`, `math.matrices`, `code.numpy`
- Objectives:
  - O1: Compute $\partial L/\partial W$, $\partial L/\partial x$ and $\partial L/\partial b$ for
    $y = Wx + b$ given $\partial L/\partial y$, for one example and for a batch.
  - O2: Derive the softmax Jacobian and show the softmax-cross-entropy gradient is $p - \text{onehot}(y)$.
  - O3: Compute $\nabla_w\|Xw - y\|^2$.
  - O4: Use shape matching to recover a gradient formula and to find a shape bug.
- Hook: In a linear layer $y = Wx$ with $W$ of shape 512×256, backprop hands you
  $\partial L/\partial y$, a 512-vector. You need $\partial L/\partial W$: 131,072 numbers. The answer
  is one outer product, $(\partial L/\partial y)\,x^\top$, and the shapes nearly force it.
- Socratic sequence:
  1. Q: $y = Wx$, $W$ is 3×2, $x = (1, 2)$, and $g = \partial L/\partial y = (1, 0, -1)$. Entry
     $W_{11}$ affects only $y_1$, through $y_1 = W_{11}x_1 + W_{12}x_2$. What is $\partial
     L/\partial W_{11}$? → $g_1 x_1 = 1$. Wrong: "$g_1 = 1$, the $x$ doesn't matter" → Follow-up:
     if $x_1$ were 0, would changing $W_{11}$ change anything?
  2. Q: Generalise: $\partial L/\partial W_{ij} = ?$ And what single matrix expression has entries
     $g_i x_j$ and shape 3×2? → $g\,x^\top$. Wrong: "$x\,g^\top$" → Follow-up: what shape does
     $x\,g^\top$ have? Does it match $W$?
  3. Q: Now a batch: $X$ is $B\times n$, $Y = XW^\top$ is $B\times m$, $G = \partial L/\partial Y$ is
     $B\times m$. $\partial L/\partial W$ must be $m\times n$. Which product of $G$ and $X$ has that
     shape? → $G^\top X$: it sums the per-example outer products. Wrong: "$X^\top G$" → Follow-up:
     write the shape of $X^\top G$. Is it $m\times n$?
  4. Q: Logits $z = (2, 1, 0)$, true class 0, loss $-\log\operatorname{softmax}(z)_0$. Nudge $z_2$
     up a little. Does the loss rise or fall, and by about how much per unit? → Rises by $p_2 = 0.09$:
     the gradient is $p - \text{onehot}$. Wrong: "falls, more total mass" → Follow-up: raising $z_2$
     gives class 2 more probability. Where does that probability come from?
- Outline:
  - Convention: the gradient of a scalar with respect to a tensor has that tensor's shape.
  - The Jacobian of $f:\mathbb{R}^n\to\mathbb{R}^m$ is $m\times n$; the chain rule is a product of
    Jacobians, but code computes vector-Jacobian products and never forms them.
  - Linear layer: $\partial L/\partial x = W^\top g$, $\partial L/\partial W = g\,x^\top$,
    $\partial L/\partial b = g$. For a batch, parameter gradients sum over examples:
    $\partial L/\partial W = G^\top X$, $\partial L/\partial b = \sum_i G_i$.
  - Shape trick: there is usually exactly one way to combine the available arrays into the required
    shape.
  - Elementwise functions have diagonal Jacobians: their backward is an elementwise multiply.
  - Softmax Jacobian $\operatorname{diag}(p) - pp^\top$; through cross-entropy it collapses to
    $p - \text{onehot}(y)$, which is why frameworks fuse the two.
  - $\nabla_w\|Xw - y\|^2 = 2X^\top(Xw - y)$; zero gives the normal equations (`ml.linear-regression`).
- Lab: Worked prediction. Predict first: with $W$ 3×2, $x = (1, 2)$, $g = (1, 0, -1)$, write the
  shape and the entries of $\partial L/\partial W$. Reveal: $\begin{pmatrix}1&2\\0&0\\-1&-2\end{pmatrix}$.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Logits $z = (2, 1, 0)$, true class 0, cross-entropy loss. Compute the
     loss and $\partial L/\partial z_0$. → $p = (0.665, 0.245, 0.090)$; loss $= 0.408$;
     $\partial L/\partial z_0 = -0.335$ (tolerance 0.001).
  2. [find-the-bug] (O1, O4) `X`: (B, n), `W`: (m, n), `Y = X @ W.T + b`, `G = dL/dY`: (B, m).
     ```python
     dX = G @ W          # line 1
     dW = X.T @ G        # line 2
     db = G.sum(axis=0)  # line 3
     ```
     → Line 2: its shape is (n, m) but `W` is (m, n); it should be `G.T @ X`. Distractors: line 1 —
     (B, m)(m, n) gives (B, n), correct. Line 3 — the bias is shared by all examples, so its gradient
     sums over the batch; correct.
  3. [numeric] (O3) $X = \begin{pmatrix}1&0\\1&1\\1&2\end{pmatrix}$, $y = (1, 2, 2)$, $w = (0, 0)$. Compute
     $\nabla_w\|Xw - y\|^2$. → $-2X^\top y = (-10, -12)$.
  4. [multi-select] (O2) For $J = \operatorname{diag}(p) - pp^\top$ (softmax Jacobian): symmetric; each
     row sums to 0; invertible; diagonal entries are $p_i(1-p_i)$. → Symmetric, rows sum to 0,
     diagonal $p_i(1-p_i)$. Distractor invertible — rows summing to 0 means $J\mathbf{1} = 0$, so it
     is singular (adding a constant to all logits changes nothing).
  5. [cloze] (O1) For $Y = XW^\top + b$: $\partial L/\partial X =$ __, $\partial L/\partial W =$ __. →
     $GW$; $G^\top X$.
  6. [free recall] (O2) Why do frameworks fuse softmax and cross-entropy into one operation?
- Review cards:
  - Gradient of $Wx$ with respect to $W$, given upstream $g$? → $g\,x^\top$.
  - Batch version for $Y = XW^\top$? → $G^\top X$; the batch dimension is summed.
  - Softmax-cross-entropy gradient with respect to logits? → $p - \text{onehot}(y)$.
  - What would happen if you forgot to sum the bias gradient over the batch? → `b.grad` would have
    shape (B, m), which cannot be applied to `b`; or, if you took one row, you would use one example's
    gradient.
- Build: `linear_backward(X, W, G)` and `softmax_ce_backward(Z, y)`. Auto-checked against finite
  differences on Hypothesis-generated shapes, including $B = 1$ and $m = 1$. (~60 min)
- Sources:
  - Parr, T., & Howard, J. (2018). The matrix calculus you need for deep learning. arXiv:1802.01528.
  - Petersen, K. B., & Pedersen, M. S. (2012). *The Matrix Cookbook*. Technical University of Denmark.
  - Karpathy, A. (2022). *Neural Networks: Zero to Hero*, "Becoming a backprop ninja". Video.
  - Goodfellow, I., et al. (2016). *Deep Learning*. Ch. 6.5.

### `math.hessian` — Curvature decides your learning rate
- Path: elite
- Promise: You can compute a Hessian, classify a critical point, derive the $\eta < 2/\lambda_{\max}$
  stability bound, and say why second-order methods are rare for large networks.
- Minutes: read 20 · practice 15
- Prerequisites: `math.matrix-calculus`, `math.eigen`, `code.numpy`
- Objectives:
  - O1: Compute the Hessian of a two-variable function and classify a critical point from its
    eigenvalues.
  - O2: Write the second-order Taylor expansion and compute a Newton step.
  - O3: Derive the stability bound $\eta < 2/\lambda_{\max}$ for gradient descent on a quadratic and
    the convergence rate along each eigen-direction.
  - O4: Explain why saddle points dominate in high dimensions and why full Newton is impractical for
    large models.
- Hook: The Hessian of a 1B-parameter model has $10^{18}$ entries, 4 exabytes in fp32. Nobody forms
  it. Its top eigenvalue alone sets the largest learning rate that will not diverge, and full-batch
  training tends to push that eigenvalue up to about $2/\eta$ and hover there (Cohen et al. 2021).
- Socratic sequence:
  1. Q: $f(x,y) = x^2 - y^2$ has zero gradient at the origin. Minimum, maximum or neither? →
     Neither: a saddle; up along $x$, down along $y$. Wrong: "minimum, the gradient is zero" →
     Follow-up: compute $f(0, 0.1)$.
  2. Q: For $f(x,y) = x^2 + 3xy + y^2$ the second derivatives are $f_{xx} = 2$, $f_{yy} = 2$,
     $f_{xy} = 3$. Both diagonal entries are positive. Is the origin a minimum? → No: the Hessian
     $\begin{pmatrix}2&3\\3&2\end{pmatrix}$ has eigenvalues 5 and −1. Wrong: "yes, positive diagonal"
     → Follow-up: evaluate $f(1, -1)$.
  3. Q: On a quadratic with Hessian eigenvalue $\lambda$, gradient descent multiplies the error along
     that eigenvector by $(1 - \eta\lambda)$ each step. With eigenvalues 50 and 0.5, what is the
     largest safe $\eta$, and how fast does the flat direction converge then? → $\eta < 0.04$; the flat
     direction shrinks by at most $1 - 0.04\cdot0.5 = 0.98$ per step. Wrong: "use $\eta = 2/0.5 = 4$ for
     the flat direction" → Follow-up: compute $1 - 4\cdot50$. What happens to the steep direction?
  4. Q: In a random critical point of a function of $n$ variables, suppose each Hessian eigenvalue is
     positive or negative with probability one half. How likely is a minimum for $n = 100$? →
     $2^{-100}$: almost every critical point is a saddle. Wrong: "about half" → Follow-up: what must
     be true of all 100 eigenvalues for a minimum?
- Outline:
  - $f(x+\delta) \approx f + g^\top\delta + \tfrac12\delta^\top H\delta$.
  - All Hessian eigenvalues positive: a minimum; mixed signs: a saddle.
  - Gradient descent on a quadratic: each eigen-direction evolves as $(1-\eta\lambda_i)^t$. Stable
    iff $\eta < 2/\lambda_{\max}$; speed limited by $\lambda_{\min}$; steps scale with $\kappa$.
  - Newton's step $\delta = -H^{-1}g$ solves a quadratic in one step but needs $O(n^2)$ memory and
    $O(n^3)$ time. Adam's per-coordinate scaling divides by running gradient magnitudes, not by
    curvature; it helps on badly scaled problems without estimating the Hessian.
  - In high dimensions saddles, not poor local minima, are what slow optimisation (Dauphin et al.
    2014).
  - Edge of stability: sharpness rises to about $2/\eta$ and stays (Cohen et al. 2021).
  - A Hessian-vector product costs about two gradient evaluations (Pearlmutter 1994); that is how
    sharpness is measured.
- Lab: `gradient-descent-3d` in quadratic mode. Predict first: "Eigenvalues 50 and 0.5. Will
  $\eta = 0.039$ converge? $\eta = 0.041$?" Then the learner sets the eigenvalues and $\eta$; the run
  diverges exactly when $\eta$ crosses $2/\lambda_{\max}$.
- Practice (hardest first):
  1. [numeric] (O3) Hessian eigenvalues $\{50, 0.5\}$, $\eta = 0.03$. After 100 steps, by what factor has
     the error along the $\lambda = 0.5$ direction shrunk? → $0.985^{100} = 0.221$ (tolerance 0.003).
  2. [derivation-to-number] (O1) $f(x,y) = x^2 + 3xy + y^2$. Give the Hessian eigenvalues and classify the
     origin. → 5 and −1; saddle.
  3. [numeric] (O2) One Newton step for $f(x) = x^4$ from $x = 1$. → $1 - 4/12 = 0.667$.
  4. [choice] (O4) The main obstacle to Newton's method for a 7B-parameter model: → The Hessian has
     $4.9\times10^{19}$ entries; it cannot be stored or inverted. Distractors: Newton only works on
     convex functions — it runs anywhere, though it can head for saddles. The Hessian is undefined
     for ReLU networks — it exists almost everywhere. Newton converges more slowly than gradient
     descent — near a minimum it converges quadratically.
  5. [free recall] (O1, O4) What sign pattern do the Hessian eigenvalues have at a saddle, and why do saddles
     outnumber minima in high dimension?
- Review cards:
  - Second-order Taylor expansion? → $f + g^\top\delta + \tfrac12\delta^\top H\delta$.
  - Stability bound for gradient descent on a quadratic? → $\eta < 2/\lambda_{\max}(H)$.
  - Why is full Newton not used for large nets? → $O(n^2)$ memory, $O(n^3)$ solve.
  - What would happen if $\eta$ were set to $2.2/\lambda_{\max}$? → The error along the top
    eigenvector grows by 1.2× per step, flipping sign: divergence.
- Build: `hvp(grad_fn, x, v)` by finite differences of gradients, and power iteration on it to
  estimate $\lambda_{\max}$ for a 20-parameter MLP's loss. Auto-checked: estimate within 5% of the
  exact top eigenvalue the grader computes. (~60 min)
- Sources:
  - Nocedal, J., & Wright, S. J. (2006). *Numerical Optimization*, 2nd ed. Ch. 2–3.
  - Dauphin, Y., et al. (2014). Identifying and attacking the saddle point problem in
    high-dimensional non-convex optimization. *NeurIPS 2014*. arXiv:1406.2572.
  - Cohen, J., Kaur, S., Li, Y., Kolter, J. Z., & Talwalkar, A. (2021). Gradient descent on neural
    networks typically occurs at the edge of stability. *ICLR 2021*. arXiv:2103.00065.
  - Pearlmutter, B. A. (1994). Fast exact multiplication by the Hessian. *Neural Computation*, 6.

### `math.probability` — Probability is bookkeeping for uncertainty
- Path: spine
- Promise: You can compute joint, marginal and conditional probabilities, use the chain rule of
  probability, and work in log space without underflow.
- Minutes: read 20 · practice 12
- Prerequisites: `start.map`, `code.numpy`
- Objectives:
  - O1: Compute joint, marginal and conditional probabilities from a table, and test independence.
  - O2: Write the chain rule of probability and use it to score a sequence.
  - O3: Distinguish a density from a probability and compute probabilities from a density.
  - O4: Compute sequence log-probabilities and predict when products of probabilities underflow.
- Hook: The probability a model writes one particular 20-token answer is a product of 20 conditional
  probabilities. If each is 0.9, the answer has probability 0.12; if each is 0.99, 0.82. Every
  language model scores text this way.
- Socratic sequence:
  1. Q: 30% of emails are spam, 16% contain "free", 12% are both. Of emails containing "free", what
     fraction are spam? → $0.12/0.16 = 0.75$. Wrong: "0.30, the spam rate" → Follow-up: restrict to
     the 16 emails in 100 that contain "free". How many of those 16 are spam?
  2. Q: Is "contains free" independent of "is spam"? → No: $0.30 \times 0.16 = 0.048 \ne 0.12$.
     Wrong: "yes, they are different properties" → Follow-up: if they were independent, what would
     $P(\text{spam}\mid\text{free})$ be? Compare with step 1.
  3. Q: A model writes "the cat sat". It gives P("the") = 0.5, P("cat" | "the") = 0.25,
     P("sat" | "the cat") = 0.8. Probability of the whole phrase? → 0.1. Wrong: "0.5 + 0.25 + 0.8"
     → Follow-up: can a probability exceed 1? What does your sum give?
  4. Q: A uniform distribution on $[0, 0.25]$. What is its density height? → 4. Wrong: "it can't
     be, probabilities are at most 1" → Follow-up: the area under the density must be 1 and the
     width is 0.25. What height gives area 1?
  5. Q: Multiply 400 probabilities of 0.1 in float64. What do you get? → 0.0: $10^{-400}$ is below the
     smallest float64 (about $5\times10^{-324}$). Work in logs: $400\ln0.1 = -921$. Wrong: "a very
     small number" → Follow-up: what is the smallest positive float64?
- Outline:
  - A random variable maps outcomes to numbers; a distribution assigns them probability.
  - Discrete: PMF (Bernoulli for yes/no, categorical for one-of-$K$). Continuous: PDF, with
    $P(a < X < b) = \int_a^b p(x)\,dx$. Densities can exceed 1.
  - Joint, marginal (sum the other variable out), conditional $p(x\mid y) = p(x,y)/p(y)$.
  - Chain rule of probability: $p(x_1,\dots,x_n) = \prod_i p(x_i\mid x_{<i})$, the factorisation
    every autoregressive language model uses (`tf.attention`, `llm.pretraining`).
  - Independence $p(x,y) = p(x)p(y)$; conditional independence is the naive Bayes assumption.
  - Work in log probabilities: sums instead of products, no underflow.
- Lab: Worked prediction. Predict first: step 1, committed before a 10×10 grid of emails colours
  the "free" and "spam" cells.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Joint table: P(spam, free) = 0.12, P(spam, no free) = 0.18,
     P(ham, free) = 0.04, P(ham, no free) = 0.66. Compute $P(\text{free}\mid\text{spam})$. →
     $0.12/0.30 = 0.4$.
  2. [numeric] (O2, O4) Conditional probabilities 0.5, 0.25, 0.8 for three tokens. Natural log-probability of
     the sequence? → $\ln 0.1 = -2.303$ (tolerance 0.005).
  3. [numeric] (O3) Density height of a uniform distribution on $[0, 0.25]$. → 4.
  4. [choice] (O4) `np.prod(np.full(400, 0.1))` in float64 returns: → 0.0. Distractors: 1e-400 — float64
     cannot represent it. NaN — underflow rounds to zero, it does not produce NaN. 5e-324 — that is
     the smallest subnormal; the product rounds past it to 0.
  5. [free recall] (O2) Write the chain rule of probability for three variables and say which model
     family uses it directly.
- Review cards:
  - $p(x\mid y)$ from the joint? → $p(x, y)/p(y)$.
  - Chain rule of probability? → $p(x_1..x_n) = \prod_i p(x_i\mid x_{<i})$.
  - Can a density exceed 1? → Yes; only its integral must be 1.
  - What would happen if you scored a 2,000-token document by multiplying probabilities? → It would
    underflow to 0; sum log-probabilities instead.
- Build: `sequence_logprob(cond_probs)` in log space and `marginalize(joint, axis)`. Auto-checked:
  no underflow for 10,000 tokens; marginals sum to 1; Hypothesis property: conditional times marginal
  reproduces the joint. (~30 min)
- Sources:
  - Blitzstein, J. K., & Hwang, J. (2019). *Introduction to Probability*, 2nd ed. CRC Press.
  - Goodfellow, I., et al. (2016). *Deep Learning*. Ch. 3.
  - Murphy, K. P. (2022). *Probabilistic Machine Learning: An Introduction*. MIT Press. Ch. 2.

### `math.bayes` — Bayes' rule: why a 99%-accurate test is usually wrong when it says yes
- Path: spine
- Promise: You can compute posteriors from priors and likelihoods, update with odds, and predict how
  base rates set a classifier's precision.
- Minutes: read 18 · practice 12
- Prerequisites: `math.probability`, `code.numpy`
- Objectives:
  - O1: Apply Bayes' rule to compute a posterior from a prior and likelihoods.
  - O2: Update posterior odds with likelihood ratios for repeated evidence.
  - O3: Predict a classifier's precision from recall, false positive rate and base rate.
  - O4: Update a Beta prior with Bernoulli observations and compute the posterior mean.
- Hook: One person in 1,000 has a condition. A test catches 99% of cases and clears 99% of healthy
  people. Of those who test positive, 9% have the condition. The same arithmetic sets the precision
  of a fraud model when 0.5% of transactions are fraud.
- Socratic sequence:
  1. Q: 100,000 people are tested; 1 in 1,000 is sick; the test catches 99% of sick people and
     wrongly flags 1% of healthy ones. How many sick people test positive? How many healthy? →
     99 and 999. Wrong: "99 positives in total" → Follow-up: the test flags 1% of healthy people.
     How many healthy people are there?
  2. Q: A random positive walks in. Probability they are sick? → $99/(99 + 999) = 9\%$. Wrong:
     "99%, the test is 99% accurate" → Follow-up: of the 1,098 positives you counted, how many are
     sick?
  3. Q: The same person takes the test again, independently, and is positive again. Now? → About 91%:
     prior odds 1:999, each positive multiplies the odds by 99, giving $9801:999$. Wrong: "98%,
     two 99% tests" → Follow-up: start from the 1,098 positives. How many of the 99 sick and of the
     999 healthy test positive a second time?
  4. Q: A fraud model catches 90% of fraud and flags 2% of legitimate transactions. Fraud is 0.5% of
     traffic. Of flagged transactions, what fraction are fraud? → $0.0045/(0.0045 + 0.0199) = 18\%$.
     Wrong: "90%" → Follow-up: 90% is $P(\text{flag}\mid\text{fraud})$. Is that the question you were
     asked?
- Outline:
  - $p(h\mid d) = p(d\mid h)\,p(h)/p(d)$: posterior ∝ likelihood × prior.
  - Count with natural frequencies (100,000 people): people get it right far more often
    (Gigerenzer & Hoffrage 1995).
  - Odds form: posterior odds = prior odds × likelihood ratio. Independent evidence multiplies.
  - Precision depends on the base rate; recall does not (`ml.evaluation`).
  - Conjugate update: Beta(α, β) after $k$ successes in $n$ becomes Beta(α + k, β + n − k), mean
    $(\alpha+k)/(\alpha+\beta+n)$. Add-one (Laplace) smoothing is α = β = 1.
  - MAP estimation adds a prior to maximum likelihood; it becomes regularisation in
    `ml.regularization`.
  - Naive Bayes is Bayes' rule with conditional independence: a baseline, rarely more.
- Lab: `base-rate` (`test-positive`), people mode. Predict first: "Prevalence 1 in 1,000, test
  99/99. Of positives, what percentage are sick?" → About 9%. The learner then moves the
  prevalence, sensitivity and false-positive-rate sliders over an icon array of 10,000 people; at
  low prevalence, false positives swamp true ones.
- Practice (hardest first):
  1. [derivation-to-number] (O1, O3) Fraud prevalence 0.5%, recall 0.9, false positive rate 0.02. Precision?
     → 0.184 (tolerance 0.002).
  2. [numeric] (O2) Two independent positive results from the 99%/99% test at prevalence 0.001. Posterior
     probability of the condition? → Odds $99^2/999 = 9.81$, probability 0.9075 (tolerance 0.002).
  3. [numeric] (O4) Prior Beta(1, 1); 7 heads in 10 flips. Posterior mean? → 8/12 = 0.667.
  4. [choice] (O3) Prevalence doubles from 0.1% to 0.2%, same 99%/99% test. Precision goes from 9% to
     about: → 17% (roughly doubles). Distractors: unchanged — treats precision as a property of the
     test alone. 99% — confuses precision with sensitivity. 4.5% — inverts the direction of the
     base-rate effect.
  5. [free recall] (O2) Write Bayes' rule in odds form and explain how it handles several independent
     pieces of evidence.
- Review cards:
  - Bayes' rule? → $p(h\mid d) = p(d\mid h)p(h)/p(d)$.
  - Odds form? → Posterior odds = prior odds × likelihood ratio.
  - Beta(α, β) after $k$ of $n$ successes? → Beta(α + k, β + n − k).
  - What would happen to a fraud model's precision if fraud became ten times rarer? → It would fall
    sharply (roughly tenfold when false positives dominate); recall would not change.
- Build: `posterior(prior, likelihoods)` over discrete hypotheses and `beta_update(a, b, k, n)`.
  Hypothesis properties: posterior sums to 1; the order of independent evidence does not matter; a
  uniform likelihood leaves the prior unchanged. (~30 min)
- Sources:
  - Gigerenzer, G., & Hoffrage, U. (1995). How to improve Bayesian reasoning without instruction:
    Frequency formats. *Psychological Review*, 102(4).
  - MacKay, D. J. C. (2003). *Information Theory, Inference, and Learning Algorithms*. Cambridge
    University Press. Ch. 2–3.
  - Blitzstein, J. K., & Hwang, J. (2019). *Introduction to Probability*, 2nd ed. Ch. 2.

### `math.expectation` — Expectation and variance: the two numbers behind every estimate
- Path: spine
- Promise: You can compute expectations and variances, use linearity and the variance of sums,
  predict how Monte Carlo error shrinks with samples, and reweight samples drawn from the wrong
  distribution.
- Minutes: read 22 · practice 19
- Prerequisites: `math.probability`, `code.numpy`
- Objectives:
  - O1: Compute $E[X]$ and $\operatorname{Var}[X]$ for a discrete distribution.
  - O2: Apply linearity of expectation and the variance rules for scaled and summed independent
    variables.
  - O3: Compute the variance of $\sum_i w_ix_i$ for independent zero-mean terms and choose the weight
    scale that keeps it at 1.
  - O4: Estimate an expectation by Monte Carlo and compute how many samples a target error needs.
  - O5: Compute a covariance matrix and say why it is symmetric positive semidefinite.
  - O6: Estimate $E_p[f]$ from samples of a different distribution $q$ by importance weighting, and
    say when the weights make the estimate useless.
- Hook: A neuron sums 1,024 inputs $w_ix_i$, each with mean 0 and variance 1. Its output has variance
  1,024, standard deviation 32. Stack ten such linear layers and the scale reaches
  $32^{10} \approx 1.1\times10^{15}$. Scaling the weights by $1/\sqrt{1024}$ fixes it; `dl.init`
  derives this from one formula in this lesson.
- Socratic sequence:
  1. Q: Roll a fair die and double the result. What is the average? Now roll two dice and add. What
     is the average? → 7 and 7. Wrong: "the sum of two dice averages more, there's more spread" →
     Follow-up: the average of one die is 3.5. What is the average of the first die plus the
     average of the second?
  2. Q: Which is more spread out: doubling one die, or adding two dice? → Doubling: variance
     $4\cdot2.92 = 11.7$ vs $2\cdot2.92 = 5.8$. Wrong: "the same, both average 7" → Follow-up:
     can doubling one die give 3? Can two dice give 3?
  3. Q: Sum $n$ independent terms each with variance 1. What variance does the sum have? And the
     average? → $n$ and $1/n$. Wrong: "the sum also has variance 1" → Follow-up: in step 2, the sum of
     two dice had twice the variance of one. What about 1,024 terms?
  4. Q: A neuron's pre-activation is $\sum_{i=1}^{n} w_ix_i$ with $x_i$ of variance 1. What variance
     should each $w_i$ have so that the output variance is 1? → $1/n$. Wrong: "variance 1, like the
     inputs" → Follow-up: plug that into your answer to step 3. What is the output variance for
     $n = 1024$?
  5. Q: A Monte Carlo estimate with 1,000 samples has error 0.02. How many samples for error 0.005?
     → 16,000: error falls as $1/\sqrt{n}$. Wrong: "4,000" → Follow-up: if error is
     $\sigma/\sqrt{n}$, what must happen to $n$ to cut the error by 4?
- Outline:
  - $E[X] = \sum_x x\,p(x)$, the balance point.
  - Linearity $E[aX + bY] = aE[X] + bE[Y]$ holds always, dependent or not.
  - $\operatorname{Var}[X] = E[X^2] - E[X]^2$; $\operatorname{Var}[aX] = a^2\operatorname{Var}[X]$.
  - Independent: $\operatorname{Var}[X + Y] = \operatorname{Var}X + \operatorname{Var}Y$; for
    zero-mean independent $X, Y$: $\operatorname{Var}[XY] = \operatorname{Var}X\operatorname{Var}Y$.
  - Sum of $n$ i.i.d.: variance $n\sigma^2$; mean: $\sigma^2/n$, standard error $\sigma/\sqrt n$.
  - Monte Carlo: $E[f(X)] \approx \frac1n\sum f(x_i)$; 100× the samples for 10× the precision.
    Minibatch gradients are Monte Carlo estimates (`ml.gradient-descent`).
  - Covariance matrix $\Sigma = E[(x-\mu)(x-\mu)^\top]$ is symmetric PSD (`math.eigen`, `ml.pca`):
    $v^\top\Sigma v = E[(v\cdot(x-\mu))^2] \ge 0$ for every $v$.
  - Importance sampling: $E_p[f(x)] = E_q[f(x)\,p(x)/q(x)]$ whenever $q > 0$ wherever $p f \ne 0$.
    The ratio $p/q$ reweights samples drawn from the wrong distribution. When $q$ puts little mass
    where $p$ is large, a few huge weights dominate and the variance explodes. PPO's probability
    ratio and off-policy corrections are this identity (`rl.policy-gradient`, `rl.ppo`).
- Lab: Worked prediction with a code cell. Predict first: "Estimate π by throwing random points into
  the unit square. How much smaller is the error at 10,000 points than at 100?" → Tenfold, not
  hundredfold: over 1,000 repeated estimates (seed 0) the standard deviation is 0.160 at $n = 100$
  and 0.0165 at $n = 10{,}000$, matching $4\sqrt{p(1-p)/n}$ with $p = \pi/4$ (0.164 and 0.0164).
  The learner then changes $n$ in the cell and reruns.
- Practice (hardest first):
  1. [derivation-to-number] (O3) $y = \sum_{i=1}^{512} w_ix_i$, $x_i$ i.i.d. with mean 0 and variance 1,
     $w_i$ i.i.d. with mean 0 and standard deviation $s$, independent of $x$. Find $s$ for
     $\operatorname{Var}(y) = 1$. → $1/\sqrt{512} = 0.0442$ (tolerance 0.0005).
  2. [numeric] (O1) Variance of one fair die. → $35/12 = 2.917$ (tolerance 0.01).
  3. [numeric] (O2) Per-example gradients for one coordinate have standard deviation 2.0. Standard
     deviation of the mean over a batch of 256? → 0.125.
  4. [derivation-to-number] (O6) $x$ takes values $a$ or $b$. Under $p$ each has probability 0.5; under $q$,
     $a$ has 0.9 and $b$ has 0.1. $f(a) = 0$, $f(b) = 10$. You sample from $q$ and average
     $f(x)\,p(x)/q(x)$. What does one draw of $b$ contribute, and what is the standard deviation of
     one weighted term? Compare with sampling $f$ under $p$ directly. → $10\times0.5/0.1 = 50$; the
     estimator still averages $0.1\times50 = 5 = E_p[f]$, but its standard deviation is
     $\sqrt{0.1\cdot50^2 - 5^2} = 15$, against 5 when sampling from $p$ (tolerance 0.1 on each).
  5. [numeric] (O5) Points $(0,1), (2,3), (4,2), (2,2)$. Compute the covariance matrix (divide by $n$) and
     $v^\top\Sigma v$ for $v = (1, -2)$. → $\Sigma = \begin{pmatrix}2 & 0.5\\ 0.5 & 0.5\end{pmatrix}$;
     $v^\top\Sigma v = 2$, the mean of $(v\cdot(x-\mu))^2$ over the four points, so it cannot be
     negative.
  6. [numeric] (O4) Monte Carlo error 0.02 at 1,000 samples. Samples for error 0.005? → 16,000.
  7. [choice] (O2) $E[XY] = E[X]E[Y]$ holds when: → $X$ and $Y$ are uncorrelated (independence is
     sufficient). Distractors: always — confuses it with linearity, which concerns sums. Only when
     both have mean 0 — then both sides are 0 only if they are uncorrelated. Only for identically
     distributed variables — irrelevant to the product rule.
  8. [free recall] (O2) Why does linearity of expectation not need independence, while the variance of a
     sum does?
- Review cards:
  - $\operatorname{Var}(aX + b)$? → $a^2\operatorname{Var}(X)$.
  - Variance of the mean of $n$ i.i.d. values? → $\sigma^2/n$.
  - Weight variance that keeps $\sum_{i=1}^n w_ix_i$ at variance 1 (inputs variance 1)? → $1/n$.
  - What would happen to Monte Carlo error if you used 100× more samples? → It would fall 10×.
  - What would happen to an importance-sampling estimate if $q$ put almost no mass where $p$ is
    large? → Rare draws would carry huge weights $p/q$; the estimate stays unbiased but its variance
    explodes, so a run of samples can be far off.
- Build: `mc_estimate(f, sampler, n, seed)` returning the mean and its standard error. Auto-checked:
  over 200 seeded runs on integrals with known values, the truth lies within 3 standard errors in at
  least 99% of runs. (~40 min)
- Sources:
  - Blitzstein, J. K., & Hwang, J. (2019). *Introduction to Probability*, 2nd ed. Ch. 4, 7.
  - Goodfellow, I., et al. (2016). *Deep Learning*. Ch. 3.8.
  - Glorot, X., & Bengio, Y. (2010). Understanding the difficulty of training deep feedforward
    neural networks. *AISTATS 2010*.

### `math.gaussian` — The Gaussian: one curve behind noise, initialisation and diffusion
- Path: spine
- Promise: You can compute Gaussian probabilities, sample with the reparameterisation trick, push a
  multivariate Gaussian through a linear map, and say when the central limit theorem fails.
- Minutes: read 20 · practice 12
- Prerequisites: `math.expectation`, `math.eigen`, `code.numpy`
- Objectives:
  - O1: Compute probabilities for $\mathcal{N}(\mu, \sigma^2)$ with z-scores and the 68–95–99.7 rule.
  - O2: Sample $x = \mu + \sigma\varepsilon$ and explain why this makes sampling differentiable.
  - O3: Compute the distribution of a sum of independent Gaussians and of $Ax + b$ for
    $x \sim \mathcal{N}(\mu, \Sigma)$.
  - O4: State the central limit theorem and predict when it fails.
- Hook: Add 12 uniform(0, 1) numbers and subtract 6. The result is close to a standard normal: mean
  0, variance $12\cdot\tfrac1{12} = 1$. Whenever many small independent effects add, a Gaussian
  appears; that is why initial weights, gradient noise and diffusion noise are Gaussian.
- Socratic sequence:
  1. Q: Sum 12 uniform(0, 1) numbers and subtract 6. Mean and variance of the result? (Variance of
     one uniform(0, 1) is 1/12.) → 0 and 1. Wrong: "variance 12" → Follow-up: what is the variance
     of each term, and how do variances of independent terms combine?
  2. Q: Draw the histogram of that sum. Flat like each uniform, or bell-shaped? → Bell-shaped. Wrong:
     "flat" → Follow-up: how many ways can 12 uniforms sum to about 6, versus to about 0?
  3. Q: You need samples from $\mathcal{N}(\mu, \sigma^2)$ but only have a standard-normal generator.
     How? → $x = \mu + \sigma\varepsilon$. Wrong: "$\mu + \sigma^2\varepsilon$" → Follow-up: what is
     the variance of $\sigma^2\varepsilon$?
  4. Q: Why would a model that samples prefer $\mu + \sigma\varepsilon$ to calling a sampler with
     arguments $\mu, \sigma$? → The randomness sits in $\varepsilon$, so $\partial x/\partial\mu = 1$
     and $\partial x/\partial\sigma = \varepsilon$: gradients flow through the sample (`gen.vae`).
     Wrong: "it is faster" → Follow-up: what is $\partial x/\partial\sigma$ when $x$ comes out of an
     opaque sampler?
  5. Q: Average 1,000 samples from a Cauchy distribution. Does the average settle down like the
     uniforms did? → No: the Cauchy has no finite variance, and its average is again Cauchy. Wrong:
     "yes, the CLT always applies" → Follow-up: what assumption about variance did step 1 use?
- Outline:
  - Density with mean μ and standard deviation σ; 68/95/99.7% within 1/2/3 σ.
  - Standardise: $z = (x - \mu)/\sigma$.
  - Reparameterisation $x = \mu + \sigma\varepsilon$ makes sampling differentiable (`gen.vae`,
    `gen.diffusion`).
  - Sums of independent Gaussians are Gaussian; means and variances add.
  - Multivariate $\mathcal{N}(\mu, \Sigma)$: contours are ellipses along $\Sigma$'s eigenvectors;
    $Ax + b \sim \mathcal{N}(A\mu + b, A\Sigma A^\top)$.
  - CLT: means of many i.i.d. finite-variance variables are close to Gaussian. It fails for heavy
    tails, and large transformers have outlier activation features far outside a Gaussian (Dettmers
    et al. 2022), which matters for quantisation (`llm.quantization`).
  - The log-density is a quadratic, $-(x-\mu)^2/2\sigma^2 + \text{const}$, which is why Gaussian noise
    gives squared-error loss (`math.mle`).
- Lab: Worked prediction with a code cell. Predict first: "Average $n = 30$ draws from an
  exponential, then from a Cauchy, 10,000 times each. For which does the histogram of the means look
  normal?" → The exponential: skewness falls from 2.0 at $n = 1$ to 0.39 (theory $2/\sqrt{30} =
  0.37$). The Cauchy never: the interquartile range of its means is 2.0 at $n = 1$ and still 2.0 at
  $n = 30$, and about 6% of the means land beyond ±10. The learner then changes $n$ and the
  distribution in the cell and replots.
- Practice (hardest first):
  1. [derivation-to-number] (O3) $x \sim \mathcal{N}(0, I_2)$, $A = \begin{pmatrix}2 & 0\\ 1 & 1\end{pmatrix}$.
     Give the covariance of $Ax$. → $AA^\top = \begin{pmatrix}4 & 2\\ 2 & 2\end{pmatrix}$.
  2. [numeric] (O1) Weights drawn from $\mathcal{N}(0, 0.02^2)$. Fraction with $|w| > 0.04$? → 0.0455
     (tolerance 0.002).
  3. [numeric] (O3) $X \sim \mathcal{N}(1, 4)$ and $Y \sim \mathcal{N}(-3, 9)$, independent. Standard
     deviation of $X + Y$? → $\sqrt{13} = 3.606$ (tolerance 0.005).
  4. [choice] (O4) The average of 1,000 Cauchy samples is distributed as: → the same Cauchy; it does not
     concentrate. Distractors: approximately normal with spread $1/\sqrt{1000}$ — applies the CLT
     without its finite-variance condition. Exactly 0 — confuses the median with a guaranteed
     average. Uniform — no basis.
  5. [free recall] (O2) Write the reparameterisation trick and say what it makes possible.
- Review cards:
  - $Ax + b$ for $x \sim \mathcal{N}(\mu, \Sigma)$? → $\mathcal{N}(A\mu + b, A\Sigma A^\top)$.
  - Reparameterisation trick? → $x = \mu + \sigma\varepsilon$, $\varepsilon \sim \mathcal{N}(0, 1)$.
  - Why does Gaussian noise lead to squared-error loss? → Its negative log-density is
    $(x-\mu)^2/2\sigma^2$ plus a constant.
  - What would happen if you averaged heavy-tailed samples with no finite variance? → The average
    would not settle; the CLT does not apply.
- Build: `sample_mvn(mu, Sigma, n, seed)` via Cholesky. Auto-checked: sample covariance within
  tolerance at $n = 100{,}000$; non-PSD $\Sigma$ raises `ValueError`. (~30 min)
- Sources:
  - Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. Springer. §2.3.
  - Murphy, K. P. (2022). *Probabilistic Machine Learning: An Introduction*. Ch. 2–3.
  - Kingma, D. P., & Welling, M. (2014). Auto-encoding variational Bayes. *ICLR 2014*.
    arXiv:1312.6114.
  - Dettmers, T., Lewis, M., Belkada, Y., & Zettlemoyer, L. (2022). LLM.int8(): 8-bit matrix
    multiplication for transformers at scale. *NeurIPS 2022*. arXiv:2208.07339.

### `math.uncertainty` — Standard error: how much to trust a number from 200 examples
- Path: spine
- Promise: You can put a confidence interval on any measured score, size a test set, and decide
  whether one model beats another or the gap is noise.
- Minutes: read 18 · practice 17
- Prerequisites: `math.gaussian`, `code.numpy`
- Objectives:
  - O1: Compute the standard error and a 95% confidence interval for an accuracy on $n$ examples.
  - O2: Compute the test-set size needed for a target interval width.
  - O3: Compute a bootstrap confidence interval for a metric without a formula.
  - O4: Choose a paired comparison when two models are scored on the same items, and correct for
    multiple comparisons.
- Hook: Model A scores 82% on 200 questions; model B scores 79%. Each score has a standard error of
  about 2.7 to 2.9 points, so the 3-point gap is inside the noise. Teams ship on gaps like this.
- Socratic sequence:
  1. Q: Model A gets 82% on 200 questions. If you drew a fresh 200 questions from the same pool, would
     it score exactly 82% again? Roughly how far off could it be? → No; each question is a coin flip
     with $p \approx 0.82$, so the score varies by about $\sqrt{0.82\cdot0.18/200} \approx 2.7$ points.
     Wrong: "exactly 82%, it is the same model" → Follow-up: if you asked only 2 questions, could the
     model score 50% or 100%?
  2. Q: How many questions would you need to halve that ±2.7? → Four times as many: 800. Wrong:
     "twice as many" → Follow-up: the standard error is proportional to $1/\sqrt n$. What does doubling
     $n$ do to $1/\sqrt n$?
  3. Q: A and B answered the same 200 questions. 151 were answered correctly by both and 29 wrong by
     both. Where does the 3-point difference come from? → Only the 20 questions where they disagree
     (A alone right on 13, B alone on 7). Comparing per question (paired) removes the shared
     difficulty: the paired standard error of the gap is about 2.2 points against 4.0 unpaired.
     Wrong: "from all 200" → Follow-up: if both models answer a question correctly, does it tell you
     anything about which model is better?
  4. Q: You try 20 prompt variants and one beats the baseline with $p = 0.04$. Is it better? → Not
     yet: with 20 tries, one $p < 0.05$ by chance is expected. Wrong: "yes, $p < 0.05$" →
     Follow-up: if all 20 variants were identical to the baseline, how many would you expect to cross
     $p = 0.05$?
- Outline:
  - An accuracy on $n$ items is a mean of Bernoullis; $SE = \sqrt{p(1-p)/n}$.
  - 95% interval ≈ $p \pm 1.96\,SE$. The normal approximation fails near 0 or 1 and for small $n$;
    use the Wilson interval there.
  - Halving the interval needs four times the data.
  - Unpaired difference: $SE = \sqrt{SE_A^2 + SE_B^2}$. Paired, on the same items, is much tighter
    when the models agree on most items (`evals.statistics` goes further).
  - A p-value is the probability of a gap at least as large as the one observed if the two models
    were truly equal. With large $n$, $z = \text{gap}/SE$, and $|z| > 1.96$ is $p < 0.05$
    (two-sided). A p-value is not the probability that the models are equal.
  - Bootstrap: resample the test set with replacement, recompute the metric, take percentiles. Works
    for F1, AUC and anything else without a formula (Efron 1979).
  - Multiple comparisons: test 20 variants and expect one false "win" at $p < 0.05$; correct
    (Bonferroni) or confirm on fresh data.
  - A 95% interval is a procedure that covers the true value in 95% of repeated samples.
- Lab: `eval-significance`. Predict first: "Two models, 82% vs 79% on 200 items: is the gap
  significant unpaired? Paired, if they agree on 180 items?" Then the learner varies $n$, the gap and
  the agreement rate and watches the interval on the difference.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Accuracy near 0.8. How many test items for a 95% interval half-width of
     1 point? → $1.96^2\cdot0.16/0.01^2 = 6{,}147$ (tolerance ±10).
  2. [numeric] (O1) Unpaired z-score for 82% vs 79%, both on $n = 200$. → $0.03/\sqrt{0.02717^2 +
     0.02880^2} = 0.76$ (tolerance 0.03).
  3. [numeric] (O1) 95% interval half-width for 82% on 200 items, in percentage points. → 5.3
     (tolerance 0.1).
  4. [short design answer] (O4) You tested 15 prompt variants; the best beats the baseline at $p = 0.03$.
     What do you conclude and do? → Rubric: with 15 comparisons the Bonferroni threshold is
     $0.05/15 = 0.0033$, so not significant; re-test the best variant on fresh held-out items, with a
     paired test.
  5. [find-the-bug] (O3) This bootstrap returns an interval of width zero. Which line?
     ```python
     1  def bootstrap_acc_ci(y_true, y_pred, n_boot=2000, seed=0):
     2      rng = np.random.default_rng(seed)
     3      n = len(y_true)
     4      stats = []
     5      for _ in range(n_boot):
     6          idx = rng.choice(n, size=n, replace=False)
     7          stats.append((y_true[idx] == y_pred[idx]).mean())
     8      return np.percentile(stats, [2.5, 97.5])
     ```
     → Line 6: without replacement every resample is a permutation of the whole set, so every
     accuracy is identical; use `replace=True`. Distractors: line 7 — indexing both arrays with the
     same `idx` is right, it keeps each prediction with its label. Line 8 — the 2.5th and 97.5th
     percentiles are the right ends of a 95% interval. Line 2 — a fixed seed makes the run
     reproducible; it does not shrink the interval.
  6. [choice] (O4) Both models answered the same 200 items. Correct test: → a paired test on per-item
     differences. Distractors: unpaired, because it is more conservative — throws away the pairing
     and loses power. Check whether the two 95% intervals overlap — overlapping intervals can still
     hide a significant difference. Bootstrap each model separately — ignores the pairing in the same
     way.
  7. [free recall] (O1, O2) Standard error of an accuracy, and what quadrupling $n$ does to it.
- Review cards:
  - SE of an accuracy $p$ on $n$ items? → $\sqrt{p(1-p)/n}$.
  - When is a paired test right? → Both systems scored on the same items.
  - Bootstrap in one line? → Resample items with replacement, recompute the metric, take percentiles.
  - What would happen if you picked the best of 20 identical prompts by $p$-value? → About one would
    look significant at 0.05 by chance.
- Build: `bootstrap_ci(metric, y_true, y_pred, n_boot, alpha, seed)` and
  `paired_bootstrap_diff(...)`. Auto-checked: the accuracy interval matches the normal approximation
  within 0.5 points at $n = 2{,}000$; across 500 simulated datasets the 95% interval covers the true
  value 93–97% of the time. (~45 min)
- Sources:
  - Efron, B. (1979). Bootstrap methods: another look at the jackknife. *Annals of Statistics*, 7(1).
  - Efron, B., & Tibshirani, R. J. (1993). *An Introduction to the Bootstrap*. Chapman & Hall.
  - Wasserman, L. (2004). *All of Statistics*. Springer. Ch. 6–10.

### `math.mle` — Maximum likelihood: where MSE and cross-entropy come from
- Path: spine
- Promise: You can write the likelihood of a dataset under a model, derive MSE and cross-entropy from
  it, and predict a classifier's loss at initialisation.
- Minutes: read 22 · practice 15
- Prerequisites: `math.gaussian`, `math.derivatives`, `code.numpy`
- Objectives:
  - O1: Write the likelihood and negative log-likelihood (NLL) of i.i.d. data under a model.
  - O2: Derive the maximum-likelihood estimate of a Bernoulli parameter.
  - O3: Derive mean squared error from a Gaussian noise model and cross-entropy from a categorical
    model.
  - O4: Compute the NLL of given predictions and the expected initial loss of a $K$-class classifier.
- Hook: A freshly initialised 10-class classifier should start at a loss of $\ln 10 = 2.30$. If yours
  starts at 15, something is broken before the first step, and you can tell only because you know
  where the loss comes from.
- Socratic sequence:
  1. Q: A coin lands heads 3 times in 12. Which of $p = 0.1$, $0.25$, $0.5$ makes this outcome most
     probable? Compute $p^3(1-p)^9$ for each. → 0.25 ($1.2\times10^{-3}$ vs $3.9\times10^{-4}$ and
     $2.4\times10^{-4}$). Wrong: "0.5, coins are fair" → Follow-up: you are asked which value makes
     the data you saw most likely. Compare the three numbers.
  2. Q: Maximising $p^3(1-p)^9$ by hand is awkward. What transformation turns the product into a sum
     without moving the maximum? → Take the log: $3\ln p + 9\ln(1-p)$; set the derivative to zero,
     $p = 3/12$. Wrong: "divide by 12" → Follow-up: does dividing turn a product into a sum?
  3. Q: Model: $y = f(x) + \varepsilon$ with $\varepsilon \sim \mathcal{N}(0, \sigma^2)$. Write
     $-\ln p(y\mid x)$. Which familiar loss appears? → $(y - f(x))^2/2\sigma^2$ + constant: squared
     error. Wrong: "absolute error" → Follow-up: what power of $(y - \mu)$ sits in the Gaussian's
     exponent?
  4. Q: A classifier outputs probabilities over $K$ classes. What is $-\ln p(\text{data})$ for one
     example with true class $y$? → $-\ln p_y$: cross-entropy. Wrong: "$-\sum_k\ln p_k$" →
     Follow-up: the data says the class was $y$. Which probability did the model assign to what
     actually happened?
  5. Q: At initialisation the model outputs nearly uniform probabilities over 10 classes. What loss
     do you expect? → $\ln 10 = 2.30$. Wrong: "0, nothing has been learned yet" → Follow-up: what is
     $-\ln(1/10)$?
- Outline:
  - Likelihood: the probability of the observed data as a function of the parameters; for i.i.d.
    data, a product.
  - Logs turn products into sums; maximising log-likelihood = minimising NLL; dividing by $n$ gives a
    per-example loss.
  - Bernoulli MLE: $\hat p = k/n$, by setting the derivative of the log-likelihood to zero.
  - Gaussian noise gives MSE; the noise variance only scales the loss.
  - A categorical model gives cross-entropy $-\sum_i \ln p_\theta(y_i\mid x_i)$, the loss of every
    classifier and language model.
  - Uniform predictions over $K$ classes give $\ln K$: the initial-loss check in
    `dl.training-diagnostics`.
  - MLE overfits small data ($\hat p = 1$ after three heads in three flips); a prior fixes it (MAP,
    `ml.regularization`).
- Lab: Worked prediction. Predict first: "20 points, Gaussian noise with $\sigma = 1$. You move the
  line so the sum of squared residuals halves, from 40 to 20. Does the likelihood double, rise by
  some other factor, or fall?" → NLL $= \text{SSE}/2\sigma^2 + \tfrac n2\ln 2\pi\sigma^2$ falls from
  38.38 to 28.38, exactly 10 nats, so the likelihood rises by $e^{10} \approx 22{,}000$. A figure
  shows each point's Gaussian bump around both lines.
- Practice (hardest first):
  1. [find-the-bug] (O4) Cross-entropy in NumPy; `probs` is (B, K), `y` is (B,) integer labels.
     ```python
     logits = X @ W                                               # line 1
     e = np.exp(logits - logits.max(1, keepdims=True))            # line 2
     probs = e / e.sum(1, keepdims=True)                          # line 3
     loss = -np.log(probs[y]).mean()                              # line 4
     ```
     → Line 4: `probs[y]` selects whole rows; it must be `probs[np.arange(B), y]`. Distractors:
     line 2 — subtracting the row max is the stable form, correct. Line 3 — normalises rows, correct.
  2. [derivation-to-number] (O1, O2) 3 positives in 12. MLE of $p$ and the NLL per example at the MLE. →
     $\hat p = 0.25$; NLL $= 0.562$ (tolerance 0.002).
  3. [numeric] (O4) Expected initial loss of a language model with a vocabulary of 50,257 tokens and
     uniform predictions. → $\ln 50257 = 10.82$ (tolerance 0.01).
  4. [numeric] (O4) Mean cross-entropy when the true class gets probability 0.9, 0.5 and 0.1 on three
     examples. → 1.034 (tolerance 0.002).
  5. [choice] (O3) Minimising MSE is maximum likelihood under which assumption? → Gaussian noise with
     constant variance. Distractors: Laplace noise — that gives absolute error. Bernoulli labels —
     that gives binary cross-entropy. No assumption — treats MSE as "just a distance"; it carries a
     noise model.
  6. [free recall] (O1) Why take the log of the likelihood? Give two reasons.
- Review cards:
  - MSE is the NLL of which model? → Gaussian noise with fixed variance.
  - Cross-entropy is the NLL of which model? → A categorical distribution over classes.
  - Initial loss of a $K$-class classifier with uniform outputs? → $\ln K$.
  - What would happen if you fit $p$ by MLE after seeing 3 heads in 3 flips? → $\hat p = 1$: the
    model calls tails impossible; a prior is needed.
- Build: `fit_bernoulli`, `gaussian_nll` and a stable `cross_entropy(logits, y)`. Auto-checked
  against closed forms and finite differences; properties: cross-entropy ≥ 0 and equals $\ln K$ for
  equal logits. (~40 min)
- Sources:
  - Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. §1.2.4–1.2.5.
  - Goodfellow, I., et al. (2016). *Deep Learning*. Ch. 5.5.
  - Murphy, K. P. (2022). *Probabilistic Machine Learning: An Introduction*. Ch. 4.

### `math.entropy` — Entropy: the average surprise, measured in bits
- Path: spine
- Promise: You can compute entropy and cross-entropy, convert a loss in nats to bits and perplexity,
  and say why cross-entropy can never beat the true entropy.
- Minutes: read 18 · practice 14
- Prerequisites: `math.mle`, `math.expectation`, `code.numpy`
- Objectives:
  - O1: Compute the entropy of a discrete distribution in bits and in nats.
  - O2: Compute the cross-entropy $H(p, q)$ and show $H(p, q) \ge H(p)$ on an example.
  - O3: Convert a language-model loss in nats per token to bits and to perplexity.
  - O4: Identify the distributions with maximum and minimum entropy over $K$ outcomes.
- Hook: A training loss of 2.0 nats per token is a perplexity of $e^2 \approx 7.4$: on average the
  model is as unsure as if it were choosing uniformly among 7.4 tokens. That one conversion connects
  the loss curve to compression.
- Socratic sequence:
  1. Q: You must send the result of a fair 8-sided die in binary. How many bits per roll? → 3. Wrong:
     "8" → Follow-up: how many different messages can 3 bits encode?
  2. Q: Now the source emits A with probability 1/2, B 1/4, C 1/8, D 1/8. Can you beat 2 bits per
     symbol on average? → Yes: codes 0, 10, 110, 111 average $0.5\cdot1 + 0.25\cdot2 + 0.25\cdot3 =
     1.75$ bits. Wrong: "no, four symbols need 2 bits" → Follow-up: what if A, the most common, gets
     a 1-bit code? Compute the average length.
  3. Q: In that code each symbol's length is $-\log_2 p$. What is the average length in general? →
     $H(p) = -\sum_x p(x)\log_2 p(x)$, the entropy. Wrong: "$\log_2 K$" → Follow-up: for the source in
     step 2, $\log_2 4 = 2$. Did you need 2 bits?
  4. Q: Your code was designed for the wrong distribution $q$ (all four equally likely, 2 bits each).
     Average length on the real source? → 2 bits: $H(p, q) = -\sum p\log_2 q$, the cross-entropy.
     Can it ever drop below 1.75? → No. Wrong: "yes, with a clever $q$" → Follow-up: if a code
     averaged below the entropy, what would that say about the claim in step 3?
- Outline:
  - Surprise of an outcome is $-\log p(x)$; rare outcomes are more surprising.
  - Entropy $H(p) = E[-\log p(X)]$: average surprise. Bits use $\log_2$, nats use $\ln$;
    1 nat = 1.443 bits.
  - Maximum $\log K$ for the uniform distribution; minimum 0 for a certain outcome.
  - Shannon's source coding theorem: no lossless code averages fewer than $H$ bits per symbol.
  - Cross-entropy $H(p, q) = E_p[-\log q]$: the cost of coding with the wrong model, $\ge H(p)$, equal
    only when $q = p$.
  - Classification and language-model loss is the cross-entropy between the data and the model
    (`math.mle`).
  - Perplexity $= \exp(\text{loss in nats})$; a loss drop of 0.1 nat is a 9.5% lower perplexity.
- Lab: `entropy-kl`. Predict first: "Make one of the 8 outcomes nearly certain. Does entropy go
  up, down, or stay at 3 bits?" Then the learner drags bars of $p$ and $q$; entropy and cross-entropy
  update, and cross-entropy never falls below entropy.
- Practice (hardest first):
  1. [derivation-to-number] (O1, O2) $p = (1/2, 1/4, 1/8, 1/8)$, $q$ uniform. Compute $H(p)$ and $H(p, q)$ in
     bits. → 1.75 and 2.0.
  2. [numeric] (O3) A validation loss of 3.2 nats per token. Perplexity? → $e^{3.2} = 24.5$ (tolerance 0.1).
  3. [numeric] (O3) 2.0 nats in bits. → 2.885 (tolerance 0.005).
  4. [numeric] (O4) A tokenizer has 50,257 tokens. What is the largest entropy, in bits, that a
     next-token distribution over it can have, and the smallest? Name the distribution for each. →
     $\log_2 50{,}257 = 15.62$ bits for the uniform distribution (tolerance 0.01); 0 bits for a
     one-hot distribution.
  5. [choice] (O2) A model reports a cross-entropy of 1.2 bits per symbol on a source whose true entropy is
     1.5 bits. What happened? → A bug or leakage: the measured cross-entropy cannot fall below the
     true entropy in expectation. Distractors: an excellent model — no model can beat the entropy.
     Overfitting to training data — test cross-entropy is still bounded by the entropy. Normal for a
     well-regularised model — regularisation cannot lower the bound.
  6. [free recall] (O2) Define cross-entropy in words, without symbols.
- Review cards:
  - Entropy of a uniform distribution over $K$ outcomes? → $\log K$.
  - Cross-entropy versus entropy? → $H(p, q) \ge H(p)$, equal iff $q = p$.
  - Perplexity from a loss in nats? → $e^{\text{loss}}$.
  - What would happen to perplexity if loss fell by 0.1 nat? → It would fall by about 9.5%
    ($e^{-0.1} = 0.905$).
- Build: `entropy(p, base)`, `cross_entropy(p, q, base)` and `perplexity(nll_nats)`. Hypothesis
  properties: $0 \le H \le \log K$; $H(p, q) \ge H(p)$; invariance to permuting outcomes jointly.
  (~30 min)
- Sources:
  - Shannon, C. E. (1948). A mathematical theory of communication. *Bell System Technical Journal*,
    27.
  - Cover, T. M., & Thomas, J. A. (2006). *Elements of Information Theory*, 2nd ed. Wiley. Ch. 2, 5.
  - MacKay, D. J. C. (2003). *Information Theory, Inference, and Learning Algorithms*. Ch. 4–5.

### `math.kl` — KL divergence: the extra bits you pay for the wrong model
- Path: spine
- Promise: You can compute KL divergence, show its asymmetry, predict how forward and reverse KL fits
  differ, and name which direction each method in this school uses.
- Minutes: read 20 · practice 17
- Prerequisites: `math.entropy`, `code.numpy`
- Objectives:
  - O1: Compute $KL(p\|q)$ for discrete distributions and show $KL = H(p, q) - H(p)$.
  - O2: Show on a numeric example that $KL(p\|q) \ne KL(q\|p)$, and predict mass-covering versus
    mode-seeking fits.
  - O3: Compute the KL between two univariate Gaussians.
  - O4: Name the KL direction used in maximum likelihood, distillation, VAEs and the RLHF penalty.
- Hook: The best code for a source emitting A, B, C, D with probabilities 1/2, 1/4, 1/8, 1/8 averages
  1.75 bits. A code that assumes all four are equally likely averages 2 bits. The 0.25 bits of waste
  is the KL divergence, and RLHF uses the same quantity to keep a fine-tuned model close to where it
  started.
- Socratic sequence:
  1. Q: From `math.entropy`: the right code costs 1.75 bits, the wrong one 2. How many bits per symbol
     does the wrong model waste? → 0.25 $= H(p, q) - H(p)$, the KL divergence. Wrong: "2, the
     wrong code's cost" → Follow-up: how much of those 2 bits would you pay even with the perfect
     code?
  2. Q: Can that waste be negative for some $q$? → No; $KL \ge 0$, zero only when $q = p$. Wrong:
     "yes, if $q$ is sharper than $p$" → Follow-up: negative waste would mean a code beating the
     entropy. What did step 4 of `math.entropy` say about that?
  3. Q: $p = (0.5, 0.5)$, $q = (0.9, 0.1)$. Compute $KL(p\|q)$ and $KL(q\|p)$ in nats. Equal? → 0.511
     and 0.368: not symmetric. Wrong: "they must be equal, it's a distance" → Follow-up: in
     $KL(p\|q)$, whose probabilities weight the average? In $KL(q\|p)$?
  4. Q: $p$ has two separate peaks. You fit a single Gaussian $q$. Minimising $KL(p\|q)$ heavily
     punishes $q(x) \approx 0$ where $p(x) > 0$. Where does $q$ go? → It spreads to cover both peaks.
     Wrong: "it picks one peak" → Follow-up: if $q$ sat on one peak, what would $\log(p/q)$ be on the
     other peak, where $p$ is large and $q$ is tiny?
  5. Q: Now minimise $KL(q\|p)$, averaged under $q$. What does $q$ avoid, and where does it settle?
     → It avoids putting mass where $p$ is small, so it locks onto one peak. Wrong: "same as before"
     → Follow-up: the valley between the peaks has $p \approx 0$. What does $KL(q\|p)$ charge a $q$
     that puts mass there?
- Outline:
  - $KL(p\|q) = E_p[\log p/q] = H(p, q) - H(p) \ge 0$, zero iff $p = q$.
  - Minimising cross-entropy over $q$ minimises $KL(p_{\text{data}}\|q)$ because $H(p_{\text{data}})$ is
    fixed: maximum likelihood is forward-KL fitting.
  - Asymmetric; infinite when $q(x) = 0$ where $p(x) > 0$.
  - Forward $KL(p\|q)$ covers mass; reverse $KL(q\|p)$ seeks a mode.
  - Gaussians: $KL(\mathcal{N}_1\|\mathcal{N}_2) = \ln\frac{\sigma_2}{\sigma_1} +
    \frac{\sigma_1^2 + (\mu_1-\mu_2)^2}{2\sigma_2^2} - \frac12$.
  - Uses: distillation (forward KL to the teacher), the VAE prior term (`gen.vae`), the RLHF penalty
    $KL(\pi\|\pi_{\text{ref}})$ (`llm.rlhf`), DPO's derivation (`llm.dpo`, `math.constrained`).
  - Sample estimates: average $\log p(x) - \log q(x)$ over $x \sim p$; a single-sample estimate can be
    negative even though KL is not.
- Lab: `entropy-kl` in fitting mode. Predict first: "Fit one Gaussian to this two-peaked
  distribution, first with forward KL, then reverse. Sketch where each will land." Then the learner
  runs both fits; forward KL straddles both peaks, reverse KL sits on one.
- Practice (hardest first):
  1. [derivation-to-number] (O2, O3) Compute $KL(\mathcal{N}(0,1)\,\|\,\mathcal{N}(1,4))$ and
     $KL(\mathcal{N}(1,4)\,\|\,\mathcal{N}(0,1))$ in nats. → 0.443 and 1.307 (tolerance 0.002).
  2. [numeric] (O1) $p = (0.5, 0.5)$, $q = (0.9, 0.1)$. $KL(p\|q)$ in nats. → 0.511 (tolerance 0.002).
  3. [choice] (O2) Fitting a single Gaussian $q$ to a two-peaked $p$ by minimising $KL(q\|p)$ gives: →
     $q$ on one peak. Distractors: $q$ covering both — that is forward KL. $q$ centred between the
     peaks with small variance — puts mass where $p \approx 0$, which reverse KL punishes. Undefined
     — the objective is finite for a Gaussian $q$.
  4. [choice] (O4) Training a classifier with cross-entropy minimises: → $KL(p_{\text{data}}\|q_{\text{model}})$.
     Distractors: $KL(q_{\text{model}}\|p_{\text{data}})$ — reverses which distribution weights the
     average. $KL(q\|\text{uniform})$ — that would push toward low entropy, not toward the data.
     No KL at all — cross-entropy and forward KL differ by a constant.
  5. [cloze] (O4) Fill in each KL, in order. The RLHF penalty: KL(__ ‖ __). Hinton-style distillation:
     KL(__ ‖ __). The VAE regulariser: KL(__ ‖ __). →
     $KL(\pi_\theta\|\pi_{\text{ref}})$, averaged over the policy's own samples;
     $KL(p_{\text{teacher}}\|p_{\text{student}})$; $KL(q_\phi(z\mid x)\|p(z))$.
  6. [free recall] (O1) Why is $KL(p\|q)$ infinite if $q(x) = 0$ where $p(x) > 0$, and what does that
     imply for a distillation target with hard zeros?
- Review cards:
  - KL in terms of entropies? → $KL(p\|q) = H(p, q) - H(p)$.
  - Forward vs reverse KL fits? → Forward covers all of $p$'s mass; reverse locks onto a mode.
  - Which KL does maximum likelihood minimise? → $KL(p_{\text{data}}\|q_{\text{model}})$.
  - What would happen to the RLHF objective if the KL penalty weight were set to 0? → Nothing would
    hold the policy near the reference model; it could drift to whatever exploits the reward model.
- Build: `kl_discrete(p, q)`, `kl_gauss(mu1, s1, mu2, s2)` and `kl_mc(sample_p, logp, logq, n)`.
  Properties: KL ≥ 0; $KL(p\|p) = 0$; the Monte Carlo estimate is within 3 standard errors of the
  closed form for Gaussians. (~40 min)
- Sources:
  - Kullback, S., & Leibler, R. A. (1951). On information and sufficiency. *Annals of Mathematical
    Statistics*, 22(1).
  - Cover, T. M., & Thomas, J. A. (2006). *Elements of Information Theory*, 2nd ed. Ch. 2.
  - Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. §10.1.2.
  - Hinton, G., Vinyals, O., & Dean, J. (2015). Distilling the knowledge in a neural network.
    arXiv:1503.02531.
  - Ouyang, L., et al. (2022). Training language models to follow instructions with human feedback.
    arXiv:2203.02155.

### `math.constrained` — Lagrange multipliers: optimise under a budget
- Path: elite
- Promise: You can solve an equality-constrained problem with a Lagrange multiplier and derive the
  closed-form optimum of a KL-regularised objective, the step behind DPO.
- Minutes: read 18 · practice 14
- Prerequisites: `math.gradients`, `math.kl`, `code.numpy`
- Objectives:
  - O1: Solve an equality-constrained optimisation with one Lagrange multiplier.
  - O2: Interpret the multiplier as the rate at which the optimum changes with the constraint.
  - O3: Derive that $\max_\pi E_\pi[r] - \beta KL(\pi\|\pi_{\text{ref}})$ is solved by
    $\pi^*(y) \propto \pi_{\text{ref}}(y)e^{r(y)/\beta}$ and evaluate it.
  - O4: Recognise penalty and constraint forms of the same idea (weight decay, trust regions, KL
    penalties).
- Hook: RLHF wants high reward without drifting far from the original model. Write it as "maximise
  expected reward minus β times KL to the reference" and one multiplier gives the optimal policy in
  closed form: $\pi^*(y) \propto \pi_{\text{ref}}(y)\exp(r(y)/\beta)$. DPO (Rafailov et al. 2023) is
  built on that line.
- Socratic sequence:
  1. Q: Maximise $xy$ subject to $x + y = 10$. Answer by trying values. → $x = y = 5$, product 25.
     Wrong: "$x = 10$, $y = 0$" → Follow-up: compute the product for $(10, 0)$ and $(6, 4)$.
  2. Q: At $(5, 5)$, compare the gradient of $f = xy$ with the gradient of $g = x + y$. → $(5, 5)$
     and $(1, 1)$: parallel. Wrong: "they're unrelated" → Follow-up: suppose they were not parallel.
     Could you slide along the line $x + y = 10$ and increase $f$?
  3. Q: The constant in $\nabla f = \lambda\nabla g$ is 5 here. Raise the budget to $x + y = 10.1$.
     By how much does the best product rise? → About $5\times0.1 = 0.5$ (exactly 25.5025): $\lambda$ is
     the price of the constraint. Wrong: "by 0.1" → Follow-up: compute $5.05^2$.
  4. Q: Three candidate responses, reference policy uniform, rewards $(1, 0, 0)$, $\beta = 0.5$. With
     $\pi^* \propto \pi_{\text{ref}}e^{r/\beta}$, how much probability goes to the first response? →
     $e^2/(e^2 + 2) = 0.787$. Wrong: "1, it has the highest reward" → Follow-up: what does the KL
     term charge for putting all mass on one response when the reference spreads it over three?
- Outline:
  - At a constrained optimum, $\nabla f = \lambda\nabla g$: no feasible direction improves $f$.
  - Lagrangian $\mathcal{L} = f - \lambda(g - c)$; set all partial derivatives to zero.
  - $\lambda = df^*/dc$: the multiplier prices the constraint.
  - Inequality constraints: KKT conditions and complementary slackness, stated, not drilled.
  - Penalty form ↔ constraint form: weight decay ↔ a norm budget; a KL penalty ↔ a trust region
    (`rl.ppo`).
  - Maximum entropy at fixed expected score gives softmax (the Boltzmann distribution).
  - KL-regularised reward maximisation gives $\pi^* \propto \pi_{\text{ref}}e^{r/\beta}$; DPO inverts
    this to write the reward in terms of policies (`llm.dpo`).
- Lab: Worked prediction. Predict first: step 4 of the sequence, then the same question with
  $\beta = 0.1$ and $\beta = 10$; a bar chart reveals $\pi^*$ for each.
- Practice (hardest first):
  1. [derivation-to-number] (O3) Reference uniform over three responses, rewards $(1, 0, 0)$, $\beta = 0.5$.
     $\pi^*$ of the first response? → 0.787 (tolerance 0.002).
  2. [numeric] (O1) Maximise $xy$ subject to $x + y = 10$. Value of $\lambda$? → 5.
  3. [choice] (O3) As $\beta \to 0$ in $\max E_\pi[r] - \beta KL(\pi\|\pi_{\text{ref}})$, $\pi^*$ tends to:
     → all mass on the highest-reward response. Distractors: $\pi_{\text{ref}}$ — that is
     $\beta \to \infty$. Uniform — ignores both terms. Proportional to reward — confuses
     $e^{r/\beta}$ with $r$.
  4. [choice] (O4) Adding $\lambda\|w\|^2$ to a training loss is the penalty form of which constraint? →
     Keep $\|w\|^2 \le c$, where a larger $\lambda$ corresponds to a smaller budget $c$. Distractors:
     a trust region on each update — that limits the step from the current weights, as PPO's clip
     does, not the size of the weights. A fixed learning rate — a step size is not a constraint on
     the solution. Weights summing to 1 — that is a simplex constraint, the one softmax outputs
     satisfy.
  5. [free recall] (O2) What does the Lagrange multiplier measure?
- Review cards:
  - Condition at a constrained optimum? → $\nabla f = \lambda\nabla g$.
  - Meaning of $\lambda$? → How fast the optimal value changes as the constraint is relaxed.
  - Optimum of $E_\pi[r] - \beta KL(\pi\|\pi_{\text{ref}})$? → $\pi^* \propto \pi_{\text{ref}}e^{r/\beta}$.
  - What would happen to $\pi^*$ if β were made very large? → It would stay at $\pi_{\text{ref}}$;
    reward would barely matter.
- Build: `kl_regularized_optimum(pref, r, beta)`. Auto-checked: Hypothesis generates random
  distributions over up to 10 outcomes; none scores higher on the objective than the learner's
  $\pi^*$. (~40 min)
- Sources:
  - Boyd, S., & Vandenberghe, L. (2004). *Convex Optimization*. Ch. 5.
  - Jaynes, E. T. (1957). Information theory and statistical mechanics. *Physical Review*, 106(4).
  - Rafailov, R., et al. (2023). Direct preference optimization: Your language model is secretly a
    reward model. *NeurIPS 2023*. arXiv:2305.18290.

## Boss exam
- Format: two exams of 24 items, 80 minutes in all (about 40 minutes each), one per half of the track, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `math` lesson on the learner's path (`learning-system.md` §5.3); every path has more than 12, so every learner takes two exams. Prerequisite track: `code` (from `math.eigen` on, lessons require `code.numpy`).
  - Spine: 16 lessons. First exam `math.vectors` to `math.matrix-calculus` (8 lessons), second `math.probability` to `math.kl` (8 lessons). Each: at least 2 items per lesson, 7 from `code`, 17 from `math`.
  - Elite path: 18 lessons. `math.hessian` joins the first exam and `math.constrained` the second (9 lessons each). Each: at least 2 items per lesson, 6 from `code`, 18 from `math`.
- Objectives covered: every spine objective of `math`; elite objectives appear only for learners on
  the elite path.
- Sample items:
  1. [derivation-to-number] A layer computes $y = Wx$ with $W = \begin{pmatrix}1 & -1\\ 2 & 0\end{pmatrix}$,
     $x = (3, 1)$, and the loss is $L = \tfrac12\|y\|^2$. Compute $\partial L/\partial W$. →
     $y = (2, 6)$, $g = y$, $\partial L/\partial W = g\,x^\top = \begin{pmatrix}6 & 2\\ 18 & 6\end{pmatrix}$.
  2. [numeric] A 4-class classifier predicts $q = (0.7, 0.1, 0.1, 0.1)$ for every example; the true
     class distribution is uniform. Its expected cross-entropy in bits? → $-\tfrac14[\log_2 0.7 +
     3\log_2 0.1] = 2.62$ bits (tolerance 0.01). (Entropy is 2 bits; KL is the 0.62 difference.)
  3. [numeric] A model scores 91% on 400 items. 95% interval half-width in points? →
     $1.96\sqrt{0.91\cdot0.09/400} = 2.8$ (tolerance 0.1).

## Capstone
None in this track; the Phase 1 capstone sits at the end of `code` and draws on both tracks.
