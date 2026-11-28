import type { HapticKind } from '../types'
import type { Event } from './game'

/** What an event is felt as. A nudge slower than this is only heard. */
const HARD = 270

export function feelOf(e: Event): HapticKind | null {
  switch (e.type) {
    case 'bump': return e.bump.what === 'land' ? 'settle' : e.bump.speed >= HARD ? 'bump' : null
    case 'bottleOut': return 'pick'
    case 'burp': return 'burst'
    case 'quilt': return e.first ? 'settle' : null
    default: return null
  }
}
