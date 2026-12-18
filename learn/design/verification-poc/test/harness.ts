/**
 * Model-based test harness: a command vocabulary, its Arbitrary, and a runner
 * that drives three simulated devices and the reference model side by side,
 * comparing them after every command.
 */
import { Arbitrary, Data, Effect, Schema } from "effect"
import { cardEquals, canonical, type Event } from "../src/domain.ts"
import { type Bug, makeDevice } from "../src/device.ts"
import { deriveModel, expectedAppend, initialModel, modelAppend, modelDeliver } from "../src/model.ts"

const DEVICES = 3
const START = 10
const MAX_SKEW = 3

const Dev = Schema.Literals([0, 1, 2])

/** The command vocabulary. Each command is data, so it shrinks and prints. */
export const Command = Schema.Union([
  /** The learner answers on a device; the device stamps it with its own clock. */
  Schema.TaggedStruct("Append", { device: Dev, kind: Schema.Literals(["pass", "fail"]) }),
  /** Partial sync: one event, picked from the sender's store, reaches the receiver. */
  Schema.TaggedStruct("Deliver", {
    from: Dev,
    to: Dev,
    pick: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 7 }))
  }),
  /** Full sync from one device to another. */
  Schema.TaggedStruct("SyncAll", { from: Dev, to: Dev }),
  /** Physical time passes for everyone. */
  Schema.TaggedStruct("Advance", { by: Schema.Literals([1, 2]) }),
  /** One device's wall clock drifts. */
  Schema.TaggedStruct("Skew", { device: Dev, by: Schema.Literals([-2, -1, 1, 2]) })
])
export type Command = typeof Command.Type

export const commands = Arbitrary.array(Arbitrary.schema(Command), { maxLength: 24 })

export class Divergence extends Data.TaggedError("Divergence")<{
  readonly step: number
  readonly command: Command
  readonly device: number
  readonly message: string
}> {}

const byId = (a: Event, b: Event) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
const sameIds = (a: ReadonlyArray<string>, b: ReadonlyArray<string>) =>
  a.length === b.length && a.every((x, i) => x === b[i])

/**
 * Runs the commands against fresh devices and the model. Fails with a
 * Divergence at the first command after which any device disagrees with the
 * model; succeeds with true otherwise.
 */
export const run = (cmds: ReadonlyArray<Command>, bug: Bug) =>
  Effect.gen(function*() {
    const devices = yield* Effect.forEach(Array.from({ length: DEVICES }, (_, i) => i), (i) => makeDevice(i, bug))
    let model = initialModel(DEVICES)
    let now = START
    const skew = Array.from({ length: DEVICES }, () => 0)

    for (const [i, command] of cmds.entries()) {
      const diverge = (device: number, detail: string) =>
        Effect.fail(
          new Divergence({ step: i, command, device, message: `after command ${i} (${command._tag}), device ${device} ${detail}` })
        )

      switch (command._tag) {
        case "Append": {
          const phys = now + skew[command.device]!
          const expected = expectedAppend(model, command.device, command.kind, phys)
          const got = yield* devices[command.device]!.append(command.kind, phys)
          if (canonical(got) !== canonical(expected)) {
            return yield* diverge(command.device, `appended ${canonical(got)}, model expects ${canonical(expected)}`)
          }
          model = modelAppend(model, got)
          break
        }
        case "Deliver": {
          const held = [...(yield* devices[command.from]!.events)].sort(byId)
          const e = held[command.pick % Math.max(1, held.length)]
          if (e !== undefined && command.from !== command.to) {
            yield* devices[command.to]!.receive([e])
            model = modelDeliver(model, command.to, [e.id])
          }
          break
        }
        case "SyncAll": {
          if (command.from !== command.to) {
            const held = [...(yield* devices[command.from]!.events)].sort(byId)
            yield* devices[command.to]!.receive(held)
            model = modelDeliver(model, command.to, held.map((e) => e.id))
          }
          break
        }
        case "Advance": {
          now += command.by
          break
        }
        case "Skew": {
          const s = skew[command.device]! + command.by
          skew[command.device] = Math.max(-MAX_SKEW, Math.min(MAX_SKEW, s))
          break
        }
      }

      // Compare every device with the model after every command.
      for (const d of devices) {
        const ids = (yield* d.events).map((e) => e.id).sort()
        const expectedIds = [...model.held[d.index]!].sort()
        if (!sameIds(ids, expectedIds)) {
          return yield* diverge(d.index, `holds ${ids.join(",")}, model holds ${expectedIds.join(",")}`) // I-10
        }
        const card = yield* d.derive
        const spec = deriveModel(model, d.index)
        if (!cardEquals(card, spec)) {
          return yield* diverge(d.index, `derives ${JSON.stringify(card)}, model derives ${JSON.stringify(spec)}`) // I-6, I-7
        }
      }
    }
    return true
  })
