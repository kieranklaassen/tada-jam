import { KEYS, WHITES, isBlack, whiteOf } from './keys'
import type { Point } from './stage'

// Where everything stands on the stage of 1180 by 820. The rules, the drawing and the hand all read it from here.

export type Box = { x: number; y: number; w: number; h: number }

export const MOUTH: Box = { x: 26, y: 486, w: 1128, h: 326 }
const KEY_WIDTH = 90
const KEYS_AT = { x: (1180 - WHITES * KEY_WIDTH) / 2, y: 512 }
const WHITE_HEIGHT = 274
const BLACK = { w: 60, h: 158 }

export const KEY_BOXES: readonly Box[] = Array.from({ length: KEYS }, (_, key) =>
  isBlack(key)
    ? { x: KEYS_AT.x + (whiteOf(key) + 1) * KEY_WIDTH - BLACK.w / 2, y: KEYS_AT.y, w: BLACK.w, h: BLACK.h }
    : { x: KEYS_AT.x + whiteOf(key) * KEY_WIDTH, y: KEYS_AT.y, w: KEY_WIDTH, h: WHITE_HEIGHT },
)

export const HORN = { x: 178, y: 262, r: 112 }
export const LEVER = { x: 1010, top: 196, bottom: 366, r: 40 }
/** The row of papers that shows the song. */
export const ROW: Box = { x: 316, y: 354, w: 548, h: 110 }
export const EYES: readonly Point[] = [{ x: 474, y: 262 }, { x: 706, y: 262 }]
export const EYE = 78
export const BIRD = { x: 806, y: 122 }

const inside = (p: Point, b: Box, slack = 0): boolean => p.x >= b.x - slack && p.x < b.x + b.w + slack && p.y >= b.y - slack && p.y < b.y + b.h + slack

/** The key under a finger. The black ones lie on top, and the row below the keys and above them still counts, so a finger that slips is not lost. */
export function keyAt(p: Point): number | null {
  for (let key = 0; key < KEYS; key++) if (isBlack(key) && inside(p, KEY_BOXES[key], 4)) return key
  if (p.y < KEYS_AT.y - 14 || p.y > KEYS_AT.y + WHITE_HEIGHT + 40) return null
  const white = Math.floor((p.x - KEYS_AT.x) / KEY_WIDTH)
  if (white < 0 || white >= WHITES) return null
  for (let key = 0; key < KEYS; key++) if (!isBlack(key) && whiteOf(key) === white) return key
  return null
}

export type Place = 'horn' | 'lever' | 'row' | 'bird' | 'face' | null

export function placeAt(p: Point): Place {
  if (Math.hypot(p.x - HORN.x, p.y - HORN.y) <= HORN.r + 14) return 'horn'
  if (Math.abs(p.x - LEVER.x) <= 86 && p.y >= LEVER.top - 66 && p.y <= LEVER.bottom + 66) return 'lever'
  if (Math.hypot(p.x - BIRD.x, p.y - BIRD.y) <= 74) return 'bird'
  if (inside(p, ROW, 8)) return 'row'
  if (p.y > 150 && p.y < MOUTH.y && p.x > 300 && p.x < 880) return 'face'
  return null
}

/** How far the lever is pulled, 0 at the top to 1 at the bottom, with a finger at this height. */
export const pulledAt = (y: number): number => Math.min(1, Math.max(0, (y - LEVER.top) / (LEVER.bottom - LEVER.top)))
export const leverY = (pulled: number): number => LEVER.top + pulled * (LEVER.bottom - LEVER.top)

/** Where a finger goes for a key: low on a white one, where no black one is in the way. */
export function fingerOn(key: number): Point {
  const box = KEY_BOXES[key]
  return { x: box.x + box.w / 2, y: box.y + box.h * (isBlack(key) ? 0.7 : 0.8) }
}
