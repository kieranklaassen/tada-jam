import { beforeAll, describe, expect, it } from 'vitest'
import { onKeys } from './keys'
import { surface, type Pen } from './paper'
import { Play, freshMemory } from './play'
import { MOST_SCRAPS, View } from './view'

// A pen that takes every call and refuses a number that is not one, a colour nobody made, and a circle turned inside out.
let depth = 0
let calls = 0
function pen(): Pen {
  const known: Record<string, unknown> = {
    save: () => { depth++ },
    restore: () => { if (--depth < 0) throw new Error('restored more than saved') },
    arc: (...a: number[]) => { sound(a); if (a[2] < 0) throw new Error('a circle turned inside out') },
  }
  return new Proxy(known, {
    get: (o, k: string) => (k in o ? o[k] : (...a: unknown[]) => { calls++; sound(a) }),
    set: (_, k: string, v) => {
      if ((k === 'fillStyle' || k === 'strokeStyle') && !/^#[0-9a-f]{6}$/i.test(String(v))) throw new Error(`${k} is ${v}`)
      if (typeof v === 'number') sound([v])
      return true
    },
  }) as unknown as Pen
}
const sound = (a: unknown[]) => { if (a.some((n) => typeof n === 'number' && !Number.isFinite(n))) throw new Error('a number that is not one') }
beforeAll(() => { surface.make = () => ({ canvas: {} as HTMLCanvasElement, pen: pen() }) })

/** Plays and draws, and returns the most pieces of a frame. */
function frames(play: Play, view: View, seconds: number, step = 1 / 30): number {
  let most = 0
  for (let t = 0; t < seconds; t += step) {
    play.advance(step)
    view.advance(step, play, new Set([2, 5]))
    for (const e of play.events.splice(0)) view.notice(e, play)
    view.draw(pen(), play, { glow: 1, demo: 0.4, demoIndex: 0 })
    expect(depth).toBe(0)
    most = Math.max(most, view.drawn)
  }
  return most
}
const ready = () => { const view = new View(); view.sized(1, -20, -10, 1220, 840); return view }

describe('the drawing', () => {
  it('draws the whole first showing, on a slow page too', () => {
    for (const step of [1 / 60, 1 / 10]) {
      const play = new Play(freshMemory()), view = ready()
      expect(frames(play, view, 20, step)).toBeLessThan(MOST_SCRAPS + 130)
      expect(play.showing).toBe(false)
    }
  })
  it('draws a singing child, a puzzled piano, the longest song and a pulled lever', () => {
    const tune = onKeys(Array.from({ length: 32 }, (_, i) => ({ midi: 60 + ((i * 7) % 20), at: i * 0.4, long: 0.3 })))
    const play = new Play({ ...freshMemory(), shown: true, tune }), view = ready()
    frames(play, view, 1)
    play.pullLever(1)
    play.replay()
    frames(play, view, 4)
    play.tapHorn()
    frames(play, view, 0.5)
    play.listen()
    frames(play, view, 0.6)
    for (let i = 0; i < 60; i++) { play.hear({ at: i / 30, midi: 20 + i, loud: i / 30, now: i / 30 }); frames(play, view, 1 / 31) }
    frames(play, view, 1)
    play.tapHorn()
    frames(play, view, 4)
    view.tickle('bird'); view.tickle('face')
    frames(play, view, 1)
  })
  it('draws nothing before it knows its size, and only the ground before the save is read', () => {
    const view = new View()
    calls = 0
    view.draw(pen(), null, null)
    expect(calls).toBe(0)
    ready().draw(pen(), null, null)
    expect(calls).toBeGreaterThan(0)
  })
})
