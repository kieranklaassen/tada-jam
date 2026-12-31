import { beforeAll, describe, expect, it } from 'vitest'
import { surface, type Ctx } from './airbrush'
import type { Note } from './audio'
import { makeMonsters, drawMonster } from './monsters'
import { HOLE, LAMP, Play, freshRoom, freshWorld, type Event } from './play'
import { makeRng } from './rng'
import { CLOSETS, HOUSES, LEVELS } from './rules'
import { STAMP_LIMIT, View } from './view'
import { heard, tuneOf, voiceOfEvent } from './voices'

// A pen that takes every call and refuses a number that is not one.
let depth = 0
let rings: number[][] | null = null
let calls: string[] | null = null
function pen(): Ctx {
  const known: Record<string, unknown> = {
    save: () => { depth++ },
    restore: () => { if (--depth < 0) throw new Error('restored more than saved') },
    createLinearGradient: () => ({ addColorStop: color }), createRadialGradient: () => ({ addColorStop: color }), createPattern: () => ({}),
    ellipse: (...a: number[]) => { rings?.push(a); if (a[2] < 0 || a[3] < 0) throw new Error('an oval turned inside out') },
    arc: (...a: number[]) => { if (a[2] < 0) throw new Error('a circle turned inside out') },
  }
  const keep: Record<string, unknown> = { globalAlpha: 1 }
  return new Proxy(known, {
    get: (o, k: string) => (k in o ? o[k] : k in keep ? keep[k] : (...a: unknown[]) => {
      if (a.some((n) => typeof n === 'number' && !Number.isFinite(n))) throw new Error(`${k} was given a number that is not one`)
      calls?.push(k + a.filter((n) => typeof n === 'number').map((n) => Math.round((n as number) * 10)).join())
    }),
    set: (_, k: string, v) => { if (typeof v === 'string' && v.startsWith('#')) color(0, v); if (k in keep) keep[k] = v; return true },
  }) as unknown as Ctx
}
const color = (_: number, c: string) => { if (!/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)) throw new Error(`${c} is no colour`) }
beforeAll(() => { surface.make = () => ({ canvas: {} as HTMLCanvasElement, ctx: pen() }) })

const guidance = { glow: 1, demo: 0.5, demoIndex: 0 }
/** Plays and draws, and returns the most stamps of a frame. */
function frames(p: Play, v: View, seconds: number): number {
  let most = 0
  for (let i = 0; i < seconds * 30; i++) {
    p.advance(1 / 30)
    v.advance(1 / 30)
    for (const e of p.events.splice(0)) v.notice(e, p)
    v.draw(pen(), p, guidance)
    expect(depth).toBe(0)
    most = Math.max(most, v.stamps.stamped)
  }
  return most
}
const view = () => { const v = new View(); v.sized(1, 0, 0, 1180, 820); return v }
function at(house: number, level: number, seed: number): Play {
  const rng = makeRng(seed), w = freshWorld(house, rng)
  freshRoom(w, level, rng)
  w.shown = w.jumped = true
  return new Play(w, rng, true)
}
const middle = (p: Play, i: number) => { const l = p.layout.places[i]; return { x: l.x, y: l.y - l.h / 2 } }

describe('the drawing', () => {
  it('draws every level of every house, a wrong closet with its whole run, and the right one, within the budget', () => {
    for (let house = 0; house < HOUSES.length; house++) for (let level = 0; level < LEVELS; level++) {
      const p = at(house, level, house * 10 + level), v = view(), sorts = new Set<number>()
      let most = frames(p, v, 0.1)
      p.press({ x: p.goat.x, y: p.goat.y - 20 })
      const { level: here } = p.world
      p.press(middle(p, p.world.room.way ? 0 : 1))
      // Nobody jumps, so three things are hit and the house is lost: out in the night, and back in.
      for (let i = 0; i < 40 && p.world.place === 'room'; i++) { most = Math.max(most, frames(p, v, 0.5)); p.chase?.things.forEach((t) => sorts.add(t.kind)) }
      expect(p.world.beaten).toBe(true)
      if (house + here > 0) expect(sorts.has(HOLE)).toBe(true)
      if (house + here > 1) expect(sorts.has(LAMP)).toBe(true)
      most = Math.max(most, frames(p, v, 3))
      p.world.place = 'room'; p.world.beaten = false; p.world.bare = 6
      freshRoom(p.world, level, makeRng(level))
      const q = new Play(p.world, makeRng(house), true)
      q.press(middle(q, q.world.room.way ? 0 : 1))
      for (let i = 0; i < 60 && (i < 2 || q.busy); i++) { if (q.chase) q.chase.things = q.chase.things.filter((t) => t.kind === LAMP); most = Math.max(most, frames(q, v, 0.5)) }
      expect(q.chase).toBeNull()
      q.press(middle(q, q.world.room.way))
      most = Math.max(most, frames(q, v, 5))
      expect(most).toBeLessThanOrEqual(STAMP_LIMIT)
      expect(level === LEVELS - 1 ? q.world.place : q.world.level).toBe(level === LEVELS - 1 ? 'garden' : level + 1)
    }
  }, 20000)
  it('draws the first showing, the wait for the first jump and the shut door, and paints nothing late', () => {
    const p = new Play(freshWorld(0, makeRng(3)), makeRng(4)), v = view()
    frames(p, v, 6)
    const painted = v.stamps.painted
    p.press(middle(p, p.world.room.way ? 0 : 1))
    frames(p, v, 5)
    expect(p.chase?.waiting).toBe(true)
    for (let i = 0; i < 300 && p.chase?.phase === 'run'; i++) {
      const c = p.chase, next = c.things.find((t) => t.hit < 0 && t.x > c.at - 40)
      if (c.waiting || (next && next.x - c.at < 150 && c.up === 0)) p.press({ x: 0, y: 0 })
      frames(p, v, 1 / 30)
    }
    expect(p.chase?.phase).toBe('slam')
    frames(p, v, 3)
    expect(p.chase).toBeNull()
    expect(v.stamps.painted).toBe(painted)
  })
})

describe('the dark ring and a resize', () => {
  it('opens and closes without a jump, also around a goat that is off the stage', () => {
    const p = at(0, 4, 2), v = view()
    frames(p, v, 0.1)
    p.press(middle(p, p.world.room.way ? 0 : 1))
    let before = 0, dark = 0
    for (let i = 0; i < 300; i++) {
      p.advance(1 / 60); p.events.splice(0)
      rings = []
      v.draw(pen(), p, null)
      const ring = rings[rings.length - 1] ?? null
      if (p.dark > 0 && before === 0) { dark++; expect(ring![2]).toBeGreaterThan(0.97 * Math.hypot(Math.max(ring![0], 1180 - ring![0]), Math.max(ring![1], 820 - ring![1]))) }
      before = p.dark
      rings = null
    }
    expect(dark).toBeGreaterThan(0)
  })
  it('a resize in the middle of anything keeps it going', () => {
    const p = at(0, 4, 2), v = view()
    p.press(middle(p, p.world.room.way ? 0 : 1))
    for (let i = 0; i < 60; i++) { frames(p, v, 0.3); v.sized(1 + (i % 3) * 0.2, i % 2 ? -100 : 0, 0, i % 2 ? 1380 : 1180, 820) }
    expect(p.chase).toBeNull()
  })
})

describe('motion', () => {
  it('no two monsters walk, reach or are poked alike', () => {
    const stamps = view().stamps
    makeMonsters(stamps, 1, [0, 1, 2].map((kind) => ({ kind, coat: 0 })))
    const seen = (kind: number, more: object) => { calls = []; drawMonster(pen(), stamps, kind, 0, { gait: 0, walking: false, look: [0, 0], open: 1, pupil: 1, poked: 0, heard: 0, reach: 0, time: 1, ...more }); const out = calls.filter((c) => /^(translate|rotate|scale)/.test(c)).join(); calls = null; return out }
    for (const more of [{ walking: true, gait: 0.3 }, { poked: 1 }, {}]) expect(new Set([0, 1, 2].map((k) => seen(k, more))).size).toBe(3)
  })
})

describe('the voices', () => {
  const good = (notes: Note[]) => { expect(notes.length).toBeGreaterThan(0); for (const x of notes) { expect(x.frequency).toBeGreaterThan(30); expect(x.frequency).toBeLessThan(9000); expect(x.peak).toBeGreaterThan(0); expect(x.peak).toBeLessThanOrEqual(0.32); expect((x.delay ?? 0) + x.attack + x.decay).toBeLessThan(3) } }
  it('are in range, and each monster has its own', () => {
    const plain = ['perk', 'step', 'jump', 'scrape', 'bleat', 'flee', 'hush', 'bounce', 'caught', 'slam', 'through', 'tilt', 'waddle', 'outside', 'beaten', 'fall', 'bonk', 'cheer'] as const
    const events: Event[] = [
      ...plain.map((type) => ({ type }) as Event), { type: 'land', hard: true }, { type: 'land', hard: false }, { type: 'knock', house: 1 },
      ...[true, false].map((odd): Event => ({ type: 'squirm', closet: 3, odd })), ...[true, false].map((way): Event => ({ type: 'burst', closet: 0, way })), ...[0, 1, 2, 3, 4].map((thing): Event => ({ type: 'trip', thing })), ...[0, 1, 2].map((piece): Event => ({ type: 'take', piece })), ...[0, 1, 2].map((piece): Event => ({ type: 'dress', piece })),
      ...(['crack', 'pop', 'stir', 'squeeze'] as const).flatMap((type) => [0, 31].map((closet): Event => ({ type, closet }))),
    ]
    for (const e of events) for (let turn = 0; turn < 3; turn++) for (let kind = 0; kind < 3; kind++) good(voiceOfEvent(e, turn, kind, CLOSETS[4]))
    for (let beat = 0; beat < 32; beat++) good(tuneOf(beat))
    for (let kind = 0; kind < 3; kind++) good(heard(kind, 0.3))
    for (const type of ['bounce', 'slam', 'take'] as const) expect(new Set([0, 1, 2].map((k) => JSON.stringify(voiceOfEvent({ type, piece: 0 } as Event, 0, k, 8)))).size).toBe(3)
  })
})
