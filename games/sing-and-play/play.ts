import { notesOf, type Frame, type Sung } from './ear'
import { LOWEST, MOST_STEPS, onKeys, type Step } from './keys'
import { HORN, fingerOn } from './layout'
import type { Point } from './stage'

// The game, over attended seconds, with no screen, sound or microphone in it.
// The piano listens, thinks, lights the song, and then waits for the child,
// one key at a time. What the Mount has to show or do comes out as events.

export type Phase =
  /** The keys play and nothing is asked. */
  | 'rest'
  /** The horn was tapped, and the microphone has not answered yet. */
  | 'asking'
  /** The horn is open, and the child sings. */
  | 'listening'
  /** The horn is open, and the bird sings: there is no microphone, or it is the first showing. */
  | 'birdsong'
  | 'thinking'
  /** The song goes by in lights. */
  | 'lights'
  /** One key is lit and waits. */
  | 'turn'
  | 'joy'
  | 'puzzled'

export type Event =
  | { type: 'key'; key: number; by: 'child' | 'light' | 'right' }
  | { type: 'bird'; key: number; long: number }
  | { type: 'ask' }
  /** The microphone is to be let go of, now. */
  | { type: 'hush' }
  | { type: 'open' | 'shut' | 'think' | 'puzzled' | 'hurray' | 'click' }

export type Hand = Point & { press: number; opacity: number }

export type Memory = { tune: Step[]; step: number; done: boolean; lever: number; shown: boolean; songs: number }

export const THINKS = 2.1
export const PUZZLED = 1.5
export const JOY = 2.6
/** In its joy the bird sings the end of the song after the child: this many notes, this far apart. */
const ECHO = 3
const ECHO_APART = 0.26
/** The horn's own pop is not part of the song. */
export const POP = 0.4
/** A small finger taps twice, or lands with a second one beside it: the horn does not shut this soon after it opened. */
export const JUST_OPENED = 0.5
/** A child who forgets to shut the horn: it shuts this long after the last note, or when nothing ever came. */
export const QUIET_AFTER_SONG = 6
export const NOTHING_CAME = 15
export const LONGEST_SONG = 40
/** After this much quiet the horn may be pointed at. */
export const SOUNDS_DONE = 1.5
/** The lights go this many times slower than the song was sung: the lever at the top, and pulled all the way. */
export const PACE = [1, 3] as const
export const LEVER_AT_FIRST = 0.35
/** A lever that was moved less than this was only touched. */
const LEVER_MOVED = 0.06
/** Between two lights the key goes dark, or twice the same key would be one light. */
const DARK = 0.13
const BEFORE_LIGHTS = 0.5

/** Tunes the bird knows: old rounds and rhymes that belong to nobody. Keys and beats. */
const BIRDSONGS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 1], [4, 1], [7, 1]],
  [[0, 1], [2, 1], [4, 1], [0, 1], [0, 1], [2, 1], [4, 1], [0, 1]],
  [[0, 1], [0, 1], [7, 1], [7, 1], [9, 1], [9, 1], [7, 2]],
  [[4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [4, 1], [4, 2]],
]
const BEAT = 0.5

export const freshMemory = (): Memory => ({ tune: [], step: 0, done: false, lever: LEVER_AT_FIRST, shown: false, songs: 1 })

export class Play {
  readonly events: Event[] = []
  phase: Phase = 'rest'
  /** Seconds in this phase. */
  time = 0
  memory: Memory
  /** Something worth saving changed. */
  changed = false
  /** The key that is lit, and for how long it has been. */
  lit: number | null = null
  litFor = 0
  /** Which step of the song is lit or waits. */
  at = 0
  /** Loudness and pitch of the voice now, for the drawing. */
  voice: { loud: number; midi: number | null } = { loud: 0, midi: null }
  /** Whether anything was sung since the horn opened, and how long it has been quiet since. */
  sang = false
  quiet = 0
  /** Papers that flew into the horn, newest last. */
  caught = 0
  /** The first showing is running. */
  showing = false
  hand: Hand | null = null

  private frames: Frame[] = []
  private heardFor = 0
  private song: readonly (readonly [number, number])[] = []
  private sungBy: Sung[] = []
  private nextAt = 0
  private along = 0
  private alongFrom = 0
  private met = false
  private leverFrom: number | null = null
  /** The showing has come to its end. */
  private showed = false
  private back: Phase = 'rest'
  /** Seconds since the horn was tapped open. */
  private openFor = 0
  private echoed = 0
  private handFor = 0

  constructor(memory: Memory = freshMemory()) {
    this.memory = memory
    if (memory.tune.length && !memory.done) this.wait()
    else if (!memory.shown && !memory.tune.length) {
      this.showing = true
      // Marked as it starts, so that it is not shown again to who leaves in the middle.
      this.memory = { ...memory, shown: true }
      this.changed = true
    }
  }

  /** What is to be kept. What the showing plays is not the child's. */
  get kept(): Memory {
    return this.showing ? { ...this.memory, tune: [], step: 0, done: false } : this.memory
  }

  /** The game moves by itself, so nobody is to be pointed anywhere. */
  get busy(): boolean {
    if (this.showing) return true
    if (this.phase === 'listening') return !(this.sang && this.quiet > SOUNDS_DONE)
    return this.phase !== 'rest' && this.phase !== 'turn'
  }

  /** What to point at when the child does nothing: the key that waits, or the horn. */
  get next(): Point | null {
    if (this.showing) return null
    if (this.phase === 'turn' && this.lit !== null) return fingerOn(this.lit)
    if (this.phase === 'rest' || this.phase === 'listening') return { x: HORN.x, y: HORN.y }
    return null
  }

  get pace(): number {
    return PACE[0] + (PACE[1] - PACE[0]) * this.memory.lever
  }

  /** A finger landed. The showing gives way to it, and is not shown again. */
  touch(): void {
    if (!this.showing) return
    this.showing = false
    this.hand = null
    this.clear()
    this.changed = true
  }

  press(key: number): void {
    // While the lights go by, a key counts until the next one comes on, also in the dark between two on one key.
    const due = this.phase === 'turn' ? this.lit : this.phase === 'lights' ? this.memory.tune[this.at]?.key : null
    const right = key === due && !(this.phase === 'lights' && this.at < this.alongFrom)
    this.events.push({ type: 'key', key, by: right ? 'right' : 'child' })
    if (!right) return
    if (this.phase === 'lights') {
      if (!this.met) { this.met = true; this.along += 1 }
      return
    }
    this.remember({ step: this.at + 1, done: this.at + 1 >= this.memory.tune.length })
    if (this.memory.done) this.rejoice()
    else this.wait()
  }

  tapHorn(): void {
    if (this.phase !== 'rest' && this.phase !== 'turn' && this.openFor < JUST_OPENED) return
    switch (this.phase) {
      case 'asking':
        // The microphone is still being asked about. A second tap means no.
        this.events.push({ type: 'hush' }, { type: 'shut' })
        this.goBack()
        return
      case 'listening':
      case 'birdsong':
        this.shut()
        return
      case 'thinking':
        return
      default:
        this.back = this.memory.tune.length && !this.memory.done ? 'turn' : 'rest'
        this.openFor = 0
        this.enter('asking')
        this.lit = null
        this.events.push({ type: 'open' }, { type: 'ask' })
    }
  }

  /** The microphone answered yes. */
  listen(): void {
    if (this.phase !== 'asking') return
    const popped = this.time
    this.open('listening')
    // The horn's pop may still be sounding.
    this.heardFor = Math.min(0, popped - POP)
  }

  /** There is no microphone, or somebody said no: the bird sings instead. */
  birdSings(): void {
    if (this.phase !== 'asking') return
    this.open('birdsong')
    const songs = this.memory.songs
    this.sing(BIRDSONGS[songs % BIRDSONGS.length])
    this.remember({ songs: (songs + 1) % BIRDSONGS.length })
  }

  /** One reading of the voice. `at` is in the sound card's own seconds. */
  hear(frame: Frame): void {
    if (this.phase !== 'listening' || this.heardFor < 0) return
    this.frames.push(frame)
    this.voice = { loud: frame.loud, midi: frame.midi }
    if (frame.midi === null) return
    this.sang = true
    this.quiet = 0
  }

  /** The row with the song on it: the lights go by once more. Returns whether there was anything to show. */
  replay(): boolean {
    if (!this.memory.tune.length || !['rest', 'turn', 'lights', 'joy'].includes(this.phase)) return false
    this.remember({ step: 0, done: false })
    this.light()
    return true
  }

  grabLever(): void {
    this.leverFrom = this.memory.lever
  }

  pullLever(pulled: number): void {
    if (Math.floor(pulled * 8) !== Math.floor(this.memory.lever * 8)) this.events.push({ type: 'click' })
    if (pulled !== this.memory.lever) this.remember({ lever: pulled })
  }

  /** Let go. While a key is waiting, what is left of the song goes by at the new pace. */
  dropLever(): void {
    const from = this.leverFrom
    this.leverFrom = null
    if (from === null || Math.abs(this.memory.lever - from) < LEVER_MOVED) return
    if (this.phase === 'turn') this.light()
  }

  /** The game is put away. The microphone goes off, and what was heard is kept. */
  putAway(): void {
    this.leverFrom = null
    if (this.phase === 'asking') { this.events.push({ type: 'hush' }); this.goBack() }
    else if (this.phase === 'listening') this.shut()
  }

  advance(step: number): void {
    this.time += step
    this.openFor += step
    if (this.lit !== null) this.litFor += step
    if (this.showing) this.show(step)
    switch (this.phase) {
      case 'listening':
        this.heardFor += step
        this.quiet += step
        if ((this.sang && this.quiet > QUIET_AFTER_SONG) || (!this.sang && this.heardFor > NOTHING_CAME) || this.heardFor > LONGEST_SONG) this.shut()
        break
      case 'birdsong':
        this.singOn()
        break
      case 'thinking':
        if (this.time >= THINKS) this.light()
        break
      case 'lights':
        this.lightOn()
        break
      case 'joy':
        if (this.time >= JOY) this.enter('rest')
        else if (this.echoed < ECHO && this.time >= 0.45 + this.echoed * ECHO_APART) {
          const end = this.memory.tune.slice(-ECHO)[this.echoed]
          this.echoed += 1
          if (end) this.events.push({ type: 'bird', key: end.key, long: ECHO_APART * 0.9 })
        }
        break
      case 'puzzled':
        if (this.time >= PUZZLED) this.goBack()
        break
    }
  }

  private remember(change: Partial<Memory>): void {
    this.memory = { ...this.memory, ...change }
    // What the showing plays is not the child's.
    if (!this.showing) this.changed = true
  }

  private enter(phase: Phase): void {
    this.phase = phase
    this.time = 0
    this.voice = { loud: 0, midi: null }
  }

  private clear(): void {
    this.enter('rest')
    this.lit = null
    this.sungBy = []
    this.memory = { ...this.memory, tune: [], step: 0, done: false }
  }

  private goBack(): void {
    if (this.back === 'turn' && this.memory.tune.length && !this.memory.done) this.wait()
    else { this.enter('rest'); this.lit = null }
  }

  private open(phase: 'listening' | 'birdsong'): void {
    this.enter(phase)
    this.frames = []
    this.sungBy = []
    this.heardFor = 0
    this.sang = false
    this.quiet = 0
    this.caught = 0
  }

  private shut(): void {
    this.events.push({ type: 'hush' }, { type: 'shut' })
    const tune = onKeys(this.phase === 'birdsong' ? this.sungBy : notesOf(this.frames))
    this.frames = []
    if (!tune.length) {
      this.events.push({ type: 'puzzled' })
      this.enter('puzzled')
      return
    }
    this.remember({ tune: tune.slice(0, MOST_STEPS), step: 0, done: false })
    this.events.push({ type: 'think' })
    this.enter('thinking')
  }

  private sing(song: readonly (readonly [number, number])[]): void {
    this.song = song
    this.nextAt = POP + 0.2
  }

  private singOn(): void {
    const n = this.sungBy.length
    if (this.time < this.nextAt) return
    if (n < this.song.length) {
      const [key, beats] = this.song[n]
      this.sungBy.push({ midi: LOWEST + key, at: this.nextAt, long: beats * BEAT * 0.8 })
      this.events.push({ type: 'bird', key, long: beats * BEAT * 0.8 })
      this.caught += 1
      this.sang = true
      this.voice = { loud: 0.2, midi: LOWEST + key }
      this.nextAt += beats * BEAT
    } else if (!this.showing && this.time > this.nextAt + 0.5) this.shut()
    else this.voice = { loud: 0, midi: null }
  }

  /** The song goes by in lights, from the key the child has come to. */
  private light(): void {
    this.enter('lights')
    this.lit = null
    this.along = 0
    this.alongFrom = this.memory.step
    this.at = this.memory.step - 1
    this.met = true
    this.nextAt = BEFORE_LIGHTS
  }

  private lightOn(): void {
    const { tune } = this.memory, now = tune[this.at]
    if (this.time >= this.nextAt) {
      const next = tune[this.at + 1]
      if (!next) {
        // Who played along with every light has played the song.
        if (this.along === tune.length - this.alongFrom) { this.remember({ step: tune.length, done: true }); this.rejoice() }
        else this.wait()
        return
      }
      this.at += 1
      this.lit = next.key
      this.litFor = 0
      this.met = false
      this.events.push({ type: 'key', key: next.key, by: 'light' })
      this.nextAt = this.time + (tune[this.at + 1]?.after ?? Math.max(0.6, next.long)) * this.pace
      return
    }
    // Dark before the next light. The key stays the one to play along with until then.
    if (now && this.lit !== null && this.time >= this.nextAt - DARK && this.at + 1 < tune.length && tune[this.at + 1].key === now.key) this.lit = null
  }

  private wait(): void {
    this.enter('turn')
    this.at = this.memory.step
    this.lit = this.memory.tune[this.at].key
    this.litFor = 0
  }

  private rejoice(): void {
    this.lit = null
    this.echoed = 0
    this.events.push({ type: 'hurray' })
    this.enter('joy')
  }

  // The first showing: a hand plays one whole round, with the game's own rules, and the bird is the one who sings.
  private show(step: number): void {
    this.handFor += step
    const tap = (where: Point, wait: number, act: () => void) => {
      const t = this.handFor
      this.hand = { ...where, press: Math.max(0, 1 - Math.abs(t - wait) / 0.16), opacity: Math.min(1, t / 0.25) }
      if (t >= wait) { act(); this.handFor = -0.12 }
    }
    const horn = { x: HORN.x, y: HORN.y }
    if (this.showed && this.phase === 'rest') { this.touch(); return }
    if (this.phase === 'rest') tap(horn, 1.3, () => { this.open('birdsong'); this.events.push({ type: 'open' }); this.sing(BIRDSONGS[0]) })
    else if (this.phase === 'birdsong' && this.sungBy.length === this.song.length) tap(horn, 1.1, () => this.shut())
    else if (this.phase === 'turn' && this.lit !== null) tap(fingerOn(this.lit), 0.85, () => this.press(this.lit!))
    else {
      if (this.phase === 'joy') this.showed = true
      this.hand = null
      this.handFor = 0
    }
  }
}
