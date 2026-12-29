import { describe, expect, it } from 'vitest'
import type { Note } from './audio'
import { GATE_KINDS, SPOTS } from './gates'
import { COUNTS, PARTS } from './looks'
import { HIGHEST_STEP } from './tune'
import * as voices from './voices'

const all: Record<string, readonly Note[]> = {
  tick: voices.tick, off: voices.off, bell: voices.bell, arrived: voices.arrived, wreath: voices.wreath, shake: voices.shake, judge: voices.judgePoked, together: voices.together, sling: voices.sling, missed: voices.missed, back: voices.runBack(3), left: voices.swerve(-2), right: voices.swerve(2),
}
for (let step = 0; step <= HIGHEST_STEP; step++) { all[`bar ${step}`] = voices.bar(step, false); all[`rival bar ${step}`] = voices.bar(step, true) }
for (let left = 0; left < 4; left++) all[`turning ${left}`] = voices.turning(left)
for (const who of ['child', 'pig', 'parrot', 'cat'] as const) all[who] = voices.poked(who)
for (const kind of GATE_KINDS) if (kind !== 'sling') all[kind] = voices.gate(kind, false)
for (const part of PARTS) for (let i = 0; i < COUNTS[part]; i++) all[`${part} ${i}`] = voices.dressed(part, i)
for (const spot of SPOTS) for (const mark of [-1, 0, 1] as const) all[`${spot} ${mark}`] = voices.found(spot, mark)

describe('the voices', () => {
  it.each(Object.keys(all))('%s is short, clear on a small speaker and never loud', (name) => {
    const voice = all[name]
    expect(voice.length).toBeGreaterThan(0)
    for (const note of voice) {
      for (const f of [note.frequency, note.glideTo ?? note.frequency]) { expect(f).toBeGreaterThanOrEqual(60); expect(f).toBeLessThan(6000) }
      expect(note.peak).toBeGreaterThan(0); expect(note.peak).toBeLessThanOrEqual(0.3)
      expect(note.decay).toBeLessThanOrEqual(1.4)
    }
    // Whatever sounds at one moment, together.
    const starts = new Set(voice.map((note) => note.delay ?? 0))
    for (const at of starts) expect(voice.filter((note) => (note.delay ?? 0) <= at && (note.delay ?? 0) + note.attack + note.decay * 0.5 > at).reduce((sum, note) => sum + note.peak, 0)).toBeLessThan(0.75)
  })
  it('no two gates sound alike, and what is good and what is a mess differ at every spot', () => {
    const gates = GATE_KINDS.filter((kind) => kind !== 'sling').map((kind) => JSON.stringify(voices.gate(kind as never, false)))
    expect(new Set(gates).size).toBe(gates.length)
    for (const spot of SPOTS) expect(new Set([-1, 0, 1].map((mark) => JSON.stringify(voices.found(spot, mark as -1 | 0 | 1)))).size).toBe(3)
  })
})
