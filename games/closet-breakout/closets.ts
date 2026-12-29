import { below, makeRng, pick, type Rng } from './rng'
import { BOLD, CLOSETS, HOUSES, type Asking, type Size } from './rules'

// A room of closets, made from a seed, and which one is different. A closet is
// a list of features; two closets that share every feature look the same.
// Nothing here is drawn, and nothing here is saved by its seed.

/** The number of ways each feature comes in. */
export const FEATURES = {
  door: 6, crown: 4, hole: 5,
  knob: 3, side: 2, panels: 3, feet: 3,
  hinges: 2, drawer: 2, turn: 2,
} as const
export type Feature = keyof typeof FEATURES
export type Look = Record<Feature, number>
export const FEATURE_NAMES = Object.keys(FEATURES) as Feature[]

/** How large a difference in each feature is to the eye. */
export const BY_SIZE: Record<Size, readonly Feature[]> = {
  large: ['door', 'crown', 'hole'],
  middling: ['knob', 'side', 'panels', 'feet'],
  small: ['hinges', 'drawer', 'turn'],
}

/** `plan` says how the closets are set out (layout.ts). 0 is the plain one: rows of even length, evenly apart. */
export type Room = { asking: Asking; looks: Look[]; way: number; plan: number }

export const same = (a: Look, b: Look): boolean => FEATURE_NAMES.every((f) => a[f] === b[f])
export const differences = (a: Look, b: Look): Feature[] => FEATURE_NAMES.filter((f) => a[f] !== b[f])

function anyLook(rng: Rng): Look {
  const look = {} as Look
  for (const f of FEATURE_NAMES) look[f] = below(rng, FEATURES[f])
  return look
}

/** The same closet with one feature changed. A cut-out that looks the same both ways is never turned: `turn` needs one that faces somewhere. */
function changed(rng: Rng, look: Look, size: Size): Look {
  const feature = pick(rng, BY_SIZE[size].filter((f) => f !== 'turn' || FACES.has(look.hole)))
  const other = below(rng, FEATURES[feature] - 1)
  return { ...look, [feature]: other >= look[feature] ? other + 1 : other }
}
/** The cut-outs that face one way: the moon, the fish and the leaf. The other two are none and a round one. */
export const FACES: ReadonlySet<number> = new Set([2, 3, 4])

/** Two looks nobody mixes up: they differ in the door's colour and in at least one more large thing. */
function apart(rng: Rng, from: readonly Look[]): Look {
  for (;;) {
    const look = anyLook(rng)
    if (from.every((o) => look.door !== o.door && (look.crown !== o.crown || look.hole !== o.hole))) return look
  }
}

const GROUPS: Record<number, number> = { 8: 3, 16: 4, 32: 5 }
/** The ways to share out the closets over the ledges, top to bottom. The first of each is the plain one. */
export const ROWS: Record<number, readonly (readonly number[])[]> = {
  2: [[2]],
  4: [[2, 2], [1, 3], [3, 1]],
  8: [[4, 4], [5, 3], [2, 3, 3], [3, 3, 2], [3, 2, 3]],
  16: [[5, 6, 5], [6, 4, 6], [4, 6, 6], [6, 5, 5], [6, 6, 4]],
  32: [[8, 8, 8, 8], [9, 8, 8, 7], [9, 9, 7, 7], [8, 9, 8, 7], [7, 9, 9, 7]],
}
export const rowsOf = (n: number, plan: number): readonly number[] => ROWS[n][plan % ROWS[n].length]
/** Plans run from 0 to just under this. */
export const PLANS = 1000000

export function makeRoom(house: number, level: number, seed: number): Room {
  const rng = makeRng(seed), n = CLOSETS[level]
  // The room of two is always the plain one: it is where the asking is seen for the first time.
  const plan = level === 0 ? 0 : 1 + below(rng, PLANS - 1), rows = rowsOf(n, plan)
  const bold = level > 0 && rng.next() < BOLD
  const [asking, size] = HOUSES[Math.min(HOUSES.length - 1, house + (bold ? 1 : 0))].levels[level]
  const way = below(rng, n), base = anyLook(rng)
  // A small difference is shown on a closet whose cut-out can face the other way.
  if (size === 'small' && !FACES.has(base.hole)) base.hole = 2 + below(rng, 3)
  let looks: Look[]
  if (asking === 'still') looks = Array.from({ length: n }, () => base)
  else if (asking === 'twins') {
    const kinds = [base]
    while (kinds.length < GROUPS[n]) kinds.push(apart(rng, kinds))
    // Every kind stands at least twice; the rest are shared out in turn, and then all are shuffled.
    const lot = Array.from({ length: n - 1 }, (_, i) => kinds[i % kinds.length])
    for (let i = lot.length - 1; i > 0; i--) { const j = below(rng, i + 1); [lot[i], lot[j]] = [lot[j], lot[i]] }
    looks = lot
    looks.splice(way, 0, changed(rng, base, size))
  } else if (asking === 'pattern') {
    // The two looks that take turns differ by one thing of the size asked for. The way on wears the wrong one of the two.
    const pair = [base, changed(rng, base, size)]
    looks = rows.flatMap((count) => Array.from({ length: count }, (_, i) => pair[i % 2]))
    looks[way] = pair[1 - pair.indexOf(looks[way])]
  } else {
    looks = Array.from({ length: n }, () => base)
    looks[way] = changed(rng, base, size)
  }
  return { asking, looks: looks.map((l) => ({ ...l })), way, plan }
}

/** Every closet that stands out by the way the room asks. A room that can be played has exactly one. `still` is seen in time and has none here. */
export function standsOut(room: Room): number[] {
  const { looks } = room
  const out: number[] = []
  if (room.asking === 'pattern') {
    // What each place has in most ledges: even places one look, odd places another.
    let at = 0
    const places = rowsOf(looks.length, room.plan).flatMap((count) => Array.from({ length: count }, (_, i) => ({ i: at++, turn: i % 2 })))
    const usual = [0, 1].map((turn) => most(places.filter((p) => p.turn === turn).map((p) => looks[p.i])))
    for (const p of places) if (!same(looks[p.i], usual[p.turn])) out.push(p.i)
    return out
  }
  if (room.asking === 'portrait') return same(looks[0], looks[1]) ? [] : [room.way]
  looks.forEach((a, i) => { if (!looks.some((b, j) => j !== i && same(a, b))) out.push(i) })
  return out
}
function most(looks: Look[]): Look {
  return looks.reduce((best, l) => (looks.filter((o) => same(o, l)).length > looks.filter((o) => same(o, best)).length ? l : best))
}
