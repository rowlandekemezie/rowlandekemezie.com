------------------------- MODULE MC_SyncConvergence -------------------------
(* Constant definitions for the SyncConvergence configurations. TLC config *)
(* files cannot write functions, so they substitute these by name.         *)
EXTENDS SyncConvergence

\* Device 1 drifts and can be stepped back one unit; device 2 is exact;
\* device 3 runs 3 units ahead, beyond MAX_FUTURE = 2, so its events are
\* held back on the others until true time catches up.
OffsetsAhead == (1 :> {-1, 0}) @@ (2 :> {0}) @@ (3 :> {3})

\* Device 3 runs exactly MAX_FUTURE ahead: its events are visible, at the
\* edge of the window, and adopted by the others' clocks.
OffsetsEdge == (1 :> {-1, 0}) @@ (2 :> {0}) @@ (3 :> {2})
\* Two devices, one a unit behind: enough for any order-dependence in the
\* fold, the checkpoint, settings and retractions.
OffsetsPair == (1 :> {0}) @@ (2 :> {-1})
=============================================================================
