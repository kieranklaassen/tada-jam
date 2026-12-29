import { worth, type Marks, type Row } from './gates'
import type { RivalKind } from './looks'
import { makeRng } from './rng'

// How the iPad plays, one mind for each rival. A mind sees what the child
// sees, no more: it makes up its mind at some distance before a row, it can be
// wrong, and how often is its character. What it does in a row comes from the
// round's seed, so a round taken up again goes on as it would have.

export type Mind = {
  /** How far before a row it goes for a side. */
  sees: number
  /** How often it takes the better gate, and how often when the gates turn. */
  sharp: number; turning: number
  /** How often it gets out of the way of what is slung at it. */
  dodges: number
}
export const MINDS: Readonly<Record<RivalKind, Mind>> = {
  // Loves a puddle or a pie more than the wreath, and slinging most of all.
  pig: { sees: 9, sharp: 0.88, turning: 0.75, dodges: 0.55 },
  // Goes where the child goes, unless she sees that it is a mess.
  parrot: { sees: 7, sharp: 0.93, turning: 0.84, dodges: 0.74 },
  // Misses very little. Will not get wet.
  cat: { sees: 11, sharp: 0.98, turning: 0.93, dodges: 0.9 },
}

const roll = (seed: number, row: number, salt: number): number => makeRng((seed ^ Math.imul(row + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b)) >>> 0).next()

/** The side of a row it goes for: -1 or 1. `child` is the side the child is on. */
export function chooses(kind: RivalKind, seed: number, at: number, row: Row, mine: Marks, theirs: Marks, child: -1 | 1): -1 | 1 {
  const mind = MINDS[kind]
  if (kind === 'pig' && (row.left === 'sling' || row.right === 'sling')) return row.left === 'sling' ? -1 : 1
  const value = (side: -1 | 1): number => {
    const gate = side < 0 ? row.left : row.right
    if (kind === 'cat' && gate === 'shower') return -0.5
    if (kind === 'pig' && (gate === 'mud' || gate === 'pie') && !row.turning) return 2
    return worth(mine, gate, theirs) + (kind === 'parrot' && side === child ? 1.2 : 0)
  }
  const a = value(-1), b = value(1), better: -1 | 1 = a > b ? -1 : b > a ? 1 : roll(seed, at, 3) < 0.5 ? -1 : 1
  return roll(seed, at, 1) < (row.turning ? mind.turning : mind.sharp) ? better : better < 0 ? 1 : -1
}
export const dodges = (kind: RivalKind, seed: number, at: number): boolean => roll(seed, at, 2) < MINDS[kind].dodges
