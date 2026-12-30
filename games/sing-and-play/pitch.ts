// The pitch of a voice, from one window of its samples (YIN, de Cheveigné and Kawahara 2002). Pure arithmetic: nothing
// is kept, and the samples are the caller's to forget.

/** The lowest and highest voice that is listened for, in hertz: a grown-up's low hum to a child's squeak. */
export const LOWEST_HZ = 75
export const HIGHEST_HZ = 1400
/** Samples in a window: at 48 kHz 43 ms, which holds three waves of the lowest voice. */
export const WINDOW = 2048
/** How unlike itself a wave may be from one period to the next and still count as sung. */
const UNLIKE = 0.18
/** A sung vowel can be so strong in its octave that half a wave already looks like the whole one. The whole one is then
 * this many times more like itself, which it is not when the octave was really sung. */
const TRUER = 0.4
/** A wave this much like itself is whole. */
const WHOLE = 0.03
/** Quieter than this is the room, not a voice. */
const QUIET = 0.004

export type Reading = {
  /** Semitones on the piano's scale, where 60 is middle C and 69 is 440 Hz, or null where nothing is sung. */
  midi: number | null
  /** How loud, 0 to 1, as the root of the mean square. */
  loud: number
  /** How loud in the newest sixtieth of a second alone: a consonant is short, and is lost in a whole window. */
  now: number
}

export const midiOf = (hz: number): number => 69 + 12 * Math.log2(hz / 440)
export const hzOf = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

const scratch = new Float32Array(WINDOW)

export function readPitch(samples: Float32Array, rate: number): Reading {
  const size = samples.length
  let mean = 0
  for (let i = 0; i < size; i++) mean += samples[i]
  mean /= size
  let power = 0
  for (let i = 0; i < size; i++) power += (samples[i] - mean) ** 2
  const loud = Math.sqrt(power / size)
  const newest = Math.min(size, Math.ceil(rate / 60))
  let late = 0
  for (let i = size - newest; i < size; i++) late += (samples[i] - mean) ** 2
  const now = Math.sqrt(late / newest) || 0
  if (!(loud > QUIET)) return { midi: null, loud: loud || 0, now }

  // Above 24 kHz every other sample is enough to find a period, and half the samples over half the shifts is a quarter
  // of the work. The answer is made exact on every sample afterwards.
  const stride = rate > 24000 ? 2 : 1
  const longest = Math.min(Math.floor(rate / LOWEST_HZ), Math.floor(size / 2) - 2), shortest = Math.max(2, Math.floor(rate / HIGHEST_HZ))
  const across = size - longest - 1
  const unlike = scratch
  let sum = 0, found = -1, end = longest
  for (let shift = stride; shift <= end; shift += stride) {
    let d = 0
    for (let i = 0; i < across; i += stride) { const x = samples[i] - samples[i + shift]; d += x * x }
    sum += d
    unlike[shift] = sum > 0 ? (d * (shift / stride)) / sum : 1
    // The first deep enough valley, at its bottom: a later one is an octave below.
    const before = shift - stride
    if (found < 0 && before >= shortest && unlike[before] < UNLIKE && unlike[shift] >= unlike[before]) {
      found = before
      // On to twice as far, for whether that is the whole wave.
      end = Math.min(longest, 2 * found + 3 * stride)
    }
  }
  if (found < 0) return { midi: null, loud, now }
  let whole = found
  for (let shift = 2 * found - 2 * stride; shift < end; shift += stride) if (unlike[shift] < unlike[whole]) whole = shift
  if (unlike[found] > WHOLE && unlike[whole] < TRUER * unlike[found]) found = whole

  const difference = (shift: number): number => {
    let d = 0
    for (let i = 0; i < across; i++) { const x = samples[i] - samples[i + shift]; d += x * x }
    return d
  }
  let best = found, least = Infinity
  for (let shift = found - stride; shift <= found + stride; shift++) { const d = difference(shift); if (d < least) { least = d; best = shift } }
  const a = difference(best - 1), c = difference(best + 1), bend = a - 2 * least + c
  const period = best + (bend > 0 ? Math.max(-0.5, Math.min(0.5, (a - c) / (2 * bend))) : 0)
  return { midi: midiOf(rate / period), loud, now }
}
