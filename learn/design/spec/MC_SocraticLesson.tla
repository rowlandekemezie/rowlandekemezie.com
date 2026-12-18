-------------------------- MODULE MC_SocraticLesson --------------------------
EXTENDS SocraticLesson
\* Run a is a lesson run started on device 1, b a lesson run started on
\* device 2, r a repair run of step 2 started on device 1.
RunsMC    == {"a", "b", "r"}
CreatorMC == ("a" :> 1) @@ ("b" :> 2) @@ ("r" :> 1)
FirstMC   == ("a" :> 1) @@ ("b" :> 1) @@ ("r" :> 2)
LastMC    == ("a" :> 2) @@ ("b" :> 2) @@ ("r" :> 2)
LessonMC  == {"a", "b"}
=============================================================================
