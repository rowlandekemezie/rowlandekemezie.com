# How this school works (`start`)
Phase: 0 · Lessons: 2 · Core hours: 0.7 · Spine hours: 0.7

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-0-3-summary.md`.

## Why this track exists
Most self-taught learners lose weeks to two mistakes: they reread instead of testing themselves, so
what they learn is gone in a fortnight, and they study whatever is loudest instead of what the job
uses. This track fixes both in under an hour: the method (answer first, space reviews, build, grade
yourself honestly) and the map (what each phase gives you and which parts your target role needs).

## What it leaves out, and why
- General study advice (note-taking systems, timers, motivation). None of it changes outcomes as much
  as retrieval and spacing, and the app enforces those for you.
- A history of AI before 2012. One paragraph in `start.map` covers what still matters for the work.
- The placement test itself. It is designed separately; `start.map` ends by sending the learner to
  it, and its result decides which tracks they may skip.
- Productivity and career framing. Roles are previewed here and treated properly in `career.roles`.

## Entry and exit
- Requires: nothing.
- Exit competences: this track maps to no row of `01-outcomes.md` §1 directly. It serves §3
  (Socratic learning), §4 (Retention) and §6 (Engagement): after it, a learner can
  - say why the school asks before it explains and why it schedules reviews the way it does;
  - grade their own recall honestly with Again / Hard / Good / Easy;
  - place any topic on the map and pick the path (spine or elite) for their target role.

## Lessons

### `start.method` — Rereading feels like learning; answering is what works
- Path: spine
- Promise: You can explain why this school makes you answer before it explains, grade your own
  recall honestly, and set a review target your week can carry.
- Minutes: read 12 · practice 8
- Prerequisites: none
- Objectives:
  - O1: Predict which of two study plans gives higher recall after one week (reread vs retrieve,
    massed vs spaced).
  - O2: Compute a card's next interval from its stability and the target retention, given the
    forgetting-curve formula.
  - O3: Choose the honest self-grade (Again / Hard / Good / Easy) for a described recall attempt.
  - O4: Propose changes that cut daily review time and state what each one costs.
- Hook: Two groups study the same prose passage. One rereads it; the other reads it once and then
  writes down everything they remember, several times. Five minutes later the rereaders score
  higher. One week later the testing group recalls roughly 20 percentage points more (Roediger &
  Karpicke 2006, Experiment 2). The lesson opens by asking the learner to predict this result.
- Socratic sequence:
  1. Q: Group A rereads a passage four times. Group B reads it once, then recalls it from memory
     three times. Which group remembers more one week later? Commit before reading on. → Group B.
     Wrong: "Group A, they saw the text four times" → Follow-up: after the fourth reading, which group
     has practised the exact act the test asks for, pulling the text out of memory with the page
     closed?
  2. Q: Right after studying, Group A scores higher. Why would the ranking flip at one week? →
     Rereading builds familiarity that fades fast; recalling strengthens the route back to the memory.
     Wrong: "the test at one week was harder" → Follow-up: both groups took the same test at the
     same delay. What differs between them except how they studied?
  3. Q: You recall a fact today. When is the cheapest time to review it again: tomorrow, or shortly
     before you would forget it? → Shortly before you would forget: a review that was nearly failed
     strengthens memory most and comes least often. Wrong: "tomorrow, to be safe" → Follow-up: if
     you review every fact daily, how many reviews a day will you be doing after you have learned
     1,000 facts?
  4. Q: The scheduler can only guess "shortly before you forget" from your grades. What happens to your
     schedule if you press Good on cards you actually failed? → Intervals grow on cards you do not
     know, so they come back after you have forgotten them. Wrong: "nothing, it is just a label" →
     Follow-up: the next interval is computed from that label. Which cards get pushed furthest into
     the future?
  5. Q: Your review practice mixes math, code and ML cards in one session. Why not drill one track
     at a time? → On the job nobody tells you which chapter a problem comes from; mixing trains the
     choice of method as well as the method. Wrong: "mixing is just for variety" → Follow-up: you
     solved 20 chain-rule problems in a row. On problem 21, did you decide it needed the chain rule,
     or did the chapter decide for you?
- Outline:
  - Fluency is not learning: how familiar the text feels after rereading says little about what you
    will recall next week.
  - Retrieval is the learning event. Socratic questions, inline checks and practice items exist to
    make you pull an answer out, not to grade you.
  - Commit before the reveal. A wrong committed answer followed by its correction is remembered better
    than a skipped one; "Show me" is always there and costs nothing but a note in your record.
  - Spacing: reviewing near the point of forgetting costs the fewest reviews per year of memory.
    The scheduler (FSRS) estimates that point per card from your grades.
  - Stability S is the interval after which recall probability has fallen to 0.9. Target retention
    trades workload against forgetting; above 0.95 the review count climbs steeply.
  - The curve the scheduler uses (FSRS-6) is $R(t) = (1 + F\,t/S)^{-d}$, with decay $d$ a fitted
    parameter and $F = 0.9^{-1/d} - 1$ chosen so that $R(S) = 0.9$. With the default $d = 0.1542$,
    $F \approx 0.980$. Solving $R(t) = r$ for $t$ gives the next interval.
  - Interleaving: reviews mix tracks because the job never says which lesson a problem came from.
  - Building: you own a concept when you can implement it and predict how it breaks. Most lessons
    end in a build with automated checks.
  - The daily shape: reviews first (15 minutes or less), then one lesson. The session ends when both
    are done. No streaks, no points.
- Lab: `forgetting-curve`. Predict first: "Raise target retention from 0.90 to 0.97.
  Does your daily review count rise by about 10%, double, or more than triple?" Then the learner
  drags target retention from 0.70 to 0.97 and watches next intervals and projected daily reviews
  for 300 cards over a year. The result shows the curve turning sharply upward above 0.95.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [numeric] (O2) The scheduler models recall probability $t$ days after a review as
     $R(t) = \left(1 + 0.980\,t/S\right)^{-0.1542}$. A card has stability $S = 20$ days and your
     target retention is 0.8. In how many days is it due? → $t = \tfrac{S}{0.980}\,(0.8^{-1/0.1542} - 1)
     = 66.3$ days (tolerance ±1 day).
  2. [numeric] (O2) Same card, target retention 0.9. When is it due? → 20 days (tolerance ±0.2): this
     formula is built so that $R(S) = 0.9$.
  3. [short design answer] (O4) Your daily reviews have grown to 45 minutes and you have 20. Name two
     changes and the cost of each. → Rubric: (a) lower target retention, e.g. 0.9 → 0.85: fewer
     reviews, more forgotten cards; (b) pause new lessons or lower the new-card cap: slower progress,
     queue shrinks within days. Zero credit for "skip reviews for a week" (overdue cards come back
     as failures and the queue grows) or "press Easy more often" (the schedule then lies).
  4. [choice] (O3) You recalled the answer, but only after 40 seconds and one false start. Grade? →
     Hard. Distractors: Again — Again means you failed to recall; you did recall it. Good — Good
     means recalled with normal effort; a false start is not normal. Easy — Easy is instant recall
     with no effort.
  5. [choice] (O1) You have 60 minutes for one lesson. Which plan gives the best recall at one week?
     → Read once, then three rounds of closed-book recall, checking against the text after each.
     Distractors: Read three times — mistakes fluency for memory. Read once and highlight —
     highlighting involves no retrieval; Dunlosky et al. (2013) rate it low utility. Read once and
     build a concept map with the text open — elaboration with the page open is not retrieval;
     Karpicke & Blunt (2011) found retrieval practice beat concept mapping.
  6. [free recall] (O1) Why does review mix tracks instead of drilling one? → Self-graded against: the
     job does not label problems; mixing trains choosing the method, and spacing comes for free.
- Review cards:
  - Why does testing yourself beat rereading at one week? → Retrieval strengthens the path back to
    the memory; rereading builds familiarity that fades within days.
  - What does a card's stability S mean? → The interval at which predicted recall falls to 0.9.
  - What happens to your workload if target retention goes from 0.90 to 0.95? → Intervals shrink
    from S to about 0.4 S, so roughly 2.5 times the reviews.
  - What would happen to your schedule if you graded failed cards as Good? → Their intervals grow,
    so they return after you have forgotten them; the schedule fills with surprises.
  - When is Hard the honest grade? → Recalled correctly, but with serious effort or a false start.
- Build: none. The first build is in `code.python`.
- Sources:
  - Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves
    long-term retention. *Psychological Science*, 17(3).
  - Karpicke, J. D., & Blunt, J. R. (2011). Retrieval practice produces more learning than
    elaborative studying with concept mapping. *Science*, 331.
  - Cepeda, N. J., et al. (2006). Distributed practice in verbal recall tasks: A review and
    quantitative synthesis. *Psychological Bulletin*, 132(3).
  - Dunlosky, J., et al. (2013). Improving students' learning with effective learning techniques.
    *Psychological Science in the Public Interest*, 14(1).
  - Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning.
    *Instructional Science*, 35.
  - Bjork, E. L., & Bjork, R. A. (2011). Making things hard on yourself, but in a good way:
    Creating desirable difficulties to enhance learning. In *Psychology and the Real World*.
  - Ye, J., Su, J., & Cao, Y. (2022). A stochastic shortest path algorithm for optimizing spaced
    repetition scheduling. *KDD 2022*.
  - open-spaced-repetition, `py-fsrs` 6.x, default parameters (`w20 = 0.1542`) and the forgetting
    curve, checked 2026-12. The app pins one release (decision 1); its defaults replace these.
- Volatile: `verified: 2026-12`, `volatile: true` (C14). FSRS releases and their default parameters (the decay 0.1542 used here) change; the retrieval and spacing results do not.

### `start.map` — Nine words in one model card, and the lesson that teaches each
- Path: spine
- Promise: You can place any AI topic on the school's map, name a prerequisite for it, and choose
  the path for the job you want.
- Minutes: read 15 · practice 8
- Prerequisites: `start.method`
- Objectives:
  - O1: Place a named technique (LoRA, PPO, RAG, BatchNorm, BPE, KV cache) in its phase and name
    one prerequisite lesson.
  - O2: Order a set of lesson ids by prerequisite.
  - O3: Match a target role (ML engineer, AI engineer, research engineer) to the phases it needs in
    depth and the ones it can take at spine depth.
  - O4: Estimate training compute from $C \approx 6ND$ when the formula is given (a preview; derived
    in `llm.scaling-laws`).
- Hook: One line from a 2026-style model description: "a 70B-parameter decoder-only transformer,
  pretrained on 15T tokens, post-trained with SFT and RL with verifiable rewards, served from an
  8-bit quantised checkpoint with a paged KV cache." Every technical term in it is a lesson here.
  By the end of Phase 4 you can also say what its pretraining cost: about
  $6 \times 70\times10^9 \times 15\times10^{12} = 6.3\times10^{24}$ FLOP.
- Socratic sequence:
  1. Q: Before reading anything: sort these twelve terms into the phase where you think each is
     taught: gradient descent, LoRA, attention, KL divergence, PPO, RAG, BatchNorm, BPE, SVD,
     KV cache, diffusion, cross-entropy. → The map fills in and shows each placement. Wrong:
     "gradient descent goes in Phase 3, with neural networks" → Follow-up: linear regression in
     Phase 2 is fitted by gradient descent. Can Phase 2 use a method that is first taught in Phase
     3? Another common miss: "KL divergence goes with RLHF in Phase 4" → Follow-up: KL also appears
     in VAEs (Phase 6) and in distillation. If three phases use it, where does it have to be taught
     first?
  2. Q: LoRA fine-tunes a model by learning a low-rank update to each weight matrix. Which earlier
     idea must you already have to understand "low-rank"? → Matrix rank and the SVD (`math.svd`).
     Wrong: "fine-tuning" → Follow-up: fine-tuning tells you what LoRA is for. Which part of the
     sentence would you be unable to compute with by hand?
  3. Q: A course starts at "call the LLM API" and skips the math. Name a job task that course
     leaves you unable to do. → Anything that needs a mechanism: diagnosing a diverging run, sizing
     GPU memory for a model, judging whether an eval difference is real. Wrong: "nothing, APIs are
     enough" → Follow-up: your fine-tuning loss goes to NaN at step 800. What do you check first, and
     which lesson told you?
  4. Q: Which decays faster: your knowledge of this year's top model, or your knowledge of the chain
     rule? What does that imply for where the hours go? → Model specifics decay in months; the
     foundations do not, so they get the most hours and the map carries an "as of" date. Wrong:
     "learn the newest models first, they matter most" → Follow-up: how many of the models that led
     benchmarks two years ago would you still choose today?
- Outline:
  - Most of current AI is one recipe: a large transformer pretrained on next-token prediction, then
    post-trained, then served or built into a product. Most jobs train, adapt, serve or build on
    such models.
  - The map has ten phases. Later phases reuse earlier mathematics: KL from `math.kl` reappears in
    `llm.rlhf`, `llm.dpo` and `gen.vae`; the chain rule from `math.chain-rule` is `dl.backprop`.
  - Spine, elite, elective: the spine is the minimum to be hired; the elite path is what separates
    the strongest engineers; electives are context you may want.
  - Roles at a glance: AI engineers go deepest in Phases 4–5 and serving; ML engineers in Phases 2–4
    and 7; research engineers in everything through Phase 8. `career.roles` treats this properly.
  - Placement: you may prove a track and skip it. Proof means passing at boss-exam level, not
    having heard of the topics.
  - What the field does not know as of late 2026, stated as open: why scaling laws hold as well as
    they do, how far reasoning gains from RL transfer across domains, whether interpretability
    methods scale to the largest models.
  - The map is dated and versioned. Foundations get the most hours because they decay slowest.
- Lab: Worked prediction on the Map screen (rendered as an island). Predict first: the learner
  sorts the twelve terms from step 1 into phases before the map is revealed; the map then lights up
  each term's real location and draws its prerequisite chain back to `start.method`.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [short design answer] (O3) You are a backend engineer with 10 hours a week, aiming at an AI engineer
     role in six months. Which phases do you take at elite depth, which at spine depth, and what do
     you try to place out of? → Rubric: elite depth in Phases 4–5 (transformers, LLM training at
     spine-plus, engineering and evals); spine depth in Phases 1–3 (cannot be skipped, because
     evals and debugging need them); Phase 7 serving lessons; places out of `code.python`
     if they pass. Fails if it skips Phase 1–3 entirely or plans more than ~260 hours.
  2. [ordering] (O2) Order by prerequisite: `llm.rlhf`, `math.derivatives`, `tf.attention`,
     `dl.backprop`, `math.chain-rule`. → `math.derivatives`, `math.chain-rule`, `dl.backprop`,
     `tf.attention`, `llm.rlhf`.
  3. [numeric] (O4) Using $C \approx 6ND$, how many FLOP does it take to train a 7B-parameter model on
     2T tokens? → $8.4\times10^{22}$ FLOP (tolerance 1%).
  4. [choice] (O1) LoRA is taught in which phase? → Phase 4, Language models (`llm.lora`). Distractors:
     Phase 1 — it uses low rank, but the math lesson is `math.svd`; LoRA itself needs a trained
     LLM to adapt. Phase 5 — fine-tuning feels like product work, but it changes weights, which is
     training. Phase 7 — parameter efficiency sounds like systems, but the method is a training
     technique.
  5. [free recall] (O3) What is the difference between the spine and the elite path? → Self-graded
     against: spine = minimum to be hired; elite = spine plus the lessons that separate the top
     engineers; electives are neither.
- Review cards:
  - What is the "one recipe" behind most current AI systems? → Pretrain a large transformer on
    next-token prediction, post-train it, then serve it or build on it.
  - Why does the school spend most hours on foundations? → They decay slowest and every later phase
    reuses them.
  - What does placing out of a track require? → Passing at boss-exam level.
  - What would happen if you skipped Phases 1–3 and went straight to building with LLM APIs? →
    You could ship demos but could not debug training, size memory, or tell a real eval gain from
    noise.
  - Training compute rule of thumb? → $C \approx 6ND$ FLOP for $N$ parameters and $D$ tokens.
- Build: none.
- Sources:
  - Vaswani, A., et al. (2017). Attention is all you need. *NeurIPS 2017*. arXiv:1706.03762.
  - Kaplan, J., et al. (2020). Scaling laws for neural language models. arXiv:2001.08361.
  - Hoffmann, J., et al. (2022). Training compute-optimal large language models. arXiv:2203.15556.
  - Ouyang, L., et al. (2022). Training language models to follow instructions with human feedback.
    arXiv:2203.02155.
  - DeepSeek-AI (2025). DeepSeek-R1: Incentivizing reasoning capability in LLMs via reinforcement
    learning. arXiv:2501.12948. Peer-reviewed version: Guo, D., et al. (2025). DeepSeek-R1
    incentivizes reasoning in LLMs through reinforcement learning. *Nature*, 645, 633–638.
  - Sutton, R. (2019). The bitter lesson. Essay, incompleteideas.net.

## Boss exam
- Format: a short check of 6 items, about 10 minutes, that gates nothing (decisions C1 and I9). It is not a boss exam: the §6.3 rules of `learning-system.md` apply to boss exams in Phases 1–9. A learner may skip it.
- Blueprint: 3 items from each `start` lesson. No prerequisite track.
- Objectives covered: all of `start.method` and `start.map`.
- Sample items:
  1. [numeric] With $R(t) = (1 + 0.980\,t/S)^{-0.1542}$, $S = 10$ days and target retention 0.95,
     when is the card due? → $\tfrac{10}{0.980}\,(0.95^{-1/0.1542} - 1) = 4.0$ days (±0.1).
  2. [ordering] Order: `math.kl`, `math.entropy`, `math.probability`, `llm.dpo`. →
     `math.probability`, `math.entropy`, `math.kl`, `llm.dpo`.
  3. [choice] You got a card right instantly and are sure you will remember it for months. Grade? →
     Easy. Distractors: Good — Good is for normal effort; this was none. Hard — Hard is for
     effortful success. Again — Again is failure.

## Capstone
None. Phase 0 is a 45-minute orientation; a capstone would test nothing in §1 of the outcomes.
Flagged for the lead in the summary.
