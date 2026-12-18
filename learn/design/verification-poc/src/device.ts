/**
 * The implementation under test: one device's progress store. It keeps
 * canonical bytes by id, merges by "smaller bytes win" (I-5), and keeps an
 * incremental fold cache so derive does not refold on every read.
 *
 * The cache is where order bugs live. A correct cache refolds when an event
 * arrives that sorts before the last folded key. The injected bug,
 * "arrival", folds that late event on top of the cache instead, so the result
 * depends on arrival order. SyncConvergence.tla's Bug = "arrival" is the same
 * mutation, and TLC catches it with DeriveIsFunctionOfSet.
 */
import { Effect, Ref } from "effect"
import {
  type Card,
  type Event,
  type Key,
  type Kind,
  canonical,
  compareKey,
  decode,
  initialCard,
  keyOf,
  step,
  tick
} from "./domain.ts"

export type Bug = "none" | "arrival"

export interface Device {
  readonly index: number
  readonly append: (kind: Kind, phys: number) => Effect.Effect<Event>
  readonly receive: (events: ReadonlyArray<Event>) => Effect.Effect<void>
  readonly events: Effect.Effect<ReadonlyArray<Event>>
  readonly derive: Effect.Effect<Card>
}

interface Cache {
  readonly card: Card
  readonly last: Key | undefined
}

const refold = (bytes: ReadonlyMap<string, string>): Cache => {
  const sorted = [...bytes.values()].map(decode).sort((a, b) => compareKey(keyOf(a), keyOf(b)))
  const lastEvent = sorted.at(-1)
  return {
    card: sorted.reduce(step, initialCard),
    last: lastEvent === undefined ? undefined : keyOf(lastEvent)
  }
}

export const makeDevice = (index: number, bug: Bug): Effect.Effect<Device> =>
  Effect.gen(function*() {
    const store = yield* Ref.make<ReadonlyMap<string, string>>(new Map())
    const cache = yield* Ref.make<Cache>({ card: initialCard, last: undefined })
    const seq = yield* Ref.make(0)

    // Fold one newly stored event into the cache.
    const absorb = (e: Event) =>
      Effect.gen(function*() {
        const bytes = yield* Ref.get(store)
        yield* Ref.update(cache, (c): Cache => {
          if (c.last === undefined || compareKey(keyOf(e), c.last) > 0) {
            return { card: step(c.card, e), last: keyOf(e) }
          }
          // A late event: it sorts before something already folded.
          return bug === "arrival" ? { card: step(c.card, e), last: c.last } : refold(bytes)
        })
      })

    const insert = (e: Event) =>
      Effect.gen(function*() {
        const bytes = canonical(e)
        const current = (yield* Ref.get(store)).get(e.id)
        if (current === undefined) {
          yield* Ref.update(store, (m) => new Map(m).set(e.id, bytes))
          yield* absorb(e)
        } else if (bytes < current) {
          // Same id, different bytes: the smaller canonical bytes win (I-5).
          yield* Ref.update(store, (m) => new Map(m).set(e.id, bytes))
          yield* Ref.set(cache, refold(yield* Ref.get(store)))
        }
      })

    const append = (kind: Kind, phys: number) =>
      Effect.gen(function*() {
        const held = [...(yield* Ref.get(store)).values()].map(decode)
        const maxAt = held.reduce<Key | undefined>(
          (a, e) => (a === undefined || compareKey(keyOf(e), a) > 0 ? keyOf(e) : a),
          undefined
        )
        const s = yield* Ref.updateAndGet(seq, (n) => n + 1)
        const { n, w } = tick(maxAt, phys)
        const e: Event = { id: `${index}:${s}`, device: index, seq: s, w, n, kind }
        yield* insert(e)
        return e
      })

    return {
      index,
      append,
      receive: (events) => Effect.forEach(events, insert, { discard: true }),
      events: Ref.get(store).pipe(Effect.map((m) => [...m.values()].map(decode))),
      derive: Ref.get(cache).pipe(Effect.map((c) => c.card))
    }
  })
