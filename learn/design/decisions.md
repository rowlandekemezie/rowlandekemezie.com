# Decision log

Decisions made by the lead during design, with the reason. Items marked **for the author** wait
for Rowland.

## From `learning-system.md` §11

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| 1 | FSRS-6 or FSRS-5 | FSRS-6, pinned to one reference release, and differentially tested against `ts-fsrs` (open-spaced-repetition's TypeScript implementation, npm 6.0.1) | Our scheduler is an Effect-native pure module; the reference implementation is the test oracle, which also covers the formulas the designer wrote from memory. |
| 2 | Personal FSRS parameters | Not in v1 | Needs months of a learner's data; the settings schema already leaves room. |
| 3 | localStorage or IndexedDB | IndexedDB, with checkpoints and compression | ~9 MB of events a year for a daily learner exceeds localStorage's ~5 MB. `architecture.md` updated. |
| 4 | End-to-end encrypted sync | Yes | The server never needs to read progress; the sync key derives the encryption key. |
| 5 | How the AI tutor is offered | **For the author.** Default: bring-your-own-key and local models at launch; hosted endpoint off. | Hosting costs about $60–200 a day per 1,000 active learners. Whether to fund that on rowlandekemezie.com is the author's call. |
| 6 | Mastery needs an auto-graded, unhinted answer ≥ 7 days after learning | Keep. Outcome reworded: 3 days is necessary, not sufficient. | Stronger evidence of durable learning; the outcome was a floor. |
| 7 | Lessons warn, exams lock | Yes | Locking lessons punishes people who know more than the graph assumes; exams are where the claim of mastery is made. |
| 8 | Response time out of ratings | Yes | Too noisy across devices and reading speeds. |
| 9 | 4–6 core cards per lesson, 8 new cards a day | Hold; a load simulation in CI sets the final defaults | The 15-minute daily budget is the constraint; the numbers follow it. |
| 10 | Exam timer pauses when the tab is hidden | Yes, stated on the start screen | Honest and unexploitable enough for self-assessment. |
| 11 | Keep typed answers by default | Yes, encrypted in sync, with a toggle and an erase flow | They are the learner's own notes; erasure must be real. |
| 12 | Placement needs 3 of 3 per lesson | Keep | Skipping material wrongly is expensive later. |
| 13 | Leech threshold 6 | Keep | |
| 14 | Export format id contains the working title | Rename when the name is chosen | |
| 15 | Human review of capstones | Out of scope; the rubric ships in the portfolio export | |

## From `labs.md` §10

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| L1 | Train a small school GPT for the attention and sampling labs | Not for launch. v1 labs run on models computed in the browser from fixed, seeded weights. A ~10M-parameter school model is a post-launch item; its corpus must carry a licence that allows redistributing derived weights, checked before training. | It costs training runs and a data licence review, and no launch lesson depends on it. |
| L2 | three.js or raw WebGL2 | three.js, imported only by the 3D lab chunk. Re-decide if a measured 3D lab chunk exceeds 180 KB gz. | Two labs (and the map's optional 3D view) use 3D; three.js fits the budget and saves us maintaining a renderer. |
| L3 | Third-party data under other licences | Accept permissive and attribution licences (PDDL, CC BY, Apache 2.0, public domain); list each on an attribution page generated from a manifest; files over 1 MB live in R2, not git. No share-alike or non-commercial data inside labs. | Keeps the repository clonable and the licences compatible with reuse. |
| L4 | Who checks external constants | Each constant lives in one module with its source, table or page number, and the date checked. CI fails if a constant lacks a citation. A human checks the cited value before each release that changes it. | CI can catch drift, not a wrong first reading. |
| L5 | Lab challenges as mastery evidence | A passed challenge, done without hints, counts as one auto-graded answer for the objectives it names, the same weight as a practice item. Every lab's predict question becomes a review card. | Mastery stays "auto-graded, unhinted, delayed" across the whole system; no second evidence scale. |

## From the phases 0–3 curriculum

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| C1 | Phase 0 has no capstone | Phase 0 is exempt from the capstone rule. Its 10-minute check gates nothing. | It teaches the method, not a skill a project could show. |
| C2 | `math` and `code` only work interleaved | The recommended order is computed from the prerequisite graph and shown on Today and on each track page; the UI never says "finish track X first". The interleaved order in `phases-0-3-summary.md` is the test fixture for that computation. | The graph already encodes the order; a fixed track order would contradict it. |
| C3 | Where builds run | v1: a local grader. Each build ships as a folder with a starter, public tests (pytest + Hypothesis) and a `grade` command whose result the learner imports into their progress. It is self-reported evidence, marked as such. GPU builds run on the learner's GPU or a free hosted notebook, with the same grader. In-browser Python (Pyodide) for small CPU builds comes after launch. | The repository is open source, so tests cannot be hidden; the grader states that honestly. Running builds on our servers would cost money and attract abuse. |
| C4 | Hours convention | Adopted for every track: reading + practice + build per lesson; core = all lessons, spine = spine lessons; exams and capstones separate. Sent to the other architects. | Totals must add up across tracks. |
| C5 | Scope calls (trees and boosting spine; RNN elite; SVM, k-means elective; and the rest) | Accepted pending the integration critic's review. The voice lint skips Sources sections, because cited titles are not our copy. | |

## From the phases 6–9 curriculum

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| C6 | RLHF (Phase 4) comes before the `rl` track (Phase 6) | Phase 4 teaches REINFORCE with a baseline for the contextual-bandit case (prompt as context, completion as one action, reward at the end) and the KL-regularised objective. `rl` generalises to MDPs, value functions and PPO, and requires that lesson. | The bandit case is the simpler one, so teaching it first is the right order, not a duplication. |
| C7 | No vision or RL row in the outcomes | Added rows for generative and multimodal, reinforcement learning, and systems to `01-outcomes.md` §1. | Every track's exit competences must point at a row that an exam tests. |
| C8 | Career is the heaviest track (39.7 core h, ~80% builds) | Keep. | Getting hired is one of the stated goals, and mock interviews only work as practice done for real. |
| C9 | Trained-model assets for labs and worked predictions | Precompute them from open-weight models whose licence allows redistribution (for example GPT-2 small), with a script in the repository that regenerates them; files over 1 MB go to R2. | Same rule as L1 and L3: reproducible, licensed, not in git. |
| C10 | GPU budgets (≤ 8 h Phase 6, ≤ 12 h Phase 8) and H100-class reference numbers | Keep the budgets. Each GPU capstone states its rented cost at the time of writing and offers a reduced variant that fits a free hosted notebook, graded on the same rubric with scaled thresholds. Datasheet numbers stay as worked examples, labelled "an H100-class GPU", with the mechanism (roofline) as the lesson. | A learner without money must still be able to finish. |
| C11 | New labs `batching-sim` and `activation-patching` | Accepted as tier-2 proposals; the integration pass adds them to `labs.md`. | Both teach something no other lab shows. |

## From the phases 4–5 curriculum

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| C12 | Where Python builds run, and who owns the model adapter | Same as C3: a local grader. The project owns one Python package that holds the grader, a provider-agnostic model adapter and an offline mock model, so every `eng` and `evals` build runs with no API key. Real providers are optional and bring-your-own-key. | One runtime for every build; no server cost; nothing blocked on a paid key. |
| C13 | Reference runs for build checks ("within 0.5% of reference perplexity") | Each reference is produced by a script in the repository, stored with its seed, hardware and date, and pinned per release. CPU references are recomputed in CI; GPU references are re-run by a maintainer before a release that changes them. | A threshold against an unpinned reference is not a test. |
| C14 | Content that goes stale (MCP, provider features, prices) | Lessons carry `verified: YYYY-MM` and `volatile: true` in frontmatter. The build warns when a volatile lesson is more than 12 months past its date. Prices are labelled as examples with their date. | Keeps the volatile parts visible without blocking the build. |
| C15 | `rl.policy-gradient` repeats the bandit case now taught in `llm.rlhf` | The integration pass cuts it to a recap and starts `rl` from MDPs. | Follows C6. |
| C16 | `labs.md` §8 out of date after the curriculum moved lab uses | The integration pass rewrites §8 from the track files. | The track files are the source of truth for which lesson uses which lab. |

## From the curriculum critics

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| R1 | About 110 practice items are labelled `[free recall]`, a kind `learning-system.md` allows only on review cards | They become `design` items (self-graded against a 2–3 criterion rubric, with an exemplar) when lessons are converted to `lesson.md` + `practice.ts`. Other labels map to §3 kinds: derivation-to-number → numeric, find-the-bug → findBug, predict-output → predictOutput, short design → design. The validator reports labels it cannot map. | Keeps one item vocabulary. Self-graded items still never count toward Mastered (I-50). |
| R2 | FSRS-6 decay in `start.method` | 0.1542, confirmed against `ts-fsrs` 6.0.1 (`FSRS6_DECAY`). The lesson's numbers are recomputed from the pinned release's constant at build time. | The lesson teaches the scheduler the app runs. |
| R3 | A pandas or polars lesson | Approved as the elective `code.dataframes`. | Tabular jobs use dataframes daily. |
| R4 | The ~0.5B open-weight model for `llm.lora` | Chosen and pinned when the lesson is built: an instruct model under Apache 2.0 or similar (candidates: Qwen2.5-0.5B-Instruct, SmolLM2-360M-Instruct), licence checked at that time. | Follows C9 and C13. |
| R5 | `evals.contamination` on the spine though only an elite lesson requires it | Keep on the spine. | A job-ready engineer must know a benchmark score can be contaminated. |
| R6 | Lab presets must reproduce the numbers a lesson reveals | Each such lab gets a named preset and a property test that checks the lesson's numbers. | A lesson that says 0.96 and a lab that shows 0.94 teaches distrust. |

## From the curriculum integration

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| I1 | 10 lab ids that lessons use but `labs.md` does not specify, and 13 modes no spec has | A lesson names only specified labs. Each unspecified id is mapped to an existing lab and mode, or replaced by a worked prediction. A missing mode is specified in `labs.md` only when a lesson's Socratic step depends on it. | Every lab a lesson names must be buildable from the spec. |
| I2 | `ml.gradient-descent` says "best stable learning rate", but its counts hold at η = 1/λ_max | Reword the lesson to η = 1/λ_max and keep the preset. | The numbers are right for the rate they were computed at. |
| I3 | `ml.nearest-neighbors` says the d = 2 median ratio is "about 60"; the simulation gives 68–71 | Say "about 70". | Match the lab. |
| I4 | `phases-0-3-summary.md` orders `ml.validation` before its prerequisites | The graph wins: fix the summary's order. | The fixture must agree with the graph it tests (C2). |
| I5 | Math lessons from `math.eigen` on use NumPy | Give them an explicit `code.numpy` prerequisite, and drop the special case for Phase 1 ordering. | An edge in the graph beats a rule outside it. |
| I6 | Is the spine the union of all five role routes? | Yes: the spine (474 h after V5's exam rules) is the default for a learner who has not picked a role. A learner who picks a role gets that role's route, the prerequisite closure of its target lessons (307–376 h), computed, never hand-listed. With the four lessons S2 adds, the spine is 487 h and the seven routes run from 320 to 376 h (`curriculum/README.md`). | The promise is the fastest path to the job the learner wants. |
| I7 | Where the lab number scripts live | Moved to `labs/checks/` with the other 19. | One place for lab checks. |
| I8 | One form for volatile lessons (C14) | In the design files, a line after Sources: ``- Volatile: `verified: 2026-12`, `volatile: true` (C14). <what dates, and what does not>.`` It becomes frontmatter when lessons are converted. | One form the validator and the converter can both read. |

## From the final UI design

| # | Contradiction found | Decision | Why |
| --- | --- | --- | --- |
| U1 | Track files give their own exam lengths and pass marks (math: 70 min, 75%) against `learning-system.md` §6.3 (24 items, about 40 min, 0.80) | The §6.3 rules hold for every boss exam: pass 0.80, every lesson ≥ 0.50, retake after 48 h, answers never touch FSRS. Item count and scope: see V5, which supersedes the count first set here. Track files state the blueprint, not their own rules. The career mock loop is that track's capstone, not a boss exam. | One set of exam rules; a per-lesson floor needs at least two items per lesson. |
| U2 | `labs.md` skips asking the question again after a follow-up | `learning-system.md` §2.3 holds: after a follow-up the original question is asked again, in labs too. `labs.md` §3 is corrected in the integration pass. | One Socratic state machine, which the formal model checks. |
| U3 | "Every lesson in the track learned" would block spine learners on elite and elective lessons | Read as every lesson of the track on the learner's path (spine, or the chosen role's route, plus any elite or elective lesson they started). | Learners must not be blocked by lessons their path does not include. |
| U4 | The judgement asks for a sync-conflict screen; merge is a set union | No conflict screen. The UI says what a merge added ("Merged 31 answers from your laptop"). | There are no conflicts to resolve by construction. |
| U5 | Exam result: show the right answer (§6.3) or keep missed items as questions (judgement) | Question first, with "Try it again, then show the answer". | Retrieval before feedback; the answer is still one action away. |
| U6 | Exam navigator grouped by objective or by lesson | By lesson, matching the per-lesson pass rule. | |
| U7 | "Easy" is banned in the voice guide and is an FSRS grade | Grade names are labels; `02-voice.md` rule 10 now says so. | |

## From verification (`verification.md` §2 findings and §8)

Every finding F1–F12 is accepted with the fix `verification.md` models and TLC passes; the
integration pass writes them into `learning-system.md` and corrects the invariants §6 flags
(I-5, I-8, I-12, I-29, I-31, I-32, I-36, I-37, I-39, I-43, I-44, I-52, I-53, I-55, I-61; I-26 moves
to property tests, I-30 becomes guidance).

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| V1 | §5.2 mastery table disagrees with the §5.1 closed form in four rows (F8) | Delete the table. Implement §5.1 as an incremental fold; derive Fading from (peak, card, now), never store it. | One definition, checked by TLC, is better than two that drift. |
| V2 | An exam item answered twice | The first effective answer by key counts (as I-43); the exam UI locks an item once committed. | Same rule everywhere; deterministic after sync. |
| V3 | I-5 once sync is in the path | (a) for launch: a device that pulls an id it holds with different bytes keeps the smaller bytes, counts it in diagnostics and tells the learner, with an export link. Move to AES-GCM-SIV with the id as associated data if the diagnostic ever fires in the wild. | The case needs corruption; detection is cheap, and corruption cannot spread through the server. |
| V4 | A prediction shown on one device is replaced after sync (F7) | Show both: "You predicted 0.3 here and 0.7 on another device first. The result is compared with 0.7." §2.6 says "never replaced by a later commit" instead of "immutable". | Convergence needs one winner; honesty needs the learner to see it. |
| V5 | Exam composition (I-53), superseding U1's item count | 24 items, about 40 minutes. At least 2 items for every lesson in the exam's scope; up to 7 from prerequisite tracks when they exist, otherwise all from the track. A track with more than 12 lessons on the learner's path has one exam per half. Pass rules as U1. | Keeps the per-lesson floor meaningful and every exam the same length. |
| V6 | Prove a track lets placement answers alone reach Retained (F11) | Prove a track skips lessons already learned, as Test out does. | Keeps placement as real evidence without double counting. |
| V7 | An exam started offline on two devices (F12) | Enforce the cooldown and one-exam rule on the start screen against the events the device holds; the fold counts every complete passing exam (monotone). The start screen says "An exam is in progress on another device" when it sees an unfinished one younger than the time limit. | A pass must never be revoked by a sync. |
| V8 | FSRS version in the forgetting-curve lab | FSRS-6 throughout `labs.md`; recompute its figures from the FSRS-6 defaults (`ts-fsrs` 6.0.1). | Decision 1 and R2. |
| V9 | `architecture.md` describes the `unfoldOnCommit` mutant as the design | "Committing an answer appends an event; revealing the step unfolds the next segment." | A wrong answer shows a follow-up and keeps the segment folded. |
| V10 | Lab event names in `labs.md` §3.6 | `learning-system.md` §8 owns the schema; `labs.md` points to it. "fast-check test" becomes "an `effect/Arbitrary` property". | One event schema. |

## From the integration pass (`integration.md`)

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| I9 | V5 would give Phase 0 a 24-item exam over a 45-minute orientation | Phase 0 keeps a 6-item, 10-minute check that gates nothing. It is not a boss exam; §6.3 governs boss exams in Phases 1–9. | C1 already exempted Phase 0; a 40-minute exam on two short lessons tests nothing. |
| I10 | Self-graded `design` items have no exam score (`learning-system.md` §11, question 16) | Boss exams and placement draw only auto-graded items. `design` items stay in lessons, practice and capstones. | An exam score must not rest on self-grading (I-50). |
| I11 | The path setting's `custom` value is undefined | No `custom` in v1. The path is `spine`, `elite` or one of the roles (five then; seven since S5). | Every path must be computable from the graph; a hand-picked path is not. |
| I12 | A lab-challenge `Answered` event, added to support L5 | Accepted. | L5 needs the evidence recorded like any other graded answer. |
| I13 | In labs, the result is already on screen when the question is asked again | Accepted: in a lab the re-ask records the learner's revised answer with the evidence in view. The re-ask still happens (U2). | The lab is the evidence; hiding it would be artificial. |
| I14 | The `1.3b` preset's vocabulary (50,304) | Accepted. | A multiple of 64, as real models pad it. |

## Two specialism tracks: `sec` and `inf`

The author approved both on 2026-12-22 and asked for separate tracks. A learning domain here means:
it answers a question no other field owns, has its own knowledge and methods, is proved by its own
kind of work, keeps its core when tools change, and employers recognise it. AI application security
meets all five. Inference engineering meets them more narrowly: most of its knowledge is ML systems
applied to serving.

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| S1 | Where do the tracks go? | `sec` (AI application security) in Phase 5 after `evals`; `inf` (Inference engineering) in Phase 7 after `sys`. `sec` is a domain; `inf` is a specialism of ML systems. Security asks what an attacker can make the system do; `safety` asks whether the model itself behaves. | Each sits where its prerequisites end. |
| S2 | What joins the main path? | Four lessons: `sec.identity`, `sec.sandbox`, `inf.engine`, `inf.load-testing`. The rest are `elective`, and all of them are on the matching role route. | Anyone who ships an agent needs the first two; anyone who claims serving skill has run and measured a real engine. |
| S3 | A 24-item exam over two lessons is meaningless | A specialism track has its own boss exam once at least 3 of its lessons are on the learner's path. Below that, its lessons join the scope of its host's exam: `sec` → `eng`, `inf` → `sys`. A lesson from another track that a role's route names (S5: `safety.red-teaming`) joins the specialism's exam. The two-exam rule above 12 lessons then applies as usual. | Keeps §6.3 as one rule set and leaves no main-path lesson unexamined. |
| S4 | Does each specialism get a capstone? | Yes, a track capstone under `## Track capstone`. A phase still has exactly one phase capstone, and completing a phase never needs a track capstone. The `inf` one needs 10 GPU hours, about $25 at the example price, or its free-notebook variant. | C1's "one per phase" stays true. |
| S5 | Roles | Two are added: AI security engineer (leads with the `sec` track capstone, Phase 5, Phase 7, with `safety.red-teaming`) and Inference engineer (the `inf` track capstone, Phase 7, Phase 4). Routes are computed, as in I6. | A specialism without a route is a list of electives. |
| S6 | Tools and attacks change fast | Every lesson that depends on a tool's behaviour or a current standard carries C14's volatile line. Builds check a property or a measurement, never a vendor's flag names. Numbers that come from a simulator are labelled as simulated where the learner sees them. | The core must outlast the tools. |
| S7 | `safety.red-teaming` required `safety.alignment`, and through it all of `rl` | It requires `llm.rlhf` instead. | The lesson uses nothing from `safety.alignment`; it needs to know what safety training does, which `llm.rlhf` teaches. The old link put 5 reinforcement-learning lessons on the security route for no reason. The spine order doesn't change. |
| S8 | Capstone rubrics used two scales and five pass rules | One of each, as `learning-system.md` §6.4 already said: levels 0 missing, 1 partial, 2 meets, 3 exceeds; complete at 2 or more on every criterion. The old level 3 is the new 2, and the level descriptions stay. | The app has one submission form. Four capstones (`rl`, `sys`, `research`, `career`) used to pass work with a criterion below "meets". |

## Open for the author

- **Name.** Working title "Zero to Frontier". The directions propose **Margin** (A), **Derive** (B)
  and **Charted** (C). The UI judge recommends **Derive** (`ui/judgement.md`, "Name"); trademarks and
  domains are not checked. Mockups use Derive from one constant, so a rename is one change.
- **Tutor hosting** (above).
- **Content license.** Proposal: CC BY-SA 4.0 for lessons, MIT for code.
- **Repository.** Recommendation: a new repository, served at `rowlandekemezie.com/learn` by a
  Worker route.
