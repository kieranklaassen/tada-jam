import { describe, expect, it } from 'vitest'
import { makeRoom, same } from './closets'
import { GARDEN, LAYOUTS } from './layout'
import { AJAR, OPEN, Play, SHUT, TIMES, freshRoom, freshWorld, housesOutside, lost, type Event } from './play'
import { makeRng } from './rng'
import { CLOSETS, HOUSES, STIR } from './rules'
import { deserialize, serialize } from './save'

const FRAME = 1 / 60
/** Plays on, jumping whatever comes if asked to, until `until` is true. */
function on(p: Play, seconds: number, how: { jumps?: boolean; until?: () => boolean } = {}): Event[] {
  const seen: Event[] = []
  for (let t = 0; t < seconds; t += FRAME) {
    if (how.jumps && p.chase?.phase === 'run') {
      const next = p.chase.things.find((x) => x.hit < 0 && x.x > p.chase!.at - 30)
      if (next && next.x - p.chase.at < 150) p.press({ x: 5, y: 5 })
    }
    p.advance(FRAME)
    seen.push(...p.events.splice(0))
    if (how.until?.()) break
  }
  return seen
}
function at(level: number, house = 0, seed = 3): Play {
  const rng = makeRng(seed), w = freshWorld(house, rng)
  w.shown = true; w.jumped = true
  if (level) freshRoom(w, level, rng)
  return new Play(w, rng, true)
}
const tap = (p: Play, closet: number) => { const c = p.layout.places[closet]; p.press({ x: c.x, y: c.y - c.h / 2 }) }
const wrongOf = (p: Play) => p.world.status.findIndex((s, i) => s !== OPEN && i !== p.world.room.way)
const flee = (p: Play) => { tap(p, wrongOf(p)); on(p, 6, { until: () => p.chase !== null }) }

describe('the closets', () => {
  it('every one can be reached and butted from anywhere, and the goat stays on the stage', () => {
    for (let level = 0; level < CLOSETS.length; level++) for (let i = 0; i < CLOSETS[level]; i++) {
      const p = at(level)
      tap(p, i)
      let seen: Event[] = []
      for (let t = 0; t < 4 && !seen.some((e) => e.type === 'burst'); t += FRAME) { seen = seen.concat(on(p, FRAME)); expect(p.goat.x).toBeGreaterThan(0); expect(p.goat.x).toBeLessThan(1180) }
      expect(seen.find((e) => e.type === 'burst'), `${level} ${i}`).toEqual({ type: 'burst', closet: i, way: i === p.world.room.way })
    }
  })
  it('the right one leads to a room with twice as many, and after the last to the garden with two houses', () => {
    const p = at(0)
    for (let level = 0; level < CLOSETS.length; level++) {
      expect(p.world.room.looks).toHaveLength(CLOSETS[level])
      tap(p, p.world.room.way)
      on(p, 9, { until: () => (p.world.place === 'garden' || p.world.level > level) && !p.busy })
    }
    expect(p.world.place).toBe('garden')
    expect(housesOutside(p.world)).toEqual([0, 1])
    p.press({ x: GARDEN.doors[1].x, y: GARDEN.y - 100 })
    on(p, 6, { until: () => p.world.place === 'room' && !p.busy })
    expect([p.world.house, p.world.level, p.world.room.looks.length]).toEqual([1, 0, 2])
  })
  it('a tap on another on the way changes where it goes', () => {
    const p = at(3)
    tap(p, 0); on(p, 0.2); tap(p, 15)
    const burst = on(p, 4, { until: () => p.goat.doing === 'gasp' || p.goat.doing === 'enter' }).filter((e) => e.type === 'burst')
    expect(burst).toEqual([expect.objectContaining({ closet: 15 })])
  })
  it('tapped again and again it is broken all the same, and a redirected goat never leaps in one frame', () => {
    const p = at(4)
    let burst = false, before = p.goat.y
    for (let t = 0; t < 6 && !burst; t += FRAME) {
      if (Math.round(t / FRAME) % 14 === 0) tap(p, 0)
      burst = on(p, FRAME).some((e) => e.type === 'burst')
      expect(Math.abs(p.goat.y - before)).toBeLessThan(60)
      before = p.goat.y
    }
    expect(burst).toBe(true)
    const q = at(1)
    tap(q, 0)
    for (let i = 0; i < 90; i++) { before = q.goat.y; if (i % 9 === 8) tap(q, i % 2 ? 3 : 0); on(q, FRAME); expect(Math.abs(q.goat.y - before)).toBeLessThan(60) }
  })
  it('none is behind the goat where it starts, and a tap on the floor stops it beside them where it can', () => {
    for (let level = 0; level < CLOSETS.length; level++) {
      const p = at(level), half = 40 * p.layout.goat
      for (const c of p.layout.places) if (c.ledge === p.layout.ledges.length - 1) expect(c.x - c.w / 2).toBeGreaterThan(p.goat.x + half)
      for (let x = 20; x < 1180; x += 60) {
        p.press({ x, y: 800 }); on(p, 3, { until: () => !p.busy })
        for (const c of p.layout.places) if (c.ledge === p.layout.ledges.length - 1) expect(Math.abs(c.x - p.goat.x)).toBeGreaterThan(c.w * 0.5)
      }
    }
  })
  it('a touch ends the arrival and breaks nothing, and afterwards they stand exactly alike', () => {
    const p = at(2)
    tap(p, p.world.room.way)
    on(p, 5, { until: () => p.arriving < 1 && p.arriving > 0.4 })
    tap(p, 15)
    expect(p.busy).toBe(false)
    expect(on(p, 3).some((e) => e.type === 'burst')).toBe(false)
    expect(p.arriving).toBe(Infinity)
    const q = at(2)
    tap(q, q.world.room.way)
    on(q, 6)
    expect(q.arriving).toBe(Infinity)
  })
  it('stand apart and on the stage, with none behind another', () => {
    for (const l of LAYOUTS) l.places.forEach((a, i) => {
      expect(a.x - a.w / 2).toBeGreaterThan(0); expect(a.x + a.w / 2).toBeLessThan(1180); expect(a.y - a.h).toBeGreaterThan(60)
      expect(Math.min(a.w, a.h)).toBeGreaterThan(48)
      l.places.slice(i + 1).forEach((b) => { if (a.ledge === b.ledge) expect(Math.abs(a.x - b.x)).toBeGreaterThan(a.w + 16); else expect(Math.abs(a.y - b.y)).toBeGreaterThan(a.h + l.thick) })
    })
  })
})

describe('the run', () => {
  it('can be run clean at every level, and the closet is open afterwards', () => {
    for (let level = 0; level < CLOSETS.length; level++) for (let seed = 0; seed < 12; seed++) {
      const p = at(level, 0, seed), closet = wrongOf(p)
      flee(p)
      const seen = on(p, 25, { jumps: true, until: () => p.chase === null })
      expect(seen.some((e) => e.type === 'trip')).toBe(false)
      expect(lost(p.world)).toBe(0)
      expect(p.world.status[closet]).toBe(OPEN)
      expect(p.world.level).toBe(level)
    }
  })
  it('leaves room for a tap that is early or late', () => {
    // How long before a thing's middle a jump clears it, at the run's own speed.
    let clear = 0
    for (let early = 0; early < 0.8; early += 0.01) {
      const p = at(0)
      flee(p)
      p.chase!.things = [{ x: 900, kind: 0, hit: -1 }]
      on(p, 3, { until: () => 900 - p.chase!.at <= early * 500 })
      p.press({ x: 0, y: 0 })
      if (!on(p, 1.2).some((e) => e.type === 'trip')) clear += 0.01
    }
    expect(clear).toBeGreaterThan(0.22)
  })
  it('costs a hat, a coat and trousers, one a stumble, and then the same level begins again', () => {
    const p = at(2), before = p.world.room
    flee(p)
    const pieces = on(p, 25, { until: () => p.chase === null }).filter((e) => e.type === 'take').map((e) => (e as { piece: number }).piece)
    expect(pieces).toEqual([0, 1, 2])
    expect(p.world.level).toBe(2)
    expect(p.world.room).not.toBe(before)
    expect(p.world.status.every((s) => s === SHUT)).toBe(true)
    expect(lost(p.world)).toBe(0)
  })
  it('waits at the first thing until the first tap of all', () => {
    const p = at(0)
    p.world.jumped = false
    flee(p)
    on(p, 30)
    expect(p.chase!.waiting).toBe(true)
    p.press({ x: 1, y: 1 })
    on(p, 1.2)
    expect(p.chase!.trip).toBeNull()
    expect(p.world.jumped).toBe(true)
  })
})

describe('help, and the still room', () => {
  it('a bleat cracks a wrong closet, a quarter of them at once, and none of two', () => {
    for (const [level, most] of [[0, 0], [1, 1], [2, 2], [3, 4], [4, 8]]) {
      const p = at(level)
      for (let i = 0; i < 12; i++) { p.press({ x: p.goat.x, y: p.goat.y - 20 }); on(p, 0.1) }
      expect(p.world.status.filter((s) => s === AJAR)).toHaveLength(most)
      expect(p.world.status[p.world.room.way]).toBe(SHUT)
    }
  })
  it('every closet stirs within five seconds but the one that leads on', () => {
    const p = at(2, 1), last = p.world.status.map(() => 0)
    expect(p.world.room.asking).toBe('still')
    expect(STIR.to + TIMES.stir).toBeLessThan(5)
    for (let t = 0; t < 40; t += FRAME) for (const e of on(p, FRAME)) if (e.type === 'stir') { expect(e.closet).not.toBe(p.world.room.way); expect(t - last[e.closet]).toBeLessThan(5); last[e.closet] = t }
    last.forEach((t, i) => (i === p.world.room.way ? expect(t).toBe(0) : expect(t).toBeGreaterThan(34)))
  })
})

describe('the save', () => {
  const again = (p: Play) => deserialize(JSON.parse(JSON.stringify(serialize(p.toSave))), null, makeRng(99))
  it('is found as it was left, in every room and in the corridor', () => {
    for (let house = 0; house < HOUSES.length; house++) for (let level = 0; level < CLOSETS.length; level++) {
      const p = at(level, house)
      expect(again(p)).toEqual({ world: p.world, found: true, anew: false })
      tap(p, wrongOf(p))
      on(p, 8, { until: () => lost(p.world) > 0 })
      expect(again(p).world).toEqual(p.world)
    }
    expect(JSON.stringify(serialize(at(4).world)).length).toBeLessThan(4096)
  })
  it('has what comes next from the moment it is certain', () => {
    const p = at(1)
    tap(p, p.world.room.way)
    on(p, 5, { until: () => p.goat.doing === 'enter' })
    const { world } = again(p)
    expect([world.level, world.room.looks.length]).toEqual([2, 8])
    on(p, 3)
    expect(p.world).toEqual(world)
    const q = at(4)
    tap(q, q.world.room.way)
    on(q, 5, { until: () => q.goat.doing === 'enter' })
    expect(again(q).world.place).toBe('garden')
    on(q, 6)
    q.press({ x: GARDEN.doors[1].x, y: GARDEN.y - 100 })
    on(q, 3, { until: () => q.goat.doing === 'enter' })
    expect(again(q).world).toMatchObject({ place: 'room', house: 1, level: 0 })
    const c = at(3)
    flee(c)
    on(c, 25, { until: () => c.chase?.phase === 'caught' })
    const saved = again(c).world
    on(c, 4)
    expect(c.world).toEqual(saved)
  })
  it('every house can be reached from every other', () => {
    for (let from = 0; from < HOUSES.length; from++) {
      const seen = new Set([from]), todo = [from]
      while (todo.length) for (const h of housesOutside({ ...at(0).world, house: todo.pop()! })) if (!seen.has(h)) { seen.add(h); todo.push(h) }
      expect(seen.size).toBe(HOUSES.length)
    }
  })
  it('says that level again from the moment the last piece is gone', () => {
    const p = at(3)
    p.world.status[wrongOf(p)] = OPEN
    p.world.worn[p.world.status.indexOf(OPEN)] = 7
    const { world } = again(p)
    expect(world.level).toBe(3)
    expect(world.status.every((s) => s === SHUT)).toBe(true)
  })
  it('opens a room from anything', () => {
    const good = serialize(at(2).world)
    for (const bad of [null, 3, 'x', [], {}, { v: 9 }, { ...good, house: 'gone' }, { ...good, level: 77 }, { ...good, looks: ['12'] }, { ...good, looks: null }, { ...good, way: -1 }, { ...good, status: 'no', worn: 4 }, { ...serialize(at(0).world), looks: [serialize(at(0).world).looks[0], serialize(at(0).world).looks[0]] }, { ...good, looks: good.looks.map(() => good.looks[0]) }]) {
      const { world } = deserialize(bad, 9, makeRng(1)), was = world.level, p = new Play(world, makeRng(1), true)
      tap(p, world.room.way)
      on(p, 5, { until: () => p.world.level > was || p.world.place === 'garden' })
      expect(p.world.level > was || p.world.place === 'garden').toBe(true)
      expect(world.room.looks.some((l) => !same(l, world.room.looks[0])) || world.room.asking === 'still').toBe(true)
    }
    expect(deserialize(null, 8, makeRng(1)).world.house).toBe(0)
    expect(deserialize(null, null, makeRng(1)).world.house).toBe(0)
    expect(deserialize(null, 12, makeRng(1)).world.house).toBe(1)
  })
  it('shows the first showing once', () => {
    const w = freshWorld(0, makeRng(2)), p = new Play(w, makeRng(2))
    expect(p.showing).toBe(0)
    const seen = on(p, 6)
    expect(seen.filter((e) => e.type === 'squeeze')).toHaveLength(1)
    expect(p.busy).toBe(false)
    expect(again(p).world.shown).toBe(true)
    expect(makeRoom(0, 0, 1).looks).toHaveLength(2)
  })
})
