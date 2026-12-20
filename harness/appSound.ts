// The app home's own small sounds, made on the spot with Web Audio: a soft
// plop when a finger lands on a picture, a rattle for the die. Nothing is
// loaded. The first sound starts the audio, so it is always inside a touch.

let context: AudioContext | undefined

function audio(): AudioContext | undefined {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return undefined
  context ??= new window.AudioContext()
  if (context.state === 'suspended') void context.resume()
  return context
}

/** A pentatonic step, so any two plops sound well together. */
const STEPS = [0, 2, 4, 7, 9, 12, 14]

function tone(at: number, frequency: number, length: number, volume: number) {
  const ac = audio()
  if (!ac) return
  const start = ac.currentTime + at
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(frequency * 1.5, start)
  osc.frequency.exponentialRampToValueAtTime(frequency, start + 0.05)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(gain).connect(ac.destination)
  osc.start(start)
  osc.stop(start + length + 0.05)
  osc.onended = () => gain.disconnect()
}

/** A plop whose pitch belongs to the picture, so each one has its own. */
export function plop(seed: string): void {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  tone(0, 392 * 2 ** (STEPS[hash % STEPS.length] / 12), 0.22, 0.18)
}

/** Three quick knocks going up: the die rolls. */
export function rattle(): void {
  ;[0, 0.07, 0.14].forEach((at, index) => tone(at, 523 * 2 ** (STEPS[index * 2] / 12), 0.12, 0.12))
}

/** Lets the audio sleep while the home is not seen. */
export function hush(): void {
  if (context?.state === 'running') void context.suspend()
}
