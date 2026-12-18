------------------------- MODULE MC_MasteryGating --------------------------
(* Function-valued constants for MasteryGating; .cfg files cannot write them. *)
EXTENDS MasteryGating, TLC

\* One lesson A with two objectives.
LessonOfA2 == ("a1" :> "A") @@ ("a2" :> "A")

\* One lesson A with one objective.
LessonOfA1 == ("a1" :> "A")
=============================================================================
