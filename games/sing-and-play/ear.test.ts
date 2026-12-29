import { describe, expect, it } from 'vitest'
import { notesOf, tuningOf, type Frame } from './ear'
import { WINDOW, hzOf, midiOf, readPitch } from './pitch'
import { makeRng } from './rng'

type Tone = { midi: number; long: number; gap?: number }
type Way = { rate?: number; hop?: number; off?: number; vibrato?: number; slide?: number; hiss?: number; joined?: boolean; loud?: number; drift?: number; depth?: number; dip?: number }

/** A voice: ten overtones through two mouth resonances, with whatever a child's voice does to a pitch. */
function sing(tune: readonly Tone[], way: Way = {}): { samples: Float32Array; rate: number } {
  const { rate = 48000, off = 0, vibrato = 0, slide = 0.03, hiss = 0.002, joined = false, loud = 0.12, drift = 0, depth = 0.35, dip = 0.05 } = way
  const total = tune.reduce((sum, t) => sum + t.long + (t.gap ?? 0), 0) + 0.3
  const samples = new Float32Array(Math.ceil(total * rate)), rng = makeRng(5)
  let turn = 0, pitch = tune[0].midi - 2, at = Math.round(0.15 * rate)
  for (const tone of tune) {
    const n = Math.round(tone.long * rate)
    for (let i = 0; i < n; i++) {
      const t = i / rate
      pitch += (tone.midi - pitch) * (1 - Math.exp(-1 / (slide * rate)))
      const hz = hzOf(pitch + off + (drift * at) / rate + vibrato * Math.sin(2 * Math.PI * 5.5 * t))
      turn += hz / rate
      const swell = joined ? depth + (1 - depth) * Math.min(1, t / dip) * Math.min(1, (tone.long - t) / dip) : Math.min(1, t / 0.03) * Math.min(1, (tone.long - t) / 0.04)
      let x = 0
      for (let k = 1; k <= 10; k++) { const f = k * hz; x += (Math.exp(-(((f - 700) / 400) ** 2)) + 0.5 * Math.exp(-(((f - 1300) / 500) ** 2)) + 0.12 / k) * Math.sin(2 * Math.PI * k * turn) }
      samples[at++] += loud * swell * x
    }
    at += Math.round((tone.gap ?? 0) * rate)
  }
  for (let i = 0; i < samples.length; i++) samples[i] += hiss * (rng.next() * 2 - 1)
  return { samples, rate }
}

function hear(samples: Float32Array, rate: number, hop = 1 / 60): Frame[] {
  const frames: Frame[] = []
  for (let end = WINDOW; end <= samples.length; end += Math.round(hop * rate)) frames.push({ at: end / rate, ...readPitch(samples.subarray(end - WINDOW, end), rate) })
  return frames
}
const heard = (tune: readonly Tone[], way: Way = {}) => { const { samples, rate } = sing(tune, way); return notesOf(hear(samples, rate, way.hop)) }
const keys = (tune: readonly Tone[], way?: Way) => heard(tune, way).map((n) => n.midi)
const tune = (midis: readonly number[], long = 0.4, gap = 0.08): Tone[] => midis.map((midi) => ({ midi, long, gap }))

const JACOB = [60, 62, 64, 60, 60, 62, 64, 60, 64, 65, 67]

describe('the pitch of one window', () => {
  it('reads every voice from a low hum to a squeak to within a twentieth of a semitone, at both usual rates', () => {
    for (const rate of [44100, 48000]) for (let midi = 40; midi <= 88; midi += 3) {
      const { samples } = sing([{ midi, long: 0.5 }], { rate, slide: 0.001 }), end = Math.round(0.5 * rate)
      expect(Math.abs(readPitch(samples.subarray(end - WINDOW, end), rate).midi! - midi), `${midi} at ${rate}`).toBeLessThan(0.05)
    }
  })
  it('is not taken in by a vowel that is stronger in its octave than in itself', () => {
    // A child on ah: the mouth rings at twice the note. Heard once with a voice made elsewhere, as an octave too high.
    for (let midi = 55; midi <= 79; midi++) for (const own of [0.12, 0.18, 0.25]) {
      const hz = hzOf(midi), samples = Float32Array.from({ length: WINDOW }, (_, i) => {
        const turn = (2 * Math.PI * hz * i) / 48000
        return 0.1 * (own * Math.sin(turn) + Math.sin(2 * turn + 1) + own * Math.sin(3 * turn + 2) + 0.3 * Math.sin(4 * turn))
      })
      expect(readPitch(samples, 48000).midi, `${midi} at ${own}`).toBeCloseTo(midi, 1)
    }
  })
  it('hears nothing in silence, in a hiss and in a broken buffer', () => {
    const rng = makeRng(1)
    expect(readPitch(new Float32Array(WINDOW), 48000)).toEqual({ midi: null, loud: 0, now: 0 })
    expect(readPitch(Float32Array.from({ length: WINDOW }, () => rng.next() * 0.4 - 0.2), 48000).midi).toBeNull()
    expect(readPitch(new Float32Array(WINDOW).fill(NaN), 48000).midi).toBeNull()
  })
  it('turns hertz into keys and back', () => {
    expect(midiOf(440)).toBe(69)
    expect(hzOf(60)).toBeCloseTo(261.63, 1)
  })
})

describe('a song as notes', () => {
  it('hears a tune sung on la, in its rhythm', () => {
    const notes = heard(tune(JACOB))
    expect(notes.map((n) => n.midi)).toEqual(JACOB)
    for (let i = 1; i < notes.length; i++) expect(Math.abs(notes[i].at - notes[i - 1].at - 0.48)).toBeLessThan(0.08)
  })
  it('hears it from a high child and a low grown-up', () => {
    for (const up of [-17, -12, 5, 12, 17]) expect(keys(tune(JACOB.map((m) => m + up)))).toEqual(JACOB.map((m) => m + up))
  })
  it('hears it when all of it is off by the same bit', () => {
    for (const off of [-0.45, -0.3, 0.2, 0.4]) {
      const out = keys(tune(JACOB), { off })
      expect(out.map((m) => m - out[0]), `off by ${off}`).toEqual(JACOB.map((m) => m - JACOB[0]))
    }
  })
  it('makes one note of a trembling voice and none of a slide', () => {
    expect(keys(tune([64, 67, 60], 0.8), { vibrato: 0.6, slide: 0.05 })).toEqual([64, 67, 60])
  })
  it('hears steps in a voice that does not stop between them', () => {
    expect(keys(tune([60, 64, 67, 72, 67], 0.35, 0), { joined: true, slide: 0.02 })).toEqual([60, 64, 67, 72, 67])
  })
  it('hears one pitch sung three times as three notes', () => {
    expect(keys(tune([65, 65, 65], 0.35, 0), { joined: true })).toEqual([65, 65, 65])
    expect(keys([{ midi: 65, long: 1.4 }], { vibrato: 0.4 })).toEqual([65])
  })
  it('hears a soft voice, a room that hisses, and a page that is busy', () => {
    expect(keys(tune(JACOB), { loud: 0.025, hiss: 0.003 })).toEqual(JACOB)
    expect(keys(tune(JACOB), { hop: 1 / 20 })).toEqual(JACOB)
  })
  it('forgives a voice that sinks while it sings', () => {
    const out = keys(tune(JACOB), { drift: -0.05 })
    expect(out.length).toBe(JACOB.length)
    expect(out.map((m, i) => Math.abs(m - out[0] - JACOB[i] + JACOB[0])).filter((d) => d > 0).length).toBeLessThanOrEqual(1)
  })
  it('hears one note where a hard start settles at once', () => {
    const { samples, rate } = sing(tune([64, 65]))
    const frames = hear(samples, rate), first = frames.find((f) => f.midi !== null)!.at
    const hard = frames.map((f) => ({ ...f, now: f.at < first + 0.06 ? f.now * 5 : f.at < first + 0.13 ? f.now * 0.4 : f.now }))
    expect(notesOf(hard).map((n) => n.midi)).toEqual([64, 65])
  })
  it('hears every la of a joined voice, through deep and shallow, long and short dips', () => {
    for (const depth of [0.2, 0.35, 0.5]) for (const long of [0.03, 0.05, 0.08]) {
      const { samples, rate } = sing(tune([64, 64, 64, 64, 64, 64], 0.4, 0), { joined: true, depth, dip: long })
      expect(notesOf(hear(samples, rate)).length, `down to ${depth} in ${long} s`).toBe(6)
    }
  })
  it('hears a song that is sung fast and without a breath', () => {
    for (const long of [0.22, 0.25, 0.3, 0.4]) for (const slide of [0.02, 0.04]) {
      expect(keys(tune([60, 62, 64, 60, 64, 65, 67], long, 0), { joined: true, slide }), `${long} s a note, slides of ${slide}`).toEqual([60, 62, 64, 60, 64, 65, 67])
    }
  })
  it('is done before the finger is lifted, however long the song', () => {
    const frames: Frame[] = Array.from({ length: 60 * 40 }, (_, i) => ({ at: i / 60, midi: 64 + Math.floor(i / 30) % 5, loud: 0.1, now: i % 15 ? 0.1 : 0.02 }))
    const from = performance.now()
    notesOf(frames)
    expect(performance.now() - from).toBeLessThan(150)
  })
  it('makes nothing of silence, a hiss and a knock', () => {
    const rng = makeRng(2), hiss = Float32Array.from({ length: 48000 }, () => rng.next() * 0.2 - 0.1), knock = new Float32Array(48000)
    for (let i = 0; i < 1500; i++) knock[20000 + i] = 0.8 * Math.exp(-i / 300) * Math.sin(i * 0.02)
    expect(notesOf([])).toEqual([])
    expect(notesOf(hear(new Float32Array(48000), 48000))).toEqual([])
    expect(notesOf(hear(hiss, 48000))).toEqual([])
    expect(notesOf(hear(knock, 48000))).toEqual([])
  })
})

describe('the tuning', () => {
  it('is the middle of a circle', () => {
    expect(tuningOf([60.2, 64.2, 67.2], [1, 1, 1])).toBeCloseTo(0.2)
    expect(Math.abs(tuningOf([60.45, 61.55], [1, 1]))).toBeCloseTo(0.5)
  })
})

it('reads a window well inside a frame', () => {
  const { samples } = sing([{ midi: 45, long: 0.5 }]), window = samples.subarray(12000, 12000 + WINDOW)
  const times = Array.from({ length: 40 }, () => { const from = performance.now(); readPitch(window, 48000); return performance.now() - from }).sort((a, b) => a - b)
  expect(times[20]).toBeLessThan(4)
})
