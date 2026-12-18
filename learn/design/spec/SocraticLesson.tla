---------------------------- MODULE SocraticLesson ----------------------------
(***************************************************************************)
(* Socratic steps, lab predictions and the unfolding of a lesson           *)
(* (learning-system.md §2.3, §2.6; architecture.md "Socratic structure").  *)
(*                                                                         *)
(* Two devices hold copies of one learner's events. Each device's UI shows *)
(* the state its own fold derives and appends only events that state       *)
(* allows. Events reach the other device one at a time, in any order, so   *)
(* a device can hold a later step's answer before the earlier step's. A    *)
(* device can answer in a run another device started (the run is current  *)
(* on both), so the same step can be answered on both while offline.       *)
(*                                                                         *)
(* Runs are constants: lesson runs start at step 1 and may carry one lab   *)
(* prediction; a repair run asks one step (§4.8, §7).                      *)
(*                                                                         *)
(* Three rules can be read two ways; each is a switch, and verification.md *)
(* records the counterexamples that decide between them:                   *)
(*   RevealRule  "sequential": a step's state is the §2.3 machine run over *)
(*                the run's events in key order, ignoring events whose     *)
(*                guard fails (the spec as written);                       *)
(*               "monotone": a step is revealed once the device holds any *)
(*                revealing event for it (expected answer, Show me, or the *)
(*                last-round commit) and its previous step is revealed;    *)
(*                otherwise as "sequential". (proposed, finding F3)        *)
(*   FirstRule   "earliest": a run's first step is the step of its        *)
(*                earliest event (§2.3 as written);                        *)
(*               "declared": every event carries its run's first step     *)
(*                (proposed, finding F4).                                  *)
(*   SegmentRule "current": prose segments follow the current run, the    *)
(*                one whose latest event has the greatest key (§2.3);      *)
(*               "union": a segment stays unfolded once any lesson run    *)
(*                has revealed its step (proposed, finding F5).            *)
(*   Bug         "none", or an injected UI or fold bug.                    *)
(***************************************************************************)
EXTENDS Integers, Sequences, FiniteSets, TLC

CONSTANTS
    Replicas,      \* devices, e.g. {1, 2}
    Steps,         \* 1..N
    MaxRounds,     \* MAX_ROUNDS
    Runs,          \* run ids
    RunCreator,    \* RunCreator[run]: the device that starts it
    RunFirst,      \* RunFirst[run]: its first step (1 for lesson runs)
    RunLast,       \* RunLast[run]: its last step (= first for a repair run)
    LessonRuns,    \* the runs that are lesson runs (they carry the prediction)
    MaxEvents,
    WithPrediction, \* whether lesson runs carry a lab prediction
    RevealRule, FirstRule, SegmentRule,
    Bug            \* "none" | "unfoldOnCommit" | "otherFollowUp"

ASSUME RevealRule \in {"sequential", "monotone"}
ASSUME FirstRule \in {"earliest", "declared"}
ASSUME SegmentRule \in {"current", "union"}
ASSUME Bug \in {"none", "unfoldOnCommit", "otherFollowUp"}

Wrongs  == {"w1", "other"}
Matches == {"exp"} \cup Wrongs
NoMatch == "none"

VARIABLES
    store,    \* store[d]: the events device d holds
    view,     \* view[d]: what device d derives from store[d] (a function of
              \* it, kept in the state so it is computed once per state)
    created
vars == <<store, view, created>>

-----------------------------------------------------------------------------
(* Keys: a device stamps a new event above every event it holds (the       *)
(* HLC guarantee of SyncConvergence, I-12); ties break by device.          *)

Before(x, y) == x.k < y.k \/ (x.k = y.k /\ x.dev < y.dev)
MinEv(S) == CHOOSE x \in S : \A y \in S : y = x \/ Before(x, y)
MaxEv(S) == CHOOSE x \in S : \A y \in S : y = x \/ Before(y, x)
MaxK(S)  == IF S = {} THEN 0 ELSE MaxEv(S).k

StepTypes == {"commit", "follow", "show"}
PredTypes == {"pcommit", "pskip", "presolve"}

RunEvents(E, rho)  == {e \in E : e.run = rho}
StepEvents(E, rho) == {e \in RunEvents(E, rho) : e.type \in StepTypes}

\* The first step a device derives for a run.
FirstOf(E, rho) ==
    IF FirstRule = "declared" \/ StepEvents(E, rho) = {}
    THEN RunFirst[rho]
    ELSE MinEv(StepEvents(E, rho)).step

LastOf(E, rho) == RunLast[rho]

-----------------------------------------------------------------------------
(* Step states *)

Hidden      == [tag |-> "hidden", r |-> 0, w |-> NoMatch, out |-> "none"]
Asked(r)    == [tag |-> "asked", r |-> r, w |-> NoMatch, out |-> "none"]
FollowUp(w, r) == [tag |-> "follow", r |-> r, w |-> w, out |-> "none"]
Revealed(o) == [tag |-> "revealed", r |-> 0, w |-> NoMatch, out |-> o]
Unset       == [tag |-> "unset", r |-> 0, w |-> NoMatch, out |-> "none"]

Reveals(e) ==
    \/ e.type = "commit" /\ e.match = "exp"
    \/ e.type = "commit" /\ e.round = MaxRounds
    \/ e.type = "show"

OutcomeOf(e) ==
    CASE e.type = "show" -> "shown"
      [] e.match = "exp" /\ e.round = 0 -> "firstTry"
      [] e.match = "exp" -> "afterFollowUp"
      [] OTHER -> "exhausted"

\* Monotone reveal: steps revealed on the strength of the events held.
RECURSIVE MonoRevealed(_, _, _, _)
MonoRevealed(E, rho, s, acc) ==
    IF s > LastOf(E, rho) THEN acc
    ELSE IF (s = FirstOf(E, rho) \/ (s - 1) \in acc)
            /\ \E e \in StepEvents(E, rho) : e.step = s /\ Reveals(e)
         THEN MonoRevealed(E, rho, s + 1, acc \cup {s})
         ELSE acc

RevealedSet(E, rho) ==
    IF RevealRule = "monotone"
    THEN MonoRevealed(E, rho, FirstOf(E, rho), {})
    ELSE {}

\* The status of step s given the explicit states folded so far.
Status(E, rho, st, s) ==
    IF st[s].tag /= "unset" THEN st[s]
    ELSE IF s = FirstOf(E, rho)
            \/ (s > FirstOf(E, rho) /\ s <= LastOf(E, rho) /\ st[s - 1].tag = "revealed")
         THEN Asked(0)
         ELSE Hidden

\* One event applied to the step states (§2.3), on top of any monotone reveals.
Apply(E, rho, st, e) ==
    LET s   == e.step
        cur == Status(E, rho, st, s)
    IN
    IF cur.tag = "revealed" THEN st
    ELSE CASE e.type = "commit" /\ cur.tag = "asked" /\ cur.r = e.round ->
                IF e.match = "exp"
                THEN [st EXCEPT ![s] = Revealed(IF e.round = 0 THEN "firstTry" ELSE "afterFollowUp")]
                ELSE IF e.round < MaxRounds
                     THEN [st EXCEPT ![s] = FollowUp(IF Bug = "otherFollowUp" THEN "other" ELSE e.match,
                                                     e.round + 1)]
                     ELSE [st EXCEPT ![s] = Revealed("exhausted")]
           [] e.type = "follow" /\ cur.tag = "follow" /\ cur.r = e.round /\ cur.w = e.match ->
                [st EXCEPT ![s] = Asked(e.round)]
           [] e.type = "show" /\ cur.tag \in {"asked", "follow"} /\ cur.r = e.round ->
                [st EXCEPT ![s] = Revealed("shown")]
           [] OTHER -> st

\* Monotone reveals are installed before each event is applied, so the
\* sequential part never acts on a step the device knows is revealed.
WithMono(E, rho, R, st) ==
    [s \in Steps |->
          IF s \in R /\ st[s].tag /= "revealed"
          THEN Revealed(OutcomeOf(MinEv({e \in StepEvents(E, rho) : e.step = s /\ Reveals(e)})))
          ELSE st[s]]

RECURSIVE FoldSteps(_, _, _, _, _)
FoldSteps(E, rho, R, st, S) ==
    IF S = {} THEN st
    ELSE LET m == MinEv(S)
         IN FoldSteps(E, rho, R, Apply(E, rho, WithMono(E, rho, R, st), m), S \ {m})

StepStates(E, rho) ==
    LET R  == RevealedSet(E, rho)
        st == WithMono(E, rho, R, FoldSteps(E, rho, R, [s \in Steps |-> Unset], StepEvents(E, rho)))
    IN [s \in Steps |-> Status(E, rho, st, s)]

-----------------------------------------------------------------------------
(* Lab prediction per run (§2.6): Open -> Committed -> Resolved, or Skipped *)

RECURSIVE FoldPred(_, _)
FoldPred(p, S) ==
    IF S = {} THEN p
    ELSE LET e == MinEv(S)
             p2 == CASE e.type = "pcommit"  /\ p.tag = "open" -> [tag |-> "committed", v |-> e.match]
                     [] e.type = "pskip"    /\ p.tag = "open" -> [tag |-> "skipped", v |-> NoMatch]
                     [] e.type = "presolve" /\ p.tag = "committed" -> [p EXCEPT !.tag = "resolved"]
                     [] OTHER -> p
         IN FoldPred(p2, S \ {e})

PredState(E, rho) ==
    FoldPred([tag |-> "open", v |-> NoMatch], {e \in RunEvents(E, rho) : e.type \in PredTypes})

-----------------------------------------------------------------------------
(* What a device shows *)

RunsWithEvents(E) == {rho \in Runs : RunEvents(E, rho) /= {}}

CurrentRun(E) ==
    IF RunsWithEvents(E) = {} THEN "none"
    ELSE CHOOSE rho \in RunsWithEvents(E) :
           \A x \in RunsWithEvents(E) : x = rho \/ Before(MaxEv(RunEvents(E, x)), MaxEv(RunEvents(E, rho)))

\* Prose segment k (the one after ::Ask k) is visible, given the step
\* states st[rho] of every run.
SegVisibleIn(E, st, k) ==
    CASE Bug = "unfoldOnCommit" ->
           LET rho == CurrentRun(E) IN
           rho /= "none" /\ rho \in LessonRuns
           /\ \E e \in StepEvents(E, rho) : e.step = k /\ e.type = "commit"
      [] SegmentRule = "current" ->
           LET rho == CurrentRun(E) IN
           rho /= "none" /\ rho \in LessonRuns /\ st[rho][k].tag = "revealed"
      [] OTHER ->
           \E rho \in LessonRuns : st[rho][k].tag = "revealed"

\* Everything a device's screens show, derived from its events.
View(E) ==
    LET st == [rho \in Runs |-> StepStates(E, rho)]
    IN [st    |-> st,
        pred  |-> [rho \in Runs |-> PredState(E, rho)],
        seg   |-> [k \in Steps |-> SegVisibleIn(E, st, k)],
        first |-> [rho \in Runs |-> FirstOf(E, rho)],
        cur   |-> CurrentRun(E)]

-----------------------------------------------------------------------------
(* Actions *)

Init ==
    /\ store = [d \in Replicas |-> {}]
    /\ view = [d \in Replicas |-> View({})]
    /\ created = 0

NewEvent(d, rho, s, ty, rd, m) ==
    [k |-> MaxK(store[d]) + 1, dev |-> d, run |-> rho, step |-> s,
     type |-> ty, round |-> rd, match |-> m]

Emit(d, e) ==
    /\ store' = [store EXCEPT ![d] = @ \cup {e}]
    /\ view' = [view EXCEPT ![d] = View(store'[d])]
    /\ created' = created + 1

\* Runs device d's UI can act in: the current run, or a run it starts.
ActiveRuns(d) ==
    LET cur == view[d].cur
    IN (IF cur = "none" THEN {} ELSE {cur})
       \cup {rho \in Runs : RunCreator[rho] = d /\ RunEvents(store[d], rho) = {}}

\* The learner on device d acts on what d's screen shows.
Act(d) ==
    /\ created < MaxEvents
    /\ \E rho \in ActiveRuns(d) :
         LET st == view[d].st[rho]
             p  == view[d].pred[rho]
         IN \/ \E s \in Steps :
                 \/ /\ st[s].tag = "asked"
                    /\ \/ \E m \in Matches : Emit(d, NewEvent(d, rho, s, "commit", st[s].r, m))
                       \/ Emit(d, NewEvent(d, rho, s, "show", st[s].r, NoMatch))
                 \/ /\ st[s].tag = "follow"
                    /\ \/ Emit(d, NewEvent(d, rho, s, "follow", st[s].r, st[s].w))
                       \/ Emit(d, NewEvent(d, rho, s, "show", st[s].r, NoMatch))
            \/ /\ WithPrediction /\ rho \in LessonRuns
               /\ \/ p.tag = "open" /\ \E v \in {"exp", "w1"} :
                        Emit(d, NewEvent(d, rho, 0, "pcommit", 0, v))
                  \/ p.tag = "open" /\ Emit(d, NewEvent(d, rho, 0, "pskip", 0, NoMatch))
                  \/ p.tag = "committed" /\ Emit(d, NewEvent(d, rho, 0, "presolve", 0, NoMatch))

Deliver(a, b) ==
    /\ a /= b
    /\ \E e \in store[a] \ store[b] :
         /\ store' = [store EXCEPT ![b] = @ \cup {e}]
         /\ view' = [view EXCEPT ![b] = View(store'[b])]
         /\ UNCHANGED created

Next == \E d \in Replicas : Act(d) \/ \E b \in Replicas : Deliver(d, b)
Spec == Init /\ [][Next]_vars

-----------------------------------------------------------------------------
(* Invariants, on every device's view of every run *)

StepEv(E, rho, s, ty) == {e \in StepEvents(E, rho) : e.step = s /\ e.type = ty}

\* I-35: no reveal without a committed answer or a recorded Show me.
NoRevealWithoutCommit ==
    \A d \in Replicas, rho \in Runs, s \in Steps :
        view[d].st[rho][s].tag = "revealed" =>
            StepEv(store[d], rho, s, "commit") \cup StepEv(store[d], rho, s, "show") /= {}

\* I-36 (restated, see verification.md): a follow-up for w at round r is
\* shown only if the run holds a commit at round r - 1 that matched w, and
\* w is a wrong answer.
FollowUpMatchesAnswer ==
    \A d \in Replicas, rho \in Runs, s \in Steps :
        LET x == view[d].st[rho][s]
        IN x.tag = "follow" =>
             /\ x.w \in Wrongs
             /\ \E e \in StepEv(store[d], rho, s, "commit") : e.round = x.r - 1 /\ e.match = x.w

\* I-36 as written: "the run's latest commit on the step, at round r - 1,
\* matched w". Kept to show why it is restated (finding F6).
FollowUpMatchesLatest ==
    \A d \in Replicas, rho \in Runs, s \in Steps :
        LET x == view[d].st[rho][s]
            C == {e \in StepEv(store[d], rho, s, "commit") : e.round = x.r - 1}
        IN x.tag = "follow" => (C /= {} /\ MaxEv(C).match = x.w)

\* I-37: a step past the run's true first step is open only after the step
\* before it is revealed; a prose segment is visible only after its ::Ask
\* and every ::Ask before it are revealed in some lesson run.
Order ==
    \A d \in Replicas, rho \in Runs, s \in Steps :
        (s /= RunFirst[rho] /\ view[d].st[rho][s].tag /= "hidden") =>
            /\ s > RunFirst[rho] /\ s <= RunLast[rho]
            /\ view[d].st[rho][s - 1].tag = "revealed"

SegmentsInOrder ==
    \A d \in Replicas, k \in Steps :
        view[d].seg[k] =>
            \E rho \in LessonRuns : \A j \in 1..k : view[d].st[rho][j].tag = "revealed"

\* I-38: at most MAX_ROUNDS follow-ups; the commit at round MAX_ROUNDS
\* reveals; "exhausted" only after it.
RoundsBounded ==
    \A d \in Replicas, rho \in Runs, s \in Steps :
        LET x == view[d].st[rho][s]
        IN /\ x.tag = "follow" => x.r \in 1..MaxRounds
           /\ x.tag = "asked"  => x.r \in 0..MaxRounds
           /\ x.out = "exhausted" =>
                \E e \in StepEv(store[d], rho, s, "commit") : e.round = MaxRounds /\ e.match /= "exp"

\* I-43: the folded prediction is the run's first commit by key.
FirstPredictionWins ==
    \A d \in Replicas, rho \in LessonRuns :
        LET p == view[d].pred[rho]
            C == {e \in RunEvents(store[d], rho) : e.type = "pcommit"}
        IN p.tag \in {"committed", "resolved"} => p.v = MinEv(C).match

Safety == NoRevealWithoutCommit /\ FollowUpMatchesAnswer /\ Order
          /\ SegmentsInOrder /\ RoundsBounded /\ FirstPredictionWins

-----------------------------------------------------------------------------
(* Properties of steps: what a device has shown, it keeps showing *)

\* I-39 per device over time: a revealed step never folds back.
RevealStable ==
    [][ \A d \in Replicas, rho \in Runs, s \in Steps :
          view[d].st[rho][s].tag = "revealed" =>
            view'[d].st[rho][s].tag = "revealed" ]_vars

\* Prose a device has unfolded stays unfolded.
SegmentsStable ==
    [][ \A d \in Replicas, k \in Steps :
          view[d].seg[k] => view'[d].seg[k] ]_vars

\* A run's first step, once a device has derived it, does not change.
FirstStepStable ==
    [][ \A d \in Replicas, rho \in Runs :
          StepEvents(store[d], rho) /= {} =>
            view[d].first[rho] = view'[d].first[rho] ]_vars

\* A committed prediction a device has shown is not replaced (§2.6:
\* "immutable once committed").
PredictionStable ==
    [][ \A d \in Replicas, rho \in LessonRuns :
          view[d].pred[rho].tag \in {"committed", "resolved"} =>
            view'[d].pred[rho].v = view[d].pred[rho].v ]_vars

StateBound == created <= MaxEvents
=============================================================================
