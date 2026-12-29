import { SPOTS, groomed, messes, type Mark, type Marks, type Spot } from './gates'

// The end of a round, on a clock of its own: who the judge is looking at and
// where, how far the wreath has slid along its cord, when it drops, and who
// shakes. It is worked out from the marks alone, so it is certain, and saved,
// before he has looked at anything. He compares one pair at a time, both heads
// of hair, then both faces, and the wreath moves after each pair, so who gets
// it follows from what is worn and nothing has to be remembered.

/** The runners step on to their stands and turn round. */
export const ARRIVE = 1.2
/** One look at one spot. */
export const LOOK = 0.52
export const WREATH = ARRIVE + LOOK * 8 + 0.45
export const WREATH_ON = WREATH + 0.55
export const SHAKE = WREATH_ON + 0.35
export const SHAKE_LASTS = 1.1
/** From here a touch begins the next round. */
export const OVER = SHAKE + SHAKE_LASTS + 0.2

export type Side = 'me' | 'rival'
export type Verdict = {
  wreath: 'me' | 'rival' | 'both'
  /** Whoever is dirtiest, when that is dirty enough: they shake it all off over the judge. */
  shake: 'me' | 'rival' | 'both' | null
}

export function verdict(me: Marks, rival: Marks): Verdict {
  const a = groomed(me), b = groomed(rival), dirt = messes(me), other = messes(rival)
  const most = Math.max(dirt, other)
  return {
    wreath: a > b ? 'me' : b > a ? 'rival' : 'both',
    shake: most < 2 ? null : dirt > other ? 'me' : other > dirt ? 'rival' : 'both',
  }
}

export const has = (one: Side, which: 'me' | 'rival' | 'both' | null): boolean => which === 'both' || which === one

export type Glance = { who: Side; spot: Spot; mark: Mark; /** Which of the eight looks. */ nth: number; /** 0..1 through it. */ k: number }

/** What the judge is looking at `t` seconds into the scene, or null before and after. */
export function glance(t: number, me: Marks, rival: Marks): Glance | null {
  const at = (t - ARRIVE) / LOOK, nth = Math.floor(at)
  if (nth < 0 || nth > 7) return null
  const who: Side = nth % 2 === 0 ? 'me' : 'rival', spot = SPOTS[nth >> 1]
  return { who, spot, mark: (who === 'me' ? me : rival)[spot], nth, k: at - nth }
}

/** How far each step of difference carries the wreath along its cord, as a share of the way to a stand. */
const SLIDE = 0.26
/** Where the wreath hangs `t` seconds in: -1 over the child's runner, 1 over the rival, 0 in the middle. */
export function wreathAt(t: number, me: Marks, rival: Marks): number {
  let sum = 0
  SPOTS.forEach((spot, i) => {
    const k = Math.min(1, Math.max(0, (t - ARRIVE - LOOK * (2 * i + 1.55)) / (LOOK * 0.6)))
    sum += (rival[spot] - me[spot]) * k * k * (3 - 2 * k)
  })
  return Math.max(-1, Math.min(1, sum * SLIDE))
}
