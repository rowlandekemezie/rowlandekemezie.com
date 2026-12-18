/**
 * The toy domain shared by the reference model and the implementation: an
 * event envelope with a hybrid logical clock key, a single review card whose
 * state depends on the order of answers, and canonical bytes for merge.
 *
 * It mirrors SyncConvergence.tla: the key is (w, n, id), the clock tick is
 * learning-system.md §8.3, and the card step is the same abstract card.
 */

export type Kind = "pass" | "fail"

export interface Event {
  /** `${device}:${seq}` — unique because each device numbers its own events. */
  readonly id: string
  readonly device: number
  readonly seq: number
  /** HLC wall component, in abstract time units. */
  readonly w: number
  /** HLC counter. */
  readonly n: number
  readonly kind: Kind
}

export interface Key {
  readonly w: number
  readonly n: number
  readonly id: string
}

export const keyOf = (e: Event): Key => ({ w: e.w, n: e.n, id: e.id })

/** Total order on keys: wall, then counter, then id. */
export const compareKey = (a: Key, b: Key): number =>
  a.w !== b.w ? a.w - b.w : a.n !== b.n ? a.n - b.n : a.id < b.id ? -1 : a.id > b.id ? 1 : 0

/** Canonical bytes: fixed field order, no whitespace. Merge keeps the smaller. */
export const canonical = (e: Event): string =>
  JSON.stringify([e.id, e.device, e.seq, e.w, e.n, e.kind])

export const decode = (bytes: string): Event => {
  const [id, device, seq, w, n, kind] = JSON.parse(bytes) as [string, number, number, number, number, Kind]
  return { id, device, seq, w, n, kind }
}

/**
 * HLC tick (§8.3): the new key is greater than every key the device holds
 * and follows physical time when physical time is ahead.
 */
export const tick = (maxAt: Key | undefined, phys: number): { readonly w: number; readonly n: number } =>
  maxAt === undefined || phys > maxAt.w ? { w: phys, n: 0 } : { w: maxAt.w, n: maxAt.n + 1 }

export interface Card {
  readonly phase: "new" | "learn" | "rev"
  readonly s: number
  readonly lapses: number
  readonly last: number
}

export const initialCard: Card = { phase: "new", s: 0, lapses: 0, last: 0 }

const S_MAX = 4

/**
 * One review. The result depends on the order of answers: fail then pass
 * reaches review; pass then fail stays in learning.
 */
export const step = (c: Card, e: Event): Card => {
  switch (c.phase) {
    case "new":
      return { ...c, phase: "learn", last: e.w }
    case "learn":
      return e.kind === "pass"
        ? { ...c, phase: "rev", s: 1, last: e.w }
        : { ...c, last: e.w }
    case "rev":
      return e.kind === "pass"
        ? { ...c, s: Math.min(S_MAX, c.s + 1 + (e.w - c.last >= 2 ? 1 : 0)), last: e.w }
        : { ...c, s: Math.max(1, c.s - 1), lapses: c.lapses + 1, last: e.w }
  }
}

export const cardEquals = (a: Card, b: Card): boolean =>
  a.phase === b.phase && a.s === b.s && a.lapses === b.lapses && a.last === b.last
