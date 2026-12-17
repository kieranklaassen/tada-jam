import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { games, keyOf } from '../games'
import { beginning } from './instruments'
import { moodOf } from './moods'
import { read, verse } from './music'
import { INSTRUMENTS, LEAD } from './notes'
import { inTune, lowered, pitch } from './scale'
import { softenSound } from './soft'

const semitones = (frequency: number) => Math.round((69 + 12 * Math.log2(frequency / 440)) * 1000) / 1000
const onRow = (frequency: number) => [2, 4, 7, 9, 11].includes(semitones(frequency) % 12)

describe('the five notes', () => {
  it('take in every pitch a game can ask for, and move none by more than a tone', () => {
    for (let frequency = 45; frequency < 1320; frequency *= 1.013) {
      const got = inTune(frequency)
      expect(onRow(got), `${frequency}`).toBe(true)
      expect(Math.abs(12 * Math.log2(got / frequency)), `${frequency}`).toBeLessThanOrEqual(1.51)
    }
  })

  it('leave a wobble alone and bring down what whistles', () => {
    expect(inTune(6)).toBe(6)
    expect(lowered(660)).toBe(1)
    expect(lowered(3000)).toBe(0.25)
  })

  it('are read by their names', () => {
    expect(pitch('A4')).toBe(440)
    expect(pitch('D5')).toBeCloseTo(587.33, 1)
  })
})

describe('the instruments', () => {
  it('each have their file, with notes near enough to each other that none is bent far', () => {
    for (const [name, { notes }] of Object.entries(INSTRUMENTS)) {
      expect(existsSync(join(import.meta.dirname, `${name}.mp3`)), name).toBe(true)
      const all = Object.values(notes)
      all.slice(1).forEach((high, i) => expect(12 * Math.log2(high / all[i]), name).toBeLessThan(8))
    }
  })

  it('find where a note begins, however late the file is', () => {
    const samples = new Float32Array(32000)
    samples.fill(0.5, 16000 + 900)
    expect(beginning(samples, 0.5, 32000)).toBeCloseTo(0.5 + 900 / 32000, 4)
    expect(900 / 32000).toBeLessThan(LEAD)
  })
})

describe('the music', () => {
  it('has a tune of its own for every game, and the first version sings the same', () => {
    const tunes = new Map(games.map((game) => [keyOf(game), moodOf(keyOf(game)).tune]))
    const today = [...tunes].filter(([key]) => !key.startsWith('old-'))
    expect(new Set(today.map(([, tune]) => tune)).size).toBe(today.length)
    expect(tunes.get('old-chalk-town')).toBe(tunes.get('tape-town'))
    expect(tunes.get('old-wet-paint')).toBe(tunes.get('wet-paint'))
  })

  it('stays on the five notes and inside its own length, whatever verse it sings', () => {
    for (const game of games)
      for (let n = 0; n < 4; n++) {
        const mood = moodOf(keyOf(game)), { sung, seconds } = verse(mood, n, () => 0.5)
        expect(sung.length).toBeGreaterThan(3)
        for (const note of sung) {
          expect(onRow(note.pitch), `${keyOf(game)} ${n}`).toBe(true)
          expect(note.at).toBeLessThan(seconds)
        }
      }
  })

  it('holds a note for every dash and is silent for every dot', () => {
    expect(read('A4 - . B4', 0.5)).toEqual({ notes: [{ name: 'A4', at: 0, seconds: 1 }, { name: 'B4', at: 1.5, seconds: 0.5 }], seconds: 2 })
  })
})

// As much of Web Audio as a game's `tone()` and `noise()` touch.
function fakeAudio() {
  const log: string[] = []
  class Param {
    v = 0
    get value() { return this.v }
    set value(v: number) { this.v = v }
    constructor(public name: string) {}
    note(what: string, v: number, at: number) { log.push(`${this.name} ${what} ${Math.round(v * 1e4) / 1e4} ${Math.round(at * 1000) / 1000}`); return this }
    setValueAtTime(v: number, at: number) { return this.note('set', v, at) }
    exponentialRampToValueAtTime(v: number, at: number) { return this.note('to', v, at) }
    linearRampToValueAtTime(v: number, at: number) { return this.note('to', v, at) }
    setTargetAtTime(v: number, at: number) { return this.note('target', v, at) }
    cancelScheduledValues() { return this }
  }
  class Node extends EventTarget { connect(to: unknown) { return to } disconnect() {} }
  class Osc extends Node {
    frequency = new Param('pitch')
    setPeriodicWave() { log.push('soft wave') }
    start(at: number) { log.push(`start ${at}`) }
    stop() {}
  }
  class Context {
    currentTime = 0
    sampleRate = 100
    state = 'running'
    get destination() { return 'the speaker' }
    createOscillator() { return new Osc() }
    createGain() { return Object.assign(new Node(), { gain: new Param('level') }) }
    createBufferSource() { return Object.assign(new Node(), { start: () => {} }) }
    createBiquadFilter() { return Object.assign(new Node(), { frequency: new Param('f'), gain: new Param('g'), Q: new Param('q') }) }
    createConvolver() { return new Node() }
    createWaveShaper() { return new Node() }
    createBuffer() { return { getChannelData: () => new Float32Array(150) } }
    createPeriodicWave() { return {} }
    createDynamicsCompressor() { return Object.assign(new Node(), { threshold: new Param('t'), ratio: new Param('r'), attack: new Param('a'), release: new Param('e') }) }
  }
  return { log, Context, Param }
}

describe('the soft audio under the games', () => {
  afterEach(() => vi.restoreAllMocks())

  const begin = () => {
    const { log, Context, Param } = fakeAudio(), sounded = vi.fn(), opened = vi.fn()
    softenSound(Context as unknown as typeof AudioContext, Param as unknown as typeof AudioParam, { hand: () => 'lyre', opened, sounded })
    const context = new Context() as unknown as AudioContext
    // A game's tone(), as it is in every audio.ts.
    const tone = (frequency: number, type: OscillatorType, attack: number, decay: number, glideTo?: number) => {
      const osc = context.createOscillator(), gain = context.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(frequency, 1)
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, 1 + attack + decay)
      gain.gain.setValueAtTime(0.0001, 1)
      gain.gain.exponentialRampToValueAtTime(0.2, 1 + attack)
      gain.gain.exponentialRampToValueAtTime(0.0001, 1 + attack + decay)
      osc.connect(gain)
      osc.start(1)
      osc.stop(1 + attack + decay + 0.05)
    }
    return { log, context, tone, sounded, opened }
  }

  it('puts a tone on the row, takes the edge off its wave, and never lets it click', async () => {
    const { log, tone, sounded } = begin()
    tone(430, 'sawtooth', 0.002, 0.4, 230)
    await Promise.resolve()
    expect(log).toEqual(['soft wave', 'pitch set 440 1', 'pitch to 220 1.402', 'level set 0.0001 1', 'level to 0.2 1.012', 'level to 0.0001 1.402', 'start 1'])
    expect(sounded).toHaveBeenCalledOnce()
  })

  it('brings a whistle down with its whole glide', async () => {
    const { log, tone } = begin()
    tone(2349, 'sine', 0.02, 0.4, 1760)
    expect(log.slice(0, 2)).toEqual(['pitch set 1174.6591 1', 'pitch to 880 1.42'])
  })

  it('sends every context through one room of its own', () => {
    const { context, opened } = begin()
    const out = context.destination
    expect(out).not.toBe('the speaker')
    expect(context.destination).toBe(out)
    expect(opened).toHaveBeenCalledOnce()
  })
})
