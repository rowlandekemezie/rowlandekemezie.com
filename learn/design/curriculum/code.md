# Numerical programming (`code`)
Phase: 1 · Lessons: 11 · Core hours: 15.5 · Spine hours: 11.7

## Why this track exists
ML code is array programming, and its bugs are silent: a `(N,)` minus an `(N, 1)` broadcasts to an
`(N, N)` matrix and the loss still prints a number; an `exp` overflows and a softmax returns `nan`
three hours into a run; a checkpoint without optimizer state quietly restarts Adam. The job needs
fluent, vectorised NumPy, PyTorch at the level of a hand-written training loop, and the habit of
checking shapes and numerics. This track gets a programmer from any language to that level and
stops there.

The level, decided: Python up to dataclasses, generators, context managers and the data model
(`__getitem__`, `__call__`); NumPy through indexing, views, broadcasting, `einsum` and floating-point
behaviour; PyTorch through tensors, autograd, `nn.Module`, optimizers, `DataLoader`, train/eval modes,
checkpointing and reproducibility; pandas, in one elective (`code.dataframes`), through typed
loading, joins, group-by and time-safe features. Everything past that is taught where it is needed
(`sys.gpu`, `sys.distributed`).

## What it leaves out, and why
- JAX. The concepts transfer directly (arrays, broadcasting, autodiff); one framework taught deeply
  beats two taught thinly, and PyTorch dominates the code a new hire will read.
- TensorFlow and Keras. Shrinking share of new research and production code.
- pandas beyond the elective `code.dataframes` (MultiIndex, pivoting, plotting, styling). That
  lesson covers what tabular ML uses; the rest is looked up from documentation when needed.
- `torch.compile`, custom CUDA or Triton kernels, mixed-precision internals, distributed training.
  These belong to `sys.gpu` and `sys.distributed`, after the learner knows what a model is.
- General software engineering (packaging for PyPI, design patterns, async). Not what blocks an ML
  engineer in Phases 1–4.
- The notebooks-versus-scripts debate. Labs and exploration use notebooks; builds are scripts with
  tests, because graders and CI run scripts.

## Entry and exit
- Requires: `start.map`; for later lessons, `math.vectors`, `math.matrices`, `math.chain-rule` (listed
  per lesson). Assumes the learner can already program in some language.
- Exit competences (Foundations row of `01-outcomes.md` §1 unless noted):
  - Write vectorised NumPy without loops, including pairwise operations via broadcasting and
    contractions via `einsum`.
  - Implement numerically stable softmax, log-sum-exp and cross-entropy.
  - Write a PyTorch training loop with correct train/eval modes, logging, seeding and exact resume
    (used by every build from `ml` onwards; supports the Machine learning and Deep learning rows).
  - Compute gradients with autograd and check them against hand-derived ones (supports "implement
    reverse-mode autodiff" in the Deep learning row).

## Lessons

### `code.python` — The Python you need for ML, and nothing more
- Path: spine
- Promise: You can read and write the Python in ML codebases: comprehensions, slicing, keyword
  arguments, dataclasses, generators, context managers and the data model, in an isolated
  environment.
- Minutes: read 25 · practice 22
- Prerequisites: `start.map`
- Objectives:
  - O1: Predict the output of code involving aliasing, mutable default arguments, slicing and
    generator exhaustion.
  - O2: Write a dataclass-based config and a generator that yields batches lazily.
  - O3: Implement `__len__` and `__getitem__` so an object can be indexed and iterated.
  - O4: Create an isolated environment with pinned dependencies and run a script in it.
- Hook: `def make_run(tags=[])`: every call that omits `tags` shares one list, so the twentieth run
  carries twenty runs' tags. Python's rules are few, and a handful of them bite ML code every week.
- Socratic sequence:
  1. Q: Predict the output:
     ```python
     def add_tag(tag, tags=[]):
         tags.append(tag)
         return tags
     a = add_tag("lr"); b = add_tag("bs"); print(a, b, a is b)
     ```
     → `['lr', 'bs'] ['lr', 'bs'] True`. Wrong: "`['lr'] ['bs'] False`" → Follow-up: when is the
     expression `[]` in the signature evaluated: once when `def` runs, or on every call? Add
     `print(id(tags))` inside and run it twice.
  2. Q: `x = [1, 2, 3]; y = x; y.append(4)`. What is `x`? → `[1, 2, 3, 4]`: assignment binds a second
     name to the same list. Wrong: "`[1, 2, 3]`, `y` is a copy" → Follow-up: what does `x is y`
     print?
  3. Q: `gen = (i * i for i in range(4)); print(sum(gen), sum(gen))`. → `14 0`. Wrong: "`14 14`" →
     Follow-up: a generator hands out each value once. After the first `sum`, what is left in it?
  4. Q: A training loop calls `for x, y in dataset:` and `len(dataset)`. Which two methods must your
     class define? → `__getitem__` (or `__iter__`) and `__len__`. Wrong: "a method called `load`" →
     Follow-up: which method does Python call for `dataset[3]`?
- Outline:
  - Python orchestrates; the arithmetic runs in compiled array libraries (`code.numpy`). Never loop
    over numbers in Python if an array operation exists.
  - Names refer to objects; assignment never copies; default arguments are evaluated once.
  - Comprehensions, unpacking, f-strings; slicing is half-open and supports negative indices and
    steps.
  - Keyword arguments, `*args`/`**kwargs` and keyword-only parameters: the shape of every ML library
    API.
  - Dataclasses for configs (`field(default_factory=list)` for mutable defaults).
  - The data model: `__len__` and `__getitem__` make a `Dataset`; `__call__` is how `model(x)` works.
  - Generators for lazy batching; context managers (`with torch.no_grad():`, files).
  - One environment per project (`uv` or `venv`), pinned versions, Python 3.12 or later.
  - Stop here: metaclasses, async and writing decorators are not needed.
- Lab: Worked prediction. Predict first: four snippets (steps 1–3 plus `[[0] * 3] * 2`) are
  answered before each runs in the page's Python sandbox and prints its output.
- Practice (hardest first):
  1. [predict-output] (O1) `grid = [[0] * 3] * 2; grid[0][0] = 1; print(grid)` → `[[1, 0, 0], [1, 0, 0]]`
     (both rows are the same list).
  2. [predict-output] (O1) The `add_tag` snippet from step 1, but called as `add_tag("lr", [])` then
     `add_tag("bs")`. → `['lr'] ['bs'] False`.
  3. [cloze] (O1) `xs = list(range(10))`. `xs[-3:]` is __; `xs[::3]` is __. → `[7, 8, 9]`; `[0, 3, 6, 9]`.
  4. [choice] (O2) What does `@dataclass class C: tags: list = []` do? → Raises `ValueError` at class
     definition: mutable defaults are rejected; use `field(default_factory=list)`. Distractors: shares
     one list between instances — that is the plain-function bug, which dataclasses refuse. Creates a
     new list per instance — only `default_factory` does that. Silently converts it to a tuple — no
     such conversion exists.
  5. [choice] (O4) A script that ran last year fails on a colleague's fresh install with
     `AttributeError: module 'numpy' has no attribute 'float'`. What would have prevented this? → A
     lock file pinning every dependency's version (for example `uv lock`), with the environment
     built from it; NumPy 1.24 removed the `np.float` alias. Distractors: installing into the system
     Python with `sudo` — mixes every project's packages and pins nothing. Wrapping the import in
     `try`/`except` — hides the failure instead of fixing the version. Upgrading Python — the change
     is in NumPy, not the interpreter.
  6. [free recall] (O3) What do `__len__` and `__getitem__` buy you, and which PyTorch class relies on them?
- Review cards:
  - When is a default argument evaluated? → Once, when the `def` statement runs.
  - Does `y = x` copy a list? → No; both names refer to one object.
  - Why does a generator give 0 the second time you sum it? → It is exhausted after one pass.
  - What would happen if `Config` used `tags: list = []` in a plain class shared by 20 runs? → All
    20 runs would append to the same list.
- Build: `batches(iterable, size, drop_last=False)` (a generator) and a validated `Config` dataclass.
  Auto-checked by hidden pytest cases: correct batch counts at edge sizes; works on an infinite
  iterator (laziness); two `Config` instances never share mutable state. (~45 min)
- Sources:
  - Python Software Foundation. *The Python Tutorial* and *The Python Language Reference: Data
    model*. docs.python.org.
  - Python Software Foundation. `dataclasses` module documentation.
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Tool choices and versions (`uv`, Python 3.12 or later) change; one pinned environment per project does not.

### `code.numpy` — NumPy: stop writing loops over numbers
- Path: spine
- Promise: You can create, combine and reduce arrays of a given shape and dtype, and replace a
  Python loop with a vectorised expression that runs one to two orders of magnitude faster.
- Minutes: read 22 · practice 20
- Prerequisites: `code.python`, `math.vectors`
- Objectives:
  - O1: Predict the shape and dtype of the result of array creation, arithmetic and reductions.
  - O2: Rewrite a loop as a vectorised expression and measure the speed-up.
  - O3: Distinguish `@` from `*` and use each correctly.
  - O4: Generate reproducible random arrays with a seeded `Generator` passed explicitly.
  - O5: Compute an array's memory footprint from its shape and dtype.
- Hook: Squared distances between 1,000 queries and 10,000 database vectors of 128 dimensions:
  1.28 billion multiply-adds. A triple Python loop takes minutes. One NumPy expression takes well
  under a second.
- Socratic sequence:
  1. Q: A Python loop adds two lists of 10 million floats. Each iteration looks up two objects,
     checks their types and allocates a result. Where does the time go: the additions, or everything
     around them? → Everything around them; the addition is one machine instruction. Wrong: "the
     additions" → Follow-up: if adding were the cost, why would C, doing the same additions, be about
     100 times faster?
  2. Q: What if the numbers were stored as one contiguous block of raw doubles with a single known
     type? What could the loop skip? → Type checks and object lookups: it becomes a tight compiled
     loop. That is an ndarray. Wrong: "nothing changes" → Follow-up: does a loop over raw doubles
     need to ask what type each element is?
  3. Q: `a = np.arange(6).reshape(2, 3)`. What do `a.sum(axis=0)` and `a.sum(axis=1)` return? →
     `[3 5 7]` and `[3 12]`. Wrong: swapped → Follow-up: `axis=0` is the axis that disappears. Which
     dimension has length 2?
  4. Q: `X` is (100, 3), `w` is (3,). What shapes do `X * w` and `X @ w` give? → (100, 3) and (100,).
     Wrong: "both (100,)" → Follow-up: `*` multiplies element by element. Does it ever sum anything?
- Outline:
  - An ndarray is a typed block of memory plus shape and strides; operations run as compiled loops.
  - Dtypes: float64 by default, float32 for most ML work; fixed-width integer arrays wrap on overflow
    without an error.
  - Elementwise operations and ufuncs; `@` for matrix products; reductions with `axis`.
  - Vectorise: express a loop as whole-array operations; expect 10–100× speed-ups.
  - Randomness: `rng = np.random.default_rng(seed)`, passed explicitly; never the global state.
  - Creating arrays: `zeros`, `arange`, `linspace`, `reshape` (no copy when the layout allows).
  - Memory: `size × itemsize` bytes; a (1024, 1024, 3) float32 array is 12 MiB.
  - Where NumPy stops: no GPU and no autograd, which is why `code.pytorch` exists.
- Lab: Worked prediction. Predict first: "How much faster is `np.dot` than a Python loop over 10⁶
  elements: 2×, 20× or 200×?" The page then times both in the sandbox and prints the ratio.
- Practice (hardest first):
  1. [find-the-bug] (O3) This raises a broadcasting error on line 3. Which line holds the bug?
     ```python
     X = rng.normal(size=(100, 3)); w = rng.normal(size=(3,)); y = rng.normal(size=(100,))
     y_pred = X * w                          # line 2
     loss = ((y_pred - y) ** 2).mean()       # line 3
     ```
     → Line 2: `X * w` is elementwise and gives (100, 3); the model needs `X @ w`, shape (100,).
     Distractors: line 3 — the error surfaces there, but (100, 3) minus (100,) fails only because
     line 2 produced the wrong shape. Line 1 — the shapes created there are the intended ones.
  2. [cloze] (O2) Replace the loop with one NumPy expression. `total = 0.0; for i in range(len(y)): total
     += (y[i] - p[i]) ** 2; mse = total / len(y)` becomes `mse = __`. → `((y - p) ** 2).mean()`
     (also accepted: `np.mean((y - p) ** 2)`), for `y` and `p` of the same shape.
  3. [predict-output] (O1) `a = np.arange(6).reshape(2, 3); print(a.sum(axis=0), a.sum(axis=1), a.mean())`
     → `[3 5 7] [ 3 12] 2.5`.
  4. [predict-output] (O1) `x = np.array([1, 2, 3]); print((x / 2).dtype, x // 2)` → `float64 [0 1 1]`.
  5. [numeric] (O5) Memory of a float32 array of shape (1024, 1024, 3), in MiB. → 12.
  6. [choice] (O4) Why pass `rng = np.random.default_rng(0)` around instead of calling `np.random.seed(0)`?
     → A generator object is explicit state that no other library can advance behind your back.
     Distractors: the generator is faster — speed is not the reason. `seed` is removed in NumPy 2 —
     it still exists (legacy). The two produce identical streams — they use different algorithms.
  7. [free recall] (O2) Why is a vectorised NumPy expression faster than the equivalent Python loop?
- Review cards:
  - `axis=k` in a reduction means? → The axis that is summed away.
  - `*` vs `@`? → Elementwise product vs matrix product.
  - Bytes in a float32 array? → 4 × number of elements.
  - What would happen if you looped in Python over a 10⁷-element array? → Correct results, 10–100×
    slower, and a training step that waits on Python.
- Build: vectorised `standardize(X)`, `softmax_rows(Z)` (naive for now) and `accuracy(logits, y)`.
  Auto-checked against loop references on random inputs, and a timing test: each must be at least
  20× faster than the reference at $10^6$ elements. (~40 min)
- Sources:
  - Harris, C. R., et al. (2020). Array programming with NumPy. *Nature*, 585.
  - NumPy documentation: *NumPy user guide* (absolute basics, ufuncs, random Generator).

### `code.axes` — Axes, reductions and views: the shape bugs you will hit weekly
- Path: spine
- Promise: You can index, reshape and transpose arrays without scrambling data, and say which
  operations share memory with the original.
- Minutes: read 20 · practice 18
- Prerequisites: `code.numpy`
- Objectives:
  - O1: Predict output shapes of indexing, reductions (with and without `keepdims`), `reshape` and
    `transpose`.
  - O2: Say which indexing operations return views and which return copies, and predict the effect
    of writing through a view.
  - O3: Use integer-array indexing to gather one entry per row (the cross-entropy pick).
  - O4: Move axes with `transpose` and explain why `reshape` cannot do it.
- Hook: `Y = X[:100]; Y -= Y.mean(0)` changed `X` too: basic slices are views into the same memory.
  Views are why NumPy is fast, and why it surprises people.
- Socratic sequence:
  1. Q: `a = np.arange(5); b = a[1:4]; b[0] = 99`. What is `a`? → `[0 99 2 3 4]`. Wrong: "unchanged,
     slicing copies" → Follow-up: if every slice copied, how long would `a[1:]` take on a 10 GB
     array? Check `b.base is a`.
  2. Q: `c = a[[0, 1]]; c[0] = -1`. Does `a` change now? → No: integer-array indexing copies. Wrong:
     "yes, same as slicing" → Follow-up: could the elements `a[[0, 4, 2]]` be described as one block
     of memory with a fixed step?
  3. Q: `x` has shape (B, T, C) = (2, 3, 4). You want (B, C, T). Does `x.reshape(2, 4, 3)` do it? →
     No: `reshape` keeps the flat order and regroups it, so values land in the wrong places; use
     `x.transpose(0, 2, 1)`. Wrong: "yes, the shape is right" → Follow-up: in the reshaped array, is
     `out[0, 0, :]` equal to `x[0, :, 0]`? Compute both for `np.arange(24).reshape(2, 3, 4)`.
  4. Q: `probs` is (B, K) and `y` holds B labels. How do you get each row's probability of its true
     label in one expression? → `probs[np.arange(B), y]`. Wrong: "`probs[:, y]`" → Follow-up: what
     shape does `probs[:, y]` have?
- Outline:
  - Shape is a tuple; reductions remove an axis unless `keepdims=True`.
  - Basic slicing returns views; integer-array and boolean indexing return copies.
  - Writing to a view writes to the base; call `.copy()` when you need independence.
  - `reshape` keeps element order (C order); `transpose` reorders axes. Reshape after transpose may
    copy; reshape instead of transpose scrambles data.
  - Boolean masks filter; `np.where` selects; `argmax(axis=-1)` turns logits into predictions.
  - Gather with paired integer arrays: `probs[np.arange(B), y]`.
  - Annotate shapes in comments: `# (B, T, C)`.
- Lab: Worked prediction. Predict first: for `a = np.arange(24).reshape(2, 3, 4)` the learner
  writes the shapes of `a[0]`, `a[:, 1]`, `a[..., -1]`, `a.sum(1)`, `a.sum(1, keepdims=True)`,
  `a.transpose(0, 2, 1)`; the sandbox prints them.
- Practice (hardest first):
  1. [find-the-bug] (O4)
     ```python
     # x: (B, T, C) batch of sequences; want (B, C, T) for a conv over time
     x_ct = x.reshape(B, C, T)               # line 1
     mu = x_ct.mean(axis=2, keepdims=True)   # line 2
     out = x_ct - mu                         # line 3
     ```
     → Line 1: must be `x.transpose(0, 2, 1)`. Distractors: line 2 — averaging over time with
     `keepdims` is right for (B, C, T). Line 3 — broadcasting (B, C, 1) against (B, C, T) is right.
  2. [predict-output] (O2) `a = np.arange(5); b = a[1:4]; b[0] = 99; c = a[[0, 1]]; c[0] = -1; print(a)`
     → `[ 0 99  2  3  4]`.
  3. [predict-output] (O1) `a = np.zeros((2, 3, 4))`. Shapes of `a.sum(axis=(0, 2))`,
     `a.max(axis=-1, keepdims=True)`, `a[:, None]`. → `(3,)`, `(2, 3, 1)`, `(2, 1, 3, 4)`.
  4. [cloze] (O3) True-class probabilities from `probs` (B, K) and `y` (B,): `probs[____, y]`. →
     `np.arange(B)`.
  5. [multi-select] (O2) Which return views of a contiguous 1-D `a`? `a[2:5]`, `a[[2, 3, 4]]`, `a[a > 0]`,
     `a.reshape(-1)`. → `a[2:5]` and `a.reshape(-1)`. Distractors: `a[[2, 3, 4]]` — integer indexing
     copies. `a[a > 0]` — a mask selects an irregular subset, so it copies.
  6. [free recall] (O4) What is the difference between `reshape` and `transpose`?
- Review cards:
  - Slices: view or copy? → View. Integer or boolean indexing → copy.
  - What does `keepdims=True` keep? → The reduced axis, with length 1, so the result broadcasts back.
  - How do you pick one entry per row? → `A[np.arange(B), idx]`.
  - What would happen if you used `reshape` to swap the time and channel axes? → The data would be
    regrouped in flat order; every value would land in the wrong place with no error.
- Build: `one_hot(y, K)`, `top_k_accuracy(logits, y, k)` and `masked_mean(x, mask, axis)`, with no
  Python loops. Auto-checked on hidden shapes; properties: `masked_mean` with an all-ones mask equals
  `mean`; `one_hot(y).argmax(-1) == y`; an AST check rejects `for` loops. (~40 min)
- Sources:
  - NumPy documentation: *Indexing on ndarrays*; *Copies and views*.

### `code.broadcasting` — Broadcasting: free outer products, and silent (N, N) bugs
- Path: spine
- Promise: You can predict the result shape of any broadcast, compute pairwise operations without
  loops, and find the `(N,)` versus `(N, 1)` bug on sight.
- Minutes: read 18 · practice 18
- Prerequisites: `code.axes`
- Objectives:
  - O1: Apply the broadcasting rules to predict a result shape or an error.
  - O2: Compute all pairwise squared distances between two point sets with one matrix product.
  - O3: Find the bug that turns an elementwise loss into an $N\times N$ matrix.
  - O4: Insert axes with `None` to control which dimensions pair up, and say how gradients flow back
    through a broadcast.
- Hook: `y` has shape (1000,) and `yhat` has shape (1000, 1). `((y - yhat) ** 2).mean()` runs, prints
  a plausible number, and is the mean over a 1000×1000 matrix of every prediction against every
  label. The regression "trains" on the wrong loss.
- Socratic sequence:
  1. Q: `a` is (3, 1) and `b` is (1, 4). What shape is `a + b`, and what is entry `[i, j]`? → (3, 4),
     `a[i, 0] + b[0, j]`: every pair. Wrong: "an error, the shapes differ" → Follow-up: a length-1
     axis can be repeated to any length without new information. What happens if you repeat `a`
     along axis 1 and `b` along axis 0?
  2. Q: Shapes are compared from the right. Which pairs are compatible: (8, 1, 6, 1) with (7, 1, 5);
     (3, 4) with (3,)? → The first gives (8, 7, 6, 5); the second fails, since 4 and 3 meet. Wrong:
     "(3, 4) with (3,) works, both have a 3" → Follow-up: align the shapes on the right. Which sizes
     face each other?
  3. Q: Now `y` is (1000,) and `yhat` is (1000, 1). What shape does `y - yhat` have? → (1000, 1000).
     Wrong: "(1000,)" → Follow-up: treat `y` as (1, 1000). Apply the rule from step 1.
  4. Q: You need every squared distance between $N$ queries and $M$ keys in $d$ dimensions.
     `(a[:, None, :] - b[None, :, :]) ** 2` builds an $N\times M\times d$ array. Can you avoid it? →
     $\|a - b\|^2 = \|a\|^2 + \|b\|^2 - 2a\cdot b$: one $N\times M$ matmul plus two broadcasts.
     Wrong: "no, every coordinate difference is needed" → Follow-up: expand $(a - b)\cdot(a - b)$.
- Outline:
  - Rules: align shapes on the right; sizes must match or one must be 1; size-1 axes stretch without
    copying; missing leading axes count as 1.
  - Outer operations: `a[:, None] - b[None, :]` gives all pairs.
  - Pairwise distances by the expansion trick need $O(NM)$ memory instead of $O(NMd)$; clip tiny
    negatives from round-off to 0.
  - The `(N,)` vs `(N, 1)` trap. Defend with `assert y.shape == yhat.shape`.
  - PyTorch broadcasts by the same rules. In the backward pass, the gradient of a broadcast input is
    summed over the stretched axes; that is why the bias gradient sums over the batch.
- Lab: Worked prediction. Predict first: "What shape is (5, 1, 3) + (4, 1)? And (5, 2, 3) + (4, 1)?"
  → (5, 4, 3); the second raises `ValueError: operands could not be broadcast together`, because
  aligned from the right, 2 meets 4. A figure draws the aligned axes and highlights the stretched
  ones, and the sandbox runs both lines.
- Practice (hardest first):
  1. [find-the-bug] (O3)
     ```python
     yhat = X @ W + b           # X: (N, D), W: (D, 1), b: (1,)  -> (N, 1)
     err = yhat - y             # y: (N,)
     loss = (err ** 2).mean()
     ```
     → Line 2: (N, 1) − (N,) broadcasts to (N, N). Fix: `yhat[:, 0] - y` or `yhat - y[:, None]`.
     Distractors: line 1 — `b` of shape (1,) broadcasts correctly onto (N, 1). Line 3 — the mean is
     fine once `err` has the right shape.
  2. [numeric] (O2) Memory, in GB, of `a[:, None, :] - b[None, :, :]` for $N = M = 10{,}000$, $d = 128$,
     float32. → $10^4\cdot10^4\cdot128\cdot4 = 51.2$ GB (tolerance 0.5). The distance matrix itself is
     0.4 GB.
  3. [predict-output] (O1) Result shapes: (8, 1, 6, 1) + (7, 1, 5); (3, 4) + (3,); (5, 1) * (1, 4). →
     (8, 7, 6, 5); error; (5, 4).
  4. [choice] (O4) Bias `b` (C,) is broadcast over a batch to give (B, C) outputs. Its gradient is: → the
     upstream gradient summed over axis 0. Distractors: the mean over the batch — divides twice if
     the loss is already a mean. The first row of the upstream gradient — uses one example. Shape
     (B, C) with no reduction — a gradient must have its parameter's shape.
  5. [cloze] (O4) Subtract each row's max from logits (B, K): `logits - logits.max(axis=1, ____)`. →
     `keepdims=True`.
  6. [free recall] (O1) State the broadcasting rule in one sentence.
- Review cards:
  - Broadcasting rule? → Align from the right; each pair of sizes must be equal or contain a 1.
  - (N, 1) − (N,) gives? → (N, N).
  - Pairwise squared distances without an $N\times M\times d$ array? → $\|a\|^2 + \|b\|^2 - 2AB^\top$.
  - What would happen to a regression trained on `((y - yhat)**2).mean()` with mismatched shapes? →
    It would minimise the mean over all prediction–label pairs and converge to predicting the mean of
    `y` everywhere.
- Build: `pairwise_sq_dists(A, B)` by the expansion trick, clipped at 0, and `knn_predict(Xtr, ytr,
  Xte, k)`. Auto-checked against a loop reference (relative error < $10^{-4}$); peak memory under
  three times the output size (`tracemalloc`); properties: the diagonal of `d(A, A)` is near 0 and
  the matrix is symmetric. (~45 min)
- Sources:
  - NumPy documentation: *Broadcasting*.
  - PyTorch documentation: *Broadcasting semantics*.

### `code.einsum` — `einsum`: one notation for every contraction
- Path: spine
- Promise: You can write matrix products, batch products, traces, bilinear forms and attention scores
  as `einsum` strings, and read their shapes and cost off the string.
- Minutes: read 15 · practice 15
- Prerequisites: `code.broadcasting`, `math.matrices`
- Objectives:
  - O1: Translate matmul, batch matmul, outer product, trace and bilinear form into `einsum`
    strings.
  - O2: Predict the output shape of an `einsum`.
  - O3: Write multi-head attention scores for (B, H, T, D) tensors in one `einsum`.
  - O4: Count the multiply-adds of a two-operand `einsum` from its letters.
- Hook: Attention scores for 8 sequences, 12 heads, 1,024 tokens and 64 dimensions per head:
  `torch.einsum("bhqd,bhkd->bhqk", q, k)`. One line, about 100 million scores, and every shape can be
  read off the string.
- Socratic sequence:
  1. Q: Matrix product $C_{ik} = \sum_j A_{ij}B_{jk}$. Which index is summed, and how could you tell
     only by looking at which indices appear on the left but not on the right? → $j$: it appears in
     both inputs and not in the output. Wrong: "$i$, it comes first" → Follow-up: which letters does
     $C$ keep?
  2. Q: Using that rule, what does `"i,i->"` compute? `"i,j->ij"`? `"ii->"`? → Dot product, outer
     product, trace. Wrong: "`i,j->ij` is a dot product" → Follow-up: is any letter missing from the
     output?
  3. Q: Queries and keys are (B, H, T, D). You want a score for every query–key pair within each batch
     and head. Which letters survive, and which is summed? → `"bhqd,bhkd->bhqk"`: `d` is summed.
     Wrong: "`bhtd,bhtd->bht`" → Follow-up: in your string, can query 3 ever meet key 7?
  4. Q: How many multiply-adds does `"bhqd,bhkd->bhqk"` perform? → The product of the sizes of all
     distinct letters: $B\cdot H\cdot T\cdot T\cdot D$. Wrong: "the output size" → Follow-up: each
     output entry is a sum over how many terms?
- Outline:
  - One letter per axis; a letter repeated across inputs is multiplied, and summed if absent from
    the output.
  - The output letters fix the order of the result's axes.
  - Core table: matmul `ik,kj->ij`; batch `bik,bkj->bij`; outer `i,j->ij`; trace `ii->`; diagonal
    `ii->i`; total `ij->`; transpose `ij->ji`.
  - Attention, bilinear forms and per-example gradients are each one string.
  - Cost of a two-operand `einsum`: the product of all distinct letter sizes. Count before you run.
  - Use `@` for a plain matmul when it reads better; both call the same kernels in most cases.
- Lab: Worked prediction. Predict first: shapes and multiply-add counts for three strings, then
  the sandbox runs them and prints `out.shape`.
- Practice (hardest first):
  1. [derivation-to-number] (O4) Multiply-adds for `"bhqd,bhkd->bhqk"` with $b = 8$, $h = 12$,
     $q = k = 1024$, $d = 64$. → $6.44\times10^9$ (tolerance 1%).
  2. [find-the-bug] (O3) `q` and `k` are (B, H, T, D); the scores should be (B, H, T, T).
     ```python
     scores = torch.einsum("bhqd,bhkd->bhqd", q, k)   # line 1
     scores = scores / D ** 0.5                       # line 2
     att = scores.softmax(dim=-1)                     # line 3
     ```
     → Line 1: the output keeps `d` and drops `k`, so `k` is summed: every query is multiplied
     elementwise by the sum of all keys, and the result is (B, H, T, D). The output letters must be
     `bhqk`, which sums `d`. Distractors: line 2 — scaling by $\sqrt D$ is correct. Line 3 — softmax
     over the last axis, the keys, is correct once the scores are (B, H, T, T).
  3. [predict-output] (O2) `einsum("btc,cd->btd", (4, 10, 32), (32, 16))` shape; `einsum("ij,ij->i",
     (5, 3), (5, 3))` shape. → (4, 10, 16); (5,).
  4. [cloze] (O1) $x^\top A y$ for $x$ (n,), $A$ (n, m), $y$ (m,): `einsum("____", x, A, y)`. →
     `"i,ij,j->"`.
  5. [choice] (O1) `einsum("ij,jk->", A, B)` computes: → the sum of all entries of $AB$. Distractors:
     the trace of $AB$ — that needs `"ij,ji->"`. The matrix $AB$ — the output would be `ik`.
     The elementwise product summed — that needs matching index pairs `ij,ij->`.
  6. [free recall] (O1) When is a letter summed in an `einsum` string?
- Review cards:
  - `einsum` for a batch matmul? → `"bij,bjk->bik"`.
  - When is an index summed? → When it appears in the inputs and not in the output.
  - Cost of a two-operand `einsum`? → Product of the sizes of all distinct letters.
  - What would happen if you wrote attention scores as `"bhtd,bhtd->bht"`? → Each token would score
    only against itself; no token would see any other.
- Build: six functions written only with `einsum` (batched bilinear form, attention scores, merging
  heads, Gram matrix, batch trace, weighted sum over time). Auto-checked against reference
  implementations on random shapes; an AST check rejects loops and `@`. (~30 min)
- Sources:
  - NumPy documentation: `numpy.einsum`.
  - PyTorch documentation: `torch.einsum`.
  - Rogozhnikov, A. (2022). Einops: Clear and reliable tensor manipulations with Einstein-like
    notation. *ICLR 2022*.

### `code.floating-point` — Floating point: why softmax subtracts the max
- Path: spine
- Promise: You can predict overflow, underflow and absorption in fp32, fp16 and bf16, write stable
  softmax and log-sum-exp, and choose dtypes for mixed-precision training.
- Minutes: read 20 · practice 15
- Prerequisites: `code.numpy`
- Objectives:
  - O1: State the largest value and the machine epsilon of fp32, fp16 and bf16, and predict
    overflow and underflow.
  - O2: Implement stable softmax and log-sum-exp and show why the shift leaves the result exact.
  - O3: Predict absorption ($x + 1 = x$) and cancellation in a given dtype.
  - O4: Choose dtypes for weights, activations, accumulations and optimizer state in mixed
    precision.
- Hook: `np.exp(1000)` is `inf`, so softmax over logits (1000, 999) returns `nan`. Subtract the max
  first and you get (0.731, 0.269): same mathematics, different arithmetic.
- Socratic sequence:
  1. Q: What is $\operatorname{softmax}(1000, 999)$ on paper? → Same as $\operatorname{softmax}(1, 0) =
     (0.731, 0.269)$: softmax ignores a shared shift. Wrong: "(1, 0), the first is much bigger" →
     Follow-up: the ratio of the two probabilities is $e^{1000}/e^{999}$. What is that?
  2. Q: In code, `np.exp(1000)` overflows to `inf` and `inf/inf` is `nan`. Using your answer to step
     1, what can you subtract from every logit to keep `exp` finite without changing the result? → The
     maximum logit: then the largest exponent is $e^0 = 1$. Wrong: "the mean" → Follow-up: logits
     (1000, 0): after subtracting the mean, what is the largest exponent?
  3. Q: fp32 keeps 24 significant bits. Is $10^8 + 1 = 10^8$ in fp32? → Yes: near $10^8$ the gap
     between fp32 numbers is 8. Wrong: "no, 1 is representable" → Follow-up: $2^{24} \approx 1.7\times
     10^7$. How many integers above $2^{24}$ can 24 bits tell apart?
  4. Q: bf16 keeps fp32's 8 exponent bits but only 8 significant bits; fp16 has 5 exponent bits and 11
     significant bits. Which one overflows on an activation of 70,000? Which cannot tell 256 from
     257? → fp16 overflows (max 65,504); bf16 cannot tell 256 from 257. Wrong: "both are 16-bit, so
     they behave the same" → Follow-up: which bits set the range, and which set the precision?
  5. Q: You train in bf16. A weight of 1.0 receives an update of $10^{-4}$. Does the weight change? →
     No: bf16's spacing near 1 is $2^{-7} \approx 0.0078$, so the update is absorbed. Hence fp32
     master weights. Wrong: "yes, slightly" → Follow-up: what is the next bf16 number after 1.0?
- Outline:
  - A float is sign × significand × $2^{\text{exponent}}$: exponent bits set range, significand bits
    set precision.
  - fp32: max $3.4\times10^{38}$, $\epsilon = 1.19\times10^{-7}$. fp16: max 65,504,
    $\epsilon = 9.8\times10^{-4}$. bf16: fp32's range, $\epsilon = 7.8\times10^{-3}$.
  - `exp` overflows above about 88.7 in fp32 and 11.09 in fp16.
  - Stable softmax: $\operatorname{softmax}(z) = \operatorname{softmax}(z - \max z)$. Log-sum-exp:
    $m + \log\sum e^{z - m}$.
  - Absorption and cancellation; accumulate sums in higher precision; fp16 gradients below about
    $6\times10^{-8}$ flush to zero, which is why fp16 training needs loss scaling.
  - Mixed precision: bf16 (or fp16) compute, fp32 master weights and optimizer state, fp32
    reductions (Micikevicius et al. 2018).
  - Float addition is not associative, so parallel reductions differ bit-for-bit between runs.
- Lab: Worked prediction. Predict first: "Which of `1e8 + 1`, `65504 + 32`, `256 + 1` change value
  in fp32, fp16 and bf16?" → fp32: `1e8 + 1` is unchanged, `65504 + 32` gives 65536, `256 + 1`
  gives 257. fp16: `1e8` is already `inf`, `65504 + 32` overflows to `inf`, `256 + 1` gives 257.
  bf16: none change; `1e8` is stored as 100,139,008 and 65504 as 65536, and the addend is absorbed
  each time, including `256 + 1`. The sandbox (NumPy with `ml_dtypes`) prints each result and the
  nearest representable neighbours.
- Practice (hardest first):
  1. [find-the-bug] (O2)
     ```python
     def log_softmax(z):                                       # z: (B, K)
         m = z.max(axis=1, keepdims=True)                      # line 1
         lse = np.log(np.exp(z).sum(axis=1, keepdims=True))    # line 2
         return z - lse                                        # line 3
     ```
     → Line 2: it ignores `m`; it must be `m + np.log(np.exp(z - m).sum(axis=1, keepdims=True))`.
     Distractors: line 1 — computing the row max is the first step of the fix. Line 3 — correct once
     `lse` is stable.
  2. [predict-output] (O1, O3)
     ```python
     x = np.float32(1e8); print(x + np.float32(1) == x)
     print(np.float16(70000))
     print(np.float32(0.1) + np.float32(0.2) == np.float32(0.3), 0.1 + 0.2 == 0.3)
     ```
     → `True`, `inf`, `True False` (the rounding happens to agree in float32 and not in float64).
  3. [numeric] (O1) Largest logit $z$ for which `exp(z)` is finite in fp16. → $\ln 65504 = 11.09$
     (tolerance 0.01).
  4. [numeric] (O3) $256 + 1$ in bf16. → 256.
  5. [choice] (O4) Why bf16 rather than fp16 for training large models? → Same exponent range as fp32, so
     no loss scaling is needed. Distractors: more precision than fp16 — it has less (8 vs 11
     significant bits). Less memory than fp16 — both are 16 bits. Faster on all hardware — it depends
     on the hardware.
  6. [free recall] (O4) Why does mixed precision keep an fp32 copy of the weights?
- Review cards:
  - Why subtract the max in softmax? → `exp` cannot overflow, and softmax is unchanged by a shared
    shift.
  - fp16 vs bf16? → fp16: more precision, max 65,504. bf16: fp32 range, less precision.
  - Log-sum-exp, stable form? → $m + \log\sum_i e^{z_i - m}$, $m = \max z$.
  - What would happen to a $10^{-4}$ update applied to a bf16 weight of 1.0? → Nothing: it is smaller
    than half the spacing (0.0039) and rounds away.
- Build: `logsumexp(z, axis)`, `softmax`, `log_softmax` and `cross_entropy_from_logits`. Auto-checked:
  finite results for logits up to $\pm10^4$; properties: rows sum to 1 within $10^{-6}$; shift
  invariance; agreement with `scipy.special.logsumexp`. (~40 min)
- Sources:
  - Goldberg, D. (1991). What every computer scientist should know about floating-point arithmetic.
    *ACM Computing Surveys*, 23(1).
  - Higham, N. J. (2002). *Accuracy and Stability of Numerical Algorithms*, 2nd ed. SIAM.
  - Micikevicius, P., et al. (2018). Mixed precision training. *ICLR 2018*. arXiv:1710.03740.
  - Kalamkar, D., et al. (2019). A study of BFLOAT16 for deep learning training. arXiv:1905.12322.

### `code.pytorch` — PyTorch: NumPy with a GPU and a gradient tape
- Path: spine
- Promise: You can create tensors on a device, get gradients from autograd, write an `nn.Module`,
  count its parameters, and write the five-line training step.
- Minutes: read 25 · practice 20
- Prerequisites: `code.broadcasting`, `math.chain-rule`
- Objectives:
  - O1: Create tensors on a device, convert to and from NumPy, and predict device and dtype errors.
  - O2: Compute gradients with autograd and predict the effect of `requires_grad`, gradient
    accumulation, `zero_grad` and `no_grad`.
  - O3: Write an `nn.Module` and count its parameters by hand.
  - O4: Write the training step in the right order and explain each line.
- Hook: The NumPy logistic regression in `ml.logistic-regression` needs a hand-derived gradient. In
  PyTorch you write the loss and call `loss.backward()`, and the five lines of a training step stay
  the same whether the model has 10 parameters or 10 billion.
- Socratic sequence:
  1. Q: To compute gradients automatically, what must the library remember while your code runs the
     forward pass? → Each operation, its inputs, and how to differentiate it: a graph (the "tape").
     Wrong: "nothing, it differentiates the source code" → Follow-up: your forward pass contains an
     `if` that depends on the data. Which branch should be differentiated?
  2. Q: Predict the output:
     ```python
     x = torch.tensor(3.0, requires_grad=True)
     for _ in range(2):
         y = x ** 2
         y.backward()
     print(x.grad)
     ```
     → `tensor(12.)`: gradients accumulate. Wrong: "`tensor(6.)`" → Follow-up: in `math.chain-rule`,
     what happened to the gradient of a variable used twice? What would that rule need `.grad` to do?
  3. Q: Given step 2, what must every training step do before `backward()`? → Zero the gradients
     (`opt.zero_grad()`). Wrong: "nothing, the optimizer resets them" → Follow-up: after 100 steps
     without zeroing, what is `.grad` the sum of?
  4. Q: During evaluation you never call `backward()`. Why wrap it in `torch.no_grad()` anyway? → The
     tape would still be recorded, costing memory and time. Wrong: "to stop the weights changing" →
     Follow-up: which line changes the weights, and does evaluation call it?
- Outline:
  - Tensors behave like ndarrays (same broadcasting and indexing) plus a device and `requires_grad`.
  - Autograd records operations on tensors that require gradients and runs reverse mode
    (`math.chain-rule`); `dl.backprop` has you build it yourself.
  - `.grad` accumulates across `backward()` calls; zero it every step.
  - `view` reinterprets existing memory and needs a contiguous layout; after `transpose` or `permute`
    call `.contiguous()` first, or use `reshape`, which copies only when it must.
  - `torch.no_grad()` / `torch.inference_mode()` for evaluation; `.detach()` cuts the graph.
  - `nn.Module`: parameters registered as attributes; `nn.Linear(in, out)` stores `weight` as
    (out, in) and has `in·out + out` parameters.
  - The step: `opt.zero_grad(); loss = loss_fn(model(x), y); loss.backward(); opt.step()`.
  - Devices: every tensor in an operation must be on the same device. GPU work is asynchronous; time
    it with `torch.cuda.synchronize()` (`code.profiling`).
  - Stop here: `torch.compile`, custom autograd functions and distributed training come in `sys`.
- Lab: Worked prediction. Predict first: step 2 of the sequence and the parameter count of
  `Linear(784, 256) → ReLU → Linear(256, 10)`, then the sandbox (CPU PyTorch where available, or the
  recorded output) reveals both.
- Practice (hardest first):
  1. [find-the-bug] (O4)
     ```python
     opt.zero_grad()                              # line 1
     probs = torch.softmax(model(x), dim=-1)      # line 2
     loss = F.cross_entropy(probs, y)             # line 3
     loss.backward(); opt.step()                  # line 4
     ```
     → Line 2: `F.cross_entropy` expects logits and applies log-softmax itself; applying softmax first
     squashes the gradients and training stalls. Pass `model(x)` directly. Distractors: line 1 —
     zeroing before the forward pass is correct. Line 4 — the order is correct.
  2. [numeric] (O3) Parameters in `nn.Sequential(nn.Linear(784, 256), nn.ReLU(), nn.Linear(256, 10))`. →
     $784\cdot256 + 256 + 256\cdot10 + 10 = 203{,}530$.
  3. [predict-output] (O2) The loop in step 2 of the sequence. → `tensor(12.)`.
  4. [predict-output] (O3) `nn.Linear(3, 5).weight.shape` → `torch.Size([5, 3])`.
  5. [ordering] (O4) Order one training step: `loss.backward()`, `opt.step()`, `opt.zero_grad()`,
     `loss = loss_fn(model(x), y)`. → `zero_grad`, forward and loss, `backward`, `step`.
  6. [predict-output] (O1) On a machine with a GPU:
     ```python
     x = torch.ones(3, device="cuda")
     y = torch.from_numpy(np.ones(3))
     print(y.dtype)
     print(x + y)
     ```
     → `torch.float64` (`from_numpy` keeps NumPy's default float64 and shares its memory), then a
     `RuntimeError`: expected all tensors to be on the same device, cuda:0 and cpu. Fix with
     `y.to(x.device, torch.float32)`. Going back needs `x.cpu().numpy()`; `.numpy()` on a CUDA
     tensor raises an error.
  7. [choice] (O2) Which code records no graph? → Code inside `with torch.no_grad():`. Distractors:
     `model.eval()` — changes dropout and batch-norm behaviour, not graph recording. Tensors created
     with `dtype=torch.float32` — dtype has nothing to do with it. Code run on the CPU — graphs are
     recorded on any device.
- Review cards:
  - Why call `opt.zero_grad()` every step? → `.grad` accumulates across `backward()` calls.
  - `nn.Linear(in, out).weight` shape? → (out, in).
  - What do `model.eval()` and `torch.no_grad()` each do? → The first switches layer behaviour
    (dropout, batch norm); the second stops graph recording. Evaluation needs both.
  - What would happen if you passed probabilities instead of logits to `F.cross_entropy`? → It would
    softmax them again; gradients shrink and training stalls.
- Build: logistic regression on a 2-D toy dataset twice: in PyTorch with autograd, and in NumPy with
  the hand-derived gradient. Auto-checked: gradients agree to $10^{-6}$ in float64 at 100 random
  points; held-out accuracy ≥ 95%. (~60 min)
- Sources:
  - Paszke, A., et al. (2019). PyTorch: An imperative style, high-performance deep learning library.
    *NeurIPS 2019*. arXiv:1912.01703.
  - PyTorch documentation: *Autograd mechanics*; *Learning PyTorch with examples*.

### `code.training-loop` — A training loop you can trust: data, eval mode, seeds, checkpoints
- Path: spine
- Promise: You can write a training loop that evaluates correctly, logs what you need, reproduces
  its results, and resumes from a checkpoint exactly.
- Minutes: read 22 · practice 17
- Prerequisites: `code.pytorch`, `code.python`
- Objectives:
  - O1: Build a `Dataset`/`DataLoader` pipeline that shuffles for training and not for evaluation,
    and predict batch counts.
  - O2: Switch train and eval modes correctly and evaluate under `no_grad`.
  - O3: Seed a run and say what remains nondeterministic on a GPU.
  - O4: Save and restore a checkpoint that resumes exactly: model, optimizer, scheduler, step and RNG
    states.
  - O5: Log training and validation loss against step and explain the gap between them.
- Hook: A run resumes from a checkpoint and the loss jumps from 1.9 to 2.6, taking a thousand steps
  to recover. The checkpoint held the model weights but not Adam's moment estimates, so the
  optimizer restarted cold.
- Socratic sequence:
  1. Q: Adam keeps a running average of each parameter's gradient and squared gradient. You save
     only the model and restart. What does Adam's first step after resuming look like? → Like a
     first step ever: its averages are zero, so it takes full-size, noisy steps. Wrong: "the same as
     before, the weights are the same" → Follow-up: where do the running averages live, and did you
     save them?
  2. Q: Name everything that must be saved for the resumed run to continue as if never stopped. →
     Model, optimizer and scheduler state, the step counter, and RNG states (and the data order).
     Wrong: "the model is enough" → Follow-up: after resuming, the learning rate jumps back to its
     warmup value. Which object forgot where it was?
  3. Q: Dropout zeroes 10% of activations at random. Should it be active when you measure validation
     loss? → No: `model.eval()` turns it off (and makes batch norm use running statistics). Wrong:
     "yes, to match training" → Follow-up: run the same validation batch twice with dropout on. Do
     you get the same loss?
  4. Q: You set every seed and the GPU still gives slightly different losses on rerun. Why? → Some GPU
     kernels add in a nondeterministic order and float addition is not associative. Wrong: "a seed
     was missed" → Follow-up: compute `(1e8 + 1) - 1e8` and `1e8 - 1e8 + 1` in fp32. Same?
- Outline:
  - `Dataset` = `__len__` + `__getitem__`; `DataLoader` batches, shuffles and loads in parallel
    workers.
  - `model.train()` / `model.eval()` switch dropout and batch norm; `torch.no_grad()` stops graph
    recording. Evaluation needs both.
  - Evaluate on a fixed validation set at fixed step intervals; log step, train loss, validation
    loss, learning rate, gradient norm, throughput.
  - Checkpoint = model + optimizer + scheduler + step + RNG states; write to a temporary file and
    rename, so a crash never leaves a half-written checkpoint.
  - Seeds for Python, NumPy and torch, plus `DataLoader` worker seeding. Bitwise reproducibility on a
    GPU needs deterministic algorithms and costs speed.
  - Plot raw and smoothed loss, log-scaled where it helps.
  - This loop is the skeleton for every build through Phase 4.
- Lab: Worked prediction. Predict first: shown a loss curve with a jump at the resume step, the
  learner picks which object was missing from the checkpoint; the reveal replays the run with each
  piece restored in turn.
- Practice (hardest first):
  1. [find-the-bug] (O2)
     ```python
     @torch.no_grad()
     def evaluate(model, loader):
         model.train()                                    # line 1
         total, n = 0.0, 0
         for x, y in loader:
             loss = F.cross_entropy(model(x), y)          # line 2
             total += loss.item() * len(y); n += len(y)   # line 3
         return total / n                                 # line 4
     ```
     → Line 1: it must be `model.eval()`; in train mode dropout is active and batch norm updates its
     running statistics from validation data. Distractors: line 3 — `.item()` detaches the value and
     the weighting by batch size is right. Line 4 — a correct per-example average.
  2. [multi-select] (O4) What must a checkpoint contain to resume exactly? Model `state_dict`; optimizer
     `state_dict`; scheduler state; global step; RNG states; the `DataLoader` object; the loss plot.
     → The first five. Distractors: the `DataLoader` object — rebuild it from config, seeded by
     step. The loss plot — logs are not training state.
  3. [predict-output] (O1) A dataset of 1,050 examples, batch size 100: batches per epoch with
     `drop_last=False` and with `drop_last=True`. → 11 (last has 50) and 10.
  4. [numeric] (O1) 50,000 training examples, batch size 128, `drop_last=True`, 20 epochs, gradient
     accumulation over 2 batches. How many optimizer steps does the scheduler see? → 390 batches per
     epoch, 195 steps per epoch, 3,900 steps.
  5. [choice] (O5) Early in training, validation loss is below training loss. Most likely reason in a model
     with dropout? → Training loss is measured with dropout on and averaged over an epoch of older
     weights. Distractors: leakage — possible, but not the first suspect when the gap is small and
     early. A bug in the loss — the same loss function serves both. Underfitting — does not explain
     the ordering.
  6. [choice] (O3) You seed Python, NumPy and torch, use `num_workers=0` and no augmentation. Two runs on
     the same GPU differ in the fourth decimal of the loss after 1,000 steps. Most likely cause? →
     GPU kernels that accumulate with atomic adds, in a different order each run; float addition is
     not associative. `torch.use_deterministic_algorithms(True)` (with `CUBLAS_WORKSPACE_CONFIG` set)
     makes runs repeat exactly, at some cost in speed. Distractors: a missed seed — with all three seeded and no workers, data order
     and initial weights are identical. Dropout — it draws from the seeded torch generator, so it
     repeats. Faulty hardware — differences this small are ordinary round-off.
  7. [free recall] (O2) Name the two separate switches evaluation needs and what each does.
- Review cards:
  - Contents of a resumable checkpoint? → Model, optimizer, scheduler, step, RNG states.
  - `model.eval()` vs `torch.no_grad()`? → Layer behaviour vs graph recording.
  - Why can a seeded GPU run still differ on rerun? → Nondeterministic reduction order; float addition
    is not associative.
  - What would happen if you resumed without the scheduler state? → The learning rate would restart
    from the beginning of its schedule, for example back into warmup.
- Build: `train.py` template: config dataclass, loop with evaluation every N steps, JSONL logging,
  atomic checkpoint and resume. Auto-checked: the grader kills the run at step 300, resumes it, and
  requires the post-resume loss trajectory to match an uninterrupted run with the same seed to
  $10^{-5}$ on CPU. (~90 min)
- Sources:
  - PyTorch documentation: *Reproducibility*; *Saving and loading models*; `torch.utils.data`.
  - Karpathy, A. (2019). A recipe for training neural networks. Blog post, karpathy.github.io.

### `code.testing-numerics` — Testing numerical code: tolerances, gradient checks, properties
- Path: elite
- Promise: You can write tests that catch silent numerical bugs: tolerance-aware comparisons, gradient
  checks, property-based tests and metamorphic tests.
- Minutes: read 18 · practice 14
- Prerequisites: `code.training-loop`, `math.derivatives`
- Objectives:
  - O1: Choose relative and absolute tolerances for comparing results in fp32, bf16 and float64.
  - O2: Gradient-check a custom operation with `torch.autograd.gradcheck`.
  - O3: Write property-based tests (Hypothesis) for numerical invariants.
  - O4: Write metamorphic and smoke tests (shape asserts, initial loss ≈ $\ln K$, overfit one batch)
    for a model.
- Hook: A loss with the `(N,)` vs `(N, 1)` bug passes every example-based test written with `(N, 1)`
  inputs. A property test that generates random shapes finds it in under a second.
- Socratic sequence:
  1. Q: `assert softmax(z).sum() == 1.0` fails for some inputs. Is softmax wrong? → No: rounding makes
     the sum $1 \pm 10^{-7}$; compare with a tolerance. Wrong: "yes, it must sum to exactly 1" →
     Follow-up: in Python floats (float64), is `0.1 + 0.2 == 0.3`? Is `0.1 * 3 == 0.3`?
  2. Q: You compare a bf16 matmul against an fp32 reference. Is `rtol=1e-6` reasonable? → No: bf16's
     epsilon is about $8\times10^{-3}$; use around $10^{-2}$. Wrong: "yes, tighter is safer" →
     Follow-up: if bf16 can't represent the difference between 256 and 257, how close can its
     result be to fp32's?
  3. Q: You cannot compute the right answer for random inputs. What can you still assert? →
     Properties: invariants (softmax unchanged by a shift), relations between calls (doubling the
     batch by duplication leaves the mean loss unchanged). Wrong: "nothing, I need expected outputs"
     → Follow-up: without knowing $\operatorname{softmax}(z)$, do you know anything about
     $\operatorname{softmax}(z + 5)$?
- Outline:
  - Never `==` on floats. `assert_allclose(rtol, atol)` sized to the dtype: fp32 rtol ≈ $10^{-5}$,
    bf16 ≈ $10^{-2}$; `atol` for values near zero.
  - `gradcheck` in float64 against finite differences.
  - Property tests: invariants (permutation, shift, scale), round trips, bounds.
  - Metamorphic tests: transform the input in a way whose effect on the output you know.
  - Model smoke tests: output shapes, initial loss ≈ $\ln K$, a single batch overfits to near 0.
  - Seeded golden files for regressions; tiny CPU models so CI runs in seconds.
- Lab: Worked prediction. Predict first: "How many random cases will Hypothesis need to break this
  `mse` that mixes (N,) and (N, 1)?" The sandbox runs the property test and reports the shrunk
  counterexample.
- Practice (hardest first):
  1. [short design answer] (O3) List three properties to test for LayerNorm without its affine part. →
     Rubric: each output row has mean ≈ 0 and variance ≈ 1; output unchanged when a constant is added
     to an input row; output unchanged when an input row is multiplied by a positive constant;
     (bonus) input-gradients sum to ≈ 0 along the normalised axis.
  2. [find-the-bug] (O1) Which line makes this test flaky?
     ```python
     z = rng.normal(size=(64, 10)) * 30     # line 1
     p = softmax(z)                          # line 2
     assert p.sum(axis=1).tolist() == [1.0] * 64   # line 3
     ```
     → Line 3: exact equality on floats; use `np.testing.assert_allclose(p.sum(1), 1, rtol=1e-6)`.
     Distractors: line 1 — large logits are a good stress test. Line 2 — the function under test.
  3. [choice] (O1) Tolerance for a bf16 matmul against an fp32 reference: → rtol ≈ $10^{-2}$.
     Distractors: $10^{-7}$ — fp32 epsilon; too tight even for fp32 sums. 0 — exact equality. 0.5 —
     would pass broken kernels.
  4. [find-the-bug] (O2) This gradient check fails on an operation whose backward is correct. Which line?
     ```python
     x = torch.randn(8, 5, requires_grad=True)          # line 1
     f = lambda t: my_logsumexp(t, dim=1)                # line 2
     assert torch.autograd.gradcheck(f, (x,))            # line 3
     ```
     → Line 1: `x` is float32. `gradcheck` perturbs inputs by $10^{-6}$, about eight float32 ulps at
     1.0, so the finite differences are mostly round-off. Create `x` with `dtype=torch.float64`.
     Distractors: line 2 — wrapping the operation in a function is how `gradcheck` is called. Line 3
     — the default step and tolerances are designed for float64 inputs.
  5. [free recall] (O4) What is a metamorphic test? Give one for a classifier's loss.
- Review cards:
  - Tolerance for bf16 comparisons? → rtol around $10^{-2}$.
  - Which dtype for `gradcheck`? → float64.
  - A metamorphic test for mean loss? → Duplicating every example leaves it unchanged.
  - What would happen if a test compared float sums with `==`? → It would fail or pass depending on
    summation order: a flaky test.
- Build: a Hypothesis test suite for the learner's `code.floating-point` functions. Graded by mutation
  testing: the grader injects 10 bugs into reference implementations; the suite must catch at least 8
  and pass on the unmodified code. (~60 min)
- Sources:
  - MacIver, D. R., Hatfield-Dodds, Z., et al. (2019). Hypothesis: A new approach to property-based
    testing. *Journal of Open Source Software*, 4(43).
  - PyTorch documentation: `torch.autograd.gradcheck`.
  - NumPy documentation: `numpy.testing`.

### `code.profiling` — Where the time goes: timing and profiling numerical code
- Path: elective
- Promise: You can time GPU code correctly, find the operations that dominate a training step, and
  compare achieved throughput with the hardware's peak.
- Minutes: read 15 · practice 12
- Prerequisites: `code.training-loop`
- Objectives:
  - O1: Time GPU code with warm-up and synchronisation, and explain why naive timing lies.
  - O2: Use `torch.profiler` to rank operations by time.
  - O3: Identify an input-pipeline bottleneck from GPU utilisation and step-time variation.
  - O4: Compute achieved FLOP/s for a matmul and compare it with the device's peak.
- Hook: A training step "takes 2 ms" by `time.time()`, because CUDA calls return before the GPU has
  finished. Synchronise and the same step takes 40 ms.
- Socratic sequence:
  1. Q: `t0 = time.time(); y = x @ w; print(time.time() - t0)` on a GPU prints 0.0001 s for a huge
     matmul. Is the GPU that fast? → No: the call queued the kernel and returned; the GPU is still
     working. Wrong: "yes, GPUs are fast" → Follow-up: add `print(y[0, 0].item())` inside the timed
     region. Why does the time jump?
  2. Q: The first iteration is 10× slower than the rest. Should it count? → No: it includes one-off
     costs (kernel selection, memory allocation, compilation); warm up first. Wrong: "yes, it is part
     of training" → Follow-up: over a 100,000-step run, what fraction of time is the first step?
  3. Q: GPU utilisation sits at 40% and rises when you increase `num_workers`. Where was the
     bottleneck? → The input pipeline: the GPU waited for data. Wrong: "the model is too small" →
     Follow-up: changing `num_workers` doesn't touch the model. What does it change?
- Outline:
  - GPU calls are asynchronous: synchronise before reading a timer; warm up; report a median.
  - `torch.profiler` ranks operations; look at the top five before optimising anything.
  - Input-bound vs compute-bound: GPU utilisation, step-time spikes, data-loader timing.
  - Achieved FLOP/s = counted FLOPs / time; compare with peak to see the headroom (`sys.gpu`).
- Lab: Worked prediction. Predict first: the learner predicts the "2 ms vs 40 ms" gap in step 1
  before a recorded profile trace is revealed.
- Practice (hardest first):
  1. [numeric] (O4) A 4096×4096 by 4096×4096 matmul takes 10 ms. Achieved TFLOP/s? →
     $2\cdot4096^3/0.01 = 13.7$ TFLOP/s (tolerance 1%).
  2. [find-the-bug] (O1)
     ```python
     t0 = time.perf_counter()               # line 1
     for _ in range(100): y = model(x)      # line 2
     dt = (time.perf_counter() - t0) / 100  # line 3
     ```
     → Line 3 (or the line before it): no `torch.cuda.synchronize()` before stopping the timer, so `dt`
     measures kernel launches. Distractors: line 1 — `perf_counter` is the right clock. Line 2 —
     looping 100 times is good practice.
  3. [choice] (O3) GPU utilisation 40%, rises with more data-loader workers: → input-bound. Distractors:
     compute-bound — more workers would not help. Memory-bound kernels — unrelated to data loading.
     Too large a batch — would raise utilisation, not lower it.
  4. [numeric] (O2) `torch.profiler` ranks a 100 ms training step: matmuls 60 ms, data loading 20 ms,
     layer norm 10 ms, everything else 10 ms. You make layer norm 10× faster. New step time, in ms?
     → $100 - 10 + 1 = 91$ (tolerance 0.5). Making the matmuls 2× faster instead gives 70 ms: work
     on the top of the ranking first.
  5. [free recall] (O1) Two reasons a naive timer misreports GPU time.
- Review cards:
  - Why synchronise before timing GPU code? → Kernel launches are asynchronous.
  - Achieved FLOP/s for an $n\times n$ by $n\times n$ matmul taking $t$ seconds? → $2n^3/t$.
  - Sign of an input-bound loop? → Low GPU utilisation that improves with more loader workers.
  - What would happen to your measured step time if you forgot to warm up? → It would include one-off
    setup costs and overstate the steady-state time.
- Build: profile the learner's `code.training-loop` model; report the top three operations and
  achieved FLOP/s for the largest matmul. Auto-checked: reported matmul FLOP count matches the
  grader's count from the model config; timing code synchronises (checked by the grader injecting a
  slow kernel). (~30 min)
- Sources:
  - PyTorch documentation: *PyTorch Profiler*; *CUDA semantics: asynchronous execution*.

### `code.dataframes` — DataFrames: joins that do not multiply rows, features that do not see the future
- Path: elective
- Promise: You can load a table with the column types you intend, join and aggregate it without
  silently multiplying rows, build features from past rows only, and hand the result to NumPy or
  PyTorch as a float32 array with a fixed column order.
- Minutes: read 18 · practice 14
- Prerequisites: `code.pytorch`
- Objectives:
  - O1: Load a CSV with explicit dtypes and predict what pandas infers without them (leading zeros,
    integers with missing values, dates).
  - O2: Predict the row count of inner and left joins, and guard a join with `validate`.
  - O3: Compute per-entity features with `groupby` and `agg` or `transform` at the right level of
    aggregation.
  - O4: Build features for time-ordered data from past rows only, and split at a time cutoff.
  - O5: Convert a frame to a float32 NumPy array or tensor with a fixed column order.
- Hook: `users.merge(orders, on="user_id")` can turn 10,000 users into 61,000 rows without a warning:
  one row per order. Train on that frame and a customer with 40 orders counts 40 times, and a random
  split puts the same customer on both sides of it. Every operation in this lesson either prevents
  that kind of bug or checks for it.
- Socratic sequence:
  1. Q: `users` has 3 rows (ages 20, 40, 60). `orders` has 4 rows: three for user 1, one for user 2,
     none for user 3. How many rows does `users.merge(orders, on="user_id")` return, and what is the
     mean `age` in the result? → 4 rows, mean 25: the inner join drops user 3 and repeats user 1
     once per order. Wrong: "3 rows, mean 40" → Follow-up: a merge returns one row per matching pair
     of keys. How many pairs does user 1 form?
  2. Q: You want one row per user with an order count and total spend, and users without orders kept
     with zeros. Merge first or group first? → Group `orders` by `user_id` first
     (`agg(n_orders=("order_id", "size"), spend=("amount", "sum"))`), then left-merge onto `users`
     with `validate="one_to_one"`, then fill the gaps with 0. Wrong: "left-merge first, then group by
     user and count rows with `size`" → Follow-up: after the left merge, how many rows does user 3
     have, and what will `size` report for a user with no orders?
  3. Q: A CSV has a `zip` column holding "02139" and an `age` column with one blank cell. What do
     the two columns become under `pd.read_csv` with no arguments? → `zip` becomes int64 2139, losing
     its leading zero; `age` becomes float64, because a NumPy integer has no missing value. Pass
     `dtype={"zip": "string", "age": "Int64"}`. Wrong: "a string and an integer, as in the file" →
     Follow-up: a CSV stores only characters. To a parser that guesses types, what does "02139" look
     like?
  4. Q: One user's transactions: January 10, February 20, March 30, August 200. The feature is
     `df.groupby("user_id")["amount"].transform("mean")`. What value does the March row get, and
     what could a model have known on that day? → 65, which includes August's 200 and the March
     amount itself. From past rows only, the March feature is 15, the mean of 10 and 20. Wrong:
     "it is the user's own history, so it is fine" → Follow-up: on the day of the March
     transaction, which of the four had happened?
  5. Q: `torch.tensor(df.to_numpy())` fails on a frame with a float column, an int column and a
     `city` string column. Why? → `to_numpy` returns one array with one dtype, and the only dtype
     that holds both 3.5 and "NY" is `object`, which PyTorch cannot convert. Encode `city`, then take
     a fixed list of numeric columns with `df[FEATURES].to_numpy(dtype=np.float32)`. Wrong: "the
     frame has NaNs" → Follow-up: which single NumPy dtype can hold both 3.5 and "NY"?
- Outline:
  - Why pandas and not polars: most ML code, scikit-learn examples and data tooling a new hire reads
    use pandas, so it comes first. Polars has the same operations with stricter types and a faster,
    lazy engine; every idea below carries over to it one to one. The lesson targets pandas 3, where
    copy-on-write is the default.
  - A DataFrame is a set of named, typed columns sharing one row index; each column is an array
    (`code.numpy`).
  - Load with intent: `read_csv(dtype=..., parse_dates=[...])`, then check `df.dtypes` and
    `df.isna().sum()` before anything else. Parquet stores types; CSV does not.
  - Types: nullable `Int64` for integers with gaps, `string` for identifiers and codes, `category`
    for low-cardinality labels, `datetime64` for timestamps. An ID is a string even when it looks
    like a number.
  - Selecting and assigning: `df.loc[mask, cols]`. Under copy-on-write, chained assignment such as
    `df[df.x > 0]["y"] = 1` never changes `df`; write `df.loc[df.x > 0, "y"] = 1`.
  - Joins return one row per matching key pair. `how="left"` keeps unmatched left rows with missing
    values; `validate="one_to_one"` or `"many_to_one"` raises when keys repeat. Compare `len` before
    and after every join.
  - Group-by: `agg` gives one row per group (use named aggregations); `transform` gives one value per
    original row, aligned to it. Aggregate the many side of a relation before joining it.
  - Time-ordered data: sort by time; build features from strictly earlier rows (`shift(1)` before
    `rolling` or `expanding`, or `merge_asof` with `allow_exact_matches=False` for point-in-time
    joins); split at a cutoff timestamp; fit fill values and encodings on the training slice only
    (`ml.validation` treats leakage in full).
  - Hand-off: a fixed `FEATURES` list, `df[FEATURES].to_numpy(dtype=np.float32)`, category codes
    fixed from the training data, then `torch.from_numpy`, which shares memory with the array.
  - Stop here: MultiIndex, reshaping with pivot and melt beyond the basics, plotting and styling are
    looked up when needed.
- Lab: Worked prediction. Predict first: the learner writes the row counts of three joins on the
  step 1 tables (inner, left, and a merge where `users` also repeats user 1) before the page's Python
  sandbox runs them and prints each `len`.
- Practice (hardest first):
  1. [find-the-bug] (O4) This fraud model scores far better offline than in production. Which line?
     ```python
     df = df.sort_values("ts")                                                   # line 1
     df["user_mean"] = df.groupby("user_id")["amount"].transform("mean")         # line 2
     train, test = df[df.ts < "2026-07-01"], df[df.ts >= "2026-07-01"]           # line 3
     ```
     → Line 2: the mean runs over every row of the user, including later ones and the row itself.
     Use `transform(lambda s: s.shift(1).expanding().mean())`. Distractors: line 1 — sorting by time
     is what makes `shift(1)` mean "the previous transaction". Line 3 — a time cutoff is the right
     split for time-ordered data.
  2. [predict-output] (O2) With the tables from step 1:
     `print(len(users.merge(orders, on="user_id")), len(users.merge(orders, on="user_id", how="left")))`
     → `4 5`.
  3. [numeric] (O2, O3) Same tables; user 1's orders are 10, 20 and 30, user 2's is 100. Mean total spend per
     user, over all three users? → 53.33 (tolerance 0.01). Anticipated wrong answers: 40 is the mean
     order, the wrong level of aggregation; 80 drops user 3, as an inner join would.
  4. [predict-output] (O1) `df = pd.read_csv(io.StringIO("zip,age\n02139,31\n10001,\n"));
     print(df["zip"].tolist(), df["age"].dtype)` → `[2139, 10001] float64`.
  5. [choice] (O5) `torch.tensor(df.to_numpy())` raises `TypeError` about `numpy.object_`. Fix? → Select a
     fixed list of numeric feature columns, encode the string column first, and call
     `.to_numpy(dtype=np.float32)`. Distractors: drop the NaNs — NaN is a valid float and not the
     cause. Copy the array first — a copy keeps the `object` dtype. Reset the index — the index is
     not part of `to_numpy`.
  6. [free recall] (O2, O3) Why aggregate the many side of a one-to-many relation before joining it?
- Review cards:
  - What does `validate="one_to_one"` do in `merge`? → Raises `MergeError` if a key repeats on either
    side, so a join cannot multiply rows silently.
  - Why does an integer column with one blank come back as float64? → NumPy integers have no
    missing value, so pandas upcasts; the nullable `Int64` dtype avoids it.
  - `groupby().agg` versus `groupby().transform`? → One row per group versus one value per original
    row, aligned to it.
  - What would happen if a per-user mean were computed over the whole table before a time split? →
    Training rows would carry information from the test period and from their own label; offline
    scores would beat production.
  - Why fix the feature column list before `to_numpy`? → Column order decides which weight multiplies
    which feature; a reordered frame feeds the model the wrong inputs without an error.
- Build: `features.py` with `user_features(users, orders, cutoffs)`, one row per (user, cutoff) with
  the order count and spend over the 30 days strictly before the cutoff (zeros when there are none),
  and `to_arrays(frame, feature_cols)` returning a float32 array in that column order. Auto-checked:
  matches the grader's reference on hidden data; a Hypothesis property adds orders at or after each
  cutoff and requires every feature to stay unchanged; the output has exactly one row per (user,
  cutoff) and the requested dtype and column order. (~45 min)
- Sources:
  - McKinney, W. (2022). *Python for Data Analysis*, 3rd ed. O'Reilly. Ch. 5, 7, 8, 10.
  - pandas documentation: *Merge, join, concatenate and compare*; *Group by: split-apply-combine*;
    *Copy-on-Write*; *Nullable integer data type*.
  - Polars documentation: *User guide* (for the polars equivalents).
  - Kapoor, S., & Narayanan, A. (2023). Leakage and the reproducibility crisis in machine-learning-
    based science. *Patterns*, 4(9), 100804.
- Volatile: `verified: 2026-12`, `volatile: true` (C14). The pandas 3 and Polars APIs shown here change between releases; join cardinality and point-in-time features do not.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `code` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `code` lessons, so there is one exam. Prerequisite tracks: `math`.
  - Spine: 8 lessons; 7 items from prerequisite tracks, 17 from `code`.
  - Elite path: 9 lessons; 6 items from prerequisite tracks, 18 from `code`.
  - Elite path with both electives started: 11 lessons; 2 items from prerequisite tracks, 22 from `code`.
- Objectives covered: every spine objective of `code`; `math.matrix-calculus`, `math.mle`,
  `math.entropy`.
- Not in this exam: the hidden-test coding task (a stable, vectorised `softmax_cross_entropy`). The Phase 1 capstone, `tinynum`, assesses that skill with its tests.
- Sample items:
  1. [find-the-bug]
     ```python
     def evaluate(model, loader):
         model.eval(); total = 0.0
         for x, y in loader:
             total += F.cross_entropy(model(x), y, reduction="sum")   # line 3
         return total / len(loader.dataset)                           # line 4
     ```
     → Line 3: no `torch.no_grad()` and no `.item()`; `total` becomes a tensor holding the graph of
     every batch and memory grows until the run dies. Distractor: line 4 — summing then dividing by
     the dataset size is the correct average.
  2. [predict-output] `a = np.ones((4, 1)); b = np.arange(3); print((a * b).shape, (a * b)[2])` →
     `(4, 3) [0. 1. 2.]`.
  3. [numeric] Bytes of Adam state (two fp32 tensors) for `nn.Linear(4096, 4096)` including bias. →
     $2\cdot4\cdot(4096^2 + 4096) = 134{,}250{,}496$ bytes ≈ 134 MB.

## Capstone (Phase 1)
**Brief:** build `tinynum`, a small NumPy package of the numerical kernels the rest of the school
relies on, with derivations and tests that prove each one is right. Requires all spine lessons of
`math` and `code`.

**Deliverables**
1. `tinynum` package: stable `logsumexp`, `softmax`, `log_softmax`, `cross_entropy` (loss and
   gradient), `kl_discrete`, `kl_gauss`, `entropy`, `pairwise_sq_dists`, `low_rank` (SVD),
   `power_iteration`, `bootstrap_ci`. No Python loops over array elements.
2. Hand-derived gradients for a linear layer and for softmax-cross-entropy, checked by the package's
   own `grad_check`.
3. A derivations note (at most 3 pages, Markdown with math): cross-entropy from maximum likelihood;
   KL as extra bits with the 1.75/2.0-bit example worked; the initialisation variance $1/n$ from the
   variance of a sum. Every derivation ends in a number the reader can check.
4. A Hypothesis test suite with at least one property per function.
5. A benchmark table: each vectorised function against a loop reference, with speed-ups.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Correctness | Fails hidden tests | Passes typical inputs only | Passes all hidden tests | Also handles edge cases the tests do not name (empty batch, $K = 1$) with clear errors |
| Numerical stability | `nan`/`inf` on large logits | Stable softmax only | All functions stable for logits to $\pm10^4$ and probabilities to $10^{-30}$ | Documents the precision limits of each function and tests them |
| Vectorisation | Element loops | Some loops remain | No loops; ≥ 20× speed-ups | Memory-aware (no $N\times M\times d$ intermediates) and measured |
| Derivations | Missing | Steps skipped or wrong | Correct and checkable | Correct, minimal, and each tied to a test that would fail if it were wrong |
| Tests | None | Examples only | Properties for every function | Mutation score ≥ 80% under the grader's mutation run |
| Clarity | Unreadable | Readable, undocumented | Docstrings with shapes and dtypes | A newcomer can use every function from its docstring alone |

Estimated time: about 10 hours. Not counted in the track's core hours.
