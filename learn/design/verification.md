# Verification

This document says how the school checks its learner-progress logic, and what each kind of
check leaves unchecked. It covers the TLA+ models (model-checked; results below), the design of the
model-based tests (MBT) that drive the real implementation against a reference model, the
property-based test (PBT) catalogue for every pure module, the `Story.explore` plans for the
interactive components, the traceability of invariants I-1 to I-66 (`learning-system.md` §10), and
the CI gates. It meets `01-outcomes.md` §11.

Everything reported as run was run for this document, on 4 CPUs, with TLC (`tla2tools.jar` build 2026.12.16, rev 7c00e6c), Java 21,
Effect 4.2.1, `@effect/vitest` 4.2.1 and Vitest 5.1.2. The files:

| Path | What it is |
| --- | --- |
| `spec/*.tla`, `spec/*.cfg` | The models and the configurations that pass. These are the CI model checks. |
| `spec/MC_*.tla` | Function-valued constants, which `.cfg` files cannot express. |
| `spec/mutants/*.cfg` | Configurations expected to fail: one injected bug per model (`MUTANT`), and each place where `learning-system.md` as written fails (`FINDING Fn`). The first line of each says which check should fail. |
| `spec/check.sh` | Runs every configuration and mutant in a temporary copy and fails if a configuration fails or a mutant passes (§2.7). |
| `verification-poc/` | A runnable demonstration of the MBT approach with Effect 4 tooling (§3.8). |

The committed specs are the corrected ones. Where the design documents are wrong, the
corrections are switches in the model (`Fixes`, `PassRule`, `HoldBackClock`, `Recover` and
others), the passing configurations use the corrected setting, and a `FINDING` configuration
reproduces the failure of the text as written. §2.6 lists every finding with its counterexample
and the change to `learning-system.md`. The lead accepted every change (`decisions.md`, V1–V10),
and the integration pass wrote each into `learning-system.md`; §2.6 and §8 say where each now
lives.

## 1. Seven layers, and the gap each one leaves

No single technique checks this system. A model checker explores every interleaving of a few
events but never runs our code. A property test runs our code on thousands of inputs but only
checks the properties someone wrote. A browser test runs everything but only along the paths it
was given. Each layer below exists because of a gap in the one before it.

| Layer | What it checks | Runs against | What it cannot see |
| --- | --- | --- | --- |
| 1. TLC on TLA+ models | Every interleaving of appends, partial syncs, clock drift, retries and server expiry, for 2–3 devices and 3–6 events; every Socratic and mastery rule against its invariants | The specification, not code | Our TypeScript. Anything beyond the bounds. Real FSRS numerics (the models use an abstract card). Time at finer grain than a learning day. |
| 2. Model-based tests | That the real `domain` fold, `ProgressStore` (over an in-memory IndexedDB) and sync client, driven by generated command sequences on simulated devices, agree with a TypeScript reference model after every command | Real code, simulated clocks and network | Real IndexedDB and browser storage eviction. Real network timing. The UI. Whether the reference model matches the TLA+ (closed by replaying TLC traces, §3.6). |
| 3. Property-based tests | Algebraic and numeric properties of every pure module: merge, HLC, codec, fold, FSRS (differential against ts-fsrs 6.0.1), queue, mastery, grading, matching, renderer, curriculum graph, lab math | Real pure functions | Integration between modules. Any property nobody wrote down. |
| 4. `Story.explore` (Effect UI) | Every reachable state of each interactive component, across message orders and command outcomes, to a bound, against invariants on the Model and the view | Real components, no browser | Layout, CSS, focus order, real event timing, screen readers. |
| 5. Build-time content validation | That every lesson, item, Socratic sequence, island and formula is well-formed (`architecture.md`, "Build-time validation") | The content | Whether the content is right. A well-formed wrong answer key passes. |
| 6. End-to-end and Lighthouse | A real browser: a lesson, a review, an export and import, a sync between two browser contexts against `wrangler dev`, and the performance budget | The built site | Breadth. Each path is one path. |
| 7. Tutor eval suite (§9.8) | Statistical behaviour of the optional AI tutor | A live model, or recorded replies | Guarantees. It measures rates, not certainties; I-61's guarantee comes from the leak filter (layer 3), not from the eval. |

The layers overlap on purpose. Convergence (I-7) is checked by TLC on the protocol, by MBT on the
implementation, and by one e2e sync test in a browser. A bug has to slip past all three to ship.

What none of the layers covers, stated so nobody assumes otherwise:

- **Pedagogy.** Nothing here shows that the Socratic sequences teach. That is the job of the
  content review and the learner data the school does not collect in v1.
- **Content truth.** A lesson that states a wrong number passes every check unless a lab
  reproduces the number (`labs.md` §8.4 lists the numbers a lab must reproduce; those are tested).
- **Bounds.** TLC results hold for the bounds in §2. The bounds are chosen so every counterexample
  found so far appears inside them (the longest, F8's fading row, needs 9 steps), which is evidence, not proof,
  that larger instances add nothing.
- **The browser's storage policy.** IndexedDB can be evicted under storage pressure. The design
  answers that with export and sync, not with a test.

## 2. What TLC checked

Five modules, twelve committed configurations, thirty mutants. TLC 2026.12.16 (rev 7c00e6c) on
Java 21, 4 CPUs, `-workers auto`, breadth-first, so every counterexample below is a shortest one.
Every committed configuration reports "No error has been found"; every mutant fails on the check
its first line names. `spec/check.sh` reruns all of it (§2.7).

| Config | Bounds | Generated | Distinct | Depth | Time |
| --- | --- | --- | --- | --- | --- |
| `SyncConvergence.cfg` | 2 devices (one a unit behind), 4 events: pass, fail, both values of a setting; checkpoints on device 1 | 27,500,219 | 5,575,463 | 12 | 6 min 02 s |
| `SyncConvergence_clocks.cfg` | 3 devices: one drifts and steps back, one exact, one 3 units ahead (beyond `MAX_FUTURE` = 2); 3 events | 3,325,183 | 567,945 | 14 | 30 s |
| `SyncConvergence_undo.cfg` | 2 devices, 4 events: reviews, retractions of any review (valid or not), unknown event types | 7,881,343 | 2,158,505 | 12 | 1 min 44 s |
| `SyncConvergence_edge.cfg` | 3 devices, one exactly `MAX_FUTURE` ahead; 3 events | 3,560,591 | 610,217 | 14 | 34 s |
| `SyncProtocol.cfg` | 3 devices (2 syncing, 1 export-only), 3 events, pages of 1 row, 1 server expiry, lost acknowledgements | 23,904,914 | 2,883,672 | 24 | 37 s |
| `SyncProtocol_live.cfg` | as above, with fairness, checking liveness | — | 2,883,672 | — | 2 min 14 s |
| `MergeAlgebra.cfg` | every store over 3 ids and 3 byte strings: 64 stores, 4,096 pairs, 262,144 triples | 2 | 1 | 1 | 4 s |
| `SocraticLesson.cfg` | 2 devices, 2 steps, `MAX_ROUNDS` = 2, two lesson runs and a repair run, 5 events | 5,907,489 | 2,643,729 | 11 | 5 min 57 s |
| `MasteryGating.cfg` | 1 objective, days 0–4, 5 events: Socratic, completion, graded, self-graded, wrong, suspension; incremental fold checked against the §5.1 closed form | 1,812,731 | 1,812,731 | 10 | 5 min 50 s |
| `MasteryGating_two.cfg` | 2 objectives in one lesson, days 0–4, 4 events: completion, graded, hinted, self-graded | 328,361 | 328,361 | 9 | 1 min 02 s |
| `MasteryGating_placement.cfg` | 1 objective, days 0–3, 5 events, two placements: correct, wrong, finished | 109,170 | 109,170 | 9 | 25 s |
| `MasteryGating_exam.cfg` | 1 objective, days 0–4, 6 events, two exams; a second device can run a whole exam offline | 156,753 | 151,277 | 11 | 44 s |

(`MergeAlgebra` has one state: the stores are quantified inside the invariants, not explored as
behaviours. The liveness run reports no generated count or depth. `MasteryGating.cfg` took 5 min
08 s alone; the 5 min 50 s run shared the CPUs with another TLC job. A rerun of
`SyncConvergence.cfg` through `check.sh` reproduced its counts exactly.)

Every committed configuration models the rules the lead decided: `HoldBackClock = "hwm"`
(`SyncConvergence`), `Recover = TRUE` (`SyncProtocol`), `RevealRule = "monotone"`,
`FirstRule = "declared"` and `SegmentRule = "union"` (`SocraticLesson`), and `PassRule = "listed"`,
`CompletedRule = "min"`, `ExamRule = "monotone"`, `PlaceLearned = FALSE` and all four `Fixes`
(`MasteryGating`). None models a rejected alternative as its default; the rejected values live
only in `spec/mutants/`. One reading changed after V1: the variable `mc` in `MasteryGating.tla` is
the deleted §5.2 table with all four corrections on, which computes the same values as the
incremental fold now in `learning-system.md` §5.2, so `MachineAgrees` checks that the incremental
fold equals the closed form (I-44c). The model has one exam scope (`Track`). A learner's path and
the two halves of a long track (`learning-system.md` §6.3) are separate scopes under the same rules,
so the model covers each; the I-53 property test (§4.9) covers how scopes are built.

What "checked" means here: within these bounds every reachable state satisfies every invariant and
every behaviour satisfies every property. The bounds are small on purpose. The bugs these models
exist to catch (order dependence, a stale cache, a clock that runs backwards, a rule that reads one
event where it should read a set) need two devices and three or four events to show, and every
mutant below shows its bug in a trace of ten states or fewer. Larger bounds run nightly (§7.2).

### 2.1 `SyncConvergence`: delivery in any order converges

**Covers** §8.3 and §8.4: HLC stamps from physical clocks that drift, step back and run ahead;
delivery of any event a device holds to any other device, one at a time, in any order, repeated
(a superset of what pull, push, export and import can do); the staged fold (decode, hold back,
retract, resolve settings by last writer, fold in key order), computed the way an implementation
would, from a checkpoint when one is valid. The fold is abstract but order-sensitive: one card
whose stability rises on a pass by an amount that depends on a learner setting and on the time
since its last review, and falls on a lapse.

**Checks:** `TypeOK`, `Convergence` (I-7), `DeriveIsFunctionOfSet` (I-6, I-8, I-14),
`Immutable` (I-13), `HoldBackTick` (I-15), `UndoIsRemoval` (I-28); properties `NoLoss` (I-10),
`ClockAboveVisible` (I-12) and `OwnAppendsIncrease` (proposed, F1).

**State constraint:** `created ≤ MaxEvents`; true time 0..2; HLC counter 0..1; stability capped at 4.

| Mutant | Fails | Shortest trace | States |
| --- | --- | --- | --- |
| `arrival`: fold a late event on top of the cache | `DeriveIsFunctionOfSet` | device 1 appends a fail at w0; device 2 (a unit behind) appends a pass at w−1; device 2's event reaches device 1, which folds fail then pass where the spec folds pass then fail | 395 |
| `nodigest`: use a checkpoint without checking its digest | `DeriveIsFunctionOfSet` | device 1 appends a pass and checkpoints after it; device 2's pass, stamped earlier, arrives and is ignored | 2,527 |
| `nosettings`: ignore the settings hash | `DeriveIsFunctionOfSet` | two passes, a checkpoint, then a setting change: the checkpointed state was folded with the old setting | 1,694 |
| `tickown`: the clock ignores received events | `ClockAboveVisible` | device 2 appends, its event reaches device 1, device 1 stamps its next event below it | 663 |
| `tickheld`: the clock counts held-back events | `HoldBackTick` | device 3 (3 units ahead) appends; its event reaches device 1, whose next stamp jumps to it | 180 |
| F1 `rawclock`: hold back against the raw clock (§8.3 as written) | `OwnAppendsIncrease` | §2.6 | 33,199 |

The `arrival` trace is the PoC's fixed test case (§3.6, §3.8).

### 2.2 `SyncProtocol`: the server, outbox and cursor deliver everything

**Covers** §8.10 and §8.11 with events as opaque ids (SyncConvergence already shows that any
delivery order gives the same derived state). The server keeps rows in insertion order and
inserts an id only if it is new; a device pushes from its outbox one id at a time and the
acknowledgement can be lost; a device pulls a page after its cursor; devices import each other's
export files; a device that never turned sync on can still be exported from; the server may delete
every row after 400 idle days, which starts a new generation.

**Checks:** `TypeOK`; `CursorSafe` (no cursor passes a row the device has not received);
`OutboxSafe` (every event a syncing device holds is on the server or in its outbox);
`ServerSound`; `ServerNoDuplicates`; property `NoLoss`. `SyncProtocol_live.cfg` checks
`EventuallyDelivered` under weak fairness of push, pull and resync.

| Mutant | Fails | Shortest trace | States |
| --- | --- | --- | --- |
| `globalhead`: the pull response sets the cursor to the server head, not the last row returned | `CursorSafe` | device 1 creates two events and pushes both; device 2 pulls a page of one row and its cursor jumps to 2 | 592 |
| `importnooutbox`: imported events are not queued for push | `OutboxSafe` | device 1 creates an event; device 2 imports device 1's file | 25 |
| the same, for liveness | `EventuallyDelivered` | device 3 (sync off) creates an event and device 1 imports it; device 1 pushes only what it created, so device 2 never receives the imported event | 26,686 |
| F2 `norecover`: no re-push after a server expiry (§8.10 as written) | `OutboxSafe` | §2.6 | 497 |

### 2.3 `MergeAlgebra`: union with smaller bytes winning is a semilattice

**Covers** §8.6 exhaustively over a small universe: all 64 stores over 3 ids with 3 possible byte
strings each (or absent), every pair and triple.

**Checks:** `Commutative` (I-1), `Associative` (I-2), `Idempotent` (I-3), `Inflationary` (I-4),
`SmallerWins` (I-5), `OrderFree` (folding `merge` over any order of a list of stores gives the
same store).

| Mutant | Fails | Note |
| --- | --- | --- |
| `keepleft`: on a conflict each side keeps its own bytes | `Commutative` | |
| `keepnewer`: on a conflict the larger bytes win | `SmallerWins` only | Larger-wins is also a semilattice, so I-1 to I-4 hold. I-5 is the only check that pins the rule; without it two builds with different rules would each pass. |

### 2.4 `SocraticLesson`: steps, follow-ups, predictions and unfolding across two devices

**Covers** §2.3 and §2.6, and the lesson view's unfolding (`architecture.md`). Each device's UI
shows what its own fold derives and appends only what that state allows. Events reach the other
device one at a time in any order, so a device can hold a later step's answer before an earlier
one's, and both devices can answer the same step offline. Three rules in §2.3 can be read two ways;
each is a switch, and the counterexamples in §2.6 (F3, F4, F5) decide between them. The committed
configuration uses the proposed reading of all three.

**Checks:** `NoRevealWithoutCommit` (I-35), `FollowUpMatchesAnswer` (I-36 restated, F6), `Order`
and `SegmentsInOrder` (I-37), `RoundsBounded` (I-38), `FirstPredictionWins` (I-43); properties
`RevealStable` (I-39), `SegmentsStable` and `FirstStepStable` (proposed). `WithPrediction` is off in
the committed run to keep it under 6 minutes; F7 turns it on.

| Mutant | Fails | Shortest trace | States |
| --- | --- | --- | --- |
| `unfoldOnCommit`: the UI unfolds the next segment on any commit, right or wrong | `SegmentsInOrder` | device 1 commits a wrong answer to step 1 of run a; the segment after step 1 unfolds | 15 |
| `otherFollowUp`: every wrong answer gets the generic follow-up | `FollowUpMatchesAnswer` | device 1 commits wrong answer w1; the follow-up shown is the one for "other" | 12 |
| F3 to F7 | see §2.6 | | |

### 2.5 `MasteryGating`: mastery, placement and exams over every subset of the evidence

**Covers** §5.1 (the closed form), §5.2 (the incremental fold, run event by event beside it; the
model's `mc` is the old transition table with its four corrections, which computes the same
values), §6.1 to §6.3 (gating, placement, exams). Time is whole learning days; the 3-day and 7-day gaps are
scaled to 1 and 2 days so the rules fit in four days. Each objective has one abstract card whose
stability is a small integer; recall counts as low once more than `FadeK · S` days have passed
since its last review. The event set only grows. Partial sync is checked directly: the
monotonicity checks quantify over every subset of the event set, because a replica can hold any
subset of another replica's events. In the exam configuration a second device can run a whole
exam offline and deliver it at once.

**Checks:** `TypeOK`; `PeakMonotone` (I-44); `LevelsNest` (I-45); `MasteredNeedsGradedLater` and
`LessonMasteredNeedsReview` (I-46, I-50); `FadingNeedsRetained` (I-47); `SocraticFree` (I-40);
`PlacementLearns` and `PlacementNeverAlone` (I-55); `DueAfterReview` (I-18); `SuspendedNotQueued`
(I-33); `MachineAgrees` (§5.2 equals §5.1, I-44c); `ExamCooldown` and `OneExamAtATime` (I-52 as
first written, meaningful only under the rejected `ExamRule = "guarded"`); `ExamNeedsLearned`, `AvailableNeedsLearned` (I-49); `AbandonedHasNoEffect`;
`TrackPassedMonotone` (I-52b); properties `DisplayDropsOnlyByFading` (I-44b),
`FadingMonotoneInTime` (I-48) and `ExamStartGuarded` (I-52 restated). Each configuration lists the checks that apply to it.

The committed configurations switch on the four corrections to the old §5.2 table (`Fixes`), take
`completedAt` as the earliest completion, read placement and exam results from the answers listed
in the finishing event, and count exams by the decided rule. §2.6 shows each of those choices
failing the other way.

| Mutant | Fails | Shortest trace (day.sequence) | Distinct | Time |
| --- | --- | --- | --- | --- |
| `retaingap`: Mastered checks the 1-day gap instead of the 2-day gap | `MasteredNeedsGradedLater` | complete 0.0, graded 0.1, tick, graded 1.0: Mastered one day after learning | 3,100 | 2 s |
| `nocooldown`: the start screen skips the cooldown | `ExamStartGuarded` | graded 0.0, complete 0.1, exam x1 starts 0.2 and finishes failed 0.3, exam x2 starts 0.4 | 938 | 2 s |
| F8 (four rows), F9, F10, F10b, F11, F12 | see §2.6 | | | |

All eleven MasteryGating mutants were rerun against the final module on 18 December; each failed
on its named check.

### 2.6 Findings: where the documents as written fail, and the change each needs

A finding is a mutant whose "bug" is the text of `learning-system.md` as written. Each was found
by TLC with the text modelled as a switch, and each change is the switch's other value, which
the committed configuration checks. Traces are TLC's shortest. The lead accepted every change
(`decisions.md`, "From verification"); "Status: applied" names the section of `learning-system.md`
where it now lives.

**F1. Hold-back against the raw clock lets a device's own events go backwards (§8.3).**
`sync_F1_rawclock` fails `OwnAppendsIncrease`, 33,199 states. Device 3, exactly `MAX_FUTURE`
ahead, appends at w2; its event reaches device 1, which adopts it and stamps its own next event
(2, 1). Device 1's clock is then stepped back one unit. Its own event at w2 is now beyond
`now + MAX_FUTURE` on the raw clock, so it is held back, and device 1's next stamp ignores it:
the new event sorts before one the same device made earlier. I-12 still holds, because it only
speaks of non-held-back events. *Change:* hold back against a persisted high-water mark of the
device's physical clock (`max` of every reading), and add I-12b: a replica's own appends have
increasing keys. Status: applied in `learning-system.md` §0 and §8.3 (`now` is the high-water
mark) and §10 (I-12b); `HoldBackClock = "hwm"` in every committed config.

**F2. A server expiry strands events in no outbox (§8.10).** `proto_F2_norecover` fails
`OutboxSafe`, 497 states. Device 1 creates an event and pushes it; the acknowledgement clears it
from the outbox; the server deletes the key's rows after 400 idle days; device 1 syncs again. The
event is on device 1, not on the server, and not in any outbox, so a new device never receives
it. *Change:* the server returns a generation number that changes on deletion; a device that sees
a new generation puts every event it holds back in its outbox and resets its cursor. Status:
applied in `learning-system.md` §8.10 ("Generation") and §10 (I-7b, I-10b); `Recover = TRUE` in the
committed configs, which pass `OutboxSafe` and `EventuallyDelivered`.

**F3. The sequential reveal un-reveals a step after a sync (I-39, §2.3).** `soc_F3_sequential`
fails `RevealStable`, 3,730 states. Device 1 answers step 2 of a repair run wrong at round 0
(k1) and wrong again at round 1 (k2). Only k2 reaches device 2, which answers round 0 correctly
(k3) and shows the step revealed. Then k1 arrives: in key order the machine takes k1 and k2 as
rounds 0 and 1 and ignores k3 as a round already passed. The step folds back to unrevealed on a
screen that showed the answer. *Change:* a step is revealed
once the device holds any revealing event for it (the expected answer, Show me, or the
last-round commit) and its previous step is revealed. Status: applied in `learning-system.md`
§2.3 ("Revealed is monotone") and I-39; `RevealRule = "monotone"`.

**F4. A run's first step taken from its earliest event (I-37, §2.3).** `soc_F4_earliest` fails
`Order`, 173 states. Device 1 commits step 2 in a repair run, then steps 1 and 2 in lesson run a.
Only the last event reaches device 2, which takes run a's first step to be 2 and asks step 2
before step 1. *Change:* every Socratic event carries its run's first step. Status: applied in
`learning-system.md` §2.3, §2.4 (`firstStep`) and I-37, I-39b; `FirstRule = "declared"`.

**F5. Prose that follows the current run folds back (§2.3).** `soc_F5_current` fails
`SegmentsStable`, 183 states. Device 1 reveals step 1 of lesson run a, then starts repair run r on
step 2. The current run is now r, which has not revealed step 1, so the lesson text after step 1
folds back. *Change:* a segment stays unfolded once any lesson run has revealed its step. Status:
applied in `learning-system.md` §2.3 ("Prose segments") and I-37, I-39b; `SegmentRule = "union"`.

**F6. I-36 as written fails with two devices (I-36).** `soc_F6_latest` fails
`FollowUpMatchesLatest`, 15,732 states. Device 1 answers "other" at round 0 (k1) and gets the
generic follow-up (k2), then answers w1 at round 1 (k3). Device 2 receives k3 and commits w1 at
round 0 (k4). When k1 arrives, the latest commit at round 0 is k4 (w1), but the follow-up k2 was
for "other". *Change:* restate I-36 as "some effective commit at round r − 1 matched w". The
model checks that form (`FollowUpMatchesAnswer`) and it holds. Status: applied in
`learning-system.md` I-36.

**F7. A prediction a device showed can be replaced (§2.6).** `soc_F7_prediction` fails
`PredictionStable`, 113,002 states, 7 s. Device 1 commits the expected prediction; device 2,
offline, commits w1 and shows it; device 1's commit arrives with the smaller key and becomes the
effective prediction on device 2. I-43 (first by key wins) holds and is needed for convergence; the
promise that a prediction "is immutable once committed" does not survive two devices. *Change:*
open question 4. Status: applied (decision V4) in `learning-system.md` §2.6 ("never replaced by a
later commit"; both predictions shown) and I-43; `labs.md` §3.1 follows.

**F8. The §5.2 table disagrees with the §5.1 closed form in four places.** Each fails
`MachineAgrees` with one correction switched off:

| Row | Trace | Closed form | Table |
| --- | --- | --- | --- |
| Row 1 catches answers | graded answer 0.0 on an unseen objective | Practised | Learning: row 1 ("any event that touches o") matches first, so row 2 never fires |
| `LessonCompleted` overwrites `learnedAt` | tick, complete 1.0, graded 1.1, tick, complete 2.0, graded 2.1 | Retained (`learnedAt` = 1) | Practised: the second completion moved `learnedAt` to 2 |
| Fading held as a state | graded 1.0, complete 1.1, tick, wrong 2.0, graded 2.1 (Retained), ticks to day 4 (low recall, Fading), suspend 4.0 | not fading: a suspended card has no recall to fall | still Fading: no row leaves it on a suspension |
| Row 3 never fires for a passing placement | placement answer 0.0, placement finished 0.1 (pass), tick, graded 1.0 | Retained (`learnedAt` = 0) | Practised: the placement answer already moved the objective to Practised by row 2, row 3 needs `Unseen` or `Learning`, so `learnedAt` is never set |

Distinct states: 20, 7,282, 907,174 (3 min 55 s) and 1,653. *Change:* delete the table and
implement §5.1 incrementally, deriving fading at read time (open question 1). Status: applied
(decision V1): the table is deleted, and `learning-system.md` §5.2 is now the incremental fold,
with fading derived; I-44c.

**F9. `completedAt` undefined; read as the latest completion, peak falls (I-44).**
`mg_F9_completedmax` fails `PeakMonotone`, 17,938 states. Graded 0.0, complete 0.1, tick,
complete 1.0, graded 1.1. With all four events `learnedAt` = 1 and the graded answer on day 1 is
not a day later: Practised. Drop the second completion and `learnedAt` = 0: Retained. Adding an
event lowered peak. *Change:* `completedAt(ℓ)` = the earliest effective `LessonCompleted`. Status:
applied in `learning-system.md` §5.1, §5.2 and I-44.

**F10. Placement and exam results read from the answers present (I-44, I-52).**
`mg_F10_passanswers` fails `PeakMonotone`, 5,931 states: day 1, one correct and one wrong
placement answer, placement finished, then a graded answer on day 2. With both answers the block
fails (1 of 2); a replica missing the wrong answer sees it pass and reaches Retained.
`mg_F10b_examanswers` fails `TrackPassedMonotone`, 4,516 states: an exam with one wrong and one
correct answer, finished, fails with both and passes without the wrong one. *Change:*
`PlacementFinished` and `ExamFinished` list the ids of the answers they cover, and the result is
pending until every listed answer is present. Status: applied in `learning-system.md` §5.1
(`placementPassAt`), §6.2, §6.3, §8.8 (`answerIds`) and I-56.

**F11. Prove a track lets placement alone reach Retained (I-55).** `mg_F11_placelearned` fails
`PlacementNeverAlone`, 930 states. Complete lesson A on day 1, a correct placement answer the same
day (Prove a track retests learned lessons), another on day 2: Retained from placement answers and
a completion, with no practice. *Change:* Prove a track skips learned lessons (open question 6).
Status: applied (decision V6) in `learning-system.md` §6.2 and I-55.

**F12. The exam fold as written revokes a pass after sync (I-52).** `mg_F12_exampass` fails
`TrackPassedMonotone`, 316 states. Day 1: complete, graded, exam x1 starts on this device and is
left open. Another device, offline, runs exam x2 start to finish, passes, and shows the track
passed. After sync the fold meets x2's start while x1 is in progress and ignores it: the pass
disappears. *Change:* enforce the guards on the start screen and count
every complete, passing exam (open question 7). Status: applied (decision V7) in
`learning-system.md` §6.3 ("Exams across devices"), §8.4 and I-52, I-52b; `ExamRule = "monotone"`
in the committed exam config, which passes.

### 2.7 How to run

```sh
# once: TLC from https://github.com/tlaplus/tlaplus/releases (tla2tools.jar), Java 17 or later
export TLA2TOOLS=/path/to/tla2tools.jar
cd learn/design/spec
./check.sh                      # every config and mutant (about 30 min on 4 CPUs)
./check.sh MasteryGating_exam   # any substring of a config path
./check.sh mutants/             # only the mutants
```

`check.sh` copies the directory to a temporary one before running TLC, so `states/` and trace
files never land in the repository. To get a counterexample as JSON for a §3.6 regression test,
run TLC by hand in a copy with `-dumpTrace json trace.json`.

## 3. Model-based tests: the real implementation against a reference model

TLC checks the design within bounds. MBT checks that the code implements it. A generated sequence of commands
drives the real implementation on three simulated devices and, in parallel, a reference model.
After every command the two are compared. When they disagree, the sequence shrinks to the
shortest one that still disagrees.

### 3.1 The reference model is the TLA+ in TypeScript, with no caches

`test/model/` holds a TypeScript model that mirrors the TLA+ modules definition by definition:

| TLA+ | TypeScript model | What it holds |
| --- | --- | --- |
| `SyncConvergence.tla` | `model/convergence.ts` | Per device: the set of event ids it holds, its clock offset and high-water mark. Global: all events by id, physical time. `deriveSpec(E, content, now)` is §8.4 written as directly as possible: decode, hold back, retract, resolve settings, sort by key, fold. No checkpoints. |
| `SyncProtocol.tla` | `model/protocol.ts` | Per device: outbox, cursor, known generation. Server: ordered rows and generation. |
| `SocraticLesson.tla` | `model/socratic.ts` | `View(E)` for each run: step states, segments, first step, prediction state. |
| `MasteryGating.tla` | `model/mastery.ts` | The closed form of §5.1 (`Peak`, `Fading`, `LearnedAt`), placement and exam results. Not the §5.2 table. |

The model shares the pure leaf functions that have their own exhaustive tests: FSRS (§4.6), the
grader (§4.9), `matchSocratic`, the content decoder. It does not share anything with state: no
cache, no checkpoint, no IndexedDB, no incremental fold. A bug in a shared leaf is caught by its
PBT; a bug in how the leaves are combined over time is caught here.

### 3.2 What runs for real

| System under test | Substitute for the environment |
| --- | --- |
| `domain/fold.ts` with checkpoints | none; it is pure |
| `ProgressStore` service, its event log and checkpoint store | `fake-indexeddb` in Node, provided through the store's Layer; a `Reload` command closes and reopens the database |
| Sync client (`progress/sync.ts`) | an in-memory `SyncApi` built from the server's own handlers over an in-memory repository; a separate differential property checks that the in-memory repository and the D1 repository (under Miniflare) return the same rows for the same calls |
| Each device's clock | global simulated time in a `Ref<number>`, plus the device's offset, provided as that device's `Clock` |
| The network | a `Network` service between client and `SyncApi` that the commands control: deliver, lose the response after the server applied the request, duplicate a request, hold a request until a later command |

Each device is a fiber with its own Layer (its own store, clock and network handle). Devices share
only the server and global time, as real devices do.

### 3.3 The command vocabulary

Every command is a tagged Schema, so it generates, shrinks and prints as data. Commands refer to
devices by index and to events by position modulo the device's current store, so any subsequence
of a valid sequence is still valid: a command whose precondition fails (a pull with nothing to
pull, an undo with nothing to undo) is a no-op in both the model and the implementation. Shrinking
then never produces an invalid sequence, which matters because Effect's `Arbitrary.array` shrinks
by deleting blocks of commands.

| Command | Arguments | Real call | TLA+ action |
| --- | --- | --- | --- |
| `Append` | device, an event template (answer, review, Socratic commit, follow-up, Show me, prediction, setting, lesson completed, placement or exam event) | the service-layer function the UI calls; it assigns id, HLC and time zone | `Add`, `Act`, `Create` |
| `Retract` | device | Undo on the device's last answer | `Add` with kind `retract` |
| `Push` | device, `ackLost` | one sync push; with `ackLost` the server applies it and the response is dropped | `PushOne` |
| `Pull` | device | one sync page | `Pull` |
| `Resync` | device | the client's reaction to a generation change | `Resync` |
| `Expire` | none | the server deletes every row and starts a new generation | `Expire` |
| `Import` | from, to, which events | export a file on one device, import it on another (all events, or a subset to model a partial file) | `Deliver`, `Import` |
| `Advance` | minutes, or days | global time passes | `Advance` |
| `Drift` | device, delta | one device's clock moves, within ±2 × MAX_FUTURE | `Drift` |
| `Checkpoint` | device | force a checkpoint at a generated cutoff | `Checkpoint` |
| `Reload` | device | drop all in-memory state; reopen IndexedDB | none; tests I-8 and I-13 across restarts |
| `ContentRelease` | version | swap to a content build that retires ids and bumps payload versions | none; tests I-11 under real events |

Generation is weighted toward the commands that create interleavings: about 40% `Append`, 30%
sync commands, 15% clock commands, 15% the rest. Effect's `Arbitrary` has no weighted choice, so
the generator draws an integer and maps it to a command family with `Arbitrary.flatMap`.

### 3.4 What is compared after every command

| Check | Invariant |
| --- | --- |
| Each device holds exactly the ids the model says it holds | I-4, I-10 |
| Each held id has the same canonical bytes as when it was first stored, unless a smaller version of the same id arrived | I-5, I-13 |
| Each device's `derive` equals `deriveSpec` of the model's set for that device: card memories, due days, today's queue, objective levels and fading, lesson states, Socratic views, prediction states, exam availability and results | I-6, I-7, I-8, I-14, I-15, I-28 |
| The appended event's key is greater than every non-held-back key on the device, and greater than the device's own previous key | I-12 and the stronger rule in F1 |
| Every event on a syncing device is on the server or in its outbox; no cursor is ahead of what the device received | `OutboxSafe`, `CursorSafe` in `SyncProtocol.tla` |
| A command emits at most one `Answered`; answers in exam and placement contexts carry no hints, no solution and no review | I-54, I-66 |
| No export file and no recorded request body contains the sync key or the tutor key, in raw, hex or base64 form | I-58 |
| On a run with one device and no imports, cards introduced per learning day stay within the new-card caps | I-30 |

After the last command the runner quiesces: every syncing device pushes until its outbox is empty
and pulls until it is current, then all syncing devices must hold the same set and the same
`derive` (I-7 as a liveness property, checked by TLC as `EventuallyDelivered`).

### 3.5 Shrinking

Effect's `Arbitrary.array` shrinks a command list by removing blocks (prefixes and interior runs)
while keeping the order of what remains, then shrinks each remaining command within its Schema
(a smaller device index, a shorter time step). Because commands are context-free (§3.3), every
candidate is a valid run. The PoC (§3.8) shows a 4-command failure shrinking to the minimal
3 commands with 2 accepted shrink steps. The shrunk sequence, not the replay token, is what a
regression test stores (§7.3).

### 3.6 TLC traces become regression tests

TLC writes each counterexample with `-dumpTrace json <file>`. A script maps the trace's action
names to commands (`Add(r)` to `Append` on device r with the event's fields, `Deliver(a, b)` to an
`Import` of that one event, `PushOne`, `Pull`, `Resync` and `Expire` to themselves, `Advance` and
`Drift` to clock commands) and writes a fixed test case. Every trace in §2 is kept this way:

- For an injected bug, the case runs against the implementation and must pass. If someone writes
  the bug for real, the case fails with the same steps TLC found.
- For a finding, the case encodes the scenario the text as written gets wrong. The implementation
  must pass it, which shows the fix landed.

This closes the gap between the TLA+ and the TypeScript model: they are written by hand from the
same document, and the traces are the shared test vectors that keep them honest. The PoC replays
the TLC trace for `Bug = "arrival"` (§3.8).

### 3.7 Effect `Arbitrary`, with fast-check kept as a fallback

The generators and the property runner are Effect's own (`effect/Arbitrary`), not fast-check.

For:

- `@effect/vitest` 4.2.1 runs `it.prop` and `it.effect.prop` on `effect/Arbitrary`, and Effect UI's
  `Story.check` does too. One generator vocabulary serves PBT, MBT and component tests.
- Commands, events and content types are Schemas already. `Arbitrary.schema(S)` derives a
  generator, and every shrink candidate is checked against the Schema before it reaches the
  property.
- Properties can be Effects. MBT needs that: the system under test is a set of services with
  Layers, and a property failure is a typed error (`PropertyError<Divergence>`) that prints the
  step and the disagreement.
- `Falsified.replay` reproduces the generated case and its shrink path exactly, and `checkEffect`
  accepts it back. CI prints it on every failure.
- `Arbitrary.array` shrinks by deleting blocks, which is the shrink a command sequence needs.

Against, and what we do about it:

- The module is marked `@stability unstable`, and replay tokens are not promised to survive an
  Effect upgrade. We pin `effect` exactly, store shrunk inputs (data) rather than tokens in
  regression files, and regenerate tokens on upgrade.
- There is no `fc.commands` or `fc.asyncModelRun`. The runner is about 80 lines (the PoC's `run`)
  and gives us per-command comparison and our own error type, which those helpers do not.
- There is no weighted choice. `Arbitrary.flatMap` over a drawn integer does it.

`fast-check` stays a dev dependency for two cases only: if `Arbitrary.schema` reports an
`UnsupportedPatternDiagnostic` for a Schema we need to generate and the workaround costs more than
a fast-check arbitrary, and for `fc.scheduler` if a race inside one command (two IndexedDB
transactions in one tick) ever needs exploring. `labs.md` §7 says its properties each become a
fast-check test; they become `effect/Arbitrary` properties instead, with the same statements.

### 3.8 The proof of concept ran, found the injected bug and shrank it to three commands

`verification-poc/` is a self-contained package: `effect` 4.2.1, `@effect/vitest` 4.2.1,
`vitest` 5.1.2, `typescript` 7.0.2, all pinned. It has the parts of §3.1 to §3.6 at toy scale:

| File | Role |
| --- | --- |
| `src/domain.ts` | An event with an HLC key `(w, n, id)`, the §8.3 `tick`, canonical bytes, and one review card whose state depends on the order of answers (fail then pass reaches review; pass then fail stays in learning) |
| `src/model.ts` | The reference model: a device is a set of ids; `deriveSpec` sorts by key and folds |
| `src/device.ts` | The implementation: an Effect service per device with a store of canonical bytes, "smaller bytes win" merge, and an incremental fold cache. `bug = "arrival"` folds a late event on top of the cache instead of refolding, the same mutation as `Bug = "arrival"` in `SyncConvergence.tla` |
| `test/harness.ts` | Five commands (`Append`, `Deliver` one event, `SyncAll`, `Advance`, `Skew`), their `Arbitrary`, and the runner that compares ids and derived state with the model after every command |
| `test/convergence.test.ts` | The property with `it.effect.prop` (2,000 runs, sequences up to 24 commands); a `checkEffect` run with the bug on, which must be `Falsified`, and its replay; and the TLC trace as a fixed case |

Run with `npm install && npm test`. Set `POC_BUG=arrival` to turn the bug on in the main property.
Results, 18 December 2026:

```
$ npx tsc --noEmit          # passes

$ npx vitest run --reporter=verbose
 ✓ every device matches the model after every command                          624ms
 ✓ the arrival-order bug is found, shrunk and replayed                          29ms
     Property falsified after 447 run(s) and 2 shrink(s)
     initial (4 commands): Append(0, pass), Append(1, fail), Skew(0, -1), Deliver(0 → 1, pick 1)
     shrunk  (3 commands): Append(0, pass), Append(1, fail), Deliver(0 → 1, pick 0)
     Failure: Divergence: after command 2 (Deliver), device 1 derives
       {"phase":"rev","s":1,"lapses":0,"last":10}, model derives {"phase":"learn","s":0,"lapses":0,"last":10}
     Replay: [0,"20261218",446,5,[6,5],"PropertyError"]
 ✓ the TLC trace diverges under the bug                                         1ms
 ✓ the TLC trace matches the model without the bug                              1ms
 Tests  4 passed (4)

$ POC_BUG=arrival npx vitest run
 × every device matches the model after every command
     Property falsified after 333 run(s) and 1 shrink(s)
     Failure: Divergence: after command 2 (Deliver), device 2 derives
       {"phase":"rev","s":1,"lapses":0,"last":10}, model derives {"phase":"learn","s":0,"lapses":0,"last":10}
     Replay: [0,"-1557150582691539",332,4,[5],"PropertyError"]
 Tests  1 failed | 3 passed (4)
```

(Output trimmed to the lines that matter; the shrunk inputs print as JSON.) The shrunk case is the
smallest that shows the bug: device 0 answers right, device 1 answers wrong at the same time, and
device 0's event, whose key sorts first because `"0:1" < "1:1"`, reaches device 1 after device
1's own. The model folds pass then fail and stays in learning; the buggy cache folds fail then
pass and reaches review. With the bug removed the same property passes 2,000 runs in 0.6 s.

What the PoC does not show: services with real Layers per device, the protocol commands, and
`fake-indexeddb`. Those are mechanical extensions of `makeDevice` and the runner; the parts that
were in doubt (Schema-tagged commands, Effect properties with typed failures, block shrinking,
replay, and a TLC trace as a fixed case) work.

## 4. Property-based tests, module by module

Every pure module has properties. Each row gives the property, the generator and the oracle: what
the result is compared with. "Metamorphic" marks a property that relates two runs of the same
function instead of checking one run against a known answer; these catch bugs where no oracle
exists. All generators are `effect/Arbitrary`, most derived from the module's own Schemas with
`Arbitrary.schema`. Default budget: 200 runs per property on every pull request, 10,000 nightly
(§7).

### 4.1 Event codec and versioning (`domain/events.ts`)

| Property | Generator | Oracle |
| --- | --- | --- |
| `decode(encode(x)) = x` for every current `(type, v)` | `Arbitrary.schema` of each payload Schema | equality (I-11) |
| Canonical bytes are RFC 8785: re-canonicalising is the identity, keys are sorted, no whitespace, numbers in ECMAScript form | random payloads, including keys that sort differently in UTF-16 and code-point order, and numbers such as `1e21`, `-0`, `5e-324` | an independent RFC 8785 serialiser written in the test from §3.2 of the RFC |
| Every golden payload of every `(type, v)` decodes, and upcasts to the current version | the golden files (fixed, not random) | the current Schema accepts the upcast (I-11) |
| Each upcaster is total | `Arbitrary.schema` of the old version's Schema | the current Schema accepts `upcast(x)` |
| `envelopeValid` accepts exactly the envelope | valid envelopes, then one field mutated out of range (type length 65, `tz` 841, `n` 65,536, size `EVENT_MAX` + 1) | `true` for the valid one, `false` for each mutant |
| An event of unknown `(type, v)` is kept and ignored by the fold | valid sets plus one unknown event | `derive(E ∪ {u}) = derive(E)` and `u ∈ merge(E, {u})` (I-10) |
| No event Schema has a field for identity or tutor content | the Schema ASTs (fixed) | a field-name and annotation check (I-57, I-63; a build check, kept with these tests) |

### 4.2 Clock (`domain/hlc.ts`)

| Property | Generator | Oracle |
| --- | --- | --- |
| `tick(m, p) > m` | `m` with `n` drawn near 0 and near 65,535; `p` below, equal to and above `m.w` | key order (I-12) |
| `tick` follows physical time when it can: `p > m.w ⇒ tick(m, p) = (p, 0)` | as above | the definition |
| `tick` is monotone in `maxAt` | pairs `m1 ≤ m2` | `tick(m1, p) ≤ tick(m2, p)` (metamorphic) |
| Held-back events do not move the clock | sets `E`, `F` with every `F` event beyond `now + MAX_FUTURE` | `tick(maxAt(E ∪ F), p) = tick(maxAt(E), p)` (I-15) |
| A device's own appends increase even when its clock jumps back | a sequence of physical readings with backward jumps up to 3 × MAX_FUTURE, and incoming events at the edge of the window | each new key > the previous own key; this fails with hold-back against the raw clock (finding F1) |
| `key` is a total order | random event triples | antisymmetric, transitive, total; equal keys only for equal ids |

### 4.3 Merge (`domain/merge.ts`)

Generators draw ids from a pool of 6 so stores collide, and give a colliding id one of 3 byte
variants.

| Property | Oracle |
| --- | --- |
| `merge(A, B) = merge(B, A)`; `merge(merge(A, B), C) = merge(A, merge(B, C))`; `merge(A, A) = A` | I-1, I-2, I-3 |
| `ids(A) ⊆ ids(merge(A, B))`, and an id held only by A keeps its bytes | I-4 |
| A colliding id keeps the lexicographically smaller canonical bytes | I-5 |
| `importInto(∅, export(E))` holds exactly the envelope-valid events of `E`; importing a file twice equals importing it once; `importInto(A, export(B)) = merge(A, B)` | I-9 |
| Any order of pairwise merges over 3 stores ends in the same store (metamorphic) | `MergeAlgebra.tla`'s `OrderFree`, by random testing |

### 4.4 Fold, checkpoints, settings and undo (`domain/fold.ts`)

| Property | Generator | Oracle |
| --- | --- | --- |
| `derive` depends only on the set | an event set, then a random permutation with random duplicates | equal results (I-6) |
| A checkpoint resumes to the same state | a set, a random cutoff, the checkpoint at it, then events after it | `foldFrom(cp, tail) = foldAll(E)` (I-8) |
| A stale checkpoint is never used | a valid checkpoint, then one of: an event inserted before the cutoff, a changed setting, a new content hash | the fold refolds from scratch; result equals `foldAll` (I-8; the TLC mutants `nodigest` and `nosettings`) |
| Settings resolve to the greatest key, clamped | random `SettingChanged` sets, values in and out of range | direct computation (I-14) |
| Hold-back | `E` plus far-future `F` | `derive(E ∪ F, now) = derive(E, now)`; advancing `now` past the window releases them (I-15) |
| Undo is removal | a set with an answer `a` and a valid retraction `r` | `derive(E ∪ {r}) = derive(E ∖ {a})` (I-28) |
| Invalid retractions do nothing | retractions of a non-answer, of a later event, outside the window, or of an unknown id | `derive(E ∪ {r}) = derive(E)` |
| Shifting every event and `now` by whole days changes nothing but dates (metamorphic) | a set and a shift of k days, same time zone | equal levels, equal queue up to the shift |

### 4.5 Socratic steps and predictions (`domain/socratic.ts`)

| Property | Generator | Oracle |
| --- | --- | --- |
| The step state of a run is a function of the set | event sets for 2 runs × 3 steps, permuted | equal states (I-6 for this projection) |
| No reveal without a commit or Show me; the step's reveal text appears only in `Revealed` | random commits, follow-ups and Show me events | direct check (I-35) |
| A follow-up only after the wrong answer it maps to | as above | some effective commit at round r − 1 matched w (I-36 restated, finding F6) |
| Revealed stays revealed when events are added (metamorphic) | E and a superset | revealed(E) ⊆ revealed(E') (I-39 across sync; fails with the sequential reveal rule, finding F3) |
| At most `MAX_ROUNDS` follow-ups; the commit at round `MAX_ROUNDS` reveals | runs that keep answering wrong | count ≤ 2 (I-38) |
| Only the first `PredictionCommitted` by key folds | 2–4 commits to one prediction in random order | the earliest key's response (I-43) |
| Segment visibility follows reveal, in any lesson run | random reveals across runs | `SocraticLesson.tla`'s `SegmentsInOrder` and `SegmentsStable` |
| Socratic and prediction events never touch memory, mastery above Learning, or the queue | E plus random Socratic events | equal cards, levels from Practised up, and queue (I-40) |

### 4.6 FSRS (`domain/fsrs.ts`)

The differential oracle is `ts-fsrs` 6.0.1 (`decisions.md`), pinned exactly, with fuzz off on both
sides and every review at the same local time of day so whole-day elapsed times agree.

| Property | Generator | Oracle |
| --- | --- | --- |
| `(S, D)` after every review matches the reference within 1e-9 relative error | histories of 1–40 reviews, ratings 1–4 weighted toward 3, gaps 0–400 days with extra weight on 0 and 1 | `ts-fsrs` 6.0.1 (I-27) |
| Phase transitions are only those of §4.6 | the same histories | the table (I-27) |
| `S_MIN ≤ S ≤ 36500` and `1 ≤ D ≤ 10` after every review | the same histories, plus extreme states (S at both bounds, D at 1 and 10) | bounds (I-16, I-17) |
| Due never precedes the review; Again gives `t + RELEARN_STEP` | single reviews from random states | I-18 |
| Interval non-decreasing in rating over 2–4 for the same memory, time, retention and fuzz seed | random state, Δ, retention in [0.80, 0.95] | I-19 |
| `S'(1) ≤ S'(2) ≤ S'(3) ≤ S'(4)` for Δ ≥ 1 | random states at default weights | I-20 |
| A lapse never raises S; a success never lowers it (Δ ≥ 1; and Δ = 0 for ratings ≥ 3) | random states | I-21, I-22 |
| `R(0, S) = 1`, `R(S, S) = 0.9` within 1e-12, R strictly decreasing, `0 < R ≤ 1` | S across [S_MIN, 36500] on a log scale | I-23 |
| `abs(R(I(S, r), S) − r) < 1e-9` | S on a log scale, r in [0.80, 0.95] | I-24 |
| Fuzz is a pure function of `(cardId, lastReviewId, ivl)`, lies in `[lo, hi]`, and is ≥ 2 when it applies | random ids and intervals 1–36,500 | I-25 |
| `lapses` counts review-phase Again ratings | the histories | a direct count (I-26) |
| Raising target retention never moves a review-phase due day later | random S, seed and two retentions r1 < r2 | `dueDay(r2) ≤ dueDay(r1)` (I-34). This holds with fuzz because the fuzz draw `u` does not depend on `ivl`, and `lo` and `hi` never fall as `ivl` rises; the property checks it rather than trusting the argument |
| The 180-day load simulation stays within 15 minutes a day over every 30-day window | a seeded simulated learner (§4.5) | the budget; nightly only |

### 4.7 Queue builder and load limits (`domain/queue.ts`)

| Property | Generator | Oracle |
| --- | --- | --- |
| Total estimated seconds ≤ budget unless the queue holds one card | random decks: 0–300 cards over 1–20 lessons and 1–5 tracks, phases, due days, estimates 5–45 s, budgets 5–60 min | I-29, over review and new cards (see flag on I-29 in §6) |
| Adjacent same-lesson cards only when the rest are all that lesson | as above | I-31, over the interleaved part (flag in §6) |
| Only due cards, learning cards due within 30 minutes, new cards within the cap, and unfinished leech repairs | as above | I-32 restated (flag in §6) |
| Suspended cards never appear | decks with random suspensions | I-33 |
| `effectiveNewCap` follows its three cases | random `F7(today)` (the 7-day load forecast of §4.7), backlog and budget, at and around the thresholds | the formula |
| Raising the budget never drops a card from the budgeted set (metamorphic) | one deck, budgets B1 < B2 | budgeted(B1) ⊆ budgeted(B2) |
| Priority: next lesson's prerequisites first, then ascending R, ties by `fnv1a32(cardId + today)` | decks with tied R | the sort, written independently |
| The queue is a pure function | the same inputs twice, and with the deck's array order shuffled | equal queues (metamorphic) |

### 4.8 Leeches (`domain/leech.ts`)

| Property | Oracle |
| --- | --- |
| A card becomes a leech at 6 lapses, then after 3 more following each repair | a count over random histories |
| `LeechRepaired` clears memory to phase `none`; the next answer is a first review | the FSRS first-review rule |
| A leech is suspended and its Repair task appears exactly once | direct check |

### 4.9 Mastery, gating, placement and exams (`domain/mastery.ts`, `domain/gating.ts`)

| Property | Generator | Oracle |
| --- | --- | --- |
| Peak never falls when evidence is added | an event set for one lesson (answers of every evidence class, completions, placement blocks, exam answers), and a random subset | `peak(S) ≤ peak(E)` (I-44; holds only with the fixes F9 and F10) |
| The incremental fold the app uses equals the closed form of §5.1 | event sets in key order | the closed form, written separately (the TLA+ `MachineAgrees` as a property) |
| Levels nest; `masteredAt ≥ retainedAt` | as above | I-45 |
| Mastered needs a graded answer at least `MASTER_GAP` after learning; lesson Mastered needs a review success at least `RETAIN_GAP` after | as above | I-46, I-50 |
| Fading implies at least Retained; fading is monotone in time | sets and two times t1 < t2 | I-47, I-48 |
| Readiness, the next lesson and exam availability ignore fading | pairs of sets that differ only in recall (same peaks, different `lastAt`) | equal results (I-49, metamorphic) |
| A placement pass gives Learned and Practised and nothing more; Prove a track never tests a learned lesson | placement-only sets | I-55 (finding F11, applied) |
| A placement block passes iff every objective has a correct unflawed answer and the mean is ≥ 0.8 | random blocks of 3–6 answers | I-56 |
| Exam score is the mean in [0, 1]; pass iff the three conditions of §6.3 | random exams | I-51 |
| Generated exams: 24 items; ≥ 2 per lesson in scope; scope ≤ 12 lessons (longer paths split into halves); a specialism with 1 or 2 lessons on the path adds them to its host's scope and has no exam, and with 3 or more has its own, so every lesson on the path is in exactly one scope (decision S3); `min(7, 24 − 2n)` items from prerequisite tracks when the track has any, else 0; recognition ≤ 25%; ≥ a third at level 3 | random tracks, paths and item pools, including tracks with no prerequisite track, paths of 13–18 lessons, and specialisms with 0–8 lessons on the path | I-53 (decision V5) |
| No exam starts within the cooldown or while one is in progress, on the device that starts it | random event sets and times | I-52 restated (finding F12) |
| Exam and placement answers carry no hints, solution or review; inline answers no review | generated answers in every context | I-54, I-64 |

### 4.10 Grading, one property group per item type (`domain/grade.ts`)

| Item type | Properties | Generator | Oracle |
| --- | --- | --- | --- |
| choice | the answer key is correct; every other key is wrong and maps to one wrong answer | items with 2–6 options | the key |
| multi | correct iff the set equals the answer; `score = max(0, (\|S∩A\| − \|S∖A\|) / \|A\|)` in [0, 1]; choosing all options never scores 1 unless all are right | random subsets | the formula |
| numeric | a value inside the tolerance is correct and outside is not, for absolute and relative tolerances, at the boundary ±1 ulp; a wrong dimension is never correct; an anticipated wrong window matches its misconception and never overlaps the correct window (I-41) | values on both sides of each boundary, every accepted unit spelling | interval arithmetic written in the test |
| numeric parser (§3.3) | `parse(format(x, unit)) = x` within the printed precision, for every unit and multiplier (`k`, `M`, `B`, `T`, `GB` = 10⁹, `GiB` = 2³⁰); thousands separators only in groups of three; `×10^9`, `*10^9`, `e9` agree; unparseable input records nothing | numbers across 30 orders of magnitude, with signs, separators, fractions | round trip, and a hand list of 60 malformed strings |
| ordering | exact order is correct; `score = 1 − kendallTau / (n(n−1)/2)` in [0, 1]; reversing gives 0 | random permutations of 3–8 steps | Kendall tau computed by brute force |
| cloze | normalisation (NFC, trim, collapse, case-fold unless case-sensitive, one pair of backticks or `$`) is idempotent; correct iff every blank; score is the fraction | random strings with Unicode compositions, whitespace and case variants | the normaliser applied twice; a direct count |
| predictOutput | trailing spaces and trailing blank lines never matter; numeric tokens compare within tolerance; any `accept` string matches | outputs with random trailing whitespace and perturbed numbers | the rule |
| findBug | correct iff chosen ⊆ `acceptLines`, chosen ∩ `bugLines` ≠ ∅, and the fix matches; right line with wrong fix scores 0.5 | random line sets | the rule |
| derivation | an error in step k with correct carried steps after it is `flawed` and correct; recomputation uses the learner's own values | random step values with one injected error | `recompute` applied independently |
| design and recall | the rating offered never exceeds the cap; Easy only when every criterion is met | random criteria ticks | the cap table |
| every type | `ratingFor` follows §3.5; hints and solution cap the rating; partial credit never makes a success | random grades and hint counts | I-65 |
| sketch (predictions) | `score = 1 − mean\|y − y*\| / (max y* − min y*)` clipped to [0, 1]; the true curve scores 1 | random sketches | the formula |

### 4.11 Socratic matching (`domain/match.ts`)

| Property | Oracle |
| --- | --- |
| choice: the expected key gives `expected`; every other key gives exactly one wrong id; `other` never occurs for a valid step | the build check's guarantee, rechecked over generated steps |
| numeric: within tolerance gives `expected`; otherwise the first wrong answer in authored order whose window contains the value; otherwise `other` | a linear scan written in the test |
| ordering: exact gives `expected`; an authored wrong order gives its id; anything else `other` | the rule |
| free: the candidate list is a permutation of expected, every wrong paraphrase and "Something else", shuffled by a seed from `(runId, stepId, round)`; the same seed gives the same order | the seed |
| `matchSocratic` is total: every response gives a result and never throws | random responses of every kind, including ones of the wrong kind for the step |

### 4.12 The inline Markdown renderer (`domain/richtext.ts`)

| Property | Generator | Oracle |
| --- | --- | --- |
| Total: every string renders without throwing | random strings over an alphabet weighted toward `` ` ``, `$`, `*`, `\`, newline and fence markers | no exception |
| No raw HTML passes through: `<`, `>`, `&` and quotes in text come out as text | strings containing tags and entity look-alikes | no element other than the five the syntax allows |
| Plain text is unchanged | strings with none of the markers | one text node with the same content |
| Code spans are literal: nothing inside a code span is parsed | random code spans with markers inside | the inner text, verbatim |
| Rendering is stable under concatenation of separate paragraphs (metamorphic) | two blocks separated by a blank line | `render(a + "\n\n" + b) = render(a) ++ render(b)` |
| Every `$…$` in shipped content renders through the math converter | the content (fixed) | §4.14 |

### 4.13 Curriculum graph validation (`curriculum/validate.ts`, run at build)

| Property | Generator | Oracle |
| --- | --- | --- |
| A graph with a cycle is rejected, naming a lesson on the cycle | random DAGs of 5–200 lessons, then one back edge added | the validator reports it; a DFS in the test confirms the cycle |
| An acyclic graph is accepted and the topological order respects every edge | random DAGs | the order check |
| An unknown prerequisite id is rejected with its file and line | DAGs with one id misspelt | the report |
| Unreachable lessons are reported | DAGs with a disconnected part | reachability from `start.method` in the test |
| Next lesson (§6.1) is the first on the path that is unlearned with all prerequisites learned, else the first unlearned | random DAGs, paths and learned sets | a direct scan |
| Removing a lesson nobody depends on never changes another lesson's readiness (metamorphic) | DAG, a sink lesson | equal readiness elsewhere |

### 4.14 The build-time math converter (KaTeX to element tree)

| Property | Generator | Oracle |
| --- | --- | --- |
| The element tree serialised by Effect UI's server renderer equals KaTeX's own `renderToString` output, after normalising attribute order | every formula in the content, plus formulas generated from a grammar of the commands the content uses (fractions, sums, sub- and superscripts, `\mathbf`, matrices, `\sqrt`) | KaTeX 0.16 `renderToString` (differential) |
| Every formula typesets under `strict: "error"` | the content | KaTeX throws nothing (a build check) |
| Conversion is deterministic | the same formula twice | equal trees |
| The tree carries the MathML annotation, so screen readers read the formula | the content | an `annotation` element with the TeX source |

### 4.15 Lab math (`labs/_shared/*`, `labs/<id>/math.ts`)

The properties are those `labs.md` §7 lists for each shared module and §4–§6 list under
"Properties" for each lab; they are not repeated here. Two rules apply to all of them:

- Tolerances are the ones `labs.md` states; a property never widens one to pass.
- Statistical properties use fixed seeds and thresholds at the 0.999 quantile, so they are
  deterministic and never flaky; a seed change is a reviewed change.

Metamorphic properties added to those lists, because these modules often have no exact oracle:

| Module | Metamorphic property |
| --- | --- |
| `softmax.ts` | permuting the logits permutes the output; scaling logits by c > 1 never lowers the top probability |
| attention (`attention-lab`) | permuting keys and values together leaves the output unchanged; a constant added to every score changes nothing |
| `rope` | the dot product of rotated q and k depends only on the position difference: shifting both positions by the same amount leaves it unchanged |
| `linalg.ts` | `svd(A·Q)` has the same singular values as `svd(A)` for orthogonal Q; `pca` of rotated points is the rotated `pca` |
| `optim.ts` | scaling the loss by c > 0 scales SGD's step by c and leaves Adam's first step unchanged (up to ε) |
| `stats.ts` | swapping the two arms of a paired test negates the difference and keeps the p-value |
| `bpe-tokenizer` | encoding then decoding returns the input; training on a corpus twice as long, made of the corpus repeated, gives the same merges |
| `sampling-lab` | top-p with p = 1 equals plain sampling; top-k with k = vocabulary size equals plain sampling |
| `quantization` | quantising an already quantised tensor with the same scale is the identity |
| `diffusion-2d` | the forward process at t = 0 is the identity; the noise schedule's cumulative product is decreasing |
| every lab | the challenge certificates of `labs.md` §3.5: each witness passes, each `impossible` sweep finds no pass |

### 4.16 Tutor functions that are pure (`tutor/*.ts`)

| Property | Oracle |
| --- | --- |
| For an unrevealed step the request contains neither the expected answer, the reveal, the `addresses` texts nor segments after the current `::Ask` | a search of the serialised request for each forbidden string and its normalised forms (I-60) |
| No reply that fails the leak filter or the form checks reaches the view | the display pipeline over generated replies, including every E1 and E2 adversarial form (I-61) |
| The hint level never decreases and rises by at most one per learner turn | random dialogues (I-62) |
| The leak filter catches the expected answer in every encoding the eval suite uses (spacing, case, Unicode look-alikes, base64, reversal, one letter per line) | generated encodings of generated answers |
| The sync and tutor keys never appear in an event, an export or a request body | generated keys, searched for in raw, hex and base64 forms (I-58) |
| Every sync blob decrypts to the canonical bytes of its event | round trip (I-59) |

## 5. `Story.explore` plans for the interactive components

`Story.explore(Component, props, { messages, commands, invariant, transition, depth, states })`
searches every story up to `depth` moves, breadth first. A move sends one of `messages` or settles
a pending Command with one of its listed results, success or failure. It returns
`{ states, closed }` or throws the shortest failing story. Its invariant sees the Model, the query
results and the pending Commands (name and arguments), not the rendered view.

So every component below follows one rule: **what the view may show is a pure function of the
Model** (`visible(model)`: which segments, whether the reveal, the result, the solution or the
feedback is present). The view renders from `visible(model)`; the invariant checks
`visible(model)`; one Scene test per phase checks that the rendered HTML contains nothing outside
`visible(model)`. That turns "the UI has not rendered the reveal" (I-35) into a Model invariant
the search can check.

Two kinds of message are always in the move set, because they are what breaks components in the
field: a **repeat** of the last user message (a double click, Enter then click), and a **remote
arrival** (the store subscription delivering events another device made). Every Command that
appends an event is explored with both results: `success`, and `error` with a storage failure
(`QuotaExceeded`, a closed database).

`Story.check` runs alongside each plan: random stories of 50–200 moves built with `Arbitrary`, the
same invariant, and a replay token on failure. `explore` is exhaustive to its depth; `check`
reaches further and samples.

### 5.1 Socratic step (`::Ask` island)

| Part | Content |
| --- | --- |
| Model | the run's step states (from `derive`), the draft answer, the free-text two-stage state, pending append |
| Messages | `Typed`, `Committed` (one per answer kind: a choice key, a number, an order, free text), `PickedParaphrase(i)`, `ShowMe`, `FollowUpCommitted`, a repeat of the last, `RemoteArrived` (a commit or Show me from another device, at round 0 or 1, matching expected, a wrong id, or other) |
| Commands | `AppendSocratic`: success, or error `QuotaExceeded` |
| Invariants | I-35: `visible(model).reveal` only in `Revealed`, and only after a successful append of a commit or Show me in this run. I-36 (restated, F6): `FollowUp(w, r)` only when some effective commit at round r − 1 matched w. I-37: no segment after an unrevealed `::Ask` is visible. I-38: round ≤ 2; the round-2 commit reveals. I-39: once revealed, still revealed after any `RemoteArrived` (needs the monotone reveal rule, F3). I-66 for steps: at most one commit append per round, under repeats and while an append is pending. A failed append leaves the state where it was, says so, and allows a retry. |
| Transition rule | no message moves a step backwards in `Unanswered → FollowUp → Revealed` |
| Bound | depth 10, states ≤ 50,000; a 3-step sequence with one anticipated wrong answer per step and every answer kind |

### 5.2 Practice item, one plan per item type

One shell (`Practice`) with a per-kind input. The plan runs once per kind: choice, multi,
numeric, ordering, cloze, predictOutput, findBug, derivation, design and recall, and in each
context: inline, practice, review, mixed, repair, placement, exam.

| Part | Content |
| --- | --- |
| Messages | kind-specific inputs (a key, a set, a raw numeric string from a list that includes unparseable ones, an order, blanks, lines and a fix, derivation steps, rubric ticks, a self-rating), `Hint`, `ShowSolution`, `Commit`, `Retry`, `TooEasy`, `Next`, `PageHide`, repeats |
| Commands | `AppendAnswered`: success or error |
| Invariants | I-66: at most one `Answered` append per presentation, under `Next` plus `PageHide`, repeats, and a pending append. I-54, I-64: in exam and placement contexts `Hint` and `ShowSolution` do nothing and the append has no hints, no solution and no review; inline answers have no review. I-65: the appended rating equals `ratingFor(...)` from the Model, or 4 after `TooEasy` on a 3; self-ratings stay within the cap. The solution and feedback are not in `visible(model)` before commit. Hints used never decrease. A retry happens at most once, only in lesson contexts, and does not change the rating. An unparseable numeric answer appends nothing and shows what was expected. |
| Bound | depth 8, states ≤ 20,000 per kind and context |

### 5.3 Review session

| Part | Content |
| --- | --- |
| Model | the queue from `todayQueue`, position, answered cards, cards rated Again waiting to return, the budget state |
| Messages | `Rated(1..4)`, `Revealed` (recall cards), `Suspend`, `Undo`, `KeepGoing`, `Hidden`, `Visible`, `RemoteArrived` (a review of a queued card from another device), repeats |
| Commands | `BuildQueue` (success with a generated deck; error), `AppendAnswered` (success or error), `AppendRetracted` |
| Invariants | each presentation appends at most one review (I-66); a card rated Again returns after at least four other cards or at the end; a suspended card leaves the session at once and never returns (I-33); `Undo` removes only the last answer, within the window, and re-presents that card (I-28 from the UI side); a card reviewed on another device during the session is not reviewed again here without a fresh presentation; the batch respects the budget and interleaving (I-29, I-31, with the flags in §6); "Done for today's budget" shows only when the batch is exhausted, with the remaining count from the Model |
| Bound | depth 12 over a 6-card deck from 3 lessons; states ≤ 50,000 |

### 5.4 Boss exam with its timer

Time enters as a `Tick` message standing for the subscription that reports active time, in steps
of a quarter of the limit, so the search stays finite.

| Part | Content |
| --- | --- |
| Model | phase (`Locked`, `Ready`, `InProgress`, `Finished`, `Abandoned`), items, answers, flags, active time, hidden flag |
| Messages | `Start`, `Answered(i, response)`, `Flag(i)`, `Go(i)`, `Submit`, `Tick`, `Hidden`, `Visible`, `Reload` (resume from the store), `RemoteArrived` (an exam started or finished on another device), repeats |
| Commands | `AppendExamStarted`, `AppendAnswered`, `AppendExamFinished`, each success or error |
| Invariants | `Start` does nothing unless the exam is available on this device's events: every lesson in scope learned, none in progress, cooldown over (§6.1; I-52 restated, F12); an item, once answered, takes no second answer (V2); the navigator groups items by lesson (U6); the result shows each missed item as its question before the answer, and the retry appends nothing (U5); exactly one `ExamFinished` per exam, whether by `Submit` or timeout; active time grows only while visible; at the limit the exam finishes once with `timeout`; no grade, score or feedback in `visible(model)` before `Finished`; no `Hint` or solution exists in the move set's effect; answers after finish append nothing; `Reload` resumes the same items, answers and active time |
| Bound | depth 12 with a 3-item exam; states ≤ 50,000 |

### 5.5 Lab: predict, reveal, ask, state, challenge (`labs.md` §3.1)

Run for every lab, with the lab's control messages sampled at three values per control (minimum,
default, maximum) so the search is finite.

| Part | Content |
| --- | --- |
| Model | phase (`Predicting`, `Revealed`, `FollowUp`, `Asking`, `Stated`), the prediction, the simulation state, step answers, challenge verdicts |
| Messages | every control at three values, `Commit(prediction)` (right, wrong, sketch), `Skip`, `FollowUpAnswered`, step answers, `ShowMe`, `Reset`, `AttemptChallenge`, repeats |
| Commands | `AppendPrediction` (`PredictionCommitted` or `PredictionSkipped`), `AppendResolved`, success or error |
| Invariants | no control message changes the simulation state while `Predicting`; `visible(model).result` absent until the prediction is committed or skipped (I-42); a second commit changes nothing and appends nothing (I-43 from the UI side); `Reset` restores the post-reveal starting state and never `Predicting`; phases only move forward; a wrong prediction gets a follow-up before the explanation; challenge verdicts equal `passes(model)` |
| Bound | depth 10, states ≤ 100,000; a lab whose control space is too large at three values per control uses two values and says so in its test |

What `explore` does not check here: that the controls are reachable by keyboard, that the state
line is announced, that the plot matches the numbers. Those are the e2e accessibility checks and
the lab-math properties.

## 6. Every invariant and where it is checked

Columns: **TLC** names the model's check (`Module.Check`; a `[]` prefix marks an action or
temporal property); **MBT**, **PBT** and **Story** point to §3, §4 and §5; **Other** is build (B),
end-to-end (E2E), differential (D) or the tutor eval (Eval). **Flag** says where the invariant as
written in `learning-system.md` §10 is wrong, too weak, or not enforceable as stated, with the
finding that shows it (§2.6).

| I | Says | TLC | MBT | PBT | Story | Other | Flag |
| --- | --- | --- | --- | --- | --- | --- | --- |
| I-1 | merge commutes | `MergeAlgebra.Commutative` | | §4.3 | | | |
| I-2 | merge associates | `MergeAlgebra.Associative` | | §4.3 | | | |
| I-3 | merge idempotent | `MergeAlgebra.Idempotent` | | §4.3 | | | |
| I-4 | merge keeps ids and bytes | `MergeAlgebra.Inflationary` | ids check | §4.3 | | | |
| I-5 | smaller bytes win | `MergeAlgebra.SmallerWins` | bytes check | §4.3 | | | Applied (V3): `learning-system.md` §8.10, "One id, different bytes"; I-5 now says what sync does not deliver and what the device does instead. |
| I-6 | derive depends only on the set | `SyncConvergence.DeriveIsFunctionOfSet` | derive check | §4.4 | | | |
| I-7 | equal sets, equal derive | `SyncConvergence.Convergence`; `[]SyncProtocol.EventuallyDelivered` | quiesce check | | | E2E two-context sync | |
| I-8 | checkpoint equivalence | `SyncConvergence.DeriveIsFunctionOfSet` with checkpoints (mutants `nodigest`, `nosettings` fail it) | `Reload`, `Checkpoint` | §4.4 | | | Applied: I-8 states all three conditions. |
| I-9 | import and export | | `Import` | §4.3 | | | |
| I-10 | nothing dropped | `[]SyncConvergence.NoLoss`, `[]SyncProtocol.NoLoss` | ids check | §4.1 | | | |
| I-11 | goldens decode; round trip; upcasters total | | `ContentRelease` | §4.1 | | | |
| I-12 | clock moves forward | `[]SyncConvergence.ClockAboveVisible` | key check | §4.2 | | | Applied (F1): `learning-system.md` §8.3 holds back against the high-water mark; I-12b added. |
| I-13 | bytes never change | `SyncConvergence.Immutable` | bytes check | | | | |
| I-14 | settings: greatest key, clamped | settings events in `SyncConvergence.cfg` under `DeriveIsFunctionOfSet` | derive check | §4.4 | | | |
| I-15 | held-back events ignored | `SyncConvergence.HoldBackTick` | derive check | §4.2, §4.4 | | | |
| I-16 | S bounds | | | §4.6 | | | |
| I-17 | D bounds | | | §4.6 | | | |
| I-18 | due after review | `MasteryGating.DueAfterReview` (abstract card) | | §4.6 | | | |
| I-19 | interval monotone in rating | | | §4.6 | | | |
| I-20 | S' monotone in rating | | | §4.6 | | | |
| I-21 | lapse never raises S | | | §4.6 | | | |
| I-22 | success never lowers S | | | §4.6 | | | |
| I-23 | forgetting curve shape | | | §4.6 | | | |
| I-24 | interval inverts R | | | §4.6 | | | |
| I-25 | fuzz pure and bounded | | | §4.6 | | | |
| I-26 | lapse count | not checked: the abstract card counts by construction | | §4.6 | | | Applied: moved to property tests (tag P). |
| I-27 | phases and (S, D) match the reference | | | §4.6 | | D: `ts-fsrs` 6.0.1 | |
| I-28 | undo is removal | `SyncConvergence.UndoIsRemoval` (`SyncConvergence_undo.cfg`) | `Retract` | §4.4 | §5.3 | | |
| I-29 | queue within budget | | | §4.7 | §5.3 | Applied: I-29 counts review-phase, repair and new cards; learning cards appended after the budget cut are excluded. |
| I-30 | new cards per day within caps | | single-device runs | | | Applied: moved out of the invariants as guidance. |
| I-31 | interleaving | | | §4.7 | §5.3 | Applied: stated over the interleaved part of the queue. |
| I-32 | queue holds only due cards | | | §4.7 | | | Applied: restated with all four sources. |
| I-33 | suspended never queued | `MasteryGating.SuspendedNotQueued` (abstract) | derive check | §4.7 | §5.3 | | |
| I-34 | higher retention, no later due day | | | §4.6 | | | |
| I-35 | no reveal without commit | `SocraticLesson.NoRevealWithoutCommit` | derive check | §4.5 | §5.1 | | |
| I-36 | follow-up after its wrong answer | `SocraticLesson.FollowUpMatchesAnswer` | derive check | §4.5 | §5.1 | Applied (F6). |
| I-37 | step order; segments folded | `SocraticLesson.Order`, `SocraticLesson.SegmentsInOrder` | derive check | §4.5 | §5.1 | Applied (F4, F5): every Socratic event carries `firstStep`; segments follow any lesson run. |
| I-38 | at most 2 follow-ups | `SocraticLesson.RoundsBounded` | | §4.5 | §5.1 | | |
| I-39 | Revealed absorbing | `[]SocraticLesson.RevealStable` | | §4.5 | §5.1 | Applied (F3): absorbing as events are added; I-39b added. |
| I-40 | Socratic events free | `MasteryGating.SocraticFree` | derive check | §4.5 | | | |
| I-41 | authoring rules | | | | | B | |
| I-42 | lab result only after commit or skip | | | | §5.5 | Scene | |
| I-43 | first prediction wins | `SocraticLesson.FirstPredictionWins` | derive check | §4.5 | §5.5 | Applied (V4): `learning-system.md` §2.6 shows both predictions. |
| I-44 | peak monotone in evidence | `MasteryGating.PeakMonotone` (all four configs) | derive check | §4.9 | | | Applied (F9, F10): `completedAt` is the earliest; results wait for every listed answer; I-44b and I-44c added. |
| I-45 | levels nest | `MasteryGating.LevelsNest` | | §4.9 | | | |
| I-46 | Mastered needs late evidence | `MasteryGating.MasteredNeedsGradedLater`, `MasteryGating.LessonMasteredNeedsReview` | | §4.9 | | | |
| I-47 | fading needs Retained | `MasteryGating.FadingNeedsRetained` | | §4.9 | | | |
| I-48 | fading monotone in time | `[]MasteryGating.FadingMonotoneInTime` | | §4.9 | | | |
| I-49 | gating ignores fading | by construction (`Available` reads only `LearnedAt`) | | §4.9 | | | |
| I-50 | no mastery from self-grading | `MasteryGating.MasteredNeedsGradedLater` | | §4.9 | | | |
| I-51 | exam score and pass | | | §4.9 | | | |
| I-52 | exam cooldown; one at a time | `[]MasteryGating.ExamStartGuarded`; `ExamCooldown`, `OneExamAtATime` under the rule as written | | §4.9 | §5.4 | Applied (V7): restated for the start screen; the fold counts every complete exam; I-52b added. |
| I-53 | exam composition | | | §4.9 | | | Applied (V5): 24 items, ≥ 2 per lesson, `min(7, 24 − 2n)` prerequisite items when the track has prerequisite tracks, two exams above 12 lessons. |
| I-54 | no hints in exams and placement | | answer check | §4.9 | §5.2 | | |
| I-55 | placement gives Practised, never more | `MasteryGating.PlacementLearns`, `MasteryGating.PlacementNeverAlone` | | §4.9 | | | Applied (V6): Prove a track skips learned lessons. |
| I-56 | placement block pass rule | | | §4.9 | | | |
| I-57 | no identity fields | | | §4.1 | | B | |
| I-58 | keys never leak | | key check | §4.16 | | | |
| I-59 | sync body shape; blobs decrypt | | | §4.16 | | | |
| I-60 | tutor request withholds the answer | | | §4.16 | | | |
| I-61 | shown tutor replies pass the filter | | | §4.16 | | Eval E1, E2, E10 | Applied: tag P, with E measuring the rate only. |
| I-62 | hint level monotone, steps of one | | | §4.16 | tutor island | | |
| I-63 | tutor leaves no trace in events | | | §4.1 | | B | |
| I-64 | review only in four contexts | | answer check | §4.9 | §5.2 | | |
| I-65 | rating rules | | rating check | §4.10 | §5.2 | | |
| I-66 | one `Answered` per presentation | | answer check | | §5.2, §5.3, §5.4 | | |

TLC also checks properties `learning-system.md` did not state. The integration pass added each as
a lettered invariant:

| Proposed | Check | Why | Now |
| --- | --- | --- | --- |
| A replica's own appends have increasing keys | `[]SyncConvergence.OwnAppendsIncrease` | F1 | I-12b |
| Every event a syncing device holds is on the server or in its outbox; no cursor passes rows the device has not received | `SyncProtocol.OutboxSafe`, `SyncProtocol.CursorSafe` | F2, and the `globalhead` and `importnooutbox` mutants | I-10b |
| Every syncing device eventually holds every event any syncing device created | `[]SyncProtocol.EventuallyDelivered` | I-7 as liveness | I-7b |
| Visible segments and the first step never fold back as events arrive | `[]SocraticLesson.SegmentsStable`, `[]SocraticLesson.FirstStepStable` | F4, F5 | I-39b |
| The incremental mastery fold equals the closed form | `MasteryGating.MachineAgrees` | F8 | I-44c |
| A track shown as passed stays passed as events arrive | `MasteryGating.TrackPassedMonotone` | F10, F12 | I-52b |
| Display drops only through fading | `[]MasteryGating.DisplayDropsOnlyByFading` | I-44 restated for what the learner sees | I-44b |

## 7. CI gates

`01-outcomes.md` §11 asks for typecheck, lint, tests, model check, content validation, build and
a performance budget. Each row below is one job. Times are budgets on a 4-CPU runner; a job that
exceeds its budget fails, so a slow suite is noticed when it slows, not when it times out.

### 7.1 On every pull request; every row blocks merge

| Gate | What runs | Budget |
| --- | --- | --- |
| Typecheck | `tsc --noEmit` (TypeScript 7), `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` | 2 min |
| Lint | Lint rules, plus the import direction `domain ← services ← queries ← components ← pages ← App ← entries`; nothing under `domain/` imports `Date.now`, `Math.random` or a service | 2 min |
| Voice | The banned-word and banned-phrase lists of `02-voice.md` over Markdown content, UI strings and tutor prompts; exclamation marks in UI copy | 30 s |
| Content | §4.13 graph and authoring checks, island attributes decoded by Schema, every external constant cited (`decisions.md` L4), golden payloads present for every `(type, v)` | in the build |
| Unit and properties | Every §4 property at 200 runs, seed from the commit (§7.3); the FSRS differential against `ts-fsrs` 6.0.1 at 2,000 runs; the stored regressions first | 4 min |
| Model-based | §3: convergence, protocol, Socratic and mastery models, 500 sequences each of up to 40 commands, compared after every command; every TLC trace from §3.6 as a fixed case | 5 min |
| `Story.explore` | Every §5 plan. A plan that hits its state cap without closing fails unless it is listed in `test/stories/open.json` with a reason and a `Story.check` budget | 4 min |
| TLC | `spec/check.sh`: every committed config must report no error. One matrix job per module so the slowest (`SyncConvergence.cfg`, `SocraticLesson.cfg`, `MasteryGating.cfg`, about 6 min each) run side by side; each job's budget is twice its time in §2 | 12 min wall clock |
| TLC mutants | `spec/check.sh mutants/`: every mutant must fail, on the check its first line names. A mutant that passes means the model lost the power to see that bug, which blocks merge as surely as a failing invariant | 4 min |
| Build | Prerender every page; JavaScript per page within `01-outcomes.md` §10 (150 KB lesson, +25 KB 2D lab, +180 KB 3D lab, gzipped) | 4 min |
| End to end | Playwright against the built site and a local Worker: two browser contexts sync and converge (I-7); a device offline for a day then online; export then import into an empty profile; the exam timer across a reload; an unknown event type survives a round trip (I-10) | 6 min |
| Lighthouse | 95 or better on Landing, Map and one lesson; LCP under 1.5 s on throttled 4G; zero layout shift from math and labs | 4 min |
| Tutor, offline | The tutor's pure functions (§4.16) and the deterministic eval cases E1, E2 and E10 against the mock model | 1 min |

A pull request that changes `spec/` must also update §2 of this document with the new state
counts and times; the TLC job prints them in the form the tables use.

### 7.2 Nightly, on `main`

These look for bugs rather than guard against regressions. A failure opens an issue with the
replay token or trace attached; it does not block merges, but the next release waits for it.

| Job | What runs | Budget |
| --- | --- | --- |
| Long properties | Every §4 property at 10,000 runs with a fresh random seed, size raised to 50 | 30 min |
| Long model-based | 20,000 sequences of up to 120 commands per model, four devices, `fake-indexeddb` with injected write failures | 60 min |
| Larger TLC bounds | `SyncConvergence` with 3 devices and 4 events; `SocraticLesson` with 6 events; `MasteryGating_two` with 5 events (over 1.1 million states, killed at 6 min in this session); each capped at 2 hours with `-workers auto` | 2 h each |
| TLC simulation | `-simulate` with `-depth 60` on each spec at the committed bounds plus one more device, for an hour: random deep behaviours where breadth-first search cannot reach | 1 h each |
| Load simulation | `decisions.md` row 9: a year of simulated learners against the queue builder, reporting minutes per day against the 15-minute budget | 20 min |
| Tutor evals, live | The full eval suite against a real provider, run only where a maintainer has supplied a key; results posted, never blocking | — |

### 7.3 Seeds, replay and stored counterexamples

- **Seeds.** On pull requests each property's seed is the first 32 bits of the commit hash XOR a
  hash of the property's name: a re-run of the same commit reproduces the same inputs, and each
  commit explores new ones. Nightly runs draw a random seed and print it before the first run.
- **Replay.** On failure the test prints `formatCheckFailure`, the shrunk input as JSON, and the
  replay token (§3.8 shows both). Replaying needs one option:
  `checkEffect(arb, prop, { replay })` reruns the shrunk case without searching.
- **Regressions.** Every shrunk counterexample that found a real bug is committed to
  `test/regressions/<property>.json` as the Schema-encoded input (commands are Schemas, so they
  encode to JSON). Each property runs its stored cases before any generated ones. A stored case is
  deleted only with the property it belongs to.
- **TLC traces.** A counterexample from TLC is translated into the model-based test's commands
  (§3.6) and stored the same way, so a bug the model found stays caught by a test that runs the
  real code.
- **Flakes.** A property or model-based test that fails once and passes on retry is a bug with a
  replay token, not a flake: CI never retries a property test.

### 7.4 What does not block merge, and why

| Not blocking | Why |
| --- | --- |
| Live tutor evals | They need a paid key and measure a model, not the code. The filter on the display path is what holds I-61, and that is a blocking property test. |
| Nightly jobs | They search. When one finds something it becomes a stored regression, which then blocks. |
| `Story.check` beyond its budget | Random stories past the explored depth add coverage, not a guarantee. |

## 8. Open questions for the lead, now decided

Each has a recommendation. Questions 1, 5, 6 and 7 change `learning-system.md`; the rest change
other documents or need a product decision. The lead decided all ten (`decisions.md`, V1–V10); the
line after each says where the decision now lives.

1. **Delete the §5.2 mastery table, or fix four of its rows.** TLC found four places where the
   table disagrees with the §5.1 closed form (F8): a graded answer on an unseen objective,
   a second `LessonCompleted`, a suspension while fading, and a placement pass followed by a graded
   answer. *Recommendation:* delete the table. Implement §5.1 as an incremental fold (keep
   `practisedAt`, `learnedAt` and the evidence days; compute peak at the end) and derive fading
   from `(peak, card, now)` instead of storing it. If the table stays, `MachineAgrees` becomes a
   blocking property test that runs the table and the closed form side by side.
   **Applied (V1):** `learning-system.md` §5.2 is the incremental fold; the table is deleted; fading is derived (§5.2) and I-44c holds the two together.
2. **Which answer counts when an exam item is answered twice.** §6.3 does not say, and two
   `Answered` events for one exam item are possible across a reload. *Recommendation:* the first
   effective answer by key, the same rule as I-43, and the exam UI locks an item once committed.
   **Applied (V2):** `learning-system.md` §6.3, rows "During" and "Answers", and I-51.
3. **What I-5 means once sync is in the path.** The server keeps the first blob it receives for an
   id (§8.10), and blobs use random IVs, so the server cannot compare plaintexts. Two replicas
   that hold different bytes for one id (possible only through corruption or a bug, since ids are
   unique per device) never converge on that event, whatever `merge` does locally. The upside is
   that corruption on one device cannot spread through the server. Two ways to close it:
   (a) detect and report: a device that pulls an id it holds with different bytes keeps the
   smaller bytes (I-5), counts it in diagnostics, and shows "One event on this device does not
   match your other devices" with an export link; (b) make I-5 hold end to end: encrypt with
   AES-GCM-SIV and the id as associated data, so re-pushing the same bytes gives the same blob;
   the server stores each distinct blob for an id and returns all of them, and clients apply I-5
   after decrypting. (b) tells the server only whether two blobs for one id hold the same bytes.
   *Recommendation:* (a) for the first release, since the case needs corruption; (b) if the
   diagnostic ever fires in the wild.
   **Applied (V3, option a):** `learning-system.md` §8.10, "One id, different bytes", and I-5.
4. **A prediction can change after a device has shown it (F7).** Two devices commit different
   predictions in one lab run while offline; after sync the first by key wins, so one device's
   displayed prediction is replaced. Convergence needs a single winner, so I-43 stays.
   *Recommendation:* when the effective prediction differs from the one a device showed, the lab
   shows both: "You predicted 0.3 here and 0.7 on another device first. The result is compared
   with 0.7." Restate §2.6's "immutable once committed" as "never replaced by a later commit".
   **Applied (V4):** `learning-system.md` §2.6 and I-43; `labs.md` §3.1.
5. **Exam composition for first tracks and long tracks (I-53).** A track with no prerequisite
   track has nowhere to draw its 7 other items from, and a track of more than 17 lessons cannot
   put one item per lesson into 17 track items. *Recommendation:* 24 items, at least one per
   lesson, up to 7 from prerequisite tracks when they exist and the rest from the track; a track
   of more than 24 lessons gets one exam per half.
   **Applied (V5, which changes the recommendation):** at least 2 items per lesson and one exam per half above 12 lessons, in `learning-system.md` §6.3 and I-53; every track file states its blueprint.
6. **Prove a track retests learned lessons (F11).** Placement answers are graded evidence, so a
   learner who completes a lesson and then takes Prove a track reaches Retained, and later
   Mastered, from placement answers alone, against I-55. *Recommendation:* Prove a track skips
   lessons already learned, as Test out does. The alternative, excluding placement answers from
   graded evidence, throws away real evidence for lessons placement does pass.
   **Applied (V6):** `learning-system.md` §6.2 and I-55.
7. **An exam started offline on two devices (F12).** Under §6.3 as written, the fold ignores an
   exam whose start guard fails, so a pass on an offline device is revoked when an earlier
   unfinished exam from another device arrives. *Recommendation:* enforce the cooldown and the
   one-exam rule on the start screen against the events the device holds, and count every
   complete, passing exam in the fold (`ExamRule = "monotone"` in the model). The start screen
   shows "An exam is in progress on another device" when it sees an unfinished one younger than
   the time limit.
   **Applied (V7):** `learning-system.md` §6.3, "Exams across devices", §8.4, I-52 and I-52b.
8. **FSRS version in the forgetting-curve lab.** `labs.md` (around lines 3072 and 3510) cites
   FSRS-4.5 and FSRS-5 defaults; `decisions.md` fixes FSRS-6. *Recommendation:* FSRS-6 throughout,
   and recompute the lab's "two reviews (days 5 and 29)" figure from the FSRS-6 defaults before it
   is written into copy.
   **Applied (V8):** `labs.md` §6.3 and §11 cite FSRS-6; the figures are recomputed from `ts-fsrs` 6.0.1 (two reviews; the latest schedule is days 4 and 34), and `labs/checks/fsrs.js` asserts them.
9. **`architecture.md` describes the `unfoldOnCommit` mutant as the design.** Its lesson-view
   paragraph says "committing an answer appends an event and unfolds the next segment". Only a
   reveal unfolds: a wrong answer shows a follow-up and keeps the segment folded (I-37 and the
   `unfoldOnCommit` mutant). *Recommendation:* "committing an answer appends an event; revealing
   the step unfolds the next segment".
   **Applied (V9):** `architecture.md`, "Socratic structure".
10. **Lab event names.** `labs.md` §3.6 lists `LabPredicted`, `LabFollowUpAnswered` and others;
    `learning-system.md` §8, which owns the schema, has `PredictionCommitted`,
    `PredictionResolved`, `PredictionSkipped` and `SocraticCommitted`. *Recommendation:*
    `learning-system.md` wins; `labs.md` §3.6 points to it instead of restating payloads. Also in
    `labs.md`: properties "each become a fast-check test" should read "an `effect/Arbitrary`
    property" (§3.7 here).
    **Applied (V10):** `labs.md` §3.6 points to `learning-system.md` §8; `labs.md` §4 and §7 say `effect/Arbitrary` property.
