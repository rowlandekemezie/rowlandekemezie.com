# Evaluating LLM systems (`evals`)
Phase: 5 · Lessons: 10 · Core hours: 23.8 · Spine hours: 21.0

Hours count reading, practice and build time for each lesson.

| Path | Lessons | Reading + practice | Build | Total |
| --- | --- | --- | --- | --- |
| Spine | 8 | 6.0 h | 15 h | 21.0 h |
| All lessons | 10 | 7.3 h | 16.5 h | 23.8 h |

- Elite adds `evals.benchmarks` and `evals.online`. There are no electives.
- The boss exam (24 items, about 40 min) is listed separately. The Phase 5 capstone (about 25 h) is at the end of
  this file.
- `eng` and `evals` interleave. `evals.why` comes before `eng.prompting`, and `evals.statistics`
  comes before `eng.production`. `phases-4-5-summary.md` gives the combined order.

## Why this track exists
Every claim about an LLM system is a measurement: this prompt is better, this model is as good and
cheaper, this fix worked. Most such claims rest on ten examples someone picked by hand or on a
leaderboard built from someone else's data. This track teaches the work that replaces them: read
traces until the failures have names, build an eval set from those failures, grade with code where
possible and with a judge whose error rates you have measured, and say whether a 2-point gain
would survive a rerun. Engineers who can do this decide what ships. The builds add up to
`evalkit`, a small eval runner the learner writes and then uses in the Phase 5 capstone.

## What it leaves out, and why
- **Tours of eval platforms and SaaS dashboards.** A runner is a few hundred lines; the learner
  writes one. After that, any tool can be judged by what it saves over `evalkit`.
- **A catalogue of benchmarks.** Names change every quarter. `evals.benchmarks` teaches how to read
  any benchmark claim: protocol, intervals, contamination, saturation.
- **The reference-metric zoo** (BERTScore, METEOR and the like). `evals.metrics` explains once why
  overlap and similarity metrics fail on open-ended output, and stops there.
- **Bandits and Bayesian A/B testing.** Fixed-horizon tests with honest power analysis cover most
  product decisions; `research.experiments` goes further.
- **Running a rater workforce** (crowdsourcing platforms, pay, rater management). We teach
  guidelines and agreement; staffing raters is operations.
- **Dangerous-capability and red-team evals.** They live in `safety`, which builds on the tools
  taught here.

## Entry and exit
- Requires: `ml.evaluation`, `ml.validation`, `math.uncertainty`, `math.bayes`, `tf.sampling`,
  `llm.pretraining`, `eng.retrieval`, `eng.rag`, `eng.agents`, and `eng.production` (for the elite
  `evals.online` only)
- Exit competences:
  - Build an eval suite from production failures with a measured baseline, and gate changes on it.
    (§1 AI engineering: "Ship an LLM feature with an eval suite and a measured baseline", together
    with `eng`)
  - Validate an LLM judge against human labels by TPR and TNR, and correct a measured pass rate for
    judge error. (§1 AI engineering: same row)
  - Say whether a difference between two systems is real, using paired intervals, power and
    corrections for multiple comparisons. (§1 Machine learning: "Pick a metric for a problem and
    defend it"; §1 Frontier: "say what would falsify it")
  - Measure retrieval separately from generation, and grade agents by end state and pass^k. (§1 AI
    engineering: "Build RAG and measure retrieval quality separately from generation"; "Build a
    tool-using agent")
  - Read a benchmark or leaderboard claim and say what it can't show. (§1 Career: "Pass ML and AI
    engineering interviews")

## Lessons

### `evals.why` — Evals: the fix you checked by eye broke cases you never looked at
- Path: spine
- Promise: Run a product eval on a fixed set with saved outputs, report the score with its
  uncertainty and its versions, and say why a leaderboard can't make this decision for you.
- Minutes: read 18 · practice 15
- Prerequisites: `ml.evaluation`, `math.uncertainty`, `tf.sampling`
- Objectives:
  - O1: Name the parts of an eval (dataset, runner, grader, metric, report) and what each one
    versions.
  - O2: Compute the interval on an eval score and predict how far it moves on fresh items.
  - O3: Distinguish capability evals from product evals, and say which a shipping decision needs.
  - O4: Write a grader that can't be passed by output that dumps everything.
- Hook: You change one line of a prompt and check the 10 examples from the bug report. All 10 are
  fixed. On 300 saved cases, 12 flip to correct and 30 flip to wrong: the change costs 6 points.
- Socratic sequence:
  1. Q: All 10 examples from the bug report improve. On 300 saved cases, 12 flip to correct and 30
     flip to wrong. Net change in accuracy? → $(12-30)/300=-0.06$. Wrong: "10 out of 10, it's
     better" → Follow-up: how were those 10 chosen, and what do they say about the other 290?
  2. Q: (`math.uncertainty`) Two prompts score 71.5% and 74.0% on 200 items. What's the standard
     error of each score? → About $\sqrt{0.73\times0.27/200}=0.031$. The 2.5-point gap is smaller
     than one score's standard error, so these two numbers alone don't show B is better. The
     interval on the difference decides it, and `evals.statistics` computes that from paired items.
     Wrong: "B is 2.5 points better" → Follow-up: on 200 fresh items from the same pool, how far
     could A's score move?
  3. Q: A model scores 88% on a public grade-school maths benchmark. Your product extracts fields
     from insurance claims. What does the 88% tell you about your task? → Little. It measures
     another task on other data; you need a product eval built from your inputs. Wrong: "It's a
     strong model, so it'll do well" → Follow-up: how many insurance claims are in that benchmark?
  4. Q: The grader for "extract the policy number" is `expected in output`. The model starts
     printing every number in the document. Score? → 100%, and the grader is useless. Parse the
     field and compare it exactly. Wrong: "The grader is fine, the answer is in there" → Follow-up:
     what output could this grader ever mark wrong, once it contains every number?
  5. Q: Last month's score was 81%; today's is 77%. Since then the prompt, the model snapshot and
     the dataset (20 items added) all changed. What caused the drop? → You can't tell. Rerun last
     month's configuration on today's data, and change one thing at a time. Wrong: "The prompt
     change" → Follow-up: what does last month's prompt score on today's dataset?
- Outline:
  - An eval has five parts: a dataset, a runner that calls the system, a grader per item, a metric
    over items, and a report. Version each, and save every output.
  - Evals are the test suite for a system whose output you can't predict line by line. They
    replace "looks good" on hand-picked examples.
  - Capability evals (public benchmarks) estimate general ability. Product evals estimate your
    feature on your inputs. Shipping decisions need product evals; benchmarks help shortlist.
  - A score is an estimate from a sample of items: report n and an interval. Sampling makes reruns
    differ, so fix seeds where the API allows, run graders at temperature 0, or average several
    samples per item.
  - Graders, cheapest first: code assertions (exact match, schema, unit tests), reference
    comparisons, LLM judges validated against humans (`evals.llm-judge`), human review.
  - A grader is a target, and systems drift toward its gaps (Goodhart's law). Read outputs as well
    as scores (`evals.error-analysis`).
  - Eval-driven development: turn every bug report into failing eval items before fixing it.
  - Keep a frozen baseline configuration, and change one thing at a time.
- Lab: `eval-significance` (`rerun`). Predict first: A scores 70.0% and B 72.0% on 500 shared
  questions, disagreeing on 50. Rerun both on 500 fresh questions from the same pool. How often does
  B come out ahead: about 99%, 90%, 75% or 50%? → About 90%: 2,000 simulated reruns fall into a
  histogram, and B is ahead in 91% of them.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [short design] (O1, O3) The team wants to choose a model for extracting clauses from contracts
     by leaderboard rank. Describe the eval you'd run instead. Rubric:
     - items drawn from real contracts, including rare clause types;
     - labels from a written guideline, by someone qualified;
     - code graders for the extracted fields;
     - a metric per clause type;
     - intervals;
     - the current system as baseline;
     - saved outputs and versions.
  2. [derivation-to-number] (O2) Accuracy is 0.80 on 400 items. Standard error and 95% interval? →
     $\sqrt{0.16/400}=0.02$; $[0.761,0.839]$.
  3. [find-the-bug] (O4) A yes/no classifier is graded by `return expected.lower() in
     output.lower()`. Name two outputs it grades wrongly. → "yes and no" passes whatever the label;
     "not yes" passes for "yes". Constrain the output to a label and compare exactly.
  4. [numeric] (O2) 12 of 300 cases flip to correct and 30 flip to wrong. Change in accuracy? →
     −0.06.
  5. [choice] (O3) What should decide whether your support bot switches models? → A product eval
     on sampled real tickets, run on both models. Distractors: "The newer model's leaderboard rank"
     — other tasks, other data; "Ten conversations tried by hand" — hand-picked and too few; "The
     provider's release notes" — written about their tasks, not yours.
  6. [free recall] (O1) Name the five parts of an eval. → Dataset, runner, grader, metric, report,
     each versioned, with outputs saved.
- Review cards:
  - The five parts of an eval → dataset, runner, grader, metric, report; version each
  - What would happen if you judged a prompt change on the cases from the bug report → you'd see
    the fixes and miss the breaks
  - Capability eval or product eval → general ability on public data; your feature on your inputs
  - Why a substring grader is dangerous → output that lists everything passes it
  - Standard error of an accuracy p on n items → $\sqrt{p(1-p)/n}$
- Build: `evalkit/`, a minimal eval runner. It loads a JSONL dataset with item ids, calls the
  system through the model adapter (the mock model offline), applies code graders, writes
  per-item results with a version manifest, and prints the score with a Wilson interval. Checked
  by `pytest tests/test_evalkit.py`:
  - the same seed and mock give byte-identical results files;
  - the score equals the mean of the per-item grades (property test);
  - the interval contains the score and lies in [0, 1] (property test);
  - changing any version field changes the run id.

  (~60 min)
- Sources: Hendrycks et al. 2020, "Measuring Massive Multitask Language Understanding", arXiv
  2009.03300. Liang et al. 2022, "Holistic Evaluation of Language Models", arXiv 2211.09110. Miller
  2024, "Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations", arXiv
  2411.00640.

### `evals.error-analysis` — Error analysis: read 100 traces before you write a metric
- Path: spine
- Promise: Turn raw traces into a ranked list of named failure modes with rates and intervals, and
  decide for each whether to fix it, check it in code or build a judge.
- Minutes: read 20 · practice 25
- Prerequisites: `evals.why`, `eng.rag`
- Objectives:
  - O1: Open-code traces: write one plain note on the first failure in each.
  - O2: Group notes into failure categories, and compute each category's rate with a Wilson
    interval.
  - O3: Measure agreement between two annotators with Cohen's κ, and revise the guideline when it's
    low.
  - O4: Decide per failure mode: fix it, check it in code, or build an LLM judge.
  - O5: Sample traces so that rates come from random samples and targeted samples only find modes.
- Hook: A team spent a month building a "helpfulness" judge. Then someone read 100 failing traces in
  an afternoon: 31 shared one cause, dates parsed in the wrong time zone. A parser fix and a code
  check cover all 31; the judge never looked at dates.
- Socratic sequence:
  1. Q: You have 2,000 traces and no metrics. First step: write a "helpfulness" judge, or read
     traces? → Read a random sample, about 100, and note what went wrong in each. Wrong: "Write the
     judge, it scales" → Follow-up: which of your failures does "helpfulness" name? How would you
     know the judge checks the ones you have?
  2. Q: In one trace, retrieval missed the policy, the model then invented a refund rule, and the
     formatting broke. Which do you record? → The first failure upstream. Later ones often follow
     from it. Wrong: "All three, equally" → Follow-up: if retrieval had found the policy, would the
     invented rule have happened?
  3. Q: 12 of 100 random traces show the wrong time zone. Rate and 95% interval, by the normal
     approximation? → $0.12\pm1.96\sqrt{0.12\times0.88/100}=0.12\pm0.064$. Wrong: "12%, exactly" →
     Follow-up: on a different 100 traces, would you bet on exactly 12 again?
  4. Q: Two annotators label 100 traces pass or fail and agree on 80. Each marks 30% as fail. How
     often would they agree by chance at those rates, and what's κ? → $0.3^2+0.7^2=0.58$;
     $\kappa=(0.80-0.58)/(1-0.58)=0.524$. Moderate: tighten the guideline. Wrong: "80% agreement is
     good" → Follow-up: two annotators who each mark "pass" 95% of the time at random agree how
     often? (90.5%.)
  5. Q: Failure modes: wrong time zone (12%), invented refund rules (9%), replies too long (4%).
     Fix, code check, or LLM judge for each? → Time zone: fix the parser, add an assertion. Refund
     rules: a judge given the policy text, validated against labels. Length: a code check. Wrong:
     "An LLM judge for all three" → Follow-up: what does a judge add for checking a time zone that
     a parser can't do exactly, and what does it cost per item?
- Outline:
  - Error analysis comes before metrics. Generic metrics ("helpfulness", "coherence") miss the
    failures specific to your product.
  - Sampling:
    - a random sample estimates rates;
    - targeted samples (thumbs-down, long conversations, rare segments) find modes, but never
      estimate rates.
  - Open coding: one plain-language note per trace, on the first failure upstream.
  - Axial coding: cluster the notes into categories, and refine until new traces stop adding
    categories. That often happens within about 100 traces.
  - Small counts need the Wilson interval; the normal approximation can go below zero.
  - One domain expert labels faster and more consistently than a committee. With several
    annotators, measure κ on a shared subset, and add borderline examples to the guideline.
  - Each mode becomes eval items: the traces themselves (redacted) plus variations.
  - Per mode, pick the cheapest check that works: a direct fix, a code assertion, or a judge for
    calls that need judgement (`evals.llm-judge`).
  - Redo it after every significant change; failure modes shift.
  - A viewer that shows a whole trace on one screen and labels with one key beats a spreadsheet.
- Lab: Worked prediction: "12 of 100 random traces show the wrong time zone. Before computing: is
  the 95% interval for the true rate about ±1, ±3 or ±6 points?" → About ±6: the Wilson interval is
  [7.0%, 19.8%].
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O3) Both annotators fail 20 traces and pass 60; A alone fails 10; B
     alone fails 10. Observed agreement, chance agreement, κ? → 0.80; 0.58; 0.524 (±0.005).
  2. [numeric] (O2) Wilson 95% interval for 12 of 100? → [0.070, 0.198] (±0.005).
  3. [find-the-bug] (O5) "We took 200 thumbs-down traces and found 46 hallucinations, so our
     hallucination rate is 23%." What's wrong? → The sample was chosen for failure, so the rate is
     inflated. Estimate rates from a random sample; use thumbs-down traces to find modes.
  4. [short design] (O1, O2, O4) Group these notes into categories and choose an action for each:
     "said refunds take 3 days (policy: 5–7)"; "quoted the refund window from last year's policy";
     "booked 9am UTC, not 9am local"; "600 words for a yes/no question"; "cited a document the user
     can't access"; "meeting off by an hour after the clocks changed". Rubric:
     - four categories (stale or wrong policy, time zones, length, permission leak), ±1;
     - an action for each: index freshness plus a judge with the policy text; a parser fix plus an
       assertion; a length check; an access filter at retrieval plus a check that cited ids are
       allowed;
     - the permission leak ranked most severe.
  5. [free recall] (O1) Why note only the first failure in a trace? → Later failures often follow
     from it, and counting them inflates the downstream categories.
- Review cards:
  - Order of work → read traces, note, group, count; then write metrics
  - Why note the first failure upstream → later errors often follow from it
  - What would happen if you estimated a failure rate from thumbs-down traces → an inflated rate
  - Cohen's κ → (observed − chance agreement) / (1 − chance agreement)
  - When a failure mode needs an LLM judge → only when checking it takes judgement code can't make
- Build: `annotate.py`, a terminal trace reviewer added to `evalkit`. It shows one trace at a time,
  records a free-text note and later a category, computes category rates with Wilson intervals and
  κ between two annotation files, and exports labelled traces as eval items. Checked by
  `pytest tests/test_annotate.py`:
  - κ is 1 for identical labels and matches fixture values;
  - when chance agreement is 1, κ is reported as undefined instead of dividing by zero;
  - the Wilson interval contains k/n and lies in [0, 1] (property test);
  - exported items keep their trace ids.

  (~120 min)
- Sources: Cohen 1960, "A Coefficient of Agreement for Nominal Scales", Educational and
  Psychological Measurement. Wilson 1927, "Probable Inference, the Law of Succession, and
  Statistical Inference", Journal of the American Statistical Association.

### `evals.metrics` — Metrics: pick the one that fails when your product fails
- Path: spine
- Promise: Compute the metrics LLM outputs need (normalised exact match, pass@k and pass^k, macro
  and micro F1, calibration error, per-claim accuracy) and say what each one hides.
- Minutes: read 22 · practice 25
- Prerequisites: `evals.why`, `ml.evaluation`, `eng.retrieval`
- Objectives:
  - O1: Compute exact match after normalisation, and say what a normaliser can break.
  - O2: Compute pass@k with the unbiased estimator, and pass^k for reliability.
  - O3: Compute macro- and micro-averaged F1, and say which one shows a small class.
  - O4: Compute expected calibration error from binned confidences.
  - O5: Explain why n-gram overlap and embedding similarity fail on open-ended output.
- Hook: A ticket router scores 0.84 micro-F1. Its macro-F1 is 0.60, because security incidents, 6%
  of tickets, get an F1 of 0.08: it catches 3 of 60.
- Socratic sequence:
  1. Q: The reference is "Paris". Outputs: "Paris.", "paris", "The capital is Paris", "Paris,
     France". How many does strict exact match accept? After lowercasing and removing punctuation
     and articles? → 0; then 2. Wrong: "All four are right, so 4" → Follow-up: what rule accepts
     "Paris, France" and rejects "Paris, Texas"?
  2. Q: 10 samples per problem, 3 pass the tests. Estimate pass@1 and pass@3. → 0.3;
     $1-\binom{7}{3}/\binom{10}{3}=1-35/120=0.708$. Wrong: "pass@3 = 3 × 0.3 = 0.9" → Follow-up:
     by that rule, what is pass@10?
  3. Q: The router has micro-F1 0.84 and macro-F1 0.60. Which number tells you about security
     incidents? → Macro, and then the per-class table. Micro-F1 equals accuracy here, and the large
     classes dominate it. Wrong: "Micro, it uses all the data" → Follow-up: if the router never
     predicted "security", how much would micro-F1 fall? (By about 3 correct answers in 1,000.)
  4. Q: An answer contains 12 independent facts, each right with probability 0.95. Probability the
     whole answer is right? → $0.95^{12}=0.54$. Measure per-claim accuracy as well as whole-answer
     correctness. Wrong: "95%" → Follow-up: what is the probability that two facts are both right?
  5. Q: A judge says "90% confident" on 500 items and is right on 68% of them. What's wrong, and
     which metric shows it? → Overconfidence; calibration error. Wrong: "Accuracy shows it" →
     Follow-up: two judges are both 70% accurate. One says 70% every time; the other says 99%.
     Which would you use to decide when to send an item to a human?
  6. Q: Summary A copies three sentences of the article; summary B paraphrases it accurately. ROUGE
     prefers A. Why? → ROUGE counts word overlap with a reference, so paraphrase scores low.
     Wrong: "ROUGE measures summary quality" → Follow-up: a summary that reuses the article's words
     but reverses its conclusion: what does ROUGE give it?
- Outline:
  - Choose metrics per failure mode found in error analysis, not from a list.
  - Exact match needs normalisation: case, punctuation, articles, whitespace. Normalisers are part
    of the eval's version. Constraining the output format (`eng.structured-output`) beats clever
    normalising. Parse numbers and compare them with a tolerance.
  - pass@k (Chen et al. 2021): with $n$ samples and $c$ correct, $1-\binom{n-c}{k}/\binom{n}{k}$ is
    unbiased; the plug-in $1-(1-\hat p)^k$ is not. pass^k, the chance that all $k$ runs succeed,
    measures reliability (Yao et al. 2024).
  - For label outputs, report per-class precision, recall and F1, the confusion matrix, and macro
    and micro averages. In single-label multiclass, micro-F1 equals accuracy.
  - Long answers: per-claim accuracy (supported claims / claims). Errors compound: $0.95^{12}=
    0.54$.
  - Calibration matters when confidence routes decisions (abstain, escalate):
    $\text{ECE}=\sum_b\frac{n_b}{N}\lvert\text{acc}_b-\text{conf}_b\rvert$. ECE depends on the
    binning, so show the reliability diagram too (Guo et al. 2017).
  - BLEU and ROUGE count n-gram overlap, and embedding similarity scores topic and fluency. Both
    correlate poorly with quality when many answers are acceptable.
  - Retrieval: recall@k, MRR and nDCG (`eng.retrieval`).
  - Report every metric with n, an interval and a per-segment breakdown. Cost and latency are
    metrics too.
- Lab: `base-rate`, challenge `fraud`, framed as a guardrail classifier: harmful requests are 0.5% of
  traffic and the classifier's AUC is 0.96. Predict first: can any threshold give precision of at
  least 0.5 with recall of at least 0.6? → No. The best precision at that recall is 0.196; the
  learner drags the threshold to find it.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O3) A router over 1,000 tickets: billing (600 true, 560 correct, 40
     sent to technical), technical (340 true, 281 correct, 50 sent to billing, 9 to security),
     security (60 true, 3 correct, 57 sent to technical). Per-class F1, macro-F1, micro-F1? →
     Billing $1120/1210=0.926$; technical $562/718=0.783$; security $6/72=0.083$; macro 0.597;
     micro 0.844 (±0.005).
  2. [derivation-to-number] (O2) 10 samples, 3 correct. pass@1, pass@3, and the plug-in estimate of
     pass@3? → 0.3; 0.708; $1-0.7^3=0.657$.
  3. [numeric] (O4) Bins: confidence 0.9 with 500 items at accuracy 0.68; 0.7 with 300 at 0.62; 0.5
     with 200 at 0.47. ECE? → $0.5\times0.22+0.3\times0.08+0.2\times0.03=0.14$.
  4. [find-the-bug] (O1) `normalize = lambda s: re.sub(r"[^a-z]", "", s.lower())` is used for
     numeric answers, and the score is 100%. Why? → The regex deletes digits, so every numeric
     answer becomes the empty string and matches every other. Keep digits, and parse numbers with a
     tolerance.
  5. [choice] (O5) Support replies can be phrased many acceptable ways. Which metric? → A checklist
     of task-specific checks (policy facts right, required steps present), graded in code where
     possible and by a validated judge elsewhere. Distractors: "BLEU against one reference" —
     penalises valid phrasings; "Embedding similarity to the reference" — high for fluent wrong
     answers; "Reply length" — says nothing about correctness.
  6. [free recall] (O2) pass@k or pass^k: what does each measure? → At least one of k succeeds;
     all k succeed. pass^k is reliability.
- Review cards:
  - Unbiased pass@k → $1-\binom{n-c}{k}/\binom{n}{k}$
  - What would happen if you reported only micro-F1 on imbalanced labels → small classes vanish
    from the number
  - ECE → $\sum_b\frac{n_b}{N}\lvert\text{acc}_b-\text{conf}_b\rvert$ over confidence bins
  - Why ROUGE fails on open-ended output → it rewards copying and penalises paraphrase
  - What would happen if a normaliser stripped digits → every numeric answer would match every other
- Build: `metrics.py` in `evalkit`: exact match with versioned normalisers, numeric tolerance,
  unbiased pass@k and pass^k, per-class precision, recall and F1 with macro and micro averages, and
  ECE with configurable bins. Checked by `pytest tests/test_metrics.py`:
  - pass@k is 1 when $c=n$, 0 when $c=0$, and non-decreasing in k (property test);
  - averaged over simulated draws, pass@k matches $1-(1-p)^k$ within tolerance (property test);
  - micro-F1 equals accuracy for single-label multiclass (property test);
  - ECE is 0 on perfectly calibrated synthetic data and always in [0, 1];
  - every normaliser is idempotent (property test).

  (~90 min)
- Sources: Chen et al. 2021, "Evaluating Large Language Models Trained on Code", arXiv 2107.03374.
  Guo et al. 2017, "On Calibration of Modern Neural Networks", arXiv 1706.04599. Lin 2004, "ROUGE: A
  Package for Automatic Evaluation of Summaries", ACL Workshop on Text Summarization Branches Out.
  Papineni et al. 2002, "BLEU: a Method for Automatic Evaluation of Machine Translation", ACL. Yao et
  al. 2024, "τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains", arXiv
  2406.12045.

### `evals.datasets` — An eval set is a sample: size it, stratify it, keep it out of the prompt
- Path: spine
- Promise: Build an eval set from production failures and real traffic, sized for the decision it
  supports, stratified by segment, labelled to a guideline, and free of leakage.
- Minutes: read 20 · practice 20
- Prerequisites: `evals.error-analysis`, `evals.metrics`, `math.uncertainty`
- Objectives:
  - O1: Compute the number of items needed for a target interval width.
  - O2: Stratify an eval set by segment, and weight segment scores by traffic to estimate
    production accuracy.
  - O3: Build items from production failures, random traffic, edge cases and adversarial inputs,
    using synthetic items only to fill gaps, checked by hand.
  - O4: Write a labelling guideline with borderline examples, and keep a held-out test split.
  - O5: Prevent leakage: de-duplicate near-duplicates across few-shot pools, training data and the
    eval set, and version the dataset.
- Hook: Pinning an accuracy near 80% to ±2 points takes 1,537 items. Most teams have 50, and report
  3-point differences between prompts.
- Socratic sequence:
  1. Q: Accuracy is near 0.80. How many items for a 95% interval of ±5 points? Of ±2 points? → 246;
     1,537. Wrong: "100 is plenty" → Follow-up: at n = 100, what's the half-width? (±7.8 points.)
  2. Q: The eval has 100 items each from English, Spanish and other-language traffic, scoring 0.95,
     0.85 and 0.80. Traffic is 70%, 20% and 10%. What's the production estimate? →
     $0.7\times0.95+0.2\times0.85+0.1\times0.80=0.915$. Wrong: "0.867, the mean over 300 items" →
     Follow-up: if Spanish traffic doubled tomorrow, which of the two numbers would move?
  3. Q: Items written by a model from your docs, or queries sampled from production: which set
     contains the failures users hit? → Production, starting with the failures from error analysis.
     Synthetic items fill gaps such as rare segments and attacks. Wrong: "Synthetic, you can make
     thousands" → Follow-up: will a model writing questions about your docs produce the misspelled,
     multi-part and off-topic questions your users send?
  4. Q: You tuned a prompt for two weeks against the same 200 items, and the score rose from 72% to
     86%. On a fresh sample it scores 78%. What happened? → The prompt was selected to fit those 200
     items. Keep a held-out test set and use it rarely. Wrong: "The fresh sample is harder" →
     Follow-up: (`ml.validation`) what do you call choosing hyperparameters on the test set?
  5. Q: Five few-shot examples were taken from the eval set "because they were good examples". What
     does that do to the score? → It inflates it: on those items, the model has seen the answers.
     Wrong: "Nothing, it's only five items" → Follow-up: what will the model output for those five
     items?
- Outline:
  - Size for the decision: $n=z^2p(1-p)/h^2$ for half-width $h$. Comparisons need fewer items when
    paired (`evals.statistics`).
  - Sources, in order:
    - production failures from error analysis;
    - random production samples;
    - edge cases and attacks: unanswerable questions, injections, malformed input;
    - synthetic items generated along explicit dimensions (persona × intent × difficulty) for gaps,
      every one reviewed by a person.
  - Stratify: sample enough per segment for the precision you need there, report per segment, and
    weight by traffic for the overall number.
  - Labels follow a written guideline with borderline examples. Double-label a subset and report κ
    (`evals.error-analysis`). Labels are versioned with the items.
  - Splits: a dev set to iterate on freely, and a held-out test set consulted for decisions. Every
    look at the test set leaks a little; refresh it on a schedule.
  - Leakage: few-shot pools and fine-tuning data must exclude eval items and their near-duplicates.
    Exact-match de-duplication misses paraphrases; use n-gram or embedding similarity.
  - Production drifts. Add new failures weekly, and keep old items as regression tests.
  - Treat datasets as code: JSONL with ids, provenance (source trace, labeller), a version, and a
    datasheet (Gebru et al. 2018).
- Lab: Worked prediction: "To pin an accuracy near 80% to ±2 points, do you need about 150, 400 or
  1,500 items?" → 1,537.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1) Items needed for a 95% half-width of 5 points at $p\approx0.5$; of 5
     points at $p\approx0.8$; of 2 points at $p\approx0.8$? → 385; 246; 1,537.
  2. [numeric] (O2) Segment scores 0.95, 0.85, 0.80 with traffic shares 0.7, 0.2, 0.1. Production
     estimate? → 0.915.
  3. [find-the-bug] (O5) `test = [x for x in test if x not in train]` is the leakage check, and the
     score is still suspiciously high. Why? → It only removes exact string matches. Items that
     differ by case, whitespace or paraphrase survive. Normalise, then de-duplicate by n-gram or
     embedding similarity.
  4. [short design] (O3, O4) Build a 300-item eval for a travel-booking assistant from nothing.
     Rubric:
     - sources: failures, random traffic, edge cases, injections, unanswerable requests;
     - segments with quotas;
     - a labelling guideline with borderline cases;
     - dev and test splits;
     - provenance and versions;
     - a refresh plan.
  5. [choice] (O4) After two weeks of tuning on 200 items, the score is 86% on them and 78% on fresh
     items. What practice prevents this? → A held-out test set, used only for decisions and
     refreshed. Distractors: "Add the fresh items to the tuning set and continue" — repeats the
     problem; "Report 86%" — an overestimate; "Switch to a bigger model" — unrelated.
- Review cards:
  - Items for half-width h → $z^2p(1-p)/h^2$; ±2 points at 80% needs 1,537
  - Production estimate from a stratified set → weight each segment's score by its traffic share
  - What would happen if few-shot examples came from the eval set → the eval would score answers
    the model was shown
  - Why keep a held-out test set → every look at a set you tune on biases its score upward
  - Where eval items come from first → real failures and sampled traffic; synthetic items for gaps
- Build: `datasets.py` in `evalkit`: a stratified sampler over a trace log, a sample-size
  calculator, a near-duplicate detector (MinHash over word n-grams), a dev/test splitter keyed by a
  stable hash of the item id, and a dataset manifest with provenance. Checked by
  `pytest tests/test_datasets.py`:
  - no item moves between dev and test when items are reordered or added (property test);
  - the detector catches case, whitespace and punctuation variants and the paraphrase fixtures;
  - stratified samples meet their quotas;
  - the size calculator matches the formula.

  (~90 min)
- Sources: Gebru et al. 2018, "Datasheets for Datasets", arXiv 1803.09010. Cochran 1977, Sampling
  Techniques, 3rd ed., Wiley.

### `evals.llm-judge` — An LLM judge is a classifier: measure its error rates before you trust its scores
- Path: spine
- Promise: Build an LLM judge for one failure mode, validate it against human labels by TPR and TNR,
  correct a measured pass rate for its errors, and control its known biases.
- Minutes: read 25 · practice 25
- Prerequisites: `evals.datasets`, `evals.metrics`, `math.bayes`
- Objectives:
  - O1: Write a judge prompt for one binary criterion: definition, labelled examples, reasoning
    before the verdict, an enum output.
  - O2: Measure a judge's true positive and true negative rates on held-out human labels, with
    intervals.
  - O3: Correct an observed pass rate for judge error, and compute how much the judge shrinks a real
    difference.
  - O4: Detect and control position bias, verbosity bias and self-preference.
  - O5: Find bugs in verdict parsing and aggregation.
- Hook: A judge with a 90% true positive rate and a 60% true negative rate shrinks every real
  difference by half. A 10-point improvement shows up as 5.
- Socratic sequence:
  1. Q: A judge labels 200 items that humans also labelled. Of 140 human passes, it passes 126; of
     60 human fails, it fails 48. TPR, TNR and accuracy? → 0.90, 0.80, 0.87. Wrong: "87% accuracy
     is enough" → Follow-up: a judge that passes everything scores 70% accuracy on this set. What
     are its TPR and TNR?
  2. Q: On a new system's outputs, this judge passes 75%. What is the true pass rate? →
     $(0.75+0.80-1)/(0.90+0.80-1)=0.55/0.70=0.786$. Wrong: "75%" → Follow-up: if the true rate were
     75%, what would the judge report? ($0.9\times0.75+0.2\times0.25=0.725$.)
  3. Q: System B truly passes 10 points more often than A. With TPR 0.90 and TNR 0.60, what gap does
     the judge report? → $(0.90+0.60-1)\times10=5$ points. Wrong: "10 points, it sees both
     systems" → Follow-up: what does a judge with TPR + TNR = 1 report for any difference?
  4. Q: A pairwise judge sees 100 pairs in both orders, and its verdict survives the swap on 60.
     What does that say? → 40% of its verdicts depend on order. Run both orders, count inconsistent
     pairs as ties, and report the consistency rate. Wrong: "60% consistent is fine" → Follow-up: a
     judge that always picks the first answer: what is its swap consistency?
  5. Q: The judge comes from the same model family as system B, and B's answers are longer. B wins
     65% of comparisons. Give two reasons this may not mean B is better. → Self-preference and
     verbosity bias. Wrong: "The judge is impartial, it's a model" → Follow-up: pad A's answers with
     a polite paragraph that adds nothing. What happens to A's win rate?
  6. Q: The parser is `passed = "PASS" in response.upper()`, and the judge writes "This would PASS
     if it cited a source, so FAIL". Parsed as? → PASS, wrongly. Constrain the verdict to an enum
     and parse it exactly. Wrong: "FAIL, it says FAIL" → Follow-up: which substring does the code
     look for, and does it look for FAIL at all?
- Outline:
  - A judge is a classifier for one criterion. Binary pass/fail on a named failure mode beats a
    1–10 "quality" score: scales drift, aren't calibrated, and hide what failed.
  - The judge prompt: the criterion's definition; pass and fail examples taken from labelled traces,
    borderline cases included; reasoning before the verdict; structured output with an enum.
  - Validation: human labels split into a few-shot pool, a dev set to iterate on the prompt, and a
    test set to report TPR and TNR once, with intervals. Accuracy and correlation hide which way
    the judge errs.
  - Graders' criteria shift as they read outputs, so labelling and judge-writing go back and forth
    (Shankar et al. 2024).
  - Observed rate $=(\text{TPR}+\text{TNR}-1)\pi+(1-\text{TNR})$. The Rogan–Gladen correction
    inverts it: $\pi=(p_{obs}+\text{TNR}-1)/(\text{TPR}+\text{TNR}-1)$. Judge error shrinks real
    differences by the factor TPR + TNR − 1. Bootstrap over the validation labels to carry their
    uncertainty into the corrected rate.
  - Biases (Zheng et al. 2023):
    - position: run both orders;
    - verbosity: compare at controlled length (Dubois et al. 2024);
    - self-preference: use a judge from another model family, and spot-check with humans.
  - Run the judge at temperature 0 on a pinned snapshot. Re-validate when the judge model changes.
  - Verbalised confidence is usually miscalibrated (`ml.calibration`). Use verdict rates, not stated
    confidence.
  - A judge call costs money per item per criterion. Use code checks wherever they suffice.
- Lab: Worked prediction: "A judge with TPR 0.90 and TNR 0.60 compares two systems whose true pass
  rates are 0.70 and 0.80. Before computing: does it report a gap of about 10, 5 or 2 points?" → 5:
  it reports 0.75 and 0.80.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2, O3) Of 140 human passes the judge passes 126; of 60 human fails it
     fails 48. On new outputs it passes 75%. TPR, TNR, corrected pass rate? → 0.90; 0.80; 0.786
     (±0.005).
  2. [find-the-bug] (O5) `passed = "PASS" in verdict.upper()`. Give an output it misreads, and the
     fix. → "Would PASS with a citation; FAIL" reads as a pass; so does "BYPASS". Use an enum verdict
     in structured output and compare exactly.
  3. [numeric] (O4) 100 pairs judged in both orders: 60 consistent, of which B wins 39; the other 40
     count as ties. B's win rate, counting a tie as half? → $(39+0.5\times40)/100=0.59$.
  4. [short design] (O1, O2) Design a judge for "the reply states a refund rule that contradicts the
     policy". Rubric:
     - a binary criterion, with the policy text as input;
     - pass and fail examples from labelled traces, borderline cases included;
     - reasoning before the verdict, and an enum output;
     - validation on at least 100 human labels split into few-shot, dev and test;
     - target TPR and TNR with intervals;
     - re-validation when the judge model changes.
  5. [multi-select] (O4) Which reduce position bias in pairwise judging? Options: run both orders
     and keep consistent verdicts; randomise order across items; tell the judge to ignore order; ask
     for a 1–10 score instead. → The first two. Distractors: "Tell it to ignore order" — an
     instruction, unmeasured; "A 1–10 score" — changes the format, not the bias.
  6. [free recall] (O3) Why does a weak judge understate improvements? → The observed difference is
     (TPR + TNR − 1) times the true difference.
- Review cards:
  - What validates a judge → TPR and TNR on held-out human labels, with intervals
  - Rogan–Gladen correction → $\pi=(p_{obs}+\text{TNR}-1)/(\text{TPR}+\text{TNR}-1)$
  - What would happen to a 10-point improvement under a judge with TPR + TNR = 1.5 → it would show
    as 5 points
  - Three judge biases → position, verbosity, self-preference
  - Why binary criteria beat 1–10 scores → each maps to one failure mode and can be validated as a
    classifier
- Build: `judge.py` in `evalkit`: a judge runner with structured verdicts, a pairwise mode that runs
  both orders, a validation report (TPR and TNR with Wilson intervals on the test split), and the
  corrected pass rate with a bootstrap interval. Checked by `pytest tests/test_judge.py`:
  - with simulated judges of known TPR and TNR, the corrected rate's 95% interval covers the true
    rate in at least 93% of 1,000 seeded trials (property test);
  - corrected rates are clipped to [0, 1];
  - with TPR + TNR ≤ 1 the correction raises a clear error;
  - the parser accepts only the enum;
  - pairwise mode calls the judge in both orders.

  (~120 min)
- Sources: Zheng et al. 2023, "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena", arXiv
  2306.05685. Dubois et al. 2024, "Length-Controlled AlpacaEval: A Simple Way to Debias Automatic
  Evaluators", arXiv 2404.04475. Shankar et al. 2024, "Who Validates the Validators? Aligning
  LLM-Assisted Evaluation of LLM Outputs with Human Preferences", arXiv 2404.12272. Rogan, Gladen
  1978, "Estimating prevalence from the results of a screening test", American Journal of
  Epidemiology.

### `evals.statistics` — Is the gain real? Paired differences, clustered items and the 20-prompt trap
- Path: spine
- Promise: Put intervals on differences between systems, size an eval for the gain you care about,
  and avoid false winners from many comparisons, clustered items and sampling noise.
- Minutes: read 25 · practice 30
- Prerequisites: `evals.metrics`, `math.uncertainty`
- Objectives:
  - O1 (`standard-error`): Compute the standard error and interval of a paired difference between
    two systems scored on the same items.
  - O2 (`power`): Compute the items needed to detect a given difference with 80% power, paired and
    unpaired.
  - O3 (`multiple-comparisons`): Compute the false-alarm probability across many comparisons, and
    apply Bonferroni or Holm.
  - O4: Account for clustered items with a design effect, and for sampling noise with several
    samples per item.
  - O5: Run McNemar's test and a paired bootstrap, and say when each applies.
- Hook: Test 20 prompt variants that are no better than the baseline, each at α = 0.05. The chance
  that at least one looks significantly better is 64%, and that one is what gets shipped.
- Socratic sequence:
  1. Q: A scores 70% and B 74% on the same 500 items. Treat them as independent samples: standard
     error of the difference, and 95% interval? → $\sqrt{(0.21+0.1924)/500}=0.028$;
     $[-0.016,0.096]$, which includes 0. Wrong: "4 points on 500 items is clearly real" →
     Follow-up: what is the interval's lower end?
  2. Q: Now use the pairing: B is right and A wrong on 40 items, A right and B wrong on 20, and they
     agree on 440. Standard error and interval of the difference? → $\sqrt{60-20^2/500}/500=0.0154$;
     $0.04\pm0.030=[0.010,0.070]$, which excludes 0. Wrong: "Pairing can't change anything, it's the
     same data" → Follow-up: on the 440 items where they agree, how much does the difference vary?
  3. Q: You test 20 variants, none truly better, each at α = 0.05. Chance at least one looks
     significant? → $1-0.95^{20}=0.64$. Wrong: "5%" → Follow-up: 5% per test. Over 20 tests, how
     many false alarms do you expect on average?
  4. Q: Detect a 3-point gain with 80% power at α = 0.05, when the systems disagree on 10% of items.
     How many items, paired? → $7.85\times(0.10-0.0009)/0.0009=865$, against 3,551 unpaired. Wrong:
     "200, the usual size" → Follow-up: at n = 200, how many standard errors is a 3-point gain?
     (1.35.)
  5. Q: The 500 items are 10 questions about each of 50 documents, and questions about the same
     document tend to be right or wrong together. Are there 500 independent data points? → No.
     With intra-cluster correlation 0.3 the design effect is $1+9\times0.3=3.7$: about 135
     effective items. Wrong: "500 items, 500 data points" → Follow-up: if the 10 questions per
     document were identical, how many independent data points would you have?
  6. Q: At temperature 0.7 an item is sometimes right and sometimes wrong, and you sample once per
     item. What does sampling more per item buy? → Less within-item noise in the score; it doesn't
     shrink the between-item part. Wrong: "Nothing, an item is either right or wrong" → Follow-up:
     run one item 10 times. How many different verdicts can you get?
- Outline:
  - A score is a mean over items drawn from a population of possible items. Report intervals, not
    bare numbers (Miller 2024).
  - Paired comparison: the per-item difference $D_i\in\{-1,0,1\}$ has variance $d-\delta^2$, where
    $d$ is the disagreement rate and $\delta$ the true gap. Only items where the systems disagree
    carry information. With $b$ and $c$ the two disagreement counts,
    $\text{SE}=\sqrt{(b+c)-(c-b)^2/n}\,/\,n$.
  - McNemar's test uses the same counts: $z=(c-b)/\sqrt{b+c}$, or an exact binomial test when
    $b+c$ is small (McNemar 1947).
  - For any metric (F1, nDCG), a paired bootstrap resamples item indices once and scores both
    systems on the same resample.
  - Power: paired $n=(z_{\alpha/2}+z_\beta)^2(d-\delta^2)/\delta^2$; unpaired $n=(z_{\alpha/2}+
    z_\beta)^2(p_A(1-p_A)+p_B(1-p_B))/\delta^2$. Fix n before running.
  - Many comparisons: P(at least one false alarm) $=1-(1-\alpha)^m$. Bonferroni tests each at
    $\alpha/m$; Holm's step-down rejects at least as many (Holm 1979). Better still, screen on dev
    and confirm one winner on the held-out test set.
  - Clustered items: design effect $1+(m-1)\rho$ for clusters of size $m$; use clustered standard
    errors.
  - Sampling noise: with $k$ samples per item, the within-item part of the variance falls by $k$.
  - Non-inferiority: to show "no worse than 2 points", the interval's lower end must clear −2
    (`eng.production`).
  - Significance isn't importance. With 100,000 items, a 0.3-point gain is significant and may not
    matter. Report the effect size with its interval (Dror et al. 2018).
- Lab: `eval-significance` (`twenty-prompts`). Predict first: 20 variants, none better than the
  baseline. At α = 0.05, how many look significantly better on average: 0, 1, 5 or 20? → 1. Then the
  `false-alarms` challenge (chance at least one looks significant: 0.64) and `sample-size` (paired,
  70% against 72% at 10% disagreement: 1,955 items).
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1, O5) n = 500, A right and B wrong on 20, B right and A wrong on 40.
     Difference, paired SE, 95% interval, McNemar z? → 0.04; 0.0154; [0.010, 0.070];
     $20/\sqrt{60}=2.58$.
  2. [derivation-to-number] (O2) Items needed to detect $\delta=0.03$ at 80% power and α = 0.05:
     paired with $d=0.10$, and unpaired for 0.70 against 0.73? → 865; 3,551 (±1%).
  3. [numeric] (O3) 20 comparisons at α = 0.05: chance of at least one false alarm, and the
     Bonferroni per-test α? → 0.64; 0.0025.
  4. [numeric] (O4) 50 documents × 10 questions, intra-cluster correlation 0.3. Design effect and
     effective number of items? → 3.7; 135.
  5. [find-the-bug] (O5)
     ```python
     a_bs = rng.choice(a_scores, n)
     b_bs = rng.choice(b_scores, n)
     diffs.append(b_bs.mean() - a_bs.mean())
     ```
     Why is the interval too wide? → A and B are resampled independently, which throws the pairing
     away. Draw one array of item indices and index both score arrays with it.
  6. [short design] (O2, O3) Choose among 8 prompt variants for a classifier. Rubric:
     - screen all 8 on the dev set;
     - carry one or two forward, chosen before looking at test;
     - size the test set by a power calculation;
     - a paired analysis;
     - a correction if more than one variant meets the test set;
     - report the effect size with its interval.
- Review cards:
  - Paired SE of a difference → $\sqrt{(b+c)-(c-b)^2/n}/n$; only disagreements count
  - What would happen if you tested 20 useless variants at α = 0.05 → a 64% chance of at least one
    false winner
  - Paired sample size → $(z_{\alpha/2}+z_\beta)^2(d-\delta^2)/\delta^2$
  - Design effect for clustered items → $1+(m-1)\rho$
  - Why a paired bootstrap resamples item indices once → to keep each item's two scores together
- Build: `stats.py` in `evalkit`: the paired-difference interval, McNemar's test (normal and exact),
  a paired bootstrap for any metric, power and sample size, Holm's correction, and clustered
  standard errors. Checked by `pytest tests/test_stats.py`:
  - the paired interval's simulated coverage lies in [0.93, 0.97] over 2,000 seeded trials
    (property test);
  - the exact McNemar p-value matches a binomial fixture;
  - simulated power at the computed n lies in [0.77, 0.83];
  - Holm rejects no more than the unadjusted test and at least as many as Bonferroni (property
    test);
  - with clusters of size 1, the clustered SE equals the plain SE.

  (~180 min)
- Sources: Miller 2024, "Adding Error Bars to Evals: A Statistical Approach to Language Model
  Evaluations", arXiv 2411.00640. McNemar 1947, "Note on the sampling error of the difference
  between correlated proportions or percentages", Psychometrika. Holm 1979, "A Simple Sequentially
  Rejective Multiple Test Procedure", Scandinavian Journal of Statistics. Efron, Tibshirani 1993, An
  Introduction to the Bootstrap, Chapman & Hall. Dror et al. 2018, "The Hitchhiker's Guide to
  Testing Statistical Significance in Natural Language Processing", ACL.

### `evals.contamination` — Contamination: on a benchmark the model trained on, the score measures memory
- Path: spine
- Promise: Detect benchmark contamination with n-gram overlap and fresh parallel sets, estimate how
  much it inflates a score, and design evals that resist it.
- Minutes: read 20 · practice 20
- Prerequisites: `evals.datasets`, `llm.pretraining`, `ml.validation`
- Objectives:
  - O1: Explain how eval items reach training data (crawls, fine-tuning sets, repeated selection)
    and why that inflates scores.
  - O2: Compute n-gram overlap between eval items and a corpus, and say what it misses.
  - O3: Compare clean and contaminated subsets, and a fresh parallel set, to estimate inflation.
  - O4: Design an eval that resists contamination: private items, dated items, regenerated
    variants, canary strings.
- Hook: A model scores 81% on a public maths benchmark and 73% on 1,000 new problems written last
  month in the same style. Fresh parallel sets have shown drops of up to 8 points for some model
  families (Zhang et al. 2024).
- Socratic sequence:
  1. Q: A benchmark's test set has been on GitHub since 2021, and a model trained on a 2024 web
     crawl scores 92%. Besides skill, what could explain the score? → Test items, and maybe their
     answers, are in the training data. Wrong: "The model is that good" → Follow-up: what would you
     expect it to score on new problems of the same kind written last month?
  2. Q: 20% of items are contaminated and score 92%; the clean 80% score 70%. Overall score? Which
     number is closer to skill? → $0.2\times0.92+0.8\times0.70=0.744$. The clean subset, with a
     caveat about difficulty. Wrong: "74.4%, it uses every item" → Follow-up: if every item were
     contaminated, what would the overall score tell you?
  3. Q: The item is "What is 17 × 23?", and a training document contains "17 × 23 = 391". Your
     detector uses 13-gram overlap. Does it flag the item? → No. The item has fewer than 13 tokens,
     so it has no 13-grams to match. Overlap detectors also miss paraphrases and translations.
     Wrong: "Yes, it's an exact match" → Follow-up: how many tokens long is the item?
  4. Q: The clean subset scores lower than the contaminated one. Does the gap prove contamination
     inflated the score? → Not alone. The subsets can differ in difficulty; compare on a fresh set
     matched for difficulty. Wrong: "Yes, the gap is the inflation" → Follow-up: if the
     contaminated items are the classic beginner problems that get reposted most, what gap would you
     see with no memorisation at all?
  5. Q: You release a benchmark. How do you keep it measuring skill a year from now? → A private
     held-out split, a canary string so trainers can filter it, dated refreshes, regenerated
     variants, and results reported by item date against each model's training cutoff. Wrong:
     "Publish everything, for transparency" → Follow-up: once the answers are on the web, what
     keeps the next crawl from including them?
- Outline:
  - Contamination means eval items, sometimes with answers, appear in training data: in the
    pretraining crawl, in fine-tuning sets, or through repeated selection on a test set
    (`evals.datasets`). It inflates scores and breaks comparisons across models.
  - Forms: verbatim; paraphrased or translated; answers only; and format leakage, where training on
    the benchmark's style lifts the score.
  - With corpus access, measure n-gram overlap per item and split items into clean and
    contaminated sets. GPT-3's report used 13-gram overlap (Brown et al. 2020). Short items need
    shorter n-grams or exact-match checks.
  - Without corpus access, probe memorisation: give the model the start of an item and check for
    the exact continuation, or test whether it prefers the benchmark's original answer order.
  - Fresh parallel sets estimate inflation directly. GSM1k matched GSM8K's style and difficulty
    with new problems, and some models scored markedly lower on it (Zhang et al. 2024).
  - Canary strings let trainers filter a benchmark out of their data (BIG-bench; Srivastava et al.
    2022).
  - Your own evals: keep them out of fine-tuning data and few-shot pools, and de-duplicate
    (`evals.datasets`).
  - Report the method, the overlap rates and the clean-subset score next to the headline number.
- Lab: Worked prediction: "20% of items are contaminated and score 92%; the clean 80% score 70%.
  Before computing: is the overall score closer to 70%, 74% or 81%?" → 74.4%.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) A 14-token item. 6 of its 5-grams appear in the corpus. How many
     5-grams does it have, what fraction overlaps, and does it pass a 0.5 flag threshold? → 10; 0.6;
     flagged.
  2. [numeric] (O3) 20% contaminated at 92%, 80% clean at 70%. Overall? → 0.744.
  3. [find-the-bug] (O2) `corpus_grams = ngrams(corpus.lower().split(), 13)` and `item_grams =
     ngrams(item.split(), 13)`. It reports no contamination at all. Why? → The items aren't
     lowercased, so capitalised words never match. Both sides need identical normalisation, and
     items under 13 tokens should be reported as unchecked, not clean.
  4. [short design] (O4) Design a contamination-resistant eval for a code assistant. Rubric:
     - a private test split;
     - items written after the models' training cutoffs, with dates;
     - templated variants with changed names and values;
     - a canary string;
     - an overlap check against public code;
     - results reported by item date;
     - a rotation schedule.
  5. [choice] (O3) The clean subset scores 15 points below the contaminated one. Best next step? →
     Score the model on a fresh parallel set matched for difficulty. Distractors: "Report the clean
     subset as true skill" — it may differ in difficulty; "Ignore it, every model is equally
     contaminated" — nothing supports that; "Drop the benchmark" — gives up comparability without
     measuring anything.
  6. [multi-select] (O1) Which of these can inflate a model's score on a benchmark's test set?
     Options: a web crawl that includes the benchmark's repository; a fine-tuning set built from
     forum posts that quote test questions; choosing among many checkpoints by test-set score;
     publishing a translated copy of the test set; scoring the model once through an API that
     doesn't train on traffic. → The first four. Distractor: "Scoring once through the API" — nothing
     is trained or selected on the result.
- Review cards:
  - Contamination → eval items or answers in the training data; the score then measures memory
  - What would happen if a 13-gram detector checked a 10-token item → it couldn't flag it, whatever
    the training data held
  - Why a clean-versus-contaminated gap isn't proof → the subsets can differ in difficulty
  - Contamination-resistant evals → private items, dated items, regenerated variants, canaries
- Build: `contam.py` in `evalkit`: a hashed n-gram index over a shipped corpus sample, per-item
  overlap, a clean/contaminated split with scores and intervals for each, and a variant generator
  for templated items. Checked by `pytest tests/test_contam.py`:
  - overlap doesn't change when an item's case or whitespace changes (property test);
  - an item copied into the corpus has overlap 1;
  - items shorter than n are reported as unchecked;
  - every generated variant's answer matches a solver fixture.

  (~90 min)
- Sources: Brown et al. 2020, "Language Models are Few-Shot Learners", arXiv 2005.14165. Zhang et
  al. 2024, "A Careful Examination of Large Language Model Performance on Grade School Arithmetic",
  arXiv 2405.00332. Srivastava et al. 2022, "Beyond the Imitation Game: Quantifying and
  extrapolating the capabilities of language models", arXiv 2206.04615.

### `evals.agentic` — Agent evals: grade the end state, and run each task more than once
- Path: spine
- Promise: Evaluate agents by the state they leave behind, with repeated runs, simulated users,
  trajectory metrics and component metrics, at a cost you planned.
- Minutes: read 25 · practice 25
- Prerequisites: `eng.agents`, `eng.rag`, `evals.llm-judge`, `evals.statistics`
- Objectives:
  - O1: Grade agent runs by checking end state (records, files, tests) rather than matching the
    action sequence.
  - O2: Compute pass@k and pass^k from repeated runs, and say which one a user experiences.
  - O3: Build a resettable environment and a simulated user for multi-turn tasks.
  - O4: Report trajectory metrics (steps, cost, policy violations) and component metrics
    (retrieval, tool choice, arguments) next to success.
  - O5: Plan an agent eval's runs, cost and time.
- Hook: An agent succeeds on 60% of runs. pass@8, at least one success in eight runs, is
  $1-0.4^8=0.9993$. pass^8, eight successes in eight runs, is $0.6^8=0.017$. A user who runs it
  every day sees the second number.
- Socratic sequence:
  1. Q: Task: cancel order #4512 and refund it. Grader A checks the action sequence equals
     `[get_order, cancel_order, refund]`. Grader B checks the database: order cancelled, one refund
     of the right amount, nothing else changed. A run calls `get_customer` first, then the same
     three. Which grader passes it, and which should? → B passes it, and B is right: many paths
     reach the correct state. Wrong: "A, the sequence is the spec" → Follow-up: a run that matches
     the sequence but also refunds a second order: which grader catches it?
  2. Q: One task, 10 runs, 7 successes. Estimate pass@1, pass@3 and pass^3. → 0.7;
     $1-\binom{3}{3}/\binom{10}{3}=0.992$; $\binom{7}{3}/\binom{10}{3}=35/120=0.292$. Wrong: "pass^3
     is 0.7, it works 70% of the time" → Follow-up: if a user runs it three times this week, what's
     the chance all three work?
  3. Q: A multi-turn task needs a user who answers the agent's questions. Who plays the user? → A
     simulated user: a model with a persona and a hidden goal, checked so that it doesn't reveal the
     goal or give up early (Yao et al. 2024). Wrong: "Write every user turn in advance" → Follow-up:
     the agent asks a question you didn't script. What does the transcript say next?
  4. Q: Each run costs $0.40 and takes 3 minutes; you have 150 tasks at 5 runs each. Cost, and time
     in sequence? With 20 parallel workers? → $300; 37.5 hours; about 1.9 hours. Wrong: "Run each
     task once, it's cheaper" → Follow-up: with one run per task, how do you estimate pass^k?
  5. Q: Two versions succeed equally often. Version B averages 14 steps against 8, and calls
     `delete_file` on 3% of runs. What must the report include besides success? → Steps, cost,
     latency, tool errors and policy violations. Wrong: "Same success, same agent" → Follow-up:
     which version would you let run against your production database?
  6. Q: A RAG agent's end-to-end success drops 8 points. Where do you look first? → Component
     metrics from traces: retrieval recall on the labelled set, tool-selection and argument
     accuracy, and the step where runs fail. Wrong: "Rerun the end-to-end eval" → Follow-up: the
     rerun confirms the drop. What tells you which component caused it?
- Outline:
  - Agents have many valid paths. Grade outcomes, the end state of the environment, in code where
    possible: records, files, passing tests (SWE-bench). Check for side effects outside the task.
  - Agents game graders: a coding agent can edit the tests. Check that protected files are
    unchanged, and never grade the agent's own claim of success.
  - Environments are sandboxed, seeded and reset between runs, with deterministic tool backends.
  - Multi-turn tasks need simulated users, validated for goal leakage and consistency (τ-bench; Yao
    et al. 2024).
  - Reliability from $n$ runs with $c$ successes: unbiased pass@k $=1-\binom{n-c}{k}/\binom{n}{k}$;
    unbiased pass^k $=\binom{c}{k}/\binom{n}{k}$. Unattended agents need pass^k.
  - Run-to-run variance is large. Run each task several times and compute intervals over tasks,
    with runs clustered within tasks (`evals.statistics`).
  - Trajectory metrics: steps, tokens, cost, latency, tool errors, policy violations,
    confirmations requested.
  - Component metrics: retrieval (`eng.retrieval`), tool selection and argument accuracy
    (`eng.tool-use`), validated judges for intermediate steps only where code can't check them.
  - To find where runs break, label the first failing step of each failed run by stage (plan, tool
    choice, arguments, reading the result, final answer). Count transitions from the last good
    stage to the first bad one. The most common transition is the component to fix first.
  - The injection suite from `eng.security` is part of the agent eval; any leak fails the build.
  - Budget runs × cost per run, parallelise, and cache environment setup.
- Lab: Worked prediction: "An agent succeeds on 60% of runs. Before computing: is the chance it
  succeeds 8 times out of 8 about 60%, 20% or 2%?" → 1.7%. The learner then opens the `agent-loop`
  lab's trace view for one benign task and marks which tool calls change state; the end-state
  grader reads only those.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) 10 runs, 7 successes. pass@1, pass@3, pass^3, and the plug-in
     $0.7^3$? → 0.7; 0.992; 0.292; 0.343.
  2. [find-the-bug] (O1) `return "refund issued" in final_message.lower()`. What's wrong? → It grades
     the agent's claim, not what it did. Check the refunds table for exactly one refund of the right
     amount on that order, and that nothing else changed.
  3. [numeric] (O5) 150 tasks × 5 runs at $0.40 and 3 minutes each. Cost, sequential time, time on
     20 workers? → $300; 37.5 h; about 1.9 h.
  4. [short design] (O3, O4) Design an eval for an airline-rebooking agent. Rubric:
     - a sandboxed database with seeded state;
     - at least 50 tasks from real requests, policy edge cases included;
     - a simulated user with a hidden goal, validated;
     - end-state graders: bookings, fees, nothing else changed;
     - policy-violation checks;
     - at least 5 runs per task, with pass^k reported;
     - trajectory metrics;
     - injection items;
     - intervals over tasks.
  5. [choice] (O2) Which number should gate the release of an agent that runs unattended every
     night? → pass^k for k runs between human checks. Distractors: "pass@k" — rewards one success
     in k; "Best of 5 runs" — cherry-picks; "Success on the demo task" — n = 1.
  6. [free recall] (O1) Why grade the end state, not the action sequence? → Many valid paths reach
     the right state; sequence matching fails good runs and misses side effects.
- Review cards:
  - pass@k or pass^k → at least one of k succeeds, or all k succeed; a daily user experiences pass^k
  - Unbiased pass^k from n runs with c successes → $\binom{c}{k}/\binom{n}{k}$
  - What would happen if the grader read the agent's final message → you'd grade what it claimed,
    not what it did
  - What a simulated user needs → a persona, a hidden goal, and checks that it doesn't reveal the
    goal
  - Why report steps, cost and violations beside success → two agents with equal success can differ
    in cost, latency and risk
- Build: `agent_eval/` in `evalkit`: a resettable sandbox (SQLite plus a file directory) exposing
  tools to the `eng.agents` loop, 20 seeded tasks with end-state graders, a scripted simulated user,
  and a runner that does n runs per task in parallel and reports pass@k, pass^k, trajectory metrics
  and task-clustered intervals. Checked by `pytest tests/test_agent_eval.py`:
  - reset restores a byte-identical state after random action sequences (property test);
  - pass^k ≤ pass@1 ≤ pass@k for every k ≥ 1 (property test);
  - a run that claims success without changing state fails its grader;
  - the unbiased estimators match brute-force enumeration over all k-subsets for n ≤ 8 (property
    test).

  (~150 min)
- Sources: Yao et al. 2024, "τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World
  Domains", arXiv 2406.12045. Jimenez et al. 2023, "SWE-bench: Can Language Models Resolve
  Real-World GitHub Issues?", arXiv 2310.06770. Chen et al. 2021, "Evaluating Large Language Models
  Trained on Code", arXiv 2107.03374.

### `evals.benchmarks` — Reading a leaderboard: what a 2-point lead and an Elo gap can't tell you
- Path: elite
- Promise: Read any benchmark or arena claim for its protocol, intervals, contamination and
  saturation, and convert between ratings and win probabilities.
- Minutes: read 20 · practice 20
- Prerequisites: `evals.statistics`, `evals.contamination`, `evals.llm-judge`
- Objectives:
  - O1: Explain what a benchmark score depends on beyond the model: protocol, construct validity,
    saturation, label noise.
  - O2: Convert Elo and Bradley–Terry ratings to win probabilities and back, with intervals from the
    vote counts.
  - O3: Judge whether a leaderboard gap means anything, given n, intervals, contamination and
    protocol.
  - O4: Explain what a preference arena measures: who votes, on which prompts, with what style
    preferences.
- Hook: A 200-point Elo lead means the leader wins 76% of head-to-head votes. A 20-point lead means
  53%: close to a coin flip, and often inside the rating's interval.
- Socratic sequence:
  1. Q: The leader is 200 Elo points ahead. Probability it wins a vote? →
     $1/(1+10^{-200/400})=0.760$. Wrong: "200 points, it always wins" → Follow-up: and with a
     20-point lead? (0.529.)
  2. Q: Of 2,000 votes between two models, A wins 1,200. Win rate with a 95% interval, and the
     implied rating gap? → $0.60\pm0.021=[0.579,0.621]$; $400\log_{10}(0.6/0.4)=70$ points. Wrong:
     "70 points exactly" → Follow-up: what gap does the interval's lower end, 0.579, imply? (55.)
  3. Q: A model scores 86% on a multiple-choice benchmark with one prompt format and 80% with
     another. Which is its score? → Both. Scores depend on format, number of examples, decoding
     and answer extraction, so models compare only under one protocol. Wrong: "The higher one,
     that's its ability" → Follow-up: model Y was run only with the first format. Can you compare
     it with X's second number?
  4. Q: On a 500-item benchmark, the top five models score 96–98%. What can it still tell you? →
     Little. Each model gets 10 to 20 items wrong, some of them mislabelled, and the gaps are
     inside the noise. Wrong: "The 98% model is best" → Follow-up: if 2% of the labels are wrong,
     what's the most a perfect model can score?
  5. Q: In a preference arena, longer answers with more markdown win more votes. What does a rating
     then measure? → Quality mixed with the voters' style preferences, on the prompts they chose to
     ask. Wrong: "Human votes measure quality" → Follow-up: who votes, on what prompts, and do they
     match your users?
- Outline:
  - A benchmark is a dataset plus a protocol: prompt format, number of examples, decoding, answer
    extraction. Scores compare only under one protocol (HELM; Liang et al. 2022).
  - Construct validity is whether the task measures the ability it claims. A multiple-choice
    knowledge test measures recognition in one format.
  - Saturation: near the top, label noise sets the ceiling, and gaps fall inside it.
  - Gaps need intervals. With per-item outputs you can compute paired ones (`evals.statistics`).
  - Contamination (`evals.contamination`), and a community that keeps selecting models on the same
    public test sets, both inflate published scores.
  - Pairwise ratings: Elo updates vote by vote; Bradley–Terry fits all votes at once by maximum
    likelihood (Bradley, Terry 1952). $P(A\text{ beats }B)=1/(1+10^{-\Delta/400})$. Bootstrap over
    votes for intervals (Chiang et al. 2024).
  - Arenas reflect their voters and prompts. Style control regresses out length and formatting.
  - Use benchmarks to shortlist. Decide with your product eval (`evals.why`).
  - A model card's numbers need their protocol, n, intervals, a contamination analysis, and who ran
    them.
- Lab: Worked prediction: "A 200-point Elo lead. Before computing: does the leader win about 55%,
  76% or 95% of votes?" → 76%.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) A wins 1,200 of 2,000 votes. 95% interval on the win rate, and the
     Elo gap with its interval? → [0.579, 0.621]; 70.4 points, [55.0, 86.1] (±1).
  2. [numeric] (O2) Bradley–Terry strengths 9 and 4. Probability the stronger wins, and the Elo gap?
     → $9/13=0.692$; $400\log_{10}(9/4)=141$ points.
  3. [find-the-bug] (O3) A comparison table: model A run 5-shot with chain-of-thought, model B
     0-shot with direct answers, on the same benchmark. "A wins by 6 points." What's wrong? → The
     protocols differ, so the gap mixes model and protocol. Rerun both under one protocol.
  4. [short design] (O1, O3) Your manager wants to pick a model from a leaderboard. Write a
     five-line memo on what the leaderboard can and can't tell you, and what you'll run instead.
     Rubric:
     - protocol and intervals;
     - contamination;
     - mismatch with your traffic;
     - arena voter and style effects;
     - a shortlist from the leaderboard, then a paired product eval.
  5. [choice] (O4) A model's arena rating rises after its answers got longer and more formatted,
     with no change in content. Most likely reason? → Voters prefer length and formatting.
     Distractors: "The model got smarter" — the content didn't change; "Contamination" — arena
     prompts are fresh; "Rating noise" — possible, but the cause here is visible and testable with
     style control.
- Review cards:
  - Elo win probability → $1/(1+10^{-\Delta/400})$; 200 points ≈ 76%
  - What would happen if you compared scores run with different prompt formats → you'd partly
    measure the format
  - Why gaps on a saturated benchmark mean little → top scores sit near the label-noise ceiling,
    so the gaps fall within the noise
  - What an arena rating measures → its voters' preferences on their prompts, style included
- Build: `ratings.py` in `evalkit`: a Bradley–Terry fit from pairwise votes, Elo conversion,
  bootstrap intervals over votes, and a style-controlled fit with a length covariate. Checked by
  `pytest tests/test_ratings.py`:
  - on simulated votes, the fit recovers known strengths within its intervals (property test over
    seeds);
  - adding a constant to every rating changes no probability;
  - P(A beats B) + P(B beats A) = 1;
  - models in groups with no votes between them are reported as not comparable.

  (~90 min)
- Sources: Liang et al. 2022, "Holistic Evaluation of Language Models", arXiv 2211.09110. Chiang et
  al. 2024, "Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference", arXiv
  2403.04132. Zheng et al. 2023, "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena", arXiv
  2306.05685. Bradley, Terry 1952, "Rank Analysis of Incomplete Block Designs: I. The Method of
  Paired Comparisons", Biometrika.
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Arena rankings, leaderboard standings and which benchmarks are saturated change monthly; the statistics for reading a gap do not.

### `evals.online` — Online evals: an offline gain is a hypothesis until users confirm it
- Path: elite
- Promise: Design an A/B test for an LLM feature (metrics, size, duration, randomisation) and run
  evaluators on live traffic without fooling yourself by peeking.
- Minutes: read 20 · practice 20
- Prerequisites: `evals.statistics`, `eng.production`
- Objectives:
  - O1: Choose a primary metric tied to user value, guardrail metrics, and LLM-specific implicit
    signals.
  - O2: Size an A/B test on a proportion and compute its duration from traffic.
  - O3: Explain peeking, novelty effects and carry-over, and choose designs that avoid them.
  - O4: Run code checks and validated judges on sampled production traffic, and alert on drift.
  - O5: Explain the selection bias in explicit feedback such as thumbs.
- Hook: Detecting a 1-point lift in a 10% task-completion rate takes about 14,750 users per arm. At
  2,000 eligible users a day, that's 15 days, before rounding up to full weeks.
- Socratic sequence:
  1. Q: The new prompt wins by 4 points offline, on 800 items. What could make the online effect
     smaller, or negative? → The eval set differs from live traffic; the offline metric isn't what
     users value; latency or cost changed; users adapt. Wrong: "Nothing, the offline result is
     significant" → Follow-up: what does the offline eval measure about whether users got their
     problem solved?
  2. Q: Completion is 10%; you want to detect a lift to 11% at α = 0.05 with 80% power. Users per
     arm? → $7.85\times(0.09+0.0979)/0.0001\approx14{,}749$. Wrong: "1,000 per arm" → Follow-up: at
     1,000 per arm, what's the standard error of the difference? (1.4 points, bigger than the
     effect.)
  3. Q: You check the dashboard daily and stop the first day p < 0.05. What's wrong? → Every look is
     another chance for a false alarm. With 10 looks at a nominal 0.05, the false-positive rate is
     about 19% (Armitage et al. 1969). Fix the horizon, or use a sequential design with adjusted
     boundaries. Wrong: "Stopping early saves time" → Follow-up: in an A/A test, where nothing
     differs, does each extra look raise or lower the chance of crossing 0.05 at least once?
  4. Q: The thumbs-down rate fell from 4% to 3%, and 2% of users ever click a thumb. Did quality
     improve? → Not shown. Clickers are few and self-selected, and changes to answers or UI change
     who clicks. Wrong: "Yes, fewer complaints" → Follow-up: if new answers are shorter and users
     leave before scrolling to the buttons, what happens to the thumbs-down rate?
  5. Q: In week 1, a new chat UI lifts engagement 6%; by week 3 the lift is 1%. Why? → A novelty
     effect. Run long enough, and compare cohorts by how long they've been exposed. Wrong:
     "Something broke in week 3" → Follow-up: in week 3, do users in their first week of exposure
     still show +6%?
- Outline:
  - Offline evals estimate; online experiments decide. Gaps come from distribution and metric
    mismatch, changed latency and cost, and users adapting.
  - Metrics:
    - primary: task success, such as resolution without a human or a completed booking;
    - guardrails: p95 latency, cost per conversation, escalations, safety flags;
    - implicit signals: regenerations, edits to drafts, copies, follow-ups like "that's wrong".
  - Size: per arm $n=(z_{\alpha/2}+z_\beta)^2(p_1(1-p_1)+p_2(1-p_2))/\delta^2$. Duration is
    $2n$ over eligible daily traffic, rounded up to whole weeks.
  - Peeking inflates false positives (Armitage et al. 1969). Fix the horizon, or use a sequential
    design built for repeated looks.
  - Novelty and learning effects; keep a long-running holdback when the change is large.
  - Randomise by user, not by request, so one person doesn't see both versions.
  - Online evaluators: code checks and validated judges on a sample of live traffic, shown with
    intervals and alerting on drift. Failures they find go to error analysis.
  - Explicit feedback is sparse and self-selected; treat it as a signal for finding failures, not a
    quality metric (Kohavi, Tang, Xu 2020).
- Lab: Worked prediction: "To detect a 1-point lift from 10% completion, do you need about 1,500,
  15,000 or 150,000 users per arm?" → About 15,000 (14,749).
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) Baseline 10%, target 11%, α = 0.05 two-sided, 80% power, 2,000
     eligible users a day split evenly. Users per arm, and duration? → 14,749 (±1%); 29,498 / 2,000
     = 14.7, so 15 days, run as 3 full weeks.
  2. [find-the-bug] (O3) `arm = "B" if random.random() < 0.5 else "A"` runs on every message. What's
     wrong? → Users switch arms mid-conversation, so the arms contaminate each other. Assign by a
     hash of the user id.
  3. [short design] (O1, O4) An online eval plan for a change to a RAG support bot. Rubric:
     - a primary metric: resolution without escalation;
     - guardrails: p95 latency, cost per conversation, safety flags;
     - implicit signals;
     - sample size and duration;
     - randomisation by user;
     - a validated judge on a 2% sample of traffic;
     - rollback triggers;
     - a check for novelty effects.
  4. [choice] (O3) The team checks daily and stops at the first p < 0.05. Best fix? → Fix the
     sample size in advance, or use a sequential test with adjusted boundaries. Distractors: "Use α =
     0.04" — the repeated looks still inflate it; "Look weekly instead" — fewer looks, still
     inflated; "Stop when p < 0.05 two days running" — ad hoc, with an unknown error rate.
  5. [free recall] (O5) Why is the thumbs-down rate a biased quality metric? → A small,
     self-selected share of users clicks, and changes to the answers or the UI change who clicks.
- Review cards:
  - Users per arm for a proportion → $(z_{\alpha/2}+z_\beta)^2(p_1(1-p_1)+p_2(1-p_2))/\delta^2$
  - What would happen if you peeked daily and stopped at p < 0.05 → far more than 5% false
    positives: about 19% with 10 looks
  - Novelty effect → an early lift that fades as users get used to the change
  - Why randomise by user, not by request → so no one sees both versions
  - Offline or online → offline estimates; online decides
- Build: none.
- Sources: Kohavi, Tang, Xu 2020, Trustworthy Online Controlled Experiments: A Practical Guide to A/B
  Testing, Cambridge University Press. Armitage, McPherson, Rowe 1969, "Repeated Significance Tests
  on Accumulating Data", Journal of the Royal Statistical Society, Series A.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `evals` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `evals` lessons, so there is one exam. Prerequisite tracks: `ml`, `math`, `tf`, `eng`, `llm`.
  - Spine: 8 lessons; 7 items from prerequisite tracks, 17 from `evals`.
  - Elite path: 10 lessons; 4 items from prerequisite tracks, 20 from `evals`.
- Objectives covered:
  - all spine objectives of `evals`;
  - for elite learners, `evals.benchmarks` O2–O3 and `evals.online` O2–O3;
  - earlier tracks: `math.uncertainty` (standard error), `math.bayes` (rates from a noisy test, as
    in judge correction), `ml.evaluation` (precision and recall), `eng.retrieval` (recall@k),
    `eng.security` (injection items in an eval set).
- Sample items:
  1. [derivation-to-number] Two systems on the same 400 items: A right and B wrong on 15, B right
     and A wrong on 35. Difference, paired 95% interval, McNemar z? → 0.05;
     $\text{SE}=\sqrt{50-20^2/400}/400=0.0175$, so $[0.016,0.084]$; $z=20/\sqrt{50}=2.83$.
  2. [derivation-to-number] A judge has TPR 0.85 and TNR 0.90 on held-out labels, and passes 62% of
     new outputs. Corrected pass rate? → $(0.62+0.90-1)/(0.85+0.90-1)=0.52/0.75=0.693$ (±0.005).
  3. [find-the-bug] An agent eval runs each of 50 tasks 4 times and reports a 95% interval as if
     there were 200 independent items. What's wrong, and which way is the interval off? → Runs of
     the same task are correlated, so there are fewer than 200 independent observations and the
     interval is too narrow. Compute it over tasks, with runs clustered within them.

## Capstone
**Phase 5 capstone: ship an LLM feature with an eval suite and a measured baseline.** About 25 h.
Runs offline against the mock model; a real provider through the adapter is optional, and costs
under $20 at the stated eval sizes.

Brief: build a documentation assistant for the school's fictional invoicing service (the corpus
from the `rag-retrieval` lab, expanded). It answers questions from the docs with citations and uses
tools against a sandbox API to look up invoice status and resend invoices. You receive the corpus,
the sandbox API, 5,000 logged user queries with outcomes, and the model adapter. You build the
feature, then prove with measurements what it does, what each change bought, and where it still
fails.

Deliverables:
1. The feature: hybrid retrieval with reranking, citations and abstention; at least 2 tools,
   including one with side effects behind confirmation; the `guard.py` policy layer. All `eng` and
   `evals` build tests pass.
2. Error analysis: at least 100 traces from a random sample of the logs, open-coded, with a failure
   taxonomy, rates and Wilson intervals.
3. Eval suite: at least 200 items drawn from the error analysis, sampled traffic, edge cases and
   unanswerable questions. Dataset manifest with provenance, a dev/test split, and a leakage check
   against few-shot pools.
4. Graders: code assertions wherever possible, and at least one LLM judge validated on at least 100
   human labels, with TPR and TNR and their intervals on a held-out split.
5. Component metrics: retrieval recall@5 and MRR on a labelled subset; accuracy given the gold
   chunk; end-to-end accuracy.
6. Baseline and improvements: a measured baseline and at least 2 changes, each with a paired 95%
   interval against the baseline. The test split is used only for the final comparison.
7. Security: an injection suite of at least 30 payloads across documents, tool results and user
   input. Zero leaks under the obedient model stub; benign-task completion reported.
8. Cost and latency: p50 and p95 latency, and cost per 1,000 requests at stated prices.
9. Operations: traces with version ids, and a CI gate (paired comparison with a margin, plus a
   must-pass set) that runs on every change and blocks a seeded regression.
10. Report, at most 4 pages: what failed and how you found it; what each change bought, with
    intervals; what still fails; one claim you could not support.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Eval design | Items written ad hoc, or fewer than 200 | Items from logs, but no stratification, splits or leakage check | Items traced to failures and traffic, segments reported, dev/test split, leakage check passes | As 2, plus a refresh plan and a measured κ on a double-labelled subset |
| Grader validity | Judge unvalidated or substring graders | Judge validated by accuracy or on its own few-shot examples | Code checks where possible; judge TPR and TNR with intervals on held-out labels; pass rate corrected | As 2, plus position and length bias measured and controlled |
| Statistics | Bare numbers | Intervals, but unpaired or computed on the tuning set | Paired intervals on the held-out test set; sample size justified; comparisons counted and corrected | As 2, plus a power analysis done before collecting labels, and clustered errors where items share a source |
| System quality | Retrieval and generation not separated | Component metrics reported without action | Retrieval, gold-context and end-to-end metrics, each change motivated by one of them; cost and latency within the stated budget | As 2, plus a cascade or caching change that cuts cost with a non-inferiority result |
| Security | No injection testing | Suite run against a real model only | Trifecta analysed; controls in code; zero leaks under the obedient stub; benign completion reported | As 2, plus a found-and-fixed exfiltration channel documented with its trace |
| Engineering | Not reproducible | Runs, but versions or traces missing | One command reproduces every number; versions in every trace; CI gate blocks the seeded regression | As 2, plus a nightly drift check on a pinned snapshot |
| Report | Missing or a feature list | Describes what was built | Failures, fixes and gains with intervals; remaining failures; one unsupported claim named | A reader could make the next decision from it without asking you |
