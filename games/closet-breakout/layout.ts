import { rowsOf } from './closets'
import { below, makeRng } from './rng'
import { CLOSETS, HOLED } from './rules'

// Where everything stands, in stage units (stage.ts). A room has one ledge for
// a row of closets, and the bottom one is the floor.

export const GROUND = 772
/** The closet as it is drawn at size 1, and the goat. */
const CLOSET = { w: 200, h: 262 } as const
export const GOAT = { w: 74, h: 112 } as const

type Ledge = { y: number }
type Place = { x: number; y: number; w: number; h: number; ledge: number }
/** A hole in a ledge, by its middle. */
export type Hole = { x: number; w: number; ledge: number }
export type Layout = { size: number; goat: number; ledges: Ledge[]; places: Place[]; holes: Hole[]; thick: number }

/** For each level: the size of a closet and of the goat, how high the ledges are apart, and for the plain plan the closets' middles on each ledge. */
const PLAN = [
  { size: 1.62, goat: 1.75, gap: 0, thick: 48, shift: [0], step: 470 },
  { size: 1.06, goat: 1.35, gap: 352, thick: 34, shift: [70, -70], step: 450 },
  { size: 1.0, goat: 1.2, gap: 346, thick: 32, shift: [0, 60], step: 262 },
  { size: 0.73, goat: 0.96, gap: 236, thick: 26, shift: [0, 0, 0], step: 188 },
  { size: 0.545, goat: 0.76, gap: 178, thick: 20, shift: [50, 50, 50, 50], step: 134 },
] as const
/** Eight closets on three ledges are as large as sixteen are. */
const THREE = PLAN[3]

/** Where the goat stands when it comes in, and how much of the floor there stays free of closets. */
export const startOf = (goat: number): number => 48 * goat
/** The goat stands this far from the edge of a hole, and this far from a closet so as not to hide it. */
export const EDGE = 0.34, BESIDE = 0.47

/** Where everything stands in a room of this level, laid out by this plan. The bottom row is clear of the goat's start. */
export function layoutOf(level: number, plan: number): Layout {
  const rows = rowsOf(CLOSETS[level], plan), look = level === 2 && rows.length === 3 ? THREE : PLAN[level]
  const w = CLOSET.w * look.size, h = CLOSET.h * look.size, last = rows.length - 1
  const ledges = rows.map((_, r) => ({ y: GROUND - (last - r) * look.gap }))
  const holes: Hole[] = []
  if (plan === 0) {
    const plain = PLAN[level]
    return { size: look.size, goat: look.goat, ledges, holes, thick: look.thick, places: rows.flatMap((count, r) => Array.from({ length: count }, (_, i) => ({ x: 590 + plain.shift[r] + (i - (count - 1) / 2) * plain.step, y: ledges[r].y, w, h, ledge: r }))) }
  }
  // What is left of a ledge after its closets is shared out over the spaces between them and at both ends, by chance.
  const rng = makeRng(plan), body = GOAT.w * look.goat, close = 20
  const places = rows.flatMap((count, r) => {
    const from = r === last ? startOf(look.goat) + body * 0.55 + 6 : 10, to = 1170
    let spare = to - from - count * w - (count - 1) * close
    const spaces = Array.from({ length: count + 1 }, (_, i) => (i === 0 || i === count ? 0 : close))
    // A hole takes a space of its own, with room to stand on both sides of it, and never the one the goat starts in.
    const wide = body * (1 + rng.next() * 0.5), needs = wide + 2 * body * (EDGE + BESIDE) + 4
    const first = r === last ? 1 : 0, at = first + below(rng, count + 1 - first), holed = rng.next() < HOLED && spare > needs
    if (holed) { spaces[at] += needs - (at === 0 || at === count ? 0 : close); spare -= needs - (at === 0 || at === count ? 0 : close) }
    const shares = spaces.map(() => 0.15 + rng.next()), all = shares.reduce((a, b) => a + b)
    let x = from
    return Array.from({ length: count + 1 }, (_, i) => {
      const space = spaces[i] + (spare * shares[i]) / all
      if (holed && i === at) holes.push({ x: x + space / 2, w: wide, ledge: r })
      const place = { x: x + space + w / 2, y: ledges[r].y, w, h, ledge: r }
      x += space + w
      return place
    }).slice(0, count)
  })
  return { size: look.size, goat: look.goat, ledges, places, holes, thick: look.thick }
}

/** The picture over the room of two. */
export const PORTRAIT = { x: 590, y: 206, w: 236, h: 210 } as const

/** The corridor: where the goat runs on the screen, and on what. */
export const CORRIDOR = { goatX: 440, y: 676, goat: 1.75 } as const

/** The garden: the ground, and where the two houses' doors are. */
export const GARDEN = { y: 700, goat: 1.15, doors: [{ x: 330, w: 270, h: 330 }, { x: 850, w: 380, h: 470 }] } as const
