// The app's own sound: soft.ts under every game, and music.ts beneath that.
import { tuneUp } from './instruments'
import { moodOf } from './moods'
import { accompany } from './music'
import { softenSound } from './soft'

let playing = moodOf('')
const asides = new WeakMap<AudioContext, () => void>()

/** Says which game is open, before it makes its first sound. */
export function soundsLike(key: string): void {
  playing = moodOf(key)
  for (const instrument of new Set([playing.hand, playing.sings, 'lyre', 'pad'] as const)) void tuneUp(instrument)
}

/** Once, before any game is mounted. */
export function soften(): void {
  if (!('AudioContext' in window)) return
  softenSound(AudioContext, AudioParam, {
    hand: () => playing.hand,
    opened: (context, out) => asides.set(context, accompany(context, out, playing)),
    sounded: (context) => asides.get(context)?.(),
  })
}
