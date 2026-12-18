---------------------------- MODULE MasteryGating ----------------------------
(***************************************************************************)
(* Mastery (learning-system.md §5), placement (§6.2) and boss-exam gating  *)
(* (§6.1, §6.3) over one replica's effective event set.                    *)
(*                                                                         *)
(* Time is whole learning days 0..MaxDay. The gaps are scaled down         *)
(* (RetainGap < MasterGap) so the 3-day and 7-day rules fit in a few days. *)
(* Recall is abstract: each objective has one card whose stability is a    *)
(* small integer; predicted recall is below FADE_R once more than          *)
(* FadeK * S days have passed since the last review.                       *)
(*                                                                         *)
(* E only grows. Sync is covered by SyncConvergence.tla, which shows that  *)
(* derive depends only on the set; here partial sync is checked directly:  *)
(* I-44 quantifies over every subset of E, because a replica can hold any  *)
(* subset of another replica's events.                                     *)
(*                                                                         *)
(* Three derivations are compared:                                         *)
(*   - the closed form of §5.1 (Peak, Fading, LearnedAt ...);              *)
(*   - the transition table of §5.2, applied to each event in key order   *)
(*     and held in the variable mc, with the corrections in Fixes         *)
(*     switched on or off;                                                *)
(*   - the exam rules of §6.3, either as written (ExamRule = "guarded":    *)
(*     the fold ignores a start whose guard fails) or as proposed          *)
(*     ("monotone": the guards act on the start screen; any complete,     *)
(*     passing exam counts).                                               *)
(*                                                                         *)
(* An event's key is (day t, sequence n within the day), as the HLC gives *)
(* a device's own events increasing keys. The learner's device appends    *)
(* in key order, so mc is updated once per append. Every subset of E is   *)
(* still a reachable set, so nothing is lost for the set-level checks.    *)
(***************************************************************************)
EXTENDS Integers, FiniteSets, Sequences, TLC

CONSTANTS
    Lessons,        \* lesson ids
    Objs,           \* objective ids
    LessonOf,       \* objective -> lesson
    Track,          \* lessons of the track the boss exam covers
    MaxDay, MaxEvents,
    RetainGap, MasterGap, Cooldown, Abandon,
    FadeK, SMax,
    Kinds,          \* event kinds the learner can append in this configuration
    Placements,     \* placement ids, run in order
    Exams,          \* exam ids
    RemoteExams,    \* TRUE: another device, offline, can run a whole exam
    PlaceLearned,   \* TRUE: placement may test lessons already learned (§6.2 as written)
    PassRule,       \* "answers": result from the answers present (as written)
                    \* "listed":  Finished lists its answers; result pending until all present
    CompletedRule,  \* "min" | "max": completedAt(l), which §5.1 leaves undefined
    ExamRule,       \* "guarded" (§6.3 as written) | "monotone" (proposed)
    Fixes,          \* corrections applied to the §5.2 table, subset of
                    \* {"row1", "placement", "complete", "fading"}
    CheckMachine,   \* TRUE: maintain mc (off where events arrive out of key order)
    Bug             \* "none" | "retaingap" | "nocooldown"

VARIABLES E, now, mc
vars == <<E, now, mc>>

Inf == 1000
None == "-"

Ev(t, n, k, o, x, c) == [t |-> t, n |-> n, k |-> k, o |-> o, x |-> x, c |-> c]

Min2(a, b) == IF a <= b THEN a ELSE b
Max2(a, b) == IF a >= b THEN a ELSE b
MinT(T) == IF T = {} THEN Inf ELSE CHOOSE x \in T : \A y \in T : x <= y
MaxT(T) == IF T = {} THEN Inf ELSE CHOOSE x \in T : \A y \in T : y <= x
ObjsOf(l) == {o \in Objs : LessonOf[o] = l}

\* Key order: (day, sequence within the day).
Before(a, b) == a.t < b.t \/ (a.t = b.t /\ a.n < b.n)
First(S) == CHOOSE e \in S : \A f \in S : e = f \/ Before(e, f)
Last(S)  == CHOOSE e \in S : \A f \in S : e = f \/ Before(f, e)

(***************************************************************************)
(* Evidence predicates of §5.1.                                            *)
(*   graded  item answer, correct, no hint (rating 3 when it is a review)  *)
(*   hinted  item answer, correct, one hint (practised, a success, not     *)
(*           graded)                                                       *)
(*   self    recall card, self-rated >= 2 (a success only)                 *)
(*   wrong   review rated 1 (a lapse)                                      *)
(*   pok     placement answer, correct, unflawed (graded, as §5.1 reads)   *)
(*   pbad    placement answer, wrong                                       *)
(*   soc     a Socratic or prediction event on a step listing o            *)
(***************************************************************************)
Touches(e, o) ==
    \/ e.k = "open" /\ e.o = LessonOf[o]
    \/ e.k \in {"soc", "graded", "hinted", "self", "wrong", "pok", "pbad"} /\ e.o = o
IsPractised(e, o) == e.k \in {"graded", "hinted", "pok"} /\ e.o = o
IsGraded(e, o)    == e.k \in {"graded", "pok"} /\ e.o = o
IsSuccess(e, o)   == e.k \in {"graded", "hinted", "self", "pok"} /\ e.o = o
IsLapse(e, o)     == e.k = "wrong" /\ e.o = o
IsReviewOk(e, o)  == e.k \in {"graded", "hinted", "self"} /\ e.o = o
CardKinds == {"graded", "hinted", "self", "wrong", "susp", "unsusp"}

(***************************************************************************)
(* Placement (§6.2): one block per lesson; pass iff every objective has a  *)
(* correct answer and at least 80% of the block's answers are correct.     *)
(***************************************************************************)
PlAnswers(S, x) == {e \in S : e.k \in {"pok", "pbad"} /\ e.x = x}
PlFin(S, x) == {e \in S : e.k = "pfin" /\ e.x = x}
BlockPass(S, x, l) ==
    LET B  == {e \in PlAnswers(S, x) : LessonOf[e.o] = l}
        ok == {e \in B : e.k = "pok"}
    IN /\ PlFin(S, x) # {}
       /\ PassRule = "listed" =>
            \A f \in PlFin(S, x) : f.c = Cardinality(PlAnswers(S, x))
       /\ \A o \in ObjsOf(l) : \E e \in ok : e.o = o
       /\ 5 * Cardinality(ok) >= 4 * Cardinality(B)
PlPassAt(S, l) ==
    MinT({f.t : f \in {f \in S : f.k = "pfin" /\ BlockPass(S, f.x, l)}})

(***************************************************************************)
(* The closed form of §5.1.                                                *)
(***************************************************************************)
ExposedAt(S, o)   == MinT({e.t : e \in {e \in S : Touches(e, o)}})
PractisedAt(S, o) == Min2(MinT({e.t : e \in {e \in S : IsPractised(e, o)}}),
                          PlPassAt(S, LessonOf[o]))
CompletedAt(S, l) ==
    LET T == {e.t : e \in {e \in S : e.k = "complete" /\ e.o = l}}
    IN IF CompletedRule = "min" THEN MinT(T) ELSE MaxT(T)
LearnedAt(S, l) ==
    LET c     == CompletedAt(S, l)
        ps    == {PractisedAt(S, o) : o \in ObjsOf(l)}
        inner == IF c = Inf \/ Inf \in ps THEN Inf ELSE Max2(c, MaxT(ps))
    IN Min2(PlPassAt(S, l), inner)

Gap == IF Bug = "retaingap" THEN RetainGap ELSE MasterGap

RetainEvs(S, o) ==
    LET L == LearnedAt(S, LessonOf[o])
    IN IF L = Inf THEN {} ELSE {e \in S : IsSuccess(e, o) /\ e.t >= L + RetainGap}
MasterEvs(S, o) ==
    LET L == LearnedAt(S, LessonOf[o])
    IN IF L = Inf THEN {} ELSE {e \in S : IsGraded(e, o) /\ e.t >= L + Gap}
RetainedAt(S, o) == MinT({e.t : e \in RetainEvs(S, o)})
MasteredAt(S, o) == MinT({e.t : e \in MasterEvs(S, o)})

\* 0 Unseen < 1 Learning < 2 Practised < 3 Retained < 4 Mastered
Peak(S, o) ==
    LET L == LearnedAt(S, LessonOf[o])
    IN IF L < Inf /\ \E e \in S : IsGraded(e, o) /\ e.t >= L + Gap THEN 4
       ELSE IF L < Inf /\ \E e \in S : IsSuccess(e, o) /\ e.t >= L + RetainGap THEN 3
       ELSE IF PractisedAt(S, o) < Inf THEN 2
       ELSE IF \E e \in S : Touches(e, o) THEN 1
       ELSE 0

LapsesAfterRetained(S, o) ==
    LET R == RetainEvs(S, o)
    IN IF R = {} THEN {} ELSE {e \in S : IsLapse(e, o) /\ Before(First(R), e)}
Unrecovered(S, o) ==
    LET Ls == LapsesAfterRetained(S, o)
    IN Ls # {} /\ LET l == Last(Ls)
                  IN ~\E s \in S : IsSuccess(s, o) /\ Before(l, s) /\ s.t > l.t

(***************************************************************************)
(* Abstract card memory (a stand-in for FSRS that keeps I-16..I-22's       *)
(* shape: a success raises S, a lapse lowers it).                          *)
(***************************************************************************)
CardInit == [ph |-> "new", s |-> 0, last |-> 0, lapses |-> 0, sus |-> FALSE]
StepCard(c, e) ==
    IF e.k = "susp" THEN [c EXCEPT !.sus = TRUE]
    ELSE IF e.k = "unsusp" THEN [c EXCEPT !.sus = FALSE]
    ELSE IF e.k = "wrong" THEN
        IF c.ph = "rev" THEN [c EXCEPT !.s = 1, !.last = e.t, !.lapses = @ + 1]
        ELSE [c EXCEPT !.last = e.t]
    ELSE IF c.ph = "new" THEN [c EXCEPT !.ph = "rev", !.s = 1, !.last = e.t]
    ELSE [c EXCEPT !.s = IF e.t > c.last THEN Min2(SMax, c.s + 1) ELSE c.s, !.last = e.t]

RECURSIVE FoldCard(_, _)
FoldCard(R, c) == IF R = {} THEN c ELSE LET e == First(R) IN FoldCard(R \ {e}, StepCard(c, e))
Card(S, o) == FoldCard({e \in S : e.o = o /\ e.k \in CardKinds}, CardInit)

LowR(c, n) == c.ph = "rev" /\ ~c.sus /\ n - c.last > FadeK * c.s
DueDay(c) == c.last + Max2(1, c.s)
Queue(S, n) == {o \in Objs : LET c == Card(S, o) IN c.ph = "rev" /\ ~c.sus /\ DueDay(c) <= n}

Fading(S, o, n) == Peak(S, o) >= 3 /\ (Unrecovered(S, o) \/ LowR(Card(S, o), n))
\* Fading(p) sits immediately below p.
DisplayRank(S, o, n) == 2 * Peak(S, o) - (IF Fading(S, o, n) THEN 1 ELSE 0)

LessonMastered(S, l) ==
    LET L == LearnedAt(S, l)
    IN /\ L < Inf
       /\ \A o \in ObjsOf(l) : Peak(S, o) = 4
       /\ \E e \in S : \E o \in ObjsOf(l) : IsReviewOk(e, o) /\ e.t >= L + RetainGap

(***************************************************************************)
(* The §5.2 transition table, folded in key order. Rows are tried top to   *)
(* bottom and the first match applies, as the table says. Each name in    *)
(* Fixes switches on one correction:                                       *)
(*   row1       row 1 does not swallow a practised answer on an Unseen     *)
(*              objective                                                  *)
(*   placement  the placement row also applies to a Practised objective    *)
(*              and takes the minimum                                      *)
(*   complete   a later LessonCompleted keeps the earlier learnedAt        *)
(*   fading     Fading is derived at read time (unrecovered lapse or low   *)
(*              recall), not held as a state                               *)
(***************************************************************************)
MInit == [lvl  |-> [o \in Objs |-> 0], fad |-> [o \in Objs |-> FALSE],
          ll   |-> [o \in Objs |-> -1], rec |-> [o \in Objs |-> TRUE],
          L    |-> [l \in Lessons |-> Inf], done |-> [l \in Lessons |-> FALSE],
          card |-> [o \in Objs |-> CardInit]]

FixF == "fading" \in Fixes

MTick(m, n) ==
    [m EXCEPT !.fad = [o \in Objs |->
        IF ~FixF /\ m.lvl[o] \in {3, 4} /\ ~m.fad[o] /\ LowR(m.card[o], n)
        THEN TRUE ELSE m.fad[o]]]

PlPassEv(e, l, S) == e.k = "pfin" /\ BlockPass(S, e.x, l)

RowOf(m, card2, e, o, S) ==
    LET l  == LessonOf[o]
        lv == m.lvl[o]
        fd == m.fad[o]
        L  == m.L[l]
        t  == e.t
    IN IF lv = 0 /\ Touches(e, o) /\ ~("row1" \in Fixes /\ IsPractised(e, o)) THEN 1
       ELSE IF lv \in {0, 1} /\ IsPractised(e, o) THEN 2
       ELSE IF PlPassEv(e, l, S) /\ (lv \in {0, 1} \/ ("placement" \in Fixes /\ lv >= 2)) THEN 3
       ELSE IF lv = 2 /\ e.k = "complete" /\ e.o = l
               /\ \A o2 \in ObjsOf(l) : m.lvl[o2] >= 2 THEN 4
       ELSE IF lv = 2 /\ IsGraded(e, o) /\ L < Inf /\ t >= L + MasterGap THEN 5
       ELSE IF lv = 2 /\ IsSuccess(e, o) /\ L < Inf /\ t >= L + RetainGap THEN 6
       ELSE IF lv = 3 /\ (~fd \/ FixF) /\ IsGraded(e, o) /\ L < Inf /\ t >= L + MasterGap THEN 7
       ELSE IF FixF THEN 0
       ELSE IF lv \in {3, 4} /\ ~fd /\ IsLapse(e, o) THEN 8
       ELSE IF fd /\ lv = 3 /\ IsGraded(e, o) /\ L < Inf /\ t >= L + MasterGap THEN 10
       ELSE IF fd /\ IsSuccess(e, o) /\ t > m.ll[o] /\ ~LowR(card2[o], t) THEN 11
       ELSE IF fd /\ IsLapse(e, o) THEN 12
       ELSE 0

\* MStep is split into stages that take the previous stage's values as
\* arguments, so each value is computed once per event.
MLvl(m, row) ==
    [o \in Objs |->
        CASE row[o] = 1 -> 1
          [] row[o] = 2 -> 2
          [] row[o] = 3 -> Max2(m.lvl[o], 2)
          [] row[o] \in {5, 7, 10} -> 4
          [] row[o] = 6 -> 3
          [] OTHER -> m.lvl[o]]

MFad(m, row, card2, t) ==
    [o \in Objs |->
        CASE row[o] = 8 -> TRUE
          [] row[o] = 10 -> ~(t > m.ll[o] /\ ~LowR(card2[o], t))
          [] row[o] = 11 -> FALSE
          [] OTHER -> m.fad[o]]

MLapse(m, row, e) ==
    [o \in Objs |-> IF FixF THEN m.lvl[o] >= 3 /\ IsLapse(e, o) ELSE row[o] \in {8, 12}]

ML(m, row, lvl2, done2, t) ==
    [l \in Lessons |->
        IF \E o \in ObjsOf(l) : row[o] = 3
        THEN IF "placement" \in Fixes THEN Min2(m.L[l], t) ELSE t
        ELSE IF \E o \in ObjsOf(l) : row[o] = 4
        THEN IF "complete" \in Fixes THEN Min2(m.L[l], t) ELSE t
        ELSE IF /\ \E o \in ObjsOf(l) : row[o] = 2
                /\ done2[l]
                /\ \A o2 \in ObjsOf(l) : lvl2[o2] >= 2
        THEN t
        ELSE m.L[l]]

MAssemble(m, e, row, card2, done2, lvl2, lap) ==
    [lvl  |-> lvl2,
     fad  |-> MFad(m, row, card2, e.t),
     ll   |-> [o \in Objs |-> IF lap[o] THEN e.t ELSE m.ll[o]],
     rec  |-> [o \in Objs |-> IF lap[o] THEN FALSE
                             ELSE IF IsSuccess(e, o) /\ e.t > m.ll[o] THEN TRUE
                             ELSE m.rec[o]],
     L    |-> ML(m, row, lvl2, done2, e.t),
     done |-> done2,
     card |-> card2]

MStage2(m, e, card2, done2, row) ==
    MAssemble(m, e, row, card2, done2, MLvl(m, row), MLapse(m, row, e))

MStage1(m, e, S, card2) ==
    MStage2(m, e, card2,
            [l \in Lessons |-> m.done[l] \/ (e.k = "complete" /\ e.o = l)],
            [o \in Objs |-> RowOf(m, card2, e, o, S)])

MStep(m0, e, S) ==
    LET m == MTick(m0, e.t)
    IN MStage1(m, e, S,
               [o \in Objs |-> IF e.o = o /\ e.k \in CardKinds
                               THEN StepCard(m.card[o], e) ELSE m.card[o]])

MDisplay(m, o, n) ==
    <<m.lvl[o],
      IF FixF THEN m.lvl[o] >= 3 /\ (~m.rec[o] \/ LowR(m.card[o], n)) ELSE m.fad[o]>>

(***************************************************************************)
(* Boss exams (§6.3). As written, the fold walks starts and finishes in   *)
(* key order and ignores an ExamStarted whose guard fails ("guarded").    *)
(* The proposed rule ("monotone") counts every exam that finished within  *)
(* the abandon window with all its listed answers present; the cooldown  *)
(* and one-at-a-time rules guard the start screen on each device.         *)
(***************************************************************************)
ExAnswers(S, x) == {e \in S : e.k \in {"eok", "ebad"} /\ e.x = x}
ExPending(S, f) == PassRule = "listed" /\ Cardinality(ExAnswers(S, f.x)) # f.c
ExPass(S, f) ==
    /\ \E e \in ExAnswers(S, f.x) : e.k = "eok"
    /\ ~\E e \in ExAnswers(S, f.x) : e.k = "ebad"

EInit == [cur |-> 0, curT |-> 0, lastFail |-> Inf,
          counted |-> {}, passed |-> {}, failed |-> {}]

EStep(st, e, S) ==
    IF e.k = "estart" THEN
        LET aband == st.cur # 0 /\ e.t >= st.curT + Abandon
            ok    == /\ st.cur = 0 \/ aband
                     /\ \/ st.lastFail = Inf
                        \/ e.t >= st.lastFail + Cooldown
                        \/ Bug = "nocooldown"
                     /\ \A l \in Track : LearnedAt(S, l) <= e.t
        IN IF ok THEN [st EXCEPT !.cur = e.x, !.curT = e.t, !.counted = @ \cup {e.x}]
           ELSE IF aband THEN [st EXCEPT !.cur = 0]
           ELSE st
    ELSE \* efin
        IF st.cur = e.x /\ e.t < st.curT + Abandon THEN
            IF ExPending(S, e) THEN [st EXCEPT !.cur = 0]
            ELSE IF ExPass(S, e) THEN [st EXCEPT !.cur = 0, !.passed = @ \cup {e.x}]
            ELSE [st EXCEPT !.cur = 0, !.lastFail = e.t, !.failed = @ \cup {e}]
        ELSE IF st.cur = e.x THEN [st EXCEPT !.cur = 0]
        ELSE st

RECURSIVE EF(_, _, _)
EF(R, st, S) == IF R = {} THEN st ELSE LET e == First(R) IN EF(R \ {e}, EStep(st, e, S), S)
ExamFold(S) == EF({e \in S : e.k \in {"estart", "efin"}}, EInit, S)

StartOf(S, x) == CHOOSE e \in S : e.k = "estart" /\ e.x = x
\* A finish that ends an exam inside the abandon window, with its answers present.
Complete(S, f) ==
    /\ f.k = "efin"
    /\ \E s \in S : s.k = "estart" /\ s.x = f.x /\ f.t < s.t + Abandon
    /\ ~ExPending(S, f)

ExamCounted(S) ==
    IF ExamRule = "guarded" THEN ExamFold(S).counted
    ELSE {s.x : s \in {s \in S : s.k = "estart"}}
ExamPassed(S) ==
    IF ExamRule = "guarded" THEN ExamFold(S).passed
    ELSE {f.x : f \in {f \in S : Complete(S, f) /\ ExPass(S, f)}}
ExamFailed(S) ==
    IF ExamRule = "guarded" THEN ExamFold(S).failed
    ELSE {f \in S : Complete(S, f) /\ ~ExPass(S, f)}
LastFailT(S) == IF ExamFailed(S) = {} THEN Inf ELSE MaxT({f.t : f \in ExamFailed(S)})

\* The exam in progress on this replica's view, or 0.
CurExam(S, n) ==
    IF ExamRule = "guarded"
    THEN LET st == ExamFold(S) IN IF st.cur # 0 /\ n < st.curT + Abandon THEN st.cur ELSE 0
    ELSE LET open == {s \in S : s.k = "estart" /\ n < s.t + Abandon
                                /\ ~\E f \in S : f.k = "efin" /\ f.x = s.x}
         IN IF open = {} THEN 0 ELSE (Last(open)).x
InProgress(S, n) == CurExam(S, n) # 0
CooldownOver(S, n) == LastFailT(S) = Inf \/ n >= LastFailT(S) + Cooldown \/ Bug = "nocooldown"
Available(S, n) ==
    /\ ~InProgress(S, n)
    /\ CooldownOver(S, n)
    /\ \A l \in Track : LearnedAt(S, l) < Inf
TrackPassed(S) == ExamPassed(S) # {}
UsedExams == {e.x : e \in {e \in E : e.k = "estart"}}

(***************************************************************************)
(* Actions.                                                                *)
(***************************************************************************)
CurPl ==
    IF \E x \in Placements : PlFin(E, x) = {}
    THEN CHOOSE x \in Placements : PlFin(E, x) = {} /\ \A y \in Placements : y < x => PlFin(E, y) # {}
    ELSE 0
PlObjs == IF PlaceLearned THEN Objs ELSE {o \in Objs : LearnedAt(E, LessonOf[o]) = Inf}
NextExam ==
    IF Exams \ UsedExams = {} THEN 0
    ELSE CHOOSE x \in Exams \ UsedExams : \A y \in Exams \ UsedExams : x <= y

\* The next sequence number on the current day: local appends come last in key order.
DayN == Cardinality({f \in E : f.t = now})

PlacementEvs ==
    IF CurPl = 0 THEN {}
    ELSE {Ev(now, DayN, k, o, CurPl, 0) : k \in Kinds \cap {"pok", "pbad"}, o \in PlObjs}
         \cup (IF "pfin" \in Kinds /\ PlAnswers(E, CurPl) # {}
               THEN {Ev(now, DayN, "pfin", None, CurPl, Cardinality(PlAnswers(E, CurPl)))}
               ELSE {})

ExamEvs ==
    IF "estart" \notin Kinds THEN {}
    ELSE LET x == CurExam(E, now) IN
         (IF Available(E, now) /\ NextExam # 0
          THEN {Ev(now, DayN, "estart", None, NextExam, 0)} ELSE {})
         \cup (IF x # 0
               THEN {Ev(now, DayN, k, None, x, 0) : k \in {"eok", "ebad"}}
                    \cup {Ev(now, DayN, "efin", None, x, Cardinality(ExAnswers(E, x)))}
               ELSE {})

LocalEvs ==
    {Ev(now, DayN, k, l, 0, 0) : k \in Kinds \cap {"open", "complete"}, l \in Lessons}
    \cup {Ev(now, DayN, k, o, 0, 0) : k \in Kinds \cap ({"soc"} \cup CardKinds), o \in Objs}
    \cup PlacementEvs
    \cup ExamEvs

Init == E = {} /\ now = 0 /\ mc = MInit

Tick == now < MaxDay /\ now' = now + 1 /\ UNCHANGED <<E, mc>>

Add(e) ==
    /\ Cardinality(E) < MaxEvents
    /\ E' = E \cup {e}
    /\ mc' = IF CheckMachine THEN MStep(mc, e, E \cup {e}) ELSE mc
    /\ UNCHANGED now

\* Another device, offline, ran a whole exam: start, one answer, finish. Its
\* events arrive late and sort among the local ones, so mc is not maintained.
\* That device saw only part of E, so its cooldown and one-at-a-time guards
\* are not modelled; its "learned" guard is, since learnedAt on any subset is
\* no earlier than on E (I-44).
RemoteExam ==
    /\ RemoteExams
    /\ ~CheckMachine
    /\ Cardinality(E) + 3 <= MaxEvents
    /\ \E x \in Exams \ UsedExams, t1 \in 0..now, d \in 0..Abandon, a \in {"eok", "ebad"} :
         LET t2 == t1 + d
             n1 == Cardinality({f \in E : f.t = t1})
             n2 == IF d = 0 THEN n1 + 1 ELSE Cardinality({f \in E : f.t = t2})
         IN /\ t2 <= now
            /\ \A l \in Track : LearnedAt(E, l) <= t1
            /\ E' = E \cup {Ev(t1, n1, "estart", None, x, 0), Ev(t2, n2, a, None, x, 0),
                            Ev(t2, n2 + 1, "efin", None, x, 1)}
    /\ UNCHANGED <<now, mc>>

Next == Tick \/ (\E e \in LocalEvs : Add(e)) \/ RemoteExam

Spec == Init /\ [][Next]_vars

(***************************************************************************)
(* Invariants.                                                             *)
(***************************************************************************)
TypeOK == now \in 0..MaxDay /\ Cardinality(E) <= MaxEvents

\* I-44 Peak is monotone in evidence. A replica can hold any subset of E.
PeakMonotone == \A S \in SUBSET E : \A o \in Objs : Peak(S, o) <= Peak(E, o)

\* I-45 Levels nest.
LevelsNest ==
    \A o \in Objs :
        /\ MasteredAt(E, o) < Inf => RetainedAt(E, o) < Inf
        /\ RetainedAt(E, o) < Inf => PractisedAt(E, o) < Inf
        /\ PractisedAt(E, o) < Inf => ExposedAt(E, o) < Inf
        /\ MasteredAt(E, o) < Inf => MasteredAt(E, o) >= RetainedAt(E, o)

\* I-46, objective half, and I-50: Mastered rests on an auto-graded answer
\* at least MASTER_GAP after learning, restated from the events.
MasteredNeedsGradedLater ==
    \A o \in Objs : Peak(E, o) = 4 =>
        \E e \in E : IsGraded(e, o) /\ e.k # "self"
                     /\ e.t >= LearnedAt(E, LessonOf[o]) + MasterGap

\* I-46, lesson half.
LessonMasteredNeedsReview ==
    \A l \in Lessons : LessonMastered(E, l) =>
        LET L == LearnedAt(E, l)
        IN /\ \E e \in E : \E o \in ObjsOf(l) : IsReviewOk(e, o) /\ e.t >= L + RetainGap
           /\ \A o \in ObjsOf(l) : \E e \in E : IsGraded(e, o) /\ e.t >= L + MasterGap

\* I-47
FadingNeedsRetained == \A o \in Objs : Fading(E, o, now) => Peak(E, o) >= 3

\* I-40 Socratic and prediction events are free.
SocraticFree ==
    LET F == {e \in E : e.k = "soc"}
    IN \A o \in Objs :
        /\ PractisedAt(E, o) = PractisedAt(E \ F, o)
        /\ RetainedAt(E, o) = RetainedAt(E \ F, o)
        /\ MasteredAt(E, o) = MasteredAt(E \ F, o)
        /\ Card(E, o) = Card(E \ F, o)

\* I-55 A placement pass makes the lesson Learned and its objectives Practised ...
PlacementLearns ==
    \A l \in Lessons : PlPassAt(E, l) < Inf =>
        /\ LearnedAt(E, l) < Inf
        /\ \A o \in ObjsOf(l) : Peak(E, o) >= 2
\* ... and never more: with every non-placement answer removed, nothing is above Practised.
PlacementNeverAlone ==
    LET E0 == {e \in E : e.k \notin {"graded", "hinted", "self", "wrong"}}
    IN \A o \in Objs : Peak(E0, o) <= 2

\* I-18 and I-33 on the abstract cards.
DueAfterReview == \A o \in Objs : LET c == Card(E, o) IN c.ph = "rev" => DueDay(c) > c.last
SuspendedNotQueued == \A o \in Queue(E, now) : ~Card(E, o).sus

\* The §5.2 table agrees with the closed form.
MachineAgrees ==
    LET m == MTick(mc, now)
    IN \A o \in Objs : MDisplay(m, o, now) = <<Peak(E, o), Fading(E, o, now)>>

\* I-52 as written: no counted exam starts within the cooldown after a failed
\* exam, and at most one is in progress. Meaningful for ExamRule = "guarded".
ExamCooldown ==
    LET st == ExamFold(E)
    IN \A x \in st.counted : \A f \in st.failed :
         Before(f, StartOf(E, x)) => StartOf(E, x).t >= f.t + Cooldown
OneExamAtATime ==
    LET st == ExamFold(E)
    IN \A x, y \in st.counted :
         LET sx == StartOf(E, x)
             sy == StartOf(E, y)
             fx == {f \in E : f.k = "efin" /\ f.x = x}
         IN (x # y /\ Before(sx, sy)) =>
              \/ \E f \in fx : Before(f, sy)
              \/ sy.t >= sx.t + Abandon
\* §6.1 Exams lock until every lesson of the track is learned.
ExamNeedsLearned ==
    \A x \in ExamCounted(E) : \A l \in Track : LearnedAt(E, l) <= StartOf(E, x).t
AvailableNeedsLearned ==
    Available(E, now) => \A l \in Track : LearnedAt(E, l) < Inf
\* §6.3 An abandoned exam neither passes nor starts a cooldown.
AbandonedHasNoEffect ==
    /\ \A x \in ExamPassed(E) : \E f \in E : f.k = "efin" /\ f.x = x
                                         /\ f.t < StartOf(E, x).t + Abandon
    /\ \A f \in ExamFailed(E) : f.t < StartOf(E, f.x).t + Abandon
\* Not in learning-system.md: a replica holding part of the events never shows
\* a track as passed when the full set does not.
TrackPassedMonotone == \A S \in SUBSET E : TrackPassed(S) => TrackPassed(E)

(***************************************************************************)
(* Action properties.                                                      *)
(***************************************************************************)
\* I-44 per step, and "display drops only through fading".
DisplayDropsOnlyByFading ==
    [][\A o \in Objs :
         /\ Peak(E', o) >= Peak(E, o)
         /\ DisplayRank(E', o, now') < DisplayRank(E, o, now) =>
              Fading(E', o, now') /\ Peak(E', o) = Peak(E, o)]_vars
\* I-52 restated per device: the start screen never starts an exam while one
\* is in progress, within the cooldown after a failed exam the device holds,
\* or before every lesson of the track is learned.
ExamStartGuarded ==
    [][(Cardinality(E' \ E) = 1 /\ \E e \in E' \ E : e.k = "estart") =>
         /\ ~InProgress(E, now)
         /\ LastFailT(E) = Inf \/ now >= LastFailT(E) + Cooldown
         /\ \A l \in Track : LearnedAt(E, l) < Inf]_vars
\* I-48 For a fixed event set, fading is monotone in time.
FadingMonotoneInTime ==
    [][E' = E => \A o \in Objs : Fading(E, o, now) => Fading(E', o, now')]_vars

=============================================================================
