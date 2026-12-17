// Every pitch of the app stands on five notes, D E G A B, the row that Waldorf
// kindergartens sing in: there is no half step in it, so no two of them bite.

const ROW = [2, 4, 7, 9, 11]
/** Over this a tone goes down by octaves: what whistles is what a child's ear finds hard. */
const TOP = 1320
/** Under this it is no tone but a wobble that a game lays on another sound. */
export const WOBBLE = 40

/** How many octaves down a tone has to go to be a soft one, as a factor. */
export function lowered(frequency: number): number {
  let factor = 1
  while (frequency * factor > TOP) factor /= 2
  return factor
}

/** The pitch of the row nearest to this one. */
export function inTune(frequency: number): number {
  if (frequency < WOBBLE) return frequency
  const midi = 69 + 12 * Math.log2(frequency / 440)
  let nearest = 69
  for (let octave = Math.floor(midi / 12) - 1; octave <= midi / 12 + 1; octave++)
    for (const step of ROW) if (Math.abs(octave * 12 + step - midi) < Math.abs(nearest - midi)) nearest = octave * 12 + step
  return 440 * 2 ** ((nearest - 69) / 12)
}

/** A note by its name, such as A4. */
export const pitch = (name: string): number => 440 * 2 ** (({ D: 2, E: 4, G: 7, A: 9, B: 11 }[name[0]]! - 9 + (Number(name[1]) - 4) * 12) / 12)
