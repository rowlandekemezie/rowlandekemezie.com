---------------------------- MODULE SyncProtocol ----------------------------
(***************************************************************************)
(* The sync protocol of learning-system.md §8.10 and import of §8.11.      *)
(*                                                                         *)
(* Events are opaque ids here: SyncConvergence shows that any delivery     *)
(* order gives the same derived state, so this module only has to show     *)
(* that the protocol delivers every event to every syncing device and      *)
(* never loses one.                                                        *)
(*                                                                         *)
(* The server keeps rows in insertion order (seq = position). A device     *)
(* pushes ids from its outbox one at a time (a batch is a sequence of      *)
(* these); the server inserts an id only if it is new; the acknowledgement *)
(* can be lost, so the device pushes again. A device pulls the next page   *)
(* after its cursor. Devices import each other's export files. A device    *)
(* that never turned sync on can still be exported from. The server may   *)
(* delete every row of the key after 400 idle days (§8.10, retention);     *)
(* each deletion starts a new generation, and a device that learns of a   *)
(* new generation must push everything again (proposed; finding F2).       *)
(***************************************************************************)
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS
    Replicas,     \* device ids
    Syncing,      \* devices with sync turned on
    MaxEvents,    \* events created in one behaviour
    Page,         \* rows per pull page
    MaxExpiry,    \* server-side deletions in one behaviour (0 or 1)
    Recover,      \* TRUE: a device that sees a new generation re-pushes all
    Bug           \* "none" | "globalhead" | "importnooutbox"

ASSUME Syncing \subseteq Replicas
ASSUME Bug \in {"none", "globalhead", "importnooutbox"}

VARIABLES
    store,    \* store[r]: ids the device holds
    outbox,   \* outbox[r]: ids not yet acknowledged by the server
    since,    \* since[r]: pull cursor (a seq in the device's known generation)
    known,    \* known[r]: the server generation the device last saw
    server,   \* rows of the current generation, in insertion order
    gen,      \* current server generation
    expired,  \* deletions so far
    created   \* events created so far

vars == <<store, outbox, since, known, server, gen, expired, created>>

Min(a, b) == IF a <= b THEN a ELSE b

ServerIds == {server[i] : i \in 1..Len(server)}
AllIds == UNION {store[r] : r \in Replicas}

Init ==
    /\ store = [r \in Replicas |-> {}]
    /\ outbox = [r \in Replicas |-> {}]
    /\ since = [r \in Replicas |-> 0]
    /\ known = [r \in Replicas |-> 0]
    /\ server = <<>>
    /\ gen = 0
    /\ expired = 0
    /\ created = 0

\* A device records a new event.
Create(r) ==
    /\ created < MaxEvents
    /\ LET id == <<r, Cardinality({x \in store[r] : x[1] = r}) + 1>>
       IN /\ store' = [store EXCEPT ![r] = @ \cup {id}]
          /\ outbox' = IF r \in Syncing THEN [outbox EXCEPT ![r] = @ \cup {id}] ELSE outbox
    /\ created' = created + 1
    /\ UNCHANGED <<since, known, server, gen, expired>>

\* Every response carries the generation. A device that sees a new one
\* starts over: cursor 0, and (with Recover) everything it holds goes back
\* into its outbox.
Resync(r) ==
    /\ r \in Syncing
    /\ known[r] /= gen
    /\ known' = [known EXCEPT ![r] = gen]
    /\ since' = [since EXCEPT ![r] = 0]
    /\ outbox' = IF Recover THEN [outbox EXCEPT ![r] = store[r]] ELSE outbox
    /\ UNCHANGED <<store, server, gen, expired, created>>

\* Push one id. The server inserts it if new. The ack may be lost.
PushOne(r, id, acked) ==
    /\ r \in Syncing
    /\ known[r] = gen
    /\ server' = IF id \in ServerIds THEN server ELSE Append(server, id)
    /\ outbox' = IF acked THEN [outbox EXCEPT ![r] = @ \ {id}] ELSE outbox
    /\ UNCHANGED <<store, since, known, gen, expired, created>>

Push(r)      == \E id \in outbox[r], acked \in BOOLEAN : PushOne(r, id, acked)
PushAcked(r) == \E id \in outbox[r] : PushOne(r, id, TRUE)

\* Pull the page after the cursor and merge it.
Pull(r) ==
    /\ r \in Syncing
    /\ known[r] = gen
    /\ Len(server) > since[r]
    /\ LET hi == Min(Len(server), since[r] + Page)
       IN /\ store' = [store EXCEPT ![r] = @ \cup {server[i] : i \in (since[r] + 1)..hi}]
          /\ since' = [since EXCEPT ![r] = IF Bug = "globalhead" THEN Len(server) ELSE hi]
    /\ UNCHANGED <<outbox, known, server, gen, expired, created>>

\* Device a imports device b's export. New ids go to a's outbox.
Import(a, b) ==
    /\ a /= b
    /\ store[b] \ store[a] /= {}
    /\ store' = [store EXCEPT ![a] = @ \cup store[b]]
    /\ outbox' = IF a \in Syncing /\ Bug /= "importnooutbox"
                 THEN [outbox EXCEPT ![a] = @ \cup (store[b] \ store[a])]
                 ELSE outbox
    /\ UNCHANGED <<since, known, server, gen, expired, created>>

\* The server deletes the key's rows (400 idle days).
Expire ==
    /\ expired < MaxExpiry
    /\ server /= <<>>
    /\ server' = <<>>
    /\ gen' = gen + 1
    /\ expired' = expired + 1
    /\ UNCHANGED <<store, outbox, since, known, created>>

Next ==
    \/ Expire
    \/ \E r \in Replicas : Create(r) \/ Push(r) \/ Pull(r) \/ Resync(r)
    \/ \E a, b \in Replicas : Import(a, b)

Fairness ==
    \A r \in Syncing : WF_vars(PushAcked(r)) /\ WF_vars(Pull(r)) /\ WF_vars(Resync(r))

Spec     == Init /\ [][Next]_vars
LiveSpec == Spec /\ Fairness

-----------------------------------------------------------------------------
(* Invariants *)

TypeOK ==
    /\ \A r \in Replicas : outbox[r] \subseteq store[r]
    /\ \A r \in Replicas : known[r] = gen => since[r] \in 0..Len(server)
    /\ created <= MaxEvents

\* The cursor never passes a row the device has not merged.
CursorSafe ==
    \A r \in Syncing : known[r] = gen =>
        \A i \in 1..since[r] : server[i] \in store[r]

\* A syncing device that is in step with the server has every event it
\* holds either on the server or waiting in its outbox: nothing it holds
\* can be stranded on it.
OutboxSafe ==
    \A r \in Syncing : known[r] = gen =>
        \A id \in store[r] : id \in ServerIds \/ id \in outbox[r]

\* The server holds only events some device made.
ServerSound == ServerIds \subseteq AllIds

\* Each id appears once on the server (inserts are keyed by id).
ServerNoDuplicates ==
    \A i, j \in 1..Len(server) : server[i] = server[j] => i = j

Safety == TypeOK /\ CursorSafe /\ OutboxSafe /\ ServerSound /\ ServerNoDuplicates

\* I-4, I-10: devices never lose an id; within a generation rows never change.
NoLoss ==
    [][ /\ \A r \in Replicas : store[r] \subseteq store'[r]
        /\ gen' = gen => /\ Len(server) <= Len(server')
                         /\ \A i \in 1..Len(server) : server'[i] = server[i] ]_vars

\* Liveness: once creation stops, every syncing device ends up holding
\* every event that reached any syncing device or the server.
SyncedIds == UNION {store[r] : r \in Syncing}
EventuallyDelivered ==
    <>[](\A r \in Syncing : store[r] = SyncedIds)

StateBound == created <= MaxEvents
=============================================================================
