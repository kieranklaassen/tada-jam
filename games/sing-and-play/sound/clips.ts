// Where each sound stands in sounds.mp3, in seconds. make-sounds.mjs lays them out from this list and audio.ts cuts them
// back out, so the two cannot disagree.

/** Silence before every clip, so that what an mp3 smears before a sound never belongs to the clip before it. */
export const LEAD = 0.06

/** The piano's recorded keys, as semitones above the lowest key. Every other key is one of these, one semitone up or down. */
export const PIANO_KEYS = [1, 4, 7, 10, 13, 16, 19] as const
export const PIANO_SECONDS = 2.4

export type Friend = 'bird low' | 'bird high' | 'open' | 'shut' | 'think' | 'puzzled' | 'lever'

/** Each of the friends' sounds: where it starts in friends.kkf, and how long it is. */
export const FRIENDS: Record<Friend, { from: number; seconds: number }> = {
  'bird low': { from: 0, seconds: 1 },
  'bird high': { from: 3, seconds: 1 },
  open: { from: 6, seconds: 0.6 },
  shut: { from: 7, seconds: 0.6 },
  think: { from: 8, seconds: 2.2 },
  puzzled: { from: 11, seconds: 1.4 },
  lever: { from: 13, seconds: 0.4 },
}

export type Clip = { from: number; seconds: number }

/** Every clip in the order they stand in the file: the piano's keys, then the friends. */
export function layOut(): { piano: Clip[]; friends: Record<Friend, Clip>; seconds: number } {
  let at = 0
  const next = (seconds: number): Clip => {
    const clip = { from: at + LEAD, seconds }
    at += LEAD + seconds
    return clip
  }
  const piano = PIANO_KEYS.map(() => next(PIANO_SECONDS))
  const friends = {} as Record<Friend, Clip>
  for (const name of Object.keys(FRIENDS) as Friend[]) friends[name] = next(FRIENDS[name].seconds)
  return { piano, friends, seconds: at }
}
