// The quiet music under a game. It sings the game's own tune, breathes for a
// while, tells it another way and breathes again, so it never goes round like a
// loop. It is played inside the game's own audio: it can only be heard once the
// child has touched the game, and is silent whenever the game is.
import { noteFor, pluck } from './instruments'
import type { Mood } from './moods'
import type { Instrument } from './notes'
import { pitch } from './scale'

export type Sung = { instrument: Instrument; pitch: number; at: number; seconds: number; level: number }

/** The game waits this long for its first tune, so a child's first touches are heard alone. */
const FIRST = 4
/** How loud the music is beside the game, and how loud while the game makes a sound. */
const LEVEL = 0.13, ASIDE = 0.06

/** The notes of a tune in seconds from its start, and how long it lasts. */
export function read(tune: string, beat: number): { notes: { name: string; at: number; seconds: number }[]; seconds: number } {
  const notes: { name: string; at: number; seconds: number }[] = []
  const beats = tune.split(' ')
  beats.forEach((what, i) => {
    if (what === '-') notes[notes.length - 1].seconds += beat
    else if (what !== '.') notes.push({ name: what, at: i * beat, seconds: beat })
  })
  return { notes, seconds: beats.length * beat }
}

/** What is played the nth time: the tune, open fifths, its answer low on the lyre, and its end alone. */
export function verse({ sings, hand, beat, tune }: Mood, n: number, random: () => number): { sung: Sung[]; seconds: number } {
  const { notes, seconds } = read(tune, beat)
  // A hand is never quite on time, nor twice as strong.
  const play = (instrument: Instrument, name: string, at: number, long: number, level: number): Sung => ({ instrument, pitch: pitch(name), at: Math.max(0, at + (random() - 0.5) * 0.04), seconds: long, level: level * (0.85 + random() * 0.3) })
  const down = (name: string) => name[0] + (Number(name[1]) - 1)
  const ground = [play('pad', 'D3', 0, 6.5, 0.16), play('pad', 'A3', 0.4, 6.5, 0.12)]
  switch (n % 4) {
    case 0:
      return { sung: [...ground, ...notes.map((note) => play(sings, note.name, note.at, note.seconds, sings === 'flute' ? 0.2 : 0.3))], seconds }
    case 1:
      return { sung: ['D3', 'A3', 'E4', 'B4', 'A4'].map((name, i) => play('lyre', name, i * beat * 2, beat * 2, 0.26)), seconds: beat * 12 }
    case 2:
      return { sung: [...ground, ...notes.map((note) => play('lyre', down(note.name), note.at * 1.15, note.seconds, 0.3))], seconds: seconds * 1.15 }
    default: {
      const end = notes.slice(-4), from = end[0].at
      return { sung: end.map((note) => play(hand, note.name, (note.at - from) * 1.3, note.seconds, 0.22)), seconds: (seconds - from) * 1.3 }
    }
  }
}

/** Plays under one game, until its audio is closed. Tells the caller how to have the music step aside for a moment. */
export function accompany(context: AudioContext, out: AudioNode, mood: Mood): () => void {
  const bus = new GainNode(context, { gain: LEVEL })
  bus.connect(out)
  let n = 0, next = FIRST
  const timer = setInterval(() => {
    if (context.state === 'closed') return clearInterval(timer)
    if (context.state !== 'running' || document.hidden || context.currentTime < next) return
    const { sung, seconds } = verse(mood, n++, Math.random)
    const from = context.currentTime + 0.1
    for (const { instrument, pitch: high, at, seconds: long, level } of sung) {
      const note = noteFor(instrument, high)
      if (!note) continue
      const source = pluck(context, note, high, from + at)
      const gain = new GainNode(context, { gain: level })
      source.connect(gain).connect(bus)
      if (instrument === 'flute' || instrument === 'pad') {
        // What is blown is let go; what is plucked rings out by itself.
        gain.gain.setTargetAtTime(0, from + at + long, 0.18)
        source.stop(from + at + long + 1.2)
      }
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
      }
    }
    next = from + seconds + 5 + Math.random() * 5
  }, 500)
  return () => {
    bus.gain.setTargetAtTime(ASIDE, context.currentTime, 0.08)
    bus.gain.setTargetAtTime(LEVEL, context.currentTime + 1.2, 0.9)
  }
}
