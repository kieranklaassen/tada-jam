// The instruments in the hand: reads one's file the first time it is asked for,
// and finds the note in it that lies nearest to a pitch.
// The files are in the page itself, so nothing is ever asked for over a network.
import bells from './bells.mp3?inline'
import flute from './flute.mp3?inline'
import kalimba from './kalimba.mp3?inline'
import lyre from './lyre.mp3?inline'
import { INSTRUMENTS, LEAD, RATE, type Instrument } from './notes'
import pad from './pad.mp3?inline'
import wood from './wood.mp3?inline'

const files: Record<Instrument, string> = { bells, flute, kalimba, lyre, pad, wood }

export type Note = { buffer: AudioBuffer; from: number; seconds: number; pitch: number }

const read = new Map<Instrument, Note[]>()
const reading = new Set<Instrument>()

/** Where a note begins. An MP3 comes a little late, by how much is up to who reads it. */
export function beginning(samples: Float32Array, near: number, rate: number): number {
  const from = Math.max(0, Math.round((near - LEAD * 0.8) * rate))
  const window = samples.subarray(from, Math.round((near + LEAD) * rate))
  const loud = window.reduce((most, x) => Math.max(most, Math.abs(x)), 0) * 0.04
  const at = window.findIndex((x) => Math.abs(x) > loud)
  return (from + Math.max(0, at)) / rate
}

/** Fetches an instrument out of its file. Until that is done, `noteFor` has none. */
export async function tuneUp(instrument: Instrument): Promise<void> {
  if (read.has(instrument) || reading.has(instrument)) return
  reading.add(instrument)
  try {
    const bytes = Uint8Array.from(atob(files[instrument].split(',')[1]), (letter) => letter.charCodeAt(0))
    const buffer = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes.buffer)
    const samples = buffer.getChannelData(0)
    const { seconds, notes } = INSTRUMENTS[instrument]
    read.set(instrument, Object.values(notes).map((pitch, i) => ({ buffer, from: beginning(samples, i * (LEAD + seconds) + LEAD, RATE), seconds, pitch })))
  } catch {
    // An instrument that cannot be read stays away, and the game keeps its own soft tone.
  } finally {
    reading.delete(instrument)
  }
}

export function noteFor(instrument: Instrument, frequency: number): Note | undefined {
  const far = (note: Note) => Math.abs(Math.log2(note.pitch / frequency))
  return read.get(instrument)?.reduce((best, note) => (far(note) < far(best) ? note : best))
}

/** Starts a note at a pitch. The caller connects it. */
export function pluck(context: BaseAudioContext, note: Note, frequency: number, at: number): AudioBufferSourceNode {
  // Not by context.createBufferSource(), which soft.ts takes for a sound of the game.
  const source = new AudioBufferSourceNode(context, { buffer: note.buffer, playbackRate: frequency / note.pitch })
  source.start(at, note.from, note.seconds)
  return source
}
