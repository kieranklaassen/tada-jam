// The track in numbers, in units of about one runner's width. Two runs lie side
// by side, one for each runner, with the same gates over both, so nobody is
// ever in front and nobody can be pushed. A runner's place is how far along it
// is, `d`, the same for both, and how far off the middle of its own run, `x`;
// the track goes away from the child, so `d` is drawn at z = -d.

/** The middle of each run, left and right of the middle of the picture. */
export const RUN_X = 2.45
/** How far off the middle of its run a runner can be, and the middle of a gate. */
export const REACH = 1.34, LANE = 1.12
/** One bar and the gap after it: one footfall. */
export const BAR = 1.3
/** The pace at the first row and at the last. The tune gets faster under everybody's feet. */
export const PACE = 6.4, FAST = 9.4
const FIRST_ROW = 17, ROW_GAP = 16, RUN_OUT = 14

export const rowAt = (i: number): number => FIRST_ROW + i * ROW_GAP
/** How far a round of so many rows is. */
export const lengthOf = (rows: number): number => rowAt(rows - 1) + RUN_OUT
export function paceAt(d: number, end: number): number {
  const k = Math.min(1, Math.max(0, d / (end - RUN_OUT)))
  return PACE + (FAST - PACE) * k
}
/** The stands the runners step on to at the end, to the left and the right of the middle. */
export const STAND_X = 1.5
/** From this far before the end they make for the middle of their run. */
export const HOMING = 8

/** From this far before a row to this far after it a runner is held to one side, clear of the post between the gates. */
export const LOCK = 1.8, CLEAR = 0.9, NEAREST = 0.94
/** How far from the middle a runner has to be, `gap` before a row (or after it, when that is below 0). */
export function keepOff(gap: number): number {
  if (gap > LOCK || gap < -CLEAR) return 0
  return NEAREST * Math.min(1, (LOCK - gap) / (LOCK - 0.75), (gap + CLEAR) / 0.15)
}
/** 0..1 how far a runner at `d` is between the posts of a row: all the way while a hand could touch one, and out of it soon after. */
export function between(d: number, rows: number): number {
  const gap = rowAt(Math.min(rows - 1, Math.max(0, Math.round((d - FIRST_ROW) / ROW_GAP)))) - d
  return Math.min(1, Math.max(0, gap < 0 ? (0.95 + gap) / 0.35 : (1.3 - gap) / 0.6))
}

/**
 * Turning gates hang on one axle and swap places again and again as the runners come: so many units before the
 * row for the last swap, and so far apart. The last one leaves half a second, which is enough for whoever saw it
 * coming and too little for whoever did not. How many swaps there are is dealt, three or four, so where the gates
 * hung when they came in sight does not say where they will be.
 */
export const LAST_TURN = 3.9, TURN_EVERY = 3 * BAR, TURNS = 4, TURN_LONG = 1
/** How many swaps are still to come, `gap` before the row. */
export const turnsLeft = (gap: number, turns = TURNS): number => Math.min(turns, Math.max(0, Math.floor((gap - LAST_TURN) / TURN_EVERY) + 1))
/** How far round the pair is, in half turns: a whole number except while it swaps. At 0 it stands as it will be run through. */
export function turnAt(gap: number, turns = TURNS): number {
  const left = turnsLeft(gap, turns)
  if (left === turns) return left
  // The swap that has just begun runs out over the next units.
  const since = LAST_TURN + left * TURN_EVERY - gap, k = Math.min(1, Math.max(0, since / TURN_LONG))
  return left + 1 - k * k * (3 - 2 * k)
}

/** A slung blob flies this many seconds, and hits whoever is this near when it lands. */
export const FLIGHT = 1.05, HIT = 0.85
