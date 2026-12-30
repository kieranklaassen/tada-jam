// template: cartridge/audio.ts v3

// Every sound was made in Kkfonie and is played from memory (sounds.ts). The context is created inside
// the child's first touch, suspended while the game is unattended or hidden,
// and rebuilt if WebKit leaves it interrupted.
//
// A browser may refuse to start audio on touch-down and allow it on the lift.
// So the unlock is tried on both, and the newest sound of a touch that could
// not sound yet is kept and played once when the unlock lands. A first tap is
// then heard, a moment late, and never dropped.
//
// One touch, one voice. Only the newest sound waits for the unlock, so that a
// rub is not heard as a burst when it lands. A game whose touch sets off more
// than one sound joins them into one voice (`voiceOfSounds`), or the first touch of
// a visit loses all but the last.

type ExtendedState = AudioContextState | 'interrupted'

/** One sound: build its nodes on `context`, connect them to `out`, and start them at `at`. */
export type Voice = (context: AudioContext, out: AudioNode, at: number) => void

export class GameAudio {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  /** What plays now. A hush lets it die away, and what comes after goes through a new one. */
  private playing: GainNode | null = null
  private active = true
  private failed = false
  /** Fingers on the glass: the touch is over only when the last one lifts. */
  private touching = 0
  /** Unlocks the browser has not answered yet. */
  private asking = 0
  private held: Voice | null = null

  /** What sound runs on, once a touch has made it: the microphone comes in through the same one. */
  get running(): AudioContext | null {
    return this.context
  }

  /** Starts sound without a touch in the game, which a browser allows when the touch that opened the game was one. */
  wake(): void {
    if (this.context?.state !== 'running' && this.asking === 0) this.unlock()
  }

  /** Everything that sounds, or was to sound, falls silent: the piano is about to listen. */
  hush(): void {
    const { context, playing } = this
    if (!context || !playing) return
    playing.gain.setValueAtTime(1, context.currentTime)
    playing.gain.linearRampToValueAtTime(0, context.currentTime + 0.03)
    setTimeout(() => playing.disconnect(), 60)
    this.playing = context.createGain()
    this.playing.connect(this.master!)
  }

  /** Call first in every touch-down handler. */
  touchDown(): void {
    // A second finger or a palm landing inside a touch must not drop the sound the first finger is waiting to hear.
    if (this.touching === 0) this.held = null
    this.touching += 1
    this.unlock()
  }

  /** Call last in every lift handler, after the game has played the lift's own sound, and when a touch is cancelled. */
  touchUp(): void {
    // Nor must their lift end the touch: the first finger is still down, and its later sounds still wait for the unlock.
    if (this.touching > 0) this.touching -= 1
    this.unlock()
  }

  play(voice: Voice): void {
    if (!this.active) return
    const context = this.context
    if (context && context.state === 'running') {
      voice(context, this.playing!, context.currentTime)
      return
    }
    // Not running yet. Inside a touch, or while its unlock is still being answered, the newest sound waits for it.
    if (this.touching > 0 || this.asking > 0) this.held = voice
  }

  /** Attended and visible, or not. A resting game is silent. */
  setActive(active: boolean): void {
    this.active = active
    if (!active) {
      // A resting game ends its touch: the lift will never arrive.
      this.held = null
      this.touching = 0
    }
    if (!this.context) return
    if (active) void this.context.resume().catch(() => {})
    else void this.context.suspend().catch(() => {})
  }

  dispose(): void {
    this.held = null
    this.teardown()
  }

  private unlock(): void {
    const state = this.context?.state as ExtendedState | undefined
    if (this.context && (state === 'closed' || state === 'interrupted')) this.teardown()
    // This runs inside the touch handler: a sound that cannot start must never stop the touch.
    if (!this.context && !this.failed) {
      try {
        this.build()
      } catch {
        this.failed = true
        this.teardown()
      }
    }
    const context = this.context
    if (!context || !this.active) return
    if (context.state === 'running') {
      this.release(context)
      return
    }
    this.asking += 1
    const answered = (): void => {
      this.asking -= 1
      // Refused: the sound stays held for the lift's try, and the next touch-down forgets it, so it is never heard late.
      if (this.context === context && context.state === 'running') this.release(context)
    }
    context.resume().then(answered, answered)
  }

  /** The unlock landed: the sound that was waiting plays once. */
  private release(context: AudioContext): void {
    const voice = this.held
    this.held = null
    if (voice && this.active) voice(context, this.playing!, context.currentTime)
  }

  private build(): void {
    const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return
    const context = new AudioCtor()
    this.context = context
    const master = context.createGain()
    master.gain.value = 0.9
    const compressor = context.createDynamicsCompressor()
    compressor.threshold.value = -18
    master.connect(compressor).connect(context.destination)
    this.master = master
    this.playing = context.createGain()
    this.playing.connect(master)
  }

  private teardown(): void {
    void this.context?.close().catch(() => {})
    this.context = null
    this.master = null
    this.playing = null
  }
}
