import type { Voice } from './audio'
import { PIANO_KEYS, layOut, type Clip, type Friend } from './sound/clips'

// The sounds that Kkfonie made (sound/README.md), cut out of their one file and
// played: a key of the piano, or one of the friends.

const RATE = 44100
const PLACES = layOut()

/** Loads the file from inside the bundle and decodes it. Null where the browser cannot. */
export async function loadSounds(): Promise<AudioBuffer | null> {
  try {
    const { default: file } = await import('./sound/sounds.mp3?inline')
    const text = atob(file.slice(file.indexOf(',') + 1)), bytes = new Uint8Array(text.length)
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
    return await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes.buffer)
  } catch {
    return null
  }
}

export type Sound = { clip: Clip; rate: number; gain: number; delay: number; seconds: number }

/** A key of the piano: the nearest one that was made, a semitone up or down at most. */
export function pianoKey(key: number, gain = 1): Sound {
  let nearest = 0
  PIANO_KEYS.forEach((k, i) => { if (Math.abs(k - key) < Math.abs(PIANO_KEYS[nearest] - key)) nearest = i })
  const clip = PLACES.piano[nearest]
  return { clip, rate: 2 ** ((key - PIANO_KEYS[nearest]) / 12), gain, delay: 0, seconds: clip.seconds }
}

export const friend = (name: Friend, gain = 1): Sound => ({ clip: PLACES.friends[name], rate: 1, gain, delay: 0, seconds: PLACES.friends[name].seconds })

/** The bird sings an octave above the piano. It was made on E and on C. */
export function birdNote(key: number, seconds: number): Sound {
  const [name, made] = Math.abs(key - 4) <= Math.abs(key - 12) ? (['bird low', 4] as const) : (['bird high', 12] as const)
  return { ...friend(name, 0.8), rate: 2 ** ((key - made) / 12), seconds: Math.min(seconds, PLACES.friends[name].seconds) }
}

/** Everything one moment sets off, as one voice. */
export function voiceOfSounds(buffer: AudioBuffer, sounds: readonly Sound[]): Voice {
  return (context, out, at) => {
    for (const { clip, rate, gain, delay, seconds } of sounds) {
      const source = context.createBufferSource(), volume = context.createGain()
      source.buffer = buffer
      source.playbackRate.value = rate
      const start = at + delay, long = Math.min(seconds, clip.seconds) / rate
      volume.gain.setValueAtTime(gain, start)
      volume.gain.setValueAtTime(gain, start + Math.max(0, long - 0.06))
      volume.gain.linearRampToValueAtTime(0, start + long)
      source.connect(volume).connect(out)
      source.start(start, clip.from, clip.seconds)
      source.stop(start + long + 0.02)
      source.onended = () => { source.disconnect(); volume.disconnect() }
    }
  }
}
