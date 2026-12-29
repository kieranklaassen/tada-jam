import type { Reading } from './pitch'

// From what was sung to notes. A voice slides, trembles and drifts, so a
// reading is never rounded by itself: the whole song is laid along the
// semitones by the cheapest path, which costs something for every reading that
// lies off its semitone and something for every step to another one.

export type Frame = Reading & {
  /** Seconds since listening began. */
  at: number
}

/** One sung note: a semitone, where 60 is middle C, when it starts in the song, and how long it is, in seconds. */
export type Sung = { midi: number; at: number; long: number }

/** A note shorter than this is a slide or a click. */
const SHORTEST = 0.09
/** Voices that break off for less than this are one voice. */
const BREATH = 0.07
/** The price of a step to another semitone, in seconds of singing one semitone beside it. */
const STEP_COST = 0.06
/** How far off a semitone may be before it costs no more. */
const FAR = 2.5
/** Readings further apart than this count as this long: the page was busy, not the voice. */
const LONGEST_GAP = 0.06
/** The loudness between two notes on one pitch falls to less than this share of theirs. */
const DIP = 0.68
/** How far to either side of a dip the voice is loud, if it is a dip. */
const SWELL = 0.3
/** Two notes on one pitch are never closer than this: a hard start that settles at once is one note. */
const AGAIN = 0.16
/** Notes quieter than this share of the loudest are the room or a breath. */
const FAINT = 0.09

/** A note this short that touches another and never comes to rest is the way from one note to the next. */
const PASSING = 0.2
/** At rest a voice moves less than this, in semitones, for at least this long, in seconds. */
const RESTS_WITHIN = 0.12
const RESTS_FOR = 0.065

type Run = { from: number; to: number }

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b), middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/** The voice with single wild readings, most often an octave off, taken out. */
function calm(frames: readonly Frame[]): (number | null)[] {
  return frames.map((frame, i) => {
    if (frame.midi === null) return null
    const near: number[] = []
    for (let k = Math.max(0, i - 2); k <= Math.min(frames.length - 1, i + 2); k++) if (frames[k].midi !== null) near.push(frames[k].midi!)
    // A sound with no neighbours is a click.
    return near.length < 2 ? null : median(near)
  })
}

/** Stretches of voice, joined over gaps too short to be a breath. */
function runsOf(frames: readonly Frame[], midi: readonly (number | null)[]): Run[] {
  const runs: Run[] = []
  midi.forEach((m, i) => {
    if (m === null) return
    const last = runs[runs.length - 1]
    if (last && frames[i].at - frames[last.to].at <= BREATH) last.to = i
    else runs.push({ from: i, to: i })
  })
  return runs
}

const lengthOf = (frames: readonly Frame[], i: number): number =>
  Math.min(LONGEST_GAP, i + 1 < frames.length ? frames[i + 1].at - frames[i].at : i > 0 ? frames[i].at - frames[i - 1].at : 0.016)

/** The cheapest path through the semitones, for one stretch of voice. */
function path(frames: readonly Frame[], midi: readonly (number | null)[], run: Run, tuning: number): number[] {
  const sung = midi.slice(run.from, run.to + 1).filter((m): m is number => m !== null)
  const low = Math.round(Math.min(...sung) - tuning) - 1, high = Math.round(Math.max(...sung) - tuning) + 1
  const width = high - low + 1
  let cost = new Array<number>(width).fill(0)
  const came: Int16Array[] = []
  for (let i = run.from; i <= run.to; i++) {
    const m = midi[i], length = lengthOf(frames, i), next = new Array<number>(width), from = new Int16Array(width)
    let cheapest = 0
    for (let s = 1; s < width; s++) if (cost[s] < cost[cheapest]) cheapest = s
    for (let s = 0; s < width; s++) {
      const stays = cost[s] <= cost[cheapest] + STEP_COST
      from[s] = stays ? s : cheapest
      next[s] = (stays ? cost[s] : cost[cheapest] + STEP_COST) + (m === null ? 0 : length * Math.min(FAR, Math.abs(m - tuning - (low + s))))
    }
    came.push(from)
    cost = next
  }
  let s = cost.indexOf(Math.min(...cost))
  const steps = new Array<number>(came.length)
  for (let i = came.length - 1; i >= 0; i--) { steps[i] = low + s; s = came[i][s] }
  return steps
}

/** How far the whole song lies off the piano, from -0.5 to 0.5 of a semitone: the middle of a circle, since half up is half down. */
export function tuningOf(midi: readonly number[], weights: readonly number[]): number {
  let x = 0, y = 0
  midi.forEach((m, i) => { x += weights[i] * Math.cos(2 * Math.PI * m); y += weights[i] * Math.sin(2 * Math.PI * m) })
  return Math.atan2(y, x) / (2 * Math.PI)
}

type Piece = { midi: number; from: number; to: number }

/** Cuts a note where the loudness dips between two swells: "la la la" on one pitch is three notes. */
function atDips(frames: readonly Frame[], piece: Piece): Piece[] {
  const { from, to } = piece, dips: { i: number; share: number }[] = []
  for (let i = from + 1; i < to; i++) {
    const { at, now } = frames[i]
    if (now > frames[i - 1].now || now > frames[i + 1].now || at - frames[from].at < AGAIN || frames[to].at - at < AGAIN) continue
    // Against what is sung just before and just after, so that a song that grows softer is still cut.
    let before = 0, after = 0
    for (let k = i - 1; k >= from && at - frames[k].at < SWELL; k--) before = Math.max(before, frames[k].now)
    for (let k = i + 1; k <= to && frames[k].at - at < SWELL; k++) after = Math.max(after, frames[k].now)
    const share = now / Math.min(before, after)
    if (share < DIP) dips.push({ i, share })
  }
  // The deepest first. What lies too close to one that was cut is the same dip.
  const cuts: number[] = []
  for (const { i } of dips.sort((x, y) => x.share - y.share)) if (cuts.every((c) => Math.abs(frames[c].at - frames[i].at) >= AGAIN)) cuts.push(i)
  const edges = [from, ...cuts.sort((x, y) => x - y), to]
  return edges.slice(1).map((edge, k) => ({ ...piece, from: edges[k], to: edge }))
}

export function notesOf(frames: readonly Frame[]): Sung[] {
  const midi = calm(frames), runs = runsOf(frames, midi)
  if (!runs.length) return []
  // Two readings of the tuning: every moment of the voice first, then only what turned out to be notes, without the slides.
  const all: number[] = [], long: number[] = []
  midi.forEach((m, i) => { if (m !== null) { all.push(m); long.push(lengthOf(frames, i)) } })
  let pieces = cut(tuningOf(all, long))
  if (pieces.length) pieces = cut(tuningOf(pieces.map((p) => centre(p)), pieces.map((p) => frames[p.to].at - frames[p.from].at)))

  function centre(piece: Piece): number {
    return median(midi.slice(piece.from, piece.to + 1).filter((m): m is number => m !== null))
  }
  function passing(piece: Piece): boolean {
    if (frames[piece.to].at - frames[piece.from].at >= PASSING) return false
    for (let i = piece.from; i < piece.to; i++) {
      let low = Infinity, high = -Infinity
      for (let k = i; k <= piece.to; k++) {
        const m = midi[k]
        if (m === null) continue
        low = Math.min(low, m); high = Math.max(high, m)
        if (high - low > RESTS_WITHIN) break
        if (frames[k].at - frames[i].at >= RESTS_FOR) return false
      }
    }
    return true
  }
  function cut(tuning: number): Piece[] {
    const out: Piece[] = []
    for (const run of runs) {
      const here: Piece[] = []
      const steps = path(frames, midi, run, tuning)
      let from = 0
      for (let i = 1; i <= steps.length; i++) {
        if (i < steps.length && steps[i] === steps[from]) continue
        const piece = { midi: steps[from], from: run.from + from, to: run.from + Math.min(i, steps.length - 1) }
        here.push(...atDips(frames, piece))
        from = i
      }
      out.push(...here.filter((p) => here.length === 1 || !passing(p)))
    }
    return out.filter((p) => frames[p.to].at - frames[p.from].at >= SHORTEST)
  }

  const strength = pieces.map((p) => median(frames.slice(p.from, p.to + 1).map((f) => f.loud))), most = Math.max(0, ...strength)
  return pieces.filter((_, i) => strength[i] >= most * FAINT).map((p) => ({ midi: p.midi, at: frames[p.from].at, long: frames[p.to].at - frames[p.from].at }))
}
