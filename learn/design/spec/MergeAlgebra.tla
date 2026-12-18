---------------------------- MODULE MergeAlgebra ----------------------------
(***************************************************************************)
(* merge of learning-system.md §8.6, checked exhaustively on a small       *)
(* universe: every store over Ids, each id mapped to one of Bytes (byte    *)
(* strings, abstracted to a total order), and every pair and triple of     *)
(* such stores. The model has one state; the checks are its invariants.    *)
(*                                                                         *)
(* A store is a function from the ids it holds to canonical bytes. Two     *)
(* stores can disagree on an id only through corruption or a bug; merge    *)
(* then keeps the lexicographically smaller bytes.                         *)
(***************************************************************************)
EXTENDS Integers, FiniteSets

CONSTANTS Ids, Bytes, Bug   \* Bytes: integers standing for byte strings;
                            \* Bug: "none" | "keepleft" | "keepnewer"

Stores == UNION {[D -> Bytes] : D \in SUBSET Ids}

Smaller(x, y) == IF x <= y THEN x ELSE y

Merge(A, B) ==
    [id \in DOMAIN A \cup DOMAIN B |->
        IF id \in DOMAIN A /\ id \in DOMAIN B
        THEN CASE Bug = "keepleft"  -> A[id]                       \* "keep what I have"
               [] Bug = "keepnewer" -> IF A[id] >= B[id] THEN A[id] ELSE B[id]
               [] OTHER             -> Smaller(A[id], B[id])
        ELSE IF id \in DOMAIN A THEN A[id] ELSE B[id]]

\* I-1
Commutative == \A A, B \in Stores : Merge(A, B) = Merge(B, A)
\* I-2
Associative == \A A, B, C \in Stores : Merge(Merge(A, B), C) = Merge(A, Merge(B, C))
\* I-3
Idempotent  == \A A \in Stores : Merge(A, A) = A
\* I-4: nothing is dropped; an id held by one side keeps its bytes.
Inflationary ==
    \A A, B \in Stores :
        /\ DOMAIN A \subseteq DOMAIN Merge(A, B)
        /\ \A id \in DOMAIN A \ DOMAIN B : Merge(A, B)[id] = A[id]
\* I-5
SmallerWins ==
    \A A, B \in Stores : \A id \in DOMAIN A \cap DOMAIN B :
        Merge(A, B)[id] = Smaller(A[id], B[id])
\* The order of syncs does not matter: folding merge over any order of the
\* same stores gives one result (follows from I-1..I-3, checked directly).
OrderFree ==
    \A A, B, C \in Stores :
        Merge(Merge(A, B), C) = Merge(Merge(C, A), B)

VARIABLE checked
Init == checked = FALSE
Next == UNCHANGED checked
Spec == Init /\ [][Next]_checked
=============================================================================
