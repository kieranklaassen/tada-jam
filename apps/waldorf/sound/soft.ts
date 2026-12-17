// The games' sounds were too harsh for the owner. Every game makes them the same
// way, with bare oscillators and bands of noise, so in this app the browser's
// audio is softened under them and no game is touched:
//
// - a short tone is a note of an instrument (instruments.ts), and rings on a
//   little; any other tone loses the edge of its wave;
// - every pitch stands on the five notes of scale.ts;
// - no sound starts as a click;
// - all of it goes through a warm small room before it is heard.
import { noteFor, pluck } from './instruments'
import type { Instrument } from './notes'
import { inTune, lowered, WOBBLE } from './scale'

/** The shortest a sound may take to come in, in seconds. */
const COMES_IN = 0.012
/** No sound gets louder than this, where 1 is all that a speaker can do. */
const LOUDEST = 0.45
/** What a tone of a wave is made of here: the strength of its harmonics. */
const WAVES: Record<string, number[]> = {
  triangle: [1, 0.08, 0.06],
  square: [1, 0.05, 0.18, 0.02, 0.05],
  sawtooth: [1, 0.34, 0.16, 0.08, 0.04, 0.02],
}

type Glide = { factor: number; from: number; to: number; seconds: number; at: number; sets: number }
/** How loud a sound gets and when, as far as it is the usual shape: up once and down once. */
type Swell = { at: number; low: number; top: number; end: number; steps: number }

const glides = new WeakMap<AudioParam, Glide>()
const swells = new WeakMap<AudioParam, Swell>()

function softenParams(proto: AudioParam): void {
  const { setValueAtTime, exponentialRampToValueAtTime, linearRampToValueAtTime, setTargetAtTime } = proto
  proto.setValueAtTime = function (value, at) {
    const glide = glides.get(this), swell = swells.get(this)
    if (glide) {
      glide.factor = lowered(value)
      glide.from = glide.to = value = inTune(value * glide.factor)
      glide.at = at
      glide.sets += 1
    }
    if (swell) Object.assign(swell, { at, low: value, steps: swell.steps ? 9 : 1 })
    return setValueAtTime.call(this, value, at)
  }
  const ramp = (go: typeof exponentialRampToValueAtTime) =>
    function (this: AudioParam, value: number, at: number) {
      const glide = glides.get(this), swell = swells.get(this)
      if (glide) {
        glide.to = value = inTune(value * glide.factor)
        glide.seconds = at - glide.at
      }
      if (swell) {
        swell.steps += 1
        if (swell.steps === 2 && swell.low <= 0.001) swell.top = at = Math.max(at, swell.at + COMES_IN)
        else if (swell.steps === 3) swell.end = at = Math.max(at, swell.top + 0.02)
      }
      return go.call(this, value, at)
    }
  proto.exponentialRampToValueAtTime = ramp(exponentialRampToValueAtTime)
  proto.linearRampToValueAtTime = ramp(linearRampToValueAtTime)
  proto.setTargetAtTime = function (value, at, constant) {
    const glide = glides.get(this)
    return setTargetAtTime.call(this, glide ? inTune(value * glide.factor) : value, at, constant)
  }
}

/** Whether a tone is one short note, which an instrument can play in its place. */
const isNote = (glide: Glide, swell: Swell) =>
  glide.sets < 2 && glide.from >= 100 && swell.steps === 3 && swell.top - swell.at < 0.08 && (glide.to === glide.from || (glide.seconds < 0.25 && Math.abs(Math.log2(glide.to / glide.from)) < 0.5))

/** The way out of a context: less of what is high, a small warm room, and nothing that jumps out. */
function room(context: AudioContext, out: AudioNode): AudioNode {
  const into = context.createGain()
  const shelf = context.createBiquadFilter()
  shelf.type = 'highshelf'
  shelf.frequency.value = 2000
  shelf.gain.value = -7
  const dull = context.createBiquadFilter()
  dull.type = 'lowpass'
  dull.frequency.value = 4200
  dull.Q.value = 0.5
  const walls = context.createConvolver()
  const seconds = 1.5, length = Math.round(seconds * context.sampleRate)
  const echo = context.createBuffer(2, length, context.sampleRate)
  for (const side of [0, 1]) {
    const samples = echo.getChannelData(side)
    let last = 0
    for (let i = 0; i < length; i++) {
      // The longer it rings, the duller it gets, as between wooden walls.
      const t = i / length
      last += (Math.random() * 2 - 1 - last) * (0.3 - 0.24 * t)
      samples[i] = last * (1 - t) ** 2 * Math.exp(-4 * t)
    }
  }
  walls.buffer = echo
  const wet = context.createGain()
  wet.gain.value = 0.3
  const even = context.createDynamicsCompressor()
  even.threshold.value = -16
  even.ratio.value = 5
  even.attack.value = 0.004
  even.release.value = 0.2
  // A thud that gets past that is rounded off, as a hand laid on it would.
  const hand = context.createWaveShaper()
  hand.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) / LOUDEST) * LOUDEST)
  into.connect(shelf).connect(dull).connect(even)
  dull.connect(walls).connect(wet).connect(even)
  even.connect(hand).connect(out)
  return into
}

type Ears = {
  /** The instrument that plays a game's notes. */
  hand: () => Instrument
  /** A context has got its way out, and what is connected there is heard with it. */
  opened: (context: AudioContext, out: AudioNode) => void
  /** The game made a sound. */
  sounded: (context: AudioContext) => void
}

/** Changes the browser's audio for everything that is made with it from now on. */
export function softenSound(Context: typeof AudioContext, Param: typeof AudioParam, { hand, opened, sounded }: Ears): void {
  softenParams(Param.prototype)
  const proto = Context.prototype
  const { createOscillator, createGain, createBufferSource } = proto
  const frequencyValue = Object.getOwnPropertyDescriptor(Param.prototype, 'value')!

  proto.createGain = function () {
    const node = createGain.call(this)
    swells.set(node.gain, { at: 0, low: 0, top: 0, end: 0, steps: 0 })
    return node
  }

  proto.createBufferSource = function () {
    const node = createBufferSource.call(this)
    const { start } = node
    node.start = (...when: [number?, number?, number?]) => {
      sounded(this)
      start.apply(node, when)
    }
    return node
  }

  const waves = new WeakMap<BaseAudioContext, Record<string, PeriodicWave>>()
  const waveOf = (context: BaseAudioContext, type: string) => {
    const made = waves.get(context) ?? {}
    waves.set(context, made)
    return (made[type] ??= context.createPeriodicWave(new Float32Array(WAVES[type].length + 1), new Float32Array([0, ...WAVES[type]])))
  }

  proto.createOscillator = function () {
    const node = createOscillator.call(this)
    const { start, stop, connect } = node
    const glide: Glide = { factor: 1, from: 440, to: 440, seconds: 0, at: 0, sets: 0 }
    glides.set(node.frequency, glide)
    Object.defineProperty(node.frequency, 'value', {
      get: () => frequencyValue.get!.call(node.frequency) as number,
      set: (value: number) => {
        glide.factor = lowered(value)
        glide.from = glide.to = inTune(value * glide.factor)
        frequencyValue.set!.call(node.frequency, glide.from)
      },
    })
    let type = 'sine'
    Object.defineProperty(node, 'type', { get: () => type, set: (asked: string) => void (WAVES[(type = asked)] && node.setPeriodicWave(waveOf(this, asked))) })

    const outs: (AudioNode | AudioParam)[] = []
    node.connect = ((to: AudioNode, ...pins: number[]) => {
      outs.push(to)
      return (connect as (...all: unknown[]) => AudioNode).call(node, to, ...pins)
    }) as typeof node.connect

    // A game says when a tone ends right after it starts it. So what it is, is only known once the game is through.
    let begun = false, startAt = 0, stopAt: number | undefined
    const begin = () => {
      begun = true
      if (this.state === 'closed') return
      if (glide.from > WOBBLE) sounded(this)
      const out = outs[0], swell = outs.length === 1 && 'gain' in out ? swells.get((out as GainNode).gain) : undefined
      const note = swell && stopAt !== undefined && isNote(glide, swell) ? noteFor(hand(), glide.from) : undefined
      if (!note || !swell) {
        start.call(node, startAt)
        if (stopAt !== undefined) stop.call(node, stopAt)
        return
      }
      const { gain } = out as GainNode
      const rings = swell.top + (swell.end - swell.top) * 1.5 + 0.25
      gain.cancelScheduledValues(swell.end - 0.001)
      gain.exponentialRampToValueAtTime(0.0001, rings)
      const level = new GainNode(this, { gain: 1.5 })
      const source = pluck(this, note, glide.from, startAt)
      source.connect(level).connect(out as GainNode)
      source.stop(rings + 0.05)
      source.onended = () => {
        source.disconnect()
        level.disconnect()
        node.dispatchEvent(new Event('ended'))
      }
    }
    node.start = (at = 0) => {
      startAt = Math.max(at, this.currentTime)
      queueMicrotask(begin)
    }
    node.stop = (at = 0) => {
      if (begun) stop.call(node, at)
      else stopAt = at
    }
    return node
  }

  let holder: object = proto
  while (!Object.getOwnPropertyDescriptor(holder, 'destination')) holder = Object.getPrototypeOf(holder)
  const destination = Object.getOwnPropertyDescriptor(holder, 'destination')!.get!
  const outs = new WeakMap<AudioContext, AudioNode>()
  Object.defineProperty(proto, 'destination', {
    configurable: true,
    get(this: AudioContext) {
      let out = outs.get(this)
      if (!out) {
        out = room(this, destination.call(this))
        outs.set(this, out)
        opened(this, out)
      }
      return out
    },
  })
}
