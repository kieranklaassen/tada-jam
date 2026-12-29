// The tune the track plays. Every bar has a step of the scale, and the bars lie
// in the order of the tune, which moves mostly by neighbours, so the colours,
// one for each step, run down the track in waves.

/** Steps of the scale, 0 the lowest. Two phrases of sixteen, which join up. */
export const TUNE: readonly number[] = [
  0, 1, 2, 4, 5, 4, 2, 1, 2, 4, 5, 7, 5, 4, 2, 4,
  5, 7, 8, 7, 5, 4, 5, 7, 5, 4, 2, 1, 2, 4, 2, 1,
]
const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const LOWEST = 392

export const stepOf = (bar: number): number => TUNE[((bar % TUNE.length) + TUNE.length) % TUNE.length]
export const pitch = (step: number): number => LOWEST * 2 ** ((12 * Math.floor(step / 7) + MAJOR[((step % 7) + 7) % 7]) / 12)
/** The most a step can be, with the rival's third above it. */
export const HIGHEST_STEP = Math.max(...TUNE) + 2
