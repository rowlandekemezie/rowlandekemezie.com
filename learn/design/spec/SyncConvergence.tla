--------------------------- MODULE SyncConvergence ---------------------------
(***************************************************************************)
(* Clocks, delivery and the staged fold (learning-system.md §8.3, §8.4).   *)
(*                                                                         *)
(* Devices append events stamped by a hybrid logical clock read from       *)
(* physical clocks that drift, step backwards, and in one device run ahead *)
(* of true time. Any event a device holds can reach any other device at    *)
(* any time, one at a time, in any order, more than once: a superset of    *)
(* what pulls, pushes, exports and imports can do. The protocol that       *)
(* produces those deliveries (server, outbox, cursor) is SyncProtocol.     *)
(*                                                                         *)
(* Each device derives state with the staged fold of §8.4 (decode, hold    *)
(* back, retract, settings by last writer, fold in key order) the way an   *)
(* implementation would: from a checkpoint when the checkpoint is valid.   *)
(* The fold is abstract but order-sensitive: one card whose stability      *)
(* rises on a pass by an amount that depends on a learner setting and on   *)
(* the time since its last review, and falls on a lapse. A fold in arrival *)
(* order, a stale checkpoint, or a clock that ignores what it has seen     *)
(* makes some device's state differ, and the checks below catch it.        *)
(*                                                                         *)
(* Switches:                                                               *)
(*   HoldBackClock "hwm"  hold back against the device's high-water mark   *)
(*                        of physical time (proposed, verification.md F1); *)
(*                 "phys" against the raw physical clock, as §8.3 reads.   *)
(*   Bug           "none" for the real check; any other value injects one  *)
(*                 implementation bug to show the checks have teeth.       *)
(***************************************************************************)
EXTENDS Integers, Sequences, FiniteSets, TLC

CONSTANTS
    Replicas,       \* device ids, integers, e.g. {1, 2, 3}
    Offsets,        \* Offsets[r]: clock offsets device r may take
    CpReplicas,     \* devices that save checkpoints
    MaxTime,        \* true time runs over 0..MaxTime
    MaxFuture,      \* MAX_FUTURE
    RetractWindow,  \* RETRACT_WINDOW
    MaxEvents,      \* events created in one behaviour
    NMax,           \* largest HLC counter (65535 in the product)
    SMax,           \* cap on the abstract stability
    Kinds,          \* event kinds devices may append
    HoldBackClock,  \* "hwm" or "phys"
    Bug             \* "none" | "arrival" | "nodigest" | "nosettings"
                    \*   | "tickown" | "tickheld"

ASSUME Kinds \subseteq {"pass", "fail", "setA", "setB", "retract", "unk"}
ASSUME HoldBackClock \in {"hwm", "phys"}
ASSUME Bug \in {"none", "arrival", "nodigest", "nosettings", "tickown", "tickheld"}
ASSUME CpReplicas \subseteq Replicas

VARIABLES
    t,        \* true time
    off,      \* off[r]: clock offset of device r; its physical clock is t + off[r]
    hwm,      \* hwm[r]: the greatest physical time device r has read
    store,    \* store[r]: the device's set of events
    arr,      \* arr[r]: ids in arrival order (kept only when Bug = "arrival")
    cp,       \* cp[r]: the device's checkpoint
    created   \* events created so far

vars == <<t, off, hwm, store, arr, cp, created>>

-----------------------------------------------------------------------------
(* Keys and clocks *)

Max(a, b) == IF a >= b THEN a ELSE b
Min(a, b) == IF a <= b THEN a ELSE b

\* Ids are <<device, local sequence number>>. Random ids in the product
\* order arbitrarily; this is one fixed arbitrary order.
NoId == <<0, 0>>
IdLt(a, b) == a[1] < b[1] \/ (a[1] = b[1] /\ a[2] < b[2])

\* key(e) = (at.w, at.n, id), compared lexicographically. Applies to events
\* and to key records [w, n, id].
Before(x, y) ==
    \/ x.w < y.w
    \/ x.w = y.w /\ x.n < y.n
    \/ x.w = y.w /\ x.n = y.n /\ IdLt(x.id, y.id)

KeyOf(e) == [w |-> e.w, n |-> e.n, id |-> e.id]
Bottom   == [w |-> -100, n |-> 0, id |-> NoId]

MinEv(S) == CHOOSE x \in S : \A y \in S : y = x \/ Before(x, y)
MaxEv(S) == CHOOSE x \in S : \A y \in S : y = x \/ Before(y, x)

Ids(S) == {e.id : e \in S}
Own(r, S) == {e \in S : e.id[1] = r}

Phys(r) == t + off[r]
Now(r)  == IF HoldBackClock = "hwm" THEN hwm[r] ELSE Phys(r)

Visible(E, now) == {e \in E : e.w <= now + MaxFuture}

\* tick(maxAt, phys) of §8.3, maxAt being the greatest key in S.
Tick(S, p) ==
    IF S = {} THEN <<p, 0>>
    ELSE LET m == MaxEv(S) IN
         IF p > m.w THEN <<p, 0>>
         ELSE IF m.n < NMax THEN <<m.w, m.n + 1>>
         ELSE <<m.w + 1, 0>>

\* The events whose greatest key a device's next stamp must exceed.
ClockPool(r) ==
    CASE Bug = "tickown"  -> Own(r, Visible(store[r], Now(r)))
      [] Bug = "tickheld" -> store[r]
      [] OTHER            -> Visible(store[r], Now(r))

-----------------------------------------------------------------------------
(* The staged fold of §8.4 *)

IsReview(e)  == e.kind \in {"pass", "fail"}
IsSetting(e) == e.kind \in {"setA", "setB"}

\* Stages 1 and 2: decode (Unknown kept, never folded) and hold back.
Decoded(E, now) == {e \in E : e.kind /= "unk" /\ e.w <= now + MaxFuture}

ValidRetractions(E, now) ==
    LET V == Decoded(E, now)
    IN {x \in V : x.kind = "retract"
                  /\ \E a \in V : a.id = x.target /\ IsReview(a)
                                  /\ Before(a, x) /\ x.w - a.w <= RetractWindow}

\* Stage 3: retractions.
Effective(E, now) ==
    LET V == Decoded(E, now)
        T == {x.target : x \in ValidRetractions(E, now)}
    IN {e \in V : e.kind /= "retract" /\ e.id \notin T}

\* Stage 4: one learner setting, last writer by key, default "A".
SettingOf(eff) ==
    LET S == {e \in eff : IsSetting(e)}
    IN IF S = {} THEN "A" ELSE IF MaxEv(S).kind = "setA" THEN "A" ELSE "B"

\* Stage 5: an order-sensitive abstract scheduler for one card.
Init0 == [ph |-> "none", s |-> 0, last |-> 0, lapses |-> 0]

Inc(set) == IF set = "B" THEN 2 ELSE 1

Step(st, e, set) ==
    CASE e.kind = "fail" ->
           CASE st.ph = "none"  -> [ph |-> "learn", s |-> 1, last |-> e.w, lapses |-> st.lapses]
             [] st.ph = "learn" -> [st EXCEPT !.last = e.w]
             [] OTHER           -> [ph |-> "learn", s |-> Max(1, st.s - 1), last |-> e.w,
                                    lapses |-> st.lapses + 1]
      [] e.kind = "pass" ->
           CASE st.ph = "none"  -> [ph |-> "rev", s |-> 1, last |-> e.w, lapses |-> st.lapses]
             [] st.ph = "learn" -> [ph |-> "rev", s |-> st.s, last |-> e.w, lapses |-> st.lapses]
             [] OTHER           -> [ph |-> "rev",
                                    s |-> Min(SMax, st.s + Inc(set)
                                                    + (IF e.w - st.last >= 2 THEN 1 ELSE 0)),
                                    last |-> e.w, lapses |-> st.lapses]
      [] OTHER -> st

RECURSIVE FoldSet(_, _, _)
FoldSet(st, S, set) ==
    IF S = {} THEN st
    ELSE LET m == MinEv(S) IN FoldSet(Step(st, m, set), S \ {m}, set)

\* Folding in a given order of ids: only reachable under Bug = "arrival".
RECURSIVE FoldIds(_, _, _, _)
FoldIds(st, ids, S, set) ==
    IF ids = <<>> THEN st
    ELSE IF \E e \in S : e.id = Head(ids)
         THEN FoldIds(Step(st, CHOOSE e \in S : e.id = Head(ids), set), Tail(ids), S, set)
         ELSE FoldIds(st, Tail(ids), S, set)

\* derive(E, now): the specification, a function of the set alone.
DeriveSpec(E, now) ==
    LET eff == Effective(E, now)
        set == SettingOf(eff)
    IN [mem |-> FoldSet(Init0, eff, set), set |-> set]

NoCp == [has |-> FALSE, cut |-> Bottom, digest |-> {}, set |-> "A", state |-> Init0]

\* derive as a device computes it: from its checkpoint when the checkpoint
\* is valid (the effective events up to the cutoff, and the settings the
\* fold reads, both unchanged since it was saved).
DeriveImpl(r, now) ==
    LET eff == Effective(store[r], now)
        set == SettingOf(eff)
        c   == cp[r]
        digestOK   == {e \in eff : ~Before(c.cut, e)} = c.digest
        settingsOK == c.set = set
        useCp == c.has /\ (Bug = "nodigest" \/ digestOK)
                       /\ (Bug = "nosettings" \/ settingsOK)
        rest  == IF useCp THEN {e \in eff : Before(c.cut, e)} ELSE eff
        start == IF useCp THEN c.state ELSE Init0
        mem   == IF Bug = "arrival" THEN FoldIds(start, arr[r], rest, set)
                                    ELSE FoldSet(start, rest, set)
    IN [mem |-> mem, set |-> set]

-----------------------------------------------------------------------------
(* Actions *)

Init ==
    /\ t = 0
    /\ off \in {f \in [Replicas -> UNION {Offsets[x] : x \in Replicas}] :
                    \A r \in Replicas : f[r] \in Offsets[r]}
    /\ hwm = [r \in Replicas |-> off[r]]
    /\ store = [r \in Replicas |-> {}]
    /\ arr = [r \in Replicas |-> <<>>]
    /\ cp = [r \in Replicas |-> NoCp]
    /\ created = 0

RecordArrival(r, id) ==
    arr' = IF Bug = "arrival" THEN [arr EXCEPT ![r] = Append(@, id)] ELSE arr

\* Device r appends an event of kind k (for a retraction, naming target tgt).
AppendEv(r, k, tgt) ==
    LET at == Tick(ClockPool(r), Phys(r))
        e  == [id |-> <<r, Cardinality(Own(r, store[r])) + 1>>,
               w |-> at[1], n |-> at[2], kind |-> k, target |-> tgt]
    IN /\ store'   = [store EXCEPT ![r] = @ \cup {e}]
       /\ RecordArrival(r, e.id)
       /\ created' = created + 1
       /\ UNCHANGED <<t, off, hwm, cp>>

Add(r) ==
    /\ created < MaxEvents
    /\ \/ \E k \in Kinds \ {"retract"} : AppendEv(r, k, NoId)
       \/ /\ "retract" \in Kinds
          /\ \E a \in store[r] : IsReview(a) /\ AppendEv(r, "retract", a.id)

\* Any event device a holds reaches device b.
Deliver(a, b) ==
    /\ a /= b
    /\ \E e \in store[a] :
         /\ e.id \notin Ids(store[b])
         /\ store' = [store EXCEPT ![b] = @ \cup {e}]
         /\ RecordArrival(b, e.id)
         /\ UNCHANGED <<t, off, hwm, cp, created>>

\* Device r saves a checkpoint at the key of one of its effective events.
Checkpoint(r) ==
    /\ r \in CpReplicas
    /\ LET eff == Effective(store[r], Now(r))
           set == SettingOf(eff)
       IN \E c \in eff :
            LET pre == {e \in eff : ~Before(c, e)}
            IN /\ cp' = [cp EXCEPT ![r] = [has |-> TRUE, cut |-> KeyOf(c), digest |-> pre,
                                           set |-> set, state |-> FoldSet(Init0, pre, set)]]
               /\ cp[r] /= cp'[r]
               /\ UNCHANGED <<t, off, hwm, store, arr, created>>

Advance ==
    /\ t < MaxTime
    /\ t' = t + 1
    /\ hwm' = [r \in Replicas |-> Max(hwm[r], t + 1 + off[r])]
    /\ UNCHANGED <<off, store, arr, cp, created>>

\* A clock drifts or is stepped by one unit, within its allowed offsets.
Drift(r) ==
    \E o \in Offsets[r] :
        /\ o - off[r] \in {-1, 1}
        /\ off' = [off EXCEPT ![r] = o]
        /\ hwm' = [hwm EXCEPT ![r] = Max(@, t + o)]
        /\ UNCHANGED <<t, store, arr, cp, created>>

Next ==
    \/ Advance
    \/ \E r \in Replicas : Add(r) \/ Checkpoint(r) \/ Drift(r)
    \/ \E a, b \in Replicas : Deliver(a, b)

Spec == Init /\ [][Next]_vars

-----------------------------------------------------------------------------
(* Invariants *)

TypeOK ==
    /\ t \in 0..MaxTime
    /\ \A r \in Replicas : off[r] \in Offsets[r] /\ hwm[r] >= Phys(r)
    /\ created <= MaxEvents

\* I-7, strong eventual consistency: devices holding the same events derive
\* the same state, whatever appends, deliveries and checkpoints led there,
\* at either device's clock.
Convergence ==
    \A a, b \in Replicas :
        store[a] = store[b] =>
            \A n \in {Now(a), Now(b)} : DeriveImpl(a, n) = DeriveImpl(b, n)

\* I-6, I-8: what a device computes equals the specification's function of
\* the set (so a checkpoint never changes the answer).
DeriveIsFunctionOfSet ==
    \A r \in Replicas : DeriveImpl(r, Now(r)) = DeriveSpec(store[r], Now(r))

\* I-13: one id, one byte string, everywhere.
Immutable ==
    \A a, b \in Replicas : \A x \in store[a], y \in store[b] : x.id = y.id => x = y

\* I-15, second half: held-back events do not move the clock.
HoldBackTick ==
    \A r \in Replicas :
        Tick(ClockPool(r), Phys(r)) = Tick(Visible(store[r], Now(r)), Phys(r))

\* I-28: a valid retraction of a gives the state in which a never happened.
UndoIsRemoval ==
    \A r \in Replicas : \A x \in ValidRetractions(store[r], Now(r)) :
        DeriveSpec(store[r], Now(r))
          = DeriveSpec({e \in store[r] : e.id \notin {x.id, x.target}}, Now(r))

\* I-26 (lapses counts effective rated-1 reviews in the review phase) is a
\* field of the derived state; DeriveIsFunctionOfSet pins it to the
\* specification's count on every device.

Safety ==
    /\ TypeOK /\ Convergence /\ DeriveIsFunctionOfSet /\ Immutable
    /\ HoldBackTick /\ UndoIsRemoval

-----------------------------------------------------------------------------
(* Properties of steps *)

\* I-4, I-10: a device's set only grows.
NoLoss == [][ \A r \in Replicas : store[r] \subseteq store'[r] ]_vars

\* The event device r appends in this step, if any.
NewOwn(r) == Own(r, store'[r]) \ store[r]

\* I-12: an event a device appends sorts after every event it can see.
ClockAboveVisible ==
    [][ \A r \in Replicas : \A e \in NewOwn(r) :
          \A x \in Visible(store[r], Now(r)) : Before(x, e) ]_vars

\* A device's own appends are in increasing key order, so the fold replays
\* one device's actions in the order the learner made them.
OwnAppendsIncrease ==
    [][ \A r \in Replicas : \A e \in NewOwn(r) :
          \A x \in Own(r, store[r]) : Before(x, e) ]_vars

-----------------------------------------------------------------------------
StateBound == created <= MaxEvents
=============================================================================
