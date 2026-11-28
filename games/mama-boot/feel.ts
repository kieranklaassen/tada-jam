import type { HapticKind } from '../types'

const FELT: readonly (readonly [RegExp, HapticKind])[] = [
  [/^(egg\.crack|hen\.pop|puddle$)/, 'burst'],
  [/^(bump$|egg\.tok|pair\.)/, 'bump'],
  [/^(set\.|seat\.|egg\.set|wet\.)/, 'settle'],
  [/^(lift$|egg\.lid)/, 'pick'],
]

/** What one touch or step set off is felt as: the strongest of it, once. */
export function feelOf(sounds: readonly string[]): HapticKind | null {
  return FELT.find(([name]) => sounds.some((sound) => name.test(sound)))?.[1] ?? null
}
