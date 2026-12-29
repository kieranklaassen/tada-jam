import { LEDGES } from './closets'
import { CLOSETS } from './rules'

// Where everything stands, in stage units (stage.ts). A room has one ledge for
// a row of closets, and the bottom one is the floor.

export const GROUND = 772
/** The closet as it is drawn at size 1, and the goat. */
const CLOSET = { w: 200, h: 262 } as const
export const GOAT = { w: 74, h: 112 } as const

type Ledge = { y: number; from: number; to: number }
type Place = { x: number; y: number; w: number; h: number; ledge: number }
export type Layout = { size: number; goat: number; ledges: Ledge[]; places: Place[]; thick: number }

/** For each level, with the bottom row clear of where the goat stands at the start: the size of a closet and of the goat, how high the ledges are apart, and the closets' middles on each ledge. */
const PLAN = [
  { size: 1.62, goat: 1.75, gap: 0, thick: 48, shift: [0], step: 470 },
  { size: 1.06, goat: 1.35, gap: 352, thick: 34, shift: [70, -70], step: 450 },
  { size: 1.0, goat: 1.2, gap: 346, thick: 32, shift: [0, 60], step: 262 },
  { size: 0.73, goat: 0.96, gap: 236, thick: 26, shift: [0, 0, 0], step: 188 },
  { size: 0.545, goat: 0.76, gap: 178, thick: 20, shift: [50, 50, 50, 50], step: 134 },
] as const

function layoutOf(level: number): Layout {
  const plan = PLAN[level], rows = LEDGES[CLOSETS[level]]
  const ledges = rows.map((_, r) => ({ y: GROUND - (rows.length - 1 - r) * plan.gap, from: 0, to: 1180 }))
  const places = rows.flatMap((count, r) => Array.from({ length: count }, (_, i) => ({
    x: 590 + plan.shift[r] + (i - (count - 1) / 2) * plan.step, y: ledges[r].y, w: CLOSET.w * plan.size, h: CLOSET.h * plan.size, ledge: r,
  })))
  return { size: plan.size, goat: plan.goat, ledges, places, thick: plan.thick }
}
export const LAYOUTS = CLOSETS.map((_, level) => layoutOf(level))

/** The picture over the room of two. */
export const PORTRAIT = { x: 590, y: 206, w: 236, h: 210 } as const

/** The corridor: where the goat runs on the screen, and on what. */
export const CORRIDOR = { goatX: 560, y: 676, goat: 1.75 } as const

/** The garden: the ground, and where the two houses' doors are. */
export const GARDEN = { y: 700, goat: 1.15, doors: [{ x: 330, w: 270, h: 330 }, { x: 850, w: 380, h: 470 }] } as const
