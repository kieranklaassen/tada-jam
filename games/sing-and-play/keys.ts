import type { Sung } from './ear'

// The piano's keys, and how a sung tune comes to lie on them.

/** The lowest key, C4, as a semitone where 60 is middle C. */
export const LOWEST = 60
/** C4 to G5: twelve white keys, so that each is wide enough for a small finger, and wide enough for nearly every tune a child sings. */
export const KEYS = 20
const SHARPS = [1, 3, 6, 8, 10]
const NATURALS = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]

export const isBlack = (key: number): boolean => SHARPS.includes(key % 12)
/** Which white key this is, counted from the left; for a black key the white one it leans on from the right. */
export const whiteOf = (key: number): number => NATURALS[key % 12] + 7 * Math.floor(key / 12)
export const WHITES = whiteOf(KEYS - 1) + 1

/** One light: the key, how long after the light before it, and how long the note was held. In seconds as sung. */
export type Step = { key: number; after: number; long: number }

/** The most notes one song keeps. */
export const MOST_STEPS = 32
/** The song's own rhythm, but never quicker than a finger can follow, and never with a hole in it. */
export const QUICKEST = 0.38
export const LONGEST_REST = 1.6

/**
 * How far to move a tune so that it lies on the keys: not at all if it does, else whole octaves, so that it is still the notes that were sung;
 * where no octave fits, as few semitones as will do, so that it is still the tune. A tune wider than the piano is
 * left as near as it goes, and `onKeys` folds what sticks out.
 */
export function moveOf(midis: readonly number[]): number {
  const low = Math.min(...midis) - LOWEST, high = Math.max(...midis) - LOWEST, top = KEYS - 1
  const middle = (low + high) / 2, best = Math.round((top / 2 - middle) / 12) * 12
  for (const octave of [0, best, best - 12, best + 12]) if (low + octave >= 0 && high + octave <= top) return octave
  if (high - low > top) return Math.round(top / 2 - middle)
  return low + best < 0 ? -low : top - high
}

export function onKeys(notes: readonly Sung[]): Step[] {
  if (!notes.length) return []
  const move = moveOf(notes.map((n) => n.midi))
  return notes.slice(0, MOST_STEPS).map((note, i) => {
    let key = note.midi + move - LOWEST
    while (key < 0) key += 12
    while (key >= KEYS) key -= 12
    return { key, after: i ? Math.min(LONGEST_REST, Math.max(QUICKEST, note.at - notes[i - 1].at)) : 0, long: Math.min(LONGEST_REST, note.long) }
  })
}
