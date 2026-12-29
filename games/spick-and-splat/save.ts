import { ROUND, SPOTS, plain, type Mark, type Marks } from './gates'
import { COUNTS, PARTS, RIVALS, type Look } from './looks'
import { REACH, lengthOf } from './course'

// What goes into ctx.storage: small, plain, versioned, and read defensively,
// each field repaired by itself. The wreath, the shaking and the splashes on
// the judge are worked out from the marks and are not in it. Who had the
// wreath is not kept either: there is no tally.

export const SAVE_VERSION = 1

export type Save = {
  v: typeof SAVE_VERSION
  /** Against the iPad, or two children on it. */
  two: boolean
  /** The child on the left, and the one on the right. */
  look: Look
  look2: Look
  /** Which rival the iPad runs: a place in RIVALS. */
  rival: number
  /** Deals the gates of this round, and what the rival does in it. */
  seed: number
  phase: 'dress' | 'run' | 'done'
  /** How far down the track both are, and where each is in its run. */
  d: number
  x: number
  rx: number
  me: Marks
  other: Marks
  /** The round the game plays by itself has begun once. */
  shown: boolean
}

export function freshSave(seed: number): Save {
  return { v: SAVE_VERSION, two: false, look: { face: 0, hair: 0, clothes: 0, worn: 0 }, look2: { face: 2, hair: 2, clothes: 3, worn: 3 }, rival: 0, seed: seed >>> 0, phase: 'dress', d: 0, x: 0, rx: 0, me: plain(), other: plain(), shown: false }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const whole = (value: unknown, below: number, or: number): number => (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < below ? value : or)
const between = (value: unknown, low: number, high: number, or: number): number => (typeof value === 'number' && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : or)

function marksOf(raw: unknown): Marks {
  const marks = plain()
  if (isRecord(raw)) for (const spot of SPOTS) if (raw[spot] === 1 || raw[spot] === -1) marks[spot] = raw[spot] as Mark
  return marks
}
function lookFrom(raw: unknown, or: Look): Look {
  const look = { ...or }
  if (isRecord(raw)) for (const part of PARTS) look[part] = whole(raw[part], COUNTS[part], or[part])
  return look
}

export function deserialize(raw: unknown, seed: number): Save {
  const fresh = freshSave(seed)
  if (!isRecord(raw) || raw.v !== SAVE_VERSION) return fresh
  const base: Save = { ...fresh, two: raw.two === true, look: lookFrom(raw.look, fresh.look), look2: lookFrom(raw.look2, fresh.look2), rival: whole(raw.rival, RIVALS.length, 0), seed: whole(raw.seed, 2 ** 32, fresh.seed), shown: raw.shown === true }
  // A round is only taken up again whole: with no place on the track it starts over, dressed as it was.
  if ((raw.phase !== 'run' && raw.phase !== 'done') || (raw.phase === 'run' && typeof raw.d !== 'number')) return base
  const end = lengthOf(ROUND.length)
  return { ...base, phase: raw.phase, d: raw.phase === 'done' ? end : between(raw.d, 0, end, 0), x: between(raw.x, -REACH, REACH, 0), rx: between(raw.rx, -REACH, REACH, 0), me: marksOf(raw.me), other: marksOf(raw.other) }
}

export function serialize(save: Save): Save {
  // The place on the track is cut off and never rounded up: a row not yet run through stays ahead.
  const round = (n: number): number => Math.round(n * 100) / 100
  return { ...save, look: { ...save.look }, look2: { ...save.look2 }, me: { ...save.me }, other: { ...save.other }, d: Math.floor(save.d * 100 + 1e-6) / 100, x: round(save.x), rx: round(save.rx) }
}
