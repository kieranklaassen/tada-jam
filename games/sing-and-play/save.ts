import { KEYS, LONGEST_REST, MOST_STEPS, type Step } from './keys'
import { freshMemory, type Memory } from './play'

// The saved state: small plain JSON, versioned, read defensively. It holds the
// keys of the song and never a sound of it.

const STATE_VERSION = 1
export type Saved = { v: number; tune: [number, number, number][]; step: number; done: boolean; lever: number; shown: boolean; songs: number }

const round = (x: number): number => Math.round(x * 1000) / 1000

export function serialize(m: Memory): Saved {
  return { v: STATE_VERSION, tune: m.tune.map((s) => [s.key, round(s.after), round(s.long)]), step: m.step, done: m.done, lever: round(m.lever), shown: m.shown, songs: m.songs }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const within = (v: unknown, low: number, high: number): v is number => typeof v === 'number' && v >= low && v <= high

function stepOf(v: unknown): Step | null {
  if (!Array.isArray(v)) return null
  const [key, after, long] = v as unknown[]
  return within(key, 0, KEYS - 1) && Number.isInteger(key) && within(after, 0, LONGEST_REST) && within(long, 0, LONGEST_REST) ? { key, after, long } : null
}

export function deserialize(raw: unknown): Memory {
  const fresh = freshMemory()
  if (!isRecord(raw) || raw.v !== STATE_VERSION) return fresh
  const steps = Array.isArray(raw.tune) ? raw.tune.slice(0, MOST_STEPS).map(stepOf) : []
  // A song with a hole in it is another song.
  const tune = steps.every((s) => s !== null) ? (steps as Step[]) : []
  const step = tune.length && within(raw.step, 0, tune.length) && Number.isInteger(raw.step) ? raw.step : 0
  return {
    tune, step,
    done: tune.length > 0 && (raw.done === true || step === tune.length),
    lever: within(raw.lever, 0, 1) ? raw.lever : fresh.lever,
    shown: raw.shown === true,
    songs: within(raw.songs, 0, 1000) && Number.isInteger(raw.songs) ? raw.songs : fresh.songs,
  }
}
