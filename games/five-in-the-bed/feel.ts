import type { HapticKind } from '../types'
import type { Event, Game } from './game'

/** A nudge slower than this is only heard. */
const HARD = 270

/** Whether the bed is moving of itself: the showing of the ridge, the way home after it, the milk being dealt. That is not felt. */
export const shown = (g: Pick<Game, 'scene' | 'goHome'>): boolean => g.goHome !== null || g.scene?.kind === 'show' || g.scene?.kind === 'deal'

export function feelOf(e: Event): HapticKind | null {
  switch (e.type) {
    case 'bump': return e.bump.what === 'land' ? 'settle' : e.bump.speed >= HARD ? 'bump' : null
    case 'burp': return 'burst'
    case 'quilt': return e.first ? 'settle' : null
    default: return null
  }
}
