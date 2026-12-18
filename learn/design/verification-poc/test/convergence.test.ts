import { describe, expect, it } from "@effect/vitest"
import { Arbitrary, Effect } from "effect"
import type { Bug } from "../src/device.ts"
import { type Command, commands, run } from "./harness.ts"

/** POC_BUG=arrival turns the bug on for the main property, to see it fail. */
const bug = (process.env["POC_BUG"] ?? "none") as Bug

describe("event log, merge and fold across three devices", () => {
  it.effect.prop(
    "every device matches the model after every command",
    [commands],
    ([cmds]) => run(cmds, bug),
    { arbitrary: { runs: 2000, size: 24 } }
  )

  it.effect("the arrival-order bug is found, shrunk and replayed", () =>
    Effect.gen(function*() {
      const property = (cmds: ReadonlyArray<Command>) => run(cmds, "arrival")
      const result = yield* Arbitrary.checkEffect(commands, property, { runs: 2000, size: 24, seed: 20261218 })
      expect(result._tag).toBe("Falsified")
      if (result._tag !== "Falsified") return

      console.log(Arbitrary.formatCheckFailure(result))
      console.log(`runs ${result.runs}, shrinks ${result.shrinks}`)
      console.log(`initial (${result.initialInput.length} commands): ${JSON.stringify(result.initialInput)}`)
      console.log(`shrunk (${result.shrunkInput.length} commands): ${JSON.stringify(result.shrunkInput)}`)

      // The replay token reproduces the same shrunk failure without searching.
      const again = yield* Arbitrary.checkEffect(commands, property, { replay: result.replay })
      expect(again._tag).toBe("Falsified")
      if (again._tag === "Falsified") expect(again.shrunkInput).toEqual(result.shrunkInput)
    }))

  // TLC's counterexample for Bug = "arrival" in SyncConvergence.tla, as commands:
  // device 2's clock is behind; device 1 answers wrong, device 2 answers right
  // (with a smaller key), and device 2's event reaches device 1.
  const tlcTrace: ReadonlyArray<Command> = [
    { _tag: "Skew", device: 1, by: -1 },
    { _tag: "Append", device: 0, kind: "fail" },
    { _tag: "Append", device: 1, kind: "pass" },
    { _tag: "Deliver", from: 1, to: 0, pick: 0 }
  ]

  it.effect("the TLC trace diverges under the bug", () =>
    Effect.gen(function*() {
      const outcome = yield* Effect.result(run(tlcTrace, "arrival"))
      expect(outcome._tag).toBe("Failure")
    }))

  it.effect("the TLC trace matches the model without the bug", () =>
    Effect.gen(function*() {
      expect(yield* run(tlcTrace, "none")).toBe(true)
    }))
})
