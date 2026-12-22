# Integration pass: the design documents against `decisions.md`

This pass made the design documents follow the lead's rulings in `decisions.md`. Where a document
disagreed with a decision, or with another document, the decision won, and the rest of the
document was brought in line with it. The build team implements these files as written, so every
change below names the decision it applies. Contradictions in files this pass may not edit are
listed in their own section, with what each needs.

Files edited: `learning-system.md`, `labs.md`, `labs/checks/fsrs.js`, `architecture.md`,
`01-outcomes.md`, `verification.md`, the Boss exam sections of the 16 track files, and the three
`curriculum/phases-*-summary.md` files. Not edited: `decisions.md`, `00-brief.md`, `02-voice.md`,
`ui/`, `spec/`, `curriculum/_check/` and `curriculum/README.md`.

## Changes made

### `learning-system.md`

| Section | What changed | Decision |
| --- | --- | --- |
| §0 | `now` is the device's high-water mark of physical clock readings | F1 |
| §1.1, §1.2 | "A whole lesson takes 25–40" replaced by the track files' figures: reading ≤ 25 min, reading plus practice 20–62 min (median 42), builds on top; a learner who stops partway resumes the run | C4; sweep |
| §1.3 | Boss exam when every lesson of the track on the learner's path is learned (each half for a two-exam track); no Phase 0 capstone | U3, V5, C1 |
| §2.3 | Every Socratic event carries `firstStep`; "Revealed is monotone" (any revealing event, previous step revealed, outcome from the earliest); otherwise the table; prose segments follow any lesson run and never fold back; committing never unfolds | F3, F4, F5, V9 |
| §2.4 | `firstStep` added to `SocraticCommitted`, `SocraticFollowUpCommitted`, `SocraticShowMe` | F4 |
| §2.6 | "Immutable once committed" becomes "never replaced by a later commit"; two predictions from two devices are both shown, with the copy V4 gives | F7, V4 |
| §3.2 | Track-file practice labels mapped to kinds; `[free recall]` items become `design`; `recall` stays card-only | R1 |
| §3.7 | `Answered` gains a `challenge` subject and a `lab` context, so a lab challenge has an event now that `labs.md` no longer defines its own | L5, V10 |
| §4.3–§4.5 | Reference pinned to `ts-fsrs` 6.0.1; the five "confirm" points checked against its source (the same-day `max(S', S)` holds for Hard too, so the formula and I-22 now say `G ≥ 2`; `S_MIN` = 0.001); differential tests compare after the library's 8-decimal rounding; "150–200 lessons" replaced by 127 spine and 156 elite | 1, R2; sweep |
| §5.1 | `completedAt` = earliest completion; `placementPassAt` judged on the answers `PlacementFinished` lists, pending until all are present; lab challenges count as practised and graded evidence | F9, F10, L5 |
| §5.2 | The transition table is deleted. The section now specifies the incremental fold: the values kept, when each is set, and fading derived at read time | V1, F8 |
| §5.3 | "Lessons on the learner's path" defined (spine, elite, role route, plus opened elite or elective lessons); passed means every exam of the track; Phase 0 has no capstone | U3, V5, C1 |
| §6.1 | Exam lock reads the exam's scope and in-progress state | U3, V7 |
| §6.2 | Prove a track skips learned lessons; `PlacementFinished` lists its answers | V6, F11, F10 |
| §6.3 | Rewritten: scope and halves above 12 lessons; composition (≥ 2 per lesson, `p = min(7, 24 − 2n)` prerequisite items when the track has any); items lock once committed and the first answer by key counts; navigator by lesson; missed items shown as questions first; "Exams across devices" (the fold counts every complete exam; guards on the start screen; the in-progress copy) | U1, U5, U6, V2, V5, V7, F12 |
| §7 | Track ring closes when every exam of the track is passed | V5 |
| §8.3 | "`now` never goes backwards" paragraph | F1 |
| §8.4 | Example of a failing guard changed from "an `ExamStarted` during cooldown" to a second answer to an exam item | V2, V7 |
| §8.8 | `answerIds` on `PlacementFinished` and `ExamFinished`; `half` on `ExamStarted`; the path setting takes a role | F10, V5, I6 |
| §8.9 | Stale "architecture.md names localStorage" note removed; the device store holds the high-water mark and the sync generation | 3, F1, F2 |
| §8.10 | "Generation" (server deletion makes clients re-send and reset `since`) and "One id, different bytes" | F2, V3 |
| §10 | Every flagged invariant rewritten so it is true and checkable: I-5, I-8, I-12, I-29, I-31, I-32, I-36, I-37, I-39, I-43, I-44, I-52, I-53, I-55, I-61; I-26 moved to property tests, I-30 moved out as guidance. New: I-7b, I-10b, I-12b, I-39b, I-44b, I-44c, I-52b. Numbers kept. Tags follow `verification.md` §6; E2E added as a tag. "What goes in the formal model" replaced by a pointer to `verification.md` | verification §6 |
| §11 | Each question marked with its decision; question 16 added (below) | 1–15 |

### `labs.md`

| Section | What changed | Decision |
| --- | --- | --- |
| §3.1 | After a follow-up the original question is asked again; the explanation waits for the reveal; the §2.3 machine with `MAX_ROUNDS` = 2 | U2 |
| §3.1 rules | "Cannot be changed" replaced by "never replaced by a later commit", with the two-device copy; a rule for asking again | V4, U2 |
| §3.6 | Event payloads removed; points to `learning-system.md` §8 and names the events it uses; the Evidence slugs in §4–§6 are marked as descriptive, to become `lesson#oN` ids | V10 |
| §4.2, §4.4, §7 | "fast-check" becomes an `effect/Arbitrary` property or generator | V10 |
| §5.8 | `parallelism-planner` gets a `1.3b` preset (24 layers, hidden 2,048, 16 heads, vocabulary 50,304, sequence 4,096, recomputation none) for `sys.training-memory` | I1, R6 |
| §6.3 | Forgetting-curve figures recomputed under FSRS-6 (`ts-fsrs` 6.0.1): two reviews; latest schedule days 4 and 34; stability 2.3 → 16.2 → 89.5 days; 75 two-review schedules work. Follow-up moved to day 4 | V8, R2 |
| §8.3 | The stale "Proposals" table replaced by how the ten ids were resolved in the track files; the `training-doctor` row says it now serves a worked prediction | I1, C16 |
| §8.4 | New row for `sys.training-memory` with computed values; the paragraph no longer lists `dl.schedules`, `sys.training-memory` and `safety.sae` as missing modes | R6, C16 |
| §11 | `fsrs.js` row describes the FSRS-6 check | V8 |

`labs/checks/fsrs.js` was rewritten: FSRS-6 constants copied from `ts-fsrs` 6.0.1 with their
source, an exhaustive search over review days instead of a greedy one, and an exit code (non-zero
unless the minimum is 2 and the latest schedule is days 4 and 34). The figures were cross-checked
against the library's own scheduler with fuzz and short-term steps off (S 2.3065 → 16.18 after a
Good on day 4). The labmap blocks in §8 were not touched; `labmap.mjs` output matches them.

### `architecture.md`

| Section | What changed | Decision |
| --- | --- | --- |
| Stack, Tests row | `effect/Arbitrary` first, fast-check as fallback; `verification.md` no longer "in progress" | V10 |
| Socratic structure | `::Ask{step="s2"}`; "Committing an answer appends an event; revealing the step unfolds the next segment" | V9 |
| Tutor paragraph | Offering is for the author (decision 5), with the default; CI blocks on the deterministic tutor checks, not on live evals | 5; verification §7 |
| Sync | Key derivation stated as HKDF to an auth token and the encryption key; the generation rule | 4, F2 |
| Budgets | 3D lab fetched within one viewport of being visible, as `labs.md` says | sweep |

### `01-outcomes.md`

| Section | What changed | Decision |
| --- | --- | --- |
| §5 | Boss exam per track, or per half above 12 lessons, mixing earlier tracks where the track builds on them; capstones for Phases 1–9 | V5, C1 |
| §10 | 3D lab load wording matches `labs.md` and `architecture.md` | sweep |

### Track files and phase summaries

Every Boss exam section now has the same two lines: one exam (or two) of 24 items at about 40
minutes, under `learning-system.md` §6.3, and a blueprint giving the scope on the spine, the elite
path and with electives started, the items per lesson, the prerequisite-track items and their
tracks, and the halves. Each track's own pass marks, durations, retry rules, "closed book"
conditions and item mixes were removed (U1, V5). "Objectives covered" and "Sample items" were
kept.

| Track | Exams on the spine | Halves where the path has more than 12 lessons |
| --- | --- | --- |
| `math` | two | spine `math.vectors`–`math.matrix-calculus` / `math.probability`–`math.kl`; elite adds `math.hessian` and `math.constrained` |
| `dl` | two | spine `dl.mlp`–`dl.normalization` / `dl.residuals`–`dl.language-model`; elite moves `dl.residuals` to the first half and adds `dl.rnn` |
| `ml` | one (12 lessons, all 24 items from `ml`) | elite `ml.linear-regression`–`ml.regularization` / `ml.validation`–`ml.nearest-neighbors` |
| `llm` | one | only with `llm.distillation` started: `llm.pretraining`–`llm.dpo` / `llm.reasoning-rl`–`llm.inference` |
| the other 12 | one | none |

The coding task (`code`), applied task (`ml`) and diagnosis task (`dl`) were dropped from the
exams, each with a line naming the capstone that assesses it. The `career` mock loop is now only
the Phase 9 capstone's deliverable 5 (U1). The phase summaries' exam rows and totals were
recomputed: Phases 0–3 4.7 h of exams and about 122 h in all; Phases 4–5 2.7 h and about 148 h;
Phases 6–9 4.7 h, 203.9 h spine.

### `verification.md`

- Every finding F1–F12 is marked "Status: applied" with the `learning-system.md` sections where it
  now lives, and every §8 question has an "Applied" line.
- §2 states that every committed configuration models the decided rules (none models a rejected
  alternative as its default), that `MachineAgrees` now checks the incremental fold against the
  closed form, and that halves and path scopes are separate scopes under the same rules.
- §6 flags say what was applied; the proposed invariants are mapped to their new numbers.
- §4.9's I-53 row is updated to V5, and §5.4's exam Story plan gains V2, U5 and U6.

## Judgement calls the lead should check

1. **The `start` exam.** C1 calls Phase 0's end a 10-minute check that gates nothing. U1 and V5
   say every boss exam is 24 items and about 40 minutes, all from the track when it has no
   prerequisite track. This pass followed U1 and V5, which gives a 0.7-hour track a 40-minute
   exam of 12 items per lesson. If the lead wants the 10-minute check, `start` needs an exception
   in §6.3.
2. **Self-graded items in exams.** §6.3 scores items by `grade.score`, which is null for a
   self-graded `design` item, and R1 makes about 110 items `design`. Added as
   `learning-system.md` §11 question 16, with the recommendation that exams and placement draw
   only auto-graded kinds.
3. **The role path setting.** I6 and U3 speak of a chosen role's route, but the path setting
   had no role. §8.8 now allows `{ role: RoleId }`. The `custom` path is still undefined anywhere;
   §5.3 treats it as the spine for exam scope.
4. **Lab challenges as `Answered`.** L5 counts a passed challenge as evidence, and V10 removed
   `labs.md`'s own event, so §3.7 gained a `challenge` subject and a `lab` context. The lead may
   prefer a separate event type.
5. **Asking again after a lab prediction.** In a lab, the reveal shows the measured result before
   the follow-up, so the question asked again (U2) is answered with the result on screen. Holding
   the result back until the step is revealed would make the second attempt a real one.
6. **The `1.3b` preset's vocabulary** (50,304) is this pass's choice; it gives the 21 GB of model
   states that `sys.training-memory` practice item 4 states. At micro-batch 1 activations are
   39.1 GB with recomputation none and 6.8 GB without the attention-score term, so the lesson's
   answer depends on the preset's recomputation setting (none, as the lesson's "switch
   recomputation from none to full" implies).

## Contradictions outside this pass's scope

| Where | What | What it needs |
| --- | --- | --- |
| `curriculum/README.md` (generated blocks) | Boss exam column and hour totals use the old exam minutes; spine 481 h and role routes 314–383 h against I6's 477 h and 310–379 h | Run `node curriculum/_check/overview.mjs --write`; exam time falls by about 6.6 h, so the spine total moves to about 474 h, and I6's figures need restating from the regenerated table |
| `curriculum/tf.md` line 6, `llm.md` line 10, `eng.md` line 13, `evals.md` line 12 | Header lines outside the Boss exam section still give the old exam lengths (1 h, 1.25 h) | Change to "about 40 minutes" (two exams for `llm` only with `llm.distillation`) |
| `curriculum/start.md` (C1) | Decision C1's "10-minute check" against the §6.3 exam now in `start.md` | The lead's call, judgement 1 |
| `curriculum/review-phases-0-3.md` | "about 124 hours" for Phases 0–3 | Historical review; leave or annotate |
| `ui/final/README.md`, "Contradictions found" 1–12 | Items 1–3, 5, 6 and 8 are now settled in the documents; 7 (lesson minutes) is settled in `learning-system.md` §1.1. Items 10–12 are inside `ui/` | The UI pass can drop the settled items |
| `00-brief.md` | "Result breakdown by objective" while U6 groups the navigator by lesson | No conflict once §6.3's result shows both, which it now does |
| `labs.md` §4–§6 Evidence lines | Objective slugs (`tf.attention.weights`, `safety.interp.sae`) are not `lesson#oN` ids, and `safety.interp.sae` names the wrong lesson | Map each to the track file's O-number when the lab is built; §3.6 now says so |
| `labs.md` §3.1 against `learning-system.md` §2.1 | A lab's Socratic path has 2–4 questions; a lesson sequence has 3–7 steps (I-41). Not a conflict if a lab path is a separate structure, but neither document says it is | One sentence in `learning-system.md` §2 saying which build checks apply to lab paths |

## Checks run

- `node curriculum/_check/validate.mjs`: 16 track files, 169 lessons, 0 errors, 0 warnings.
- `node labs/checks/fsrs.js`: passes (fewest reviews 2; latest schedule days 4 and 34).
- `node labs/checks/reveal-numbers.mjs`: 10 of 10 checks pass.
- `node curriculum/_check/labmap.mjs` (without `--write`): its three generated blocks match
  `labs.md` §8.
- TLC, `spec/check.sh MasteryGating_exam`: passes, 156,753 states generated, 151,277 distinct,
  depth 11, 37 s; the same counts as `verification.md` §2.

## Which documents now agree

`learning-system.md`, `labs.md`, `architecture.md`, `01-outcomes.md`, `verification.md`, the 16
track files' Boss exam sections and the three phase summaries agree with each other and with every
decision in `decisions.md`, with the six judgement calls above open for the lead. They still
disagree with `curriculum/README.md`'s generated hour and exam figures and with four track-file
header lines, all listed above and all outside this pass's scope.

## Added on 2026-12-22: the `sec` and `inf` tracks

Decisions S1–S8 add two specialism tracks, 15 lessons, two roles and one rubric scale. The figures
above this section describe the pass before them. Each track was written by one author and reviewed
by another who recomputed every number (`curriculum/review-sec.md`, `curriculum/review-inf.md`).

Changed to match: `00-brief.md`, `01-outcomes.md`, `learning-system.md` §5.3, §6.3, §6.4 and §8.8's
path setting, `verification.md` (I-53's generator), `career.md` (two roles), the boss exams of `eng`
and `sys`, eleven capstone rubrics, the phase summaries, `labs.md` §5.13 (`knee`) and §8, and the
map, settings and landing screens.

The build still has to make these. No lesson may claim them before they exist:

- `inf`: three recorded runs of a real engine, graded answers in three precisions, all-reduce
  timings, and the capstone's reference run. Until that run exists, nobody knows whether its price
  target can be met on a real engine.
- `sec`: the vulnerable assistant and its stub model, two weeks of traces, the sealed variants, the
  fake network and resolver, and the three model files.

Checks, all passing: `validate.mjs` (18 tracks, 184 lessons, now also the 25-minute reading limit),
`sec-numbers.py`, `inf-numbers.py`, `labmap.mjs`, `reveal-numbers.mjs`, `fsrs.js`, and the screen
checks, which now also catch map labels that touch.
