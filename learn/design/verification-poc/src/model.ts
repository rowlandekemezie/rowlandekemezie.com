/**
 * The reference model. It knows nothing about storage, caches or arrival
 * order: a device is the set of event ids it holds, and the derived state is
 * a fold over that set in key order (learning-system.md §8.4, I-6).
 *
 * This is the TypeScript twin of SyncConvergence.tla's DeriveSpec. MBT
 * compares the implementation against it after every command.
 */
import { type Card, type Event, type Kind, compareKey, initialCard, keyOf, step, tick } from "./domain.ts"

export interface ModelState {
  /** Every event ever created, by id. */
  readonly events: ReadonlyMap<string, Event>
  /** The ids each device holds. */
  readonly held: ReadonlyArray<ReadonlySet<string>>
  /** Next sequence number per device. */
  readonly seq: ReadonlyArray<number>
}

export const initialModel = (devices: number): ModelState => ({
  events: new Map(),
  held: Array.from({ length: devices }, () => new Set<string>()),
  seq: Array.from({ length: devices }, () => 0)
})

const heldEvents = (m: ModelState, device: number): Array<Event> =>
  [...(m.held[device] ?? [])].map((id) => m.events.get(id)!)

/** derive = fold over the set in key order. */
export const deriveSpec = (events: Iterable<Event>): Card =>
  [...events].sort((a, b) => compareKey(keyOf(a), keyOf(b))).reduce(step, initialCard)

export const deriveModel = (m: ModelState, device: number): Card => deriveSpec(heldEvents(m, device))

/** The event the device should append, per §8.3. */
export const expectedAppend = (m: ModelState, device: number, kind: Kind, phys: number): Event => {
  const held = heldEvents(m, device)
  const maxAt = held.length === 0
    ? undefined
    : held.map(keyOf).reduce((a, b) => (compareKey(a, b) >= 0 ? a : b))
  const seq = m.seq[device]! + 1
  const { n, w } = tick(maxAt, phys)
  return { id: `${device}:${seq}`, device, seq, w, n, kind }
}

export const modelAppend = (m: ModelState, e: Event): ModelState => ({
  events: new Map(m.events).set(e.id, e),
  held: m.held.map((s, i) => (i === e.device ? new Set(s).add(e.id) : s)),
  seq: m.seq.map((n, i) => (i === e.device ? e.seq : n))
})

export const modelDeliver = (m: ModelState, to: number, ids: ReadonlyArray<string>): ModelState => ({
  ...m,
  held: m.held.map((s, i) => {
    if (i !== to) return s
    const next = new Set(s)
    for (const id of ids) next.add(id)
    return next
  })
})
