import { WINDOW, readPitch, type Reading } from './pitch'

// The microphone, and the only place that touches it. It is asked for when the
// horn is tapped and never before, and let go of as soon as the horn shuts or
// the game is put away. What comes in is read one window at a time and
// forgotten: nothing is recorded, kept or sent.

export type AskFor = (constraints: MediaStreamConstraints) => Promise<MediaStream>

/** What the browser has to ask with, or null where it has nothing: an http page, or a device with no microphone. */
export const browserAsk = (): AskFor | null => {
  const devices = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices
  return devices?.getUserMedia ? (constraints) => devices.getUserMedia(constraints) : null
}

// A browser cleans up speech for a call: it takes a held note for noise and turns it down. A song has to come in as it is.
const AS_IT_IS: MediaStreamConstraints = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false }

/** Readings are not taken closer together than this, on a screen of 120 frames a second. */
const SOONEST = 0.012

export class Mic {
  private readonly ask: AskFor | null
  private stream: MediaStream | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private ear: AnalyserNode | null = null
  private mute: GainNode | null = null
  /** Goes up with every opening and shutting, so an answer that comes too late is known. */
  private turn = 0
  private readonly samples = new Float32Array(WINDOW)
  private lastAt = -1
  /** What a second on the sound card's clock is in the song. */
  private from = 0

  constructor(ask: AskFor | null = browserAsk()) {
    this.ask = ask
  }

  get open(): boolean {
    return this.ear !== null
  }

  /** Listening, but the device took the microphone away. */
  get lost(): boolean {
    return this.stream !== null && this.stream.getTracks().every((track) => track.readyState === 'ended')
  }

  /** Asks for the microphone. True once it listens, false when there is none or somebody said no, and null when it was shut again before the answer came. */
  async listen(sound: () => AudioContext | null): Promise<boolean | null> {
    this.shut()
    const turn = this.turn
    if (!this.ask || !sound()) return false
    let stream: MediaStream
    try {
      stream = await this.ask(AS_IT_IS)
    } catch {
      return turn === this.turn ? false : null
    }
    if (turn !== this.turn) {
      letGo(stream)
      return null
    }
    // The answer can take long, and sound may have been built anew since.
    const context = sound()
    this.stream = stream
    this.from = 0
    if (context && this.wire(context)) return true
    this.shut()
    return false
  }

  /** Sound was built anew while the horn was open, as WebKit has it after an interruption: the ear moves along. */
  follow(context: AudioContext | null): void {
    if (!this.ear || !context || this.ear.context === context || context.state !== 'running') return
    // The new sound card's clock starts again. The song goes on.
    this.from = Math.max(0, this.lastAt) - context.currentTime
    this.unwire()
    this.wire(context)
  }

  private wire(context: AudioContext): boolean {
    const stream = this.stream!
    try {
      const source = context.createMediaStreamSource(stream), ear = context.createAnalyser(), mute = context.createGain()
      ear.fftSize = WINDOW
      mute.gain.value = 0
      // Some browsers only fill an analyser that leads somewhere. This leads to the speaker, without a sound.
      source.connect(ear).connect(mute).connect(context.destination)
      this.source = source; this.ear = ear; this.mute = mute
      return true
    } catch {
      this.shut()
      return false
    }
  }

  /** What is sung now, or null where nothing new has come in. */
  read(): (Reading & { at: number }) | null {
    const ear = this.ear
    if (!ear) return null
    const at = this.from + ear.context.currentTime
    if (at - this.lastAt < SOONEST) return null
    this.lastAt = at
    ear.getFloatTimeDomainData(this.samples)
    return { at, ...readPitch(this.samples, ear.context.sampleRate) }
  }

  shut(): void {
    this.turn += 1
    if (this.stream) letGo(this.stream)
    this.unwire()
    this.stream = null
    this.lastAt = -1
    this.samples.fill(0)
  }

  private unwire(): void {
    this.source?.disconnect()
    this.ear?.disconnect()
    this.mute?.disconnect()
    this.source = this.ear = this.mute = null
  }
}

function letGo(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop()
}
