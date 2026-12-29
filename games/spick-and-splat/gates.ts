import { TURNS } from './course'
import { makeRng, pick } from './rng'

// The gates, what each does to whoever runs through it, and which gates make a
// round. A round is written down by the kind of question each row asks; the
// seed deals which things hang in it and on which side, so it can be read but
// not learnt by heart.

/** The four places the judge looks at, in the order in which he looks. */
export const SPOTS = ['hair', 'face', 'clothes', 'front'] as const
export type Spot = (typeof SPOTS)[number]
/** 1 is fine, -1 is a mess, 0 is as it was dressed. */
export type Mark = -1 | 0 | 1
export type Marks = Record<Spot, Mark>
export const plain = (): Marks => ({ hair: 0, face: 0, clothes: 0, front: 0 })

export type Dressing = 'shower' | 'mud' | 'gown' | 'sack' | 'coil' | 'nest' | 'jewels' | 'sauce'
/** A sling does nothing to whoever runs through it: it throws mud at the other one. */
export type GateKind = Dressing | 'sling'
export const GATES: Readonly<Record<Dressing, { spot: Spot; mark: 1 | -1 }>> = {
  shower: { spot: 'face', mark: 1 },
  mud: { spot: 'face', mark: -1 },
  gown: { spot: 'clothes', mark: 1 },
  sack: { spot: 'clothes', mark: -1 },
  coil: { spot: 'hair', mark: 1 },
  nest: { spot: 'hair', mark: -1 },
  jewels: { spot: 'front', mark: 1 },
  sauce: { spot: 'front', mark: -1 },
}
export const GATE_KINDS = [...Object.keys(GATES), 'sling'] as GateKind[]
const FINE: Readonly<Record<Spot, Dressing>> = { hair: 'coil', face: 'shower', clothes: 'gown', front: 'jewels' }
const FOUL: Readonly<Record<Spot, Dressing>> = { hair: 'nest', face: 'mud', clothes: 'sack', front: 'sauce' }

/** What running through a gate leaves on somebody. A shower also takes the sauce off. */
export function through(marks: Marks, gate: GateKind): Marks {
  if (gate === 'sling') return marks
  const { spot, mark } = GATES[gate]
  const next = { ...marks, [spot]: mark }
  if (gate === 'shower' && next.front < 0) next.front = 0
  return next
}

export const groomed = (marks: Marks): number => SPOTS.reduce((sum, spot) => sum + marks[spot], 0)
export const messes = (marks: Marks): number => SPOTS.filter((spot) => marks[spot] < 0).length

/** Two gates side by side. When they turn, `left` and `right` are where they stand as they are run through. */
export type Row = { left: GateKind; right: GateKind; turning: boolean; /** How often they swap on the way, when they turn. */ turns?: number }

/**
 * What each row of a round asks. `plain`: fine or foul. `two`: two fine things, which one? `sling`: something fine
 * for me, or mud for you? `turning`: fine or foul, but which will it be when I am there? The foul
 * thing of a `plain` or `turning` row may be for any place. The last rows can still turn a round over.
 */
type Ask = 'plain' | 'two' | 'sling' | 'turning'
export const ROUND: readonly Ask[] = ['plain', 'plain', 'sling', 'turning', 'two', 'turning', 'sling', 'plain', 'turning']
/** The round the game plays by itself: a gown while the pig goes for the mud, and then a sling at the pig, who has just washed. */
export const SHOWN: readonly Row[] = [{ left: 'gown', right: 'mud', turning: false }, { left: 'shower', right: 'sling', turning: false }]

export function rowsOf(seed: number): readonly Row[] {
  const rng = makeRng(seed ^ 0x5eed)
  // Every spot comes round once before any comes again.
  let bag: Spot[] = []
  const next = (not?: Spot): Spot => {
    const left = bag.filter((spot) => spot !== not)
    if (left.length === 0) { bag = SPOTS.filter((spot) => !bag.includes(spot)).concat(bag); return next(not) }
    const spot = pick(rng, left)
    bag = bag.filter((one) => one !== spot)
    return spot
  }
  return ROUND.map((ask, i) => {
    const spot = next(), fine = FINE[spot]
    const other: GateKind = ask === 'sling' ? 'sling' : ask === 'two' ? FINE[next(spot)] : FOUL[pick(rng, SPOTS)]
    const turns = ask === 'turning' ? { turning: true, turns: TURNS - (makeRng(seed + i).next() < 0.5 ? 1 : 0) } : { turning: false }
    return rng.next() < 0.5 ? { left: fine, right: other, ...turns } : { left: other, right: fine, ...turns }
  })
}
export const gateOn = (row: Row, x: number): GateKind => (x < 0 ? row.left : row.right)

/** What a gate is worth to somebody who looks like this, in steps of the wreath. */
export function worth(marks: Marks, gate: GateKind, other: Marks): number {
  if (gate === 'sling') return groomed(other) - groomed(through(other, 'mud')) > 0 ? 0.9 : 0.1
  return groomed(through(marks, gate)) - groomed(marks)
}
