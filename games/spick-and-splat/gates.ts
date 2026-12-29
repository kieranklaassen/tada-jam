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

export type Dressing = 'shower' | 'paint' | 'mud' | 'pie' | 'gown' | 'suit' | 'sack' | 'bag' | 'coil' | 'blooms' | 'nest' | 'goo' | 'jewels' | 'stars' | 'sauce' | 'ice'
/** A sling does nothing to whoever runs through it: it throws something wet at the other one. */
export type GateKind = Dressing | 'sling'
export const GATES: Readonly<Record<Dressing, { spot: Spot; mark: 1 | -1 }>> = {
  shower: { spot: 'face', mark: 1 }, paint: { spot: 'face', mark: 1 },
  mud: { spot: 'face', mark: -1 }, pie: { spot: 'face', mark: -1 },
  gown: { spot: 'clothes', mark: 1 }, suit: { spot: 'clothes', mark: 1 },
  sack: { spot: 'clothes', mark: -1 }, bag: { spot: 'clothes', mark: -1 },
  coil: { spot: 'hair', mark: 1 }, blooms: { spot: 'hair', mark: 1 },
  nest: { spot: 'hair', mark: -1 }, goo: { spot: 'hair', mark: -1 },
  jewels: { spot: 'front', mark: 1 }, stars: { spot: 'front', mark: 1 },
  sauce: { spot: 'front', mark: -1 }, ice: { spot: 'front', mark: -1 },
}
export const GATE_KINDS = [...Object.keys(GATES), 'sling'] as GateKind[]

/**
 * The things of one round: for every spot one that is fine and one that is foul. There are two of each, and the
 * seed deals which. So a mark says what is worn, and the marks are all that is saved.
 */
export type Cast = Readonly<Record<Spot, { readonly fine: Dressing; readonly foul: Dressing }>>
const TWO: Readonly<Record<Spot, { fine: readonly Dressing[]; foul: readonly Dressing[] }>> = {
  hair: { fine: ['coil', 'blooms'], foul: ['nest', 'goo'] },
  face: { fine: ['shower', 'paint'], foul: ['mud', 'pie'] },
  clothes: { fine: ['gown', 'suit'], foul: ['sack', 'bag'] },
  front: { fine: ['jewels', 'stars'], foul: ['sauce', 'ice'] },
}
const cast = (which: () => number): Cast => Object.fromEntries(SPOTS.map((spot) => [spot, { fine: TWO[spot].fine[which()], foul: TWO[spot].foul[which()] }])) as Cast
/** What the round uses that the game plays by itself. */
export const FIRST_CAST: Cast = cast(() => 0)
export function castOf(seed: number): Cast {
  const rng = makeRng(seed ^ 0xca57)
  return cast(() => (rng.next() < 0.5 ? 0 : 1))
}
/** What somebody has on at a spot, or null as it was dressed. */
export const wornAt = (things: Cast, spot: Spot, mark: Mark): Dressing | null => (mark === 0 ? null : things[spot][mark > 0 ? 'fine' : 'foul'])

/** What running through a gate leaves on somebody. A shower also takes off what was spilt down the front. */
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
 * What each row of a round asks. `plain`: fine or foul. `two`: two fine things, which one? `woe`: two foul things,
 * which costs me least? `sling`: something fine for me, or a mess for you? `turning`: fine or foul, but which will it
 * be when I am there? The foul thing of a `plain` or `turning` row may be for any place.
 */
type Ask = 'plain' | 'two' | 'woe' | 'sling' | 'turning'
/** Four ways a round can go. Each starts gently, has a sling early on, and ends on one, so it can be turned over near the stands. */
export const ROUNDS: readonly (readonly Ask[])[] = [
  ['plain', 'plain', 'sling', 'turning', 'two', 'turning', 'sling', 'turning', 'sling'],
  ['plain', 'two', 'turning', 'sling', 'woe', 'turning', 'two', 'turning', 'sling'],
  ['two', 'plain', 'sling', 'turning', 'woe', 'turning', 'sling', 'turning', 'sling'],
  ['plain', 'turning', 'two', 'sling', 'turning', 'woe', 'sling', 'turning', 'sling'],
]
/** Every round is this many rows. */
export const ROWS = 9
/** The round the game plays by itself: a gown while the pig goes for the mud, and then a sling at the pig, who has just washed. */
export const SHOWN: readonly Row[] = [{ left: 'gown', right: 'mud', turning: false }, { left: 'shower', right: 'sling', turning: false }]

export function rowsOf(seed: number): readonly Row[] {
  const rng = makeRng(seed ^ 0x5eed), things = castOf(seed), round = pick(makeRng(seed ^ 0x0bde), ROUNDS)
  // Every spot comes round once before any comes again.
  let bag: Spot[] = []
  const next = (not?: Spot): Spot => {
    const left = bag.filter((spot) => spot !== not)
    if (left.length === 0) { bag = SPOTS.filter((spot) => !bag.includes(spot)).concat(bag); return next(not) }
    const spot = pick(rng, left)
    bag = bag.filter((one) => one !== spot)
    return spot
  }
  return round.map((ask, i) => {
    if (ask === 'woe') {
      const one = pick(rng, SPOTS), other = pick(rng, SPOTS.filter((spot) => spot !== one))
      return { left: things[one].foul, right: things[other].foul, turning: false }
    }
    const spot = next(), fine = things[spot].fine
    const other: GateKind = ask === 'sling' ? 'sling' : ask === 'two' ? things[next(spot)].fine : things[pick(rng, SPOTS)].foul
    const turns = ask === 'turning' ? { turning: true, turns: TURNS - (makeRng(seed + i).next() < 0.5 ? 1 : 0) } : { turning: false }
    return rng.next() < 0.5 ? { left: fine, right: other, ...turns } : { left: other, right: fine, ...turns }
  })
}
export const gateOn = (row: Row, x: number): GateKind => (x < 0 ? row.left : row.right)

/** What a gate is worth to somebody who looks like this, in steps of the wreath. */
export function worth(marks: Marks, gate: GateKind, other: Marks): number {
  if (gate === 'sling') return 0.1 + 0.8 * (groomed(other) - groomed(through(other, 'mud')))
  return groomed(through(marks, gate)) - groomed(marks)
}
