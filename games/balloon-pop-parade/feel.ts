import type { HapticKind } from '../types'
import type { Sound } from './theatre'

const FELT: Partial<Record<Sound['voice'], HapticKind>> = { letGo: 'pick', pop: 'burst', bonk: 'bump', stomp: 'bump', bounce: 'settle' }

/** What a cue is felt as, in the hand. One that plays later has no moment to be felt at. */
export function feelOf(cue: Pick<Sound, 'voice' | 'after'>): HapticKind | null {
  return cue.after > 0.05 ? null : (FELT[cue.voice] ?? null)
}
