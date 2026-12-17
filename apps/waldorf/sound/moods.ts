// What each game sounds like: the instrument that answers a touch, the one that
// sings, how long a beat is in seconds, and the game's own tune. A tune is
// written in names of notes; each `-` holds the note before it one beat more,
// and each `.` is a beat of rest. All of them stay on D E G A B and circle A,
// as the songs of a Waldorf kindergarten do.
import type { Instrument } from './notes'

export type Mood = { hand: Instrument; sings: Instrument; beat: number; tune: string }

const MOODS: Record<string, Mood> = {
  'advent-market': { hand: 'bells', sings: 'lyre', beat: 0.62, tune: 'D5 - B4 A4 - G4 A4 - B4 A4 - - E4 - G4 A4 - -' },
  'bark-boats': { hand: 'lyre', sings: 'flute', beat: 0.68, tune: 'E4 A4 - B4 A4 - G4 E4 - D4 E4 - -' },
  'block-castle': { hand: 'wood', sings: 'kalimba', beat: 0.55, tune: 'A4 A4 B4 A4 E5 - D5 B4 A4 - -' },
  'box-fort': { hand: 'wood', sings: 'kalimba', beat: 0.52, tune: 'G4 A4 B4 - A4 G4 E4 - G4 A4 - -' },
  'bread-day': { hand: 'wood', sings: 'lyre', beat: 0.58, tune: 'A4 B4 D5 B4 A4 - E4 - G4 A4 B4 A4 - -' },
  'dark-garden': { hand: 'bells', sings: 'flute', beat: 0.8, tune: 'E4 - B4 - A4 - - G4 - E4 - D4 - -' },
  'dress-for-weather': { hand: 'kalimba', sings: 'lyre', beat: 0.5, tune: 'B4 A4 B4 D5 E5 - B4 - A4 G4 A4 - -' },
  'fairy-house': { hand: 'bells', sings: 'lyre', beat: 0.6, tune: 'E5 D5 B4 - A4 - B4 D5 A4 - -' },
  'farm-morning': { hand: 'lyre', sings: 'flute', beat: 0.56, tune: 'D4 G4 A4 B4 - A4 G4 A4 - D5 - B4 A4 - -' },
  'flower-table': { hand: 'lyre', sings: 'flute', beat: 0.66, tune: 'A4 - D5 B4 - A4 E4 - G4 A4 - -' },
  'goodnight-teddy': { hand: 'bells', sings: 'lyre', beat: 0.78, tune: 'A4 - G4 E4 - - G4 - E4 D4 - - E4 - G4 A4 - -' },
  'ice-palace': { hand: 'bells', sings: 'bells', beat: 0.7, tune: 'B4 - E5 - D5 B4 A4 - - B4 - A4 E4 - -' },
  'lantern-walk': { hand: 'bells', sings: 'flute', beat: 0.6, tune: 'A4 A4 B4 A4 - E4 A4 A4 B4 A4 - D5 B4 A4 - -' },
  'leaf-creatures': { hand: 'kalimba', sings: 'lyre', beat: 0.58, tune: 'E5 B4 D5 A4 B4 G4 A4 - -' },
  'mother-holle': { hand: 'bells', sings: 'lyre', beat: 0.72, tune: 'D5 - A4 - B4 D5 A4 - - E4 G4 A4 - -' },
  'mushroom-village': { hand: 'kalimba', sings: 'flute', beat: 0.54, tune: 'E4 G4 A4 G4 B4 - A4 - E4 D4 E4 - -' },
  'nature-walk': { hand: 'lyre', sings: 'flute', beat: 0.66, tune: 'A4 - B4 D5 - E5 D5 - B4 A4 - -' },
  'rainbow-world': { hand: 'wood', sings: 'kalimba', beat: 0.56, tune: 'D4 E4 G4 A4 B4 D5 B4 - A4 - -' },
  'sand-kingdom': { hand: 'lyre', sings: 'flute', beat: 0.7, tune: 'A4 - - E4 - - G4 - A4 - B4 - - A4 - -' },
  'something-in-the-shoe': { hand: 'wood', sings: 'kalimba', beat: 0.5, tune: 'G4 B4 A4 D5 B4 A4 - E4 G4 A4 - -' },
  'tape-town': { hand: 'wood', sings: 'kalimba', beat: 0.54, tune: 'D4 A4 D4 A4 B4 - A4 - G4 E4 D4 - -' },
  'tea-time': { hand: 'bells', sings: 'lyre', beat: 0.6, tune: 'B4 D5 B4 A4 - G4 B4 A4 - -' },
  'tiny-island': { hand: 'kalimba', sings: 'lyre', beat: 0.64, tune: 'E4 A4 B4 - E5 - B4 A4 E4 - -' },
  'treetop-village': { hand: 'kalimba', sings: 'flute', beat: 0.56, tune: 'D5 E5 D5 B4 - D5 B4 A4 - E4 A4 - -' },
  'wash-day': { hand: 'lyre', sings: 'kalimba', beat: 0.54, tune: 'A4 G4 A4 B4 - D5 B4 A4 - G4 A4 - -' },
  'wet-paint': { hand: 'lyre', sings: 'flute', beat: 0.8, tune: 'A4 - - E5 - - D5 - B4 - A4 - -' },
  'wool-picture': { hand: 'lyre', sings: 'flute', beat: 0.74, tune: 'E4 - - A4 - - B4 - G4 - A4 - -' },
}
/** A first version sounds like the game it became. */
const BECAME: Record<string, string> = { 'chalk-town': 'tape-town' }

export function moodOf(key: string): Mood {
  const name = key.replace(/^old-/, '')
  return MOODS[BECAME[name] ?? name] ?? MOODS['nature-walk']
}
