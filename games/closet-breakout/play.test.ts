import { describe, expect, it } from 'vitest'
import { makeRoom, same } from './closets'
import { GARDEN, GOAT, layoutOf } from './layout'
import { AJAR, ALL, HOLE, LAMP, OPEN, Play, SHUT, TIMES, freshRoom, freshWorld, housesOutside, lost, type Event } from './play'
import { makeRng } from './rng'
import { CLOSETS, HOUSES, STIR, speedOf } from './rules'
import { deserialize, serialize } from './save'

const FRAME = 1 / 60
/** Plays on, jumping whatever comes if asked to, until `until` is true. */
function on(p: Play, seconds: number, how: { jumps?: boolean; until?: () => boolean } = {}): Event[] {
  const seen: Event[] = []
  for (let t = 0; t < seconds; t += FRAME) {
    if (how.jumps && p.chase?.phase === 'run') {
      const next = p.chase.things.find((x) => x.hit < 0 && x.x + x.w / 2 > p.chase!.at - 30)
      if (next && next.kind !== LAMP && next.x - next.w / 2 - p.chase.at < (next.kind === HOLE ? 30 : 150) && p.chase.up === 0) p.press({ x: 5, y: 5 })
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
    for (let level = 0; level < CLOSETS.length; level++) for (let seed = 0; seed < 6; seed++) for (let i = 0; i < CLOSETS[level]; i++) {
      const p = at(level, 0, seed)
      tap(p, i)
      let seen: Event[] = []
      for (let t = 0; t < 4 && !seen.some((e) => e.type === 'burst'); t += FRAME) { seen = seen.concat(on(p, FRAME)); expect(p.goat.x).toBeGreaterThan(0); expect(p.goat.x).toBeLessThan(1180) }
      expect(seen.find((e) => e.type === 'burst'), `${level} ${seed} ${i}`).toEqual({ type: 'burst', closet: i, way: i === p.world.room.way })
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
    for (let level = 0; level < CLOSETS.length; level++) for (let seed = 0; seed < 12; seed++) {
      const p = at(level, 0, seed), half = 40 * p.layout.goat
      for (const c of p.layout.places) if (c.ledge === p.layout.ledges.length - 1) expect(c.x - c.w / 2).toBeGreaterThan(p.goat.x + half)
      for (let x = 20; x < 1180; x += 60) {
        p.press({ x, y: 800 }); on(p, 3, { until: () => !p.busy })
        for (const c of p.layout.places) if (c.ledge === p.layout.ledges.length - 1) expect(Math.abs(c.x - p.goat.x)).toBeGreaterThan(c.w * 0.5)
        for (const h of p.layout.holes) if (h.ledge === p.layout.ledges.length - 1) expect(Math.abs(h.x - p.goat.x)).toBeGreaterThan(h.w / 2 + 20 * p.layout.goat)
      }
    }
  })
  it('the goat never runs or lands on a hole, wherever it is sent, also in the middle of a leap', () => {
    let leapt = 0
    for (let level = 1; level < CLOSETS.length; level++) for (let seed = 0; seed < 25; seed++) {
      const p = at(level, 0, seed), rng = makeRng(seed)
      if (!p.layout.holes.length) continue
      for (let n = 0; n < 12; n++) {
        const l = p.layout.ledges[Math.floor(rng.next() * p.layout.ledges.length)]
        p.press({ x: rng.next() * 1180, y: l.y + 8 })
        for (let t = 0; t < (n % 3 ? 2.5 : 0.3); t += FRAME) {
          if (p.world.status.some((s) => s === OPEN) || p.goat.doing === 'enter') break
          on(p, FRAME)
          const over = p.layout.holes.some((h) => Math.abs(p.layout.ledges[h.ledge].y - p.goat.y) < 1 && Math.abs(h.x - p.goat.x) < h.w / 2 + 10 * p.layout.goat)
          if (p.goat.doing === 'run' || p.goat.doing === 'stand') expect(over, `${level} ${seed}`).toBe(false)
          if (p.layout.holes.some((h) => Math.abs(h.x - p.goat.x) < 6)) leapt++
        }
      }
    }
    expect(leapt).toBeGreaterThan(20)
  })
  it('a touch ends the arrival and breaks nothing, and afterwards they stand exactly alike', () => {
    const p = at(2)
    tap(p, p.world.room.way)
    on(p, 5, { until: () => p.arriving < 1 && p.arriving > 0.4 })
    p.press({ x: 600, y: 300 })
    expect(p.busy).toBe(false)
    expect(on(p, 3).some((e) => e.type === 'burst')).toBe(false)
    expect(p.arriving).toBe(Infinity)
    const q = at(2)
    tap(q, q.world.room.way)
    on(q, 6)
    expect(q.arriving).toBe(Infinity)
  })
  it('stand apart and on the stage, with none behind another', () => {
    let holed = 0
    for (let level = 0; level < CLOSETS.length; level++) for (let plan = 0; plan < (level ? 400 : 1); plan++) { const l = layoutOf(level, plan); holed += l.holes.length; expect(l.places).toHaveLength(CLOSETS[level]); l.places.forEach((a, i) => {
      expect(a.x - a.w / 2).toBeGreaterThan(0); expect(a.x + a.w / 2).toBeLessThan(1180); expect(a.y - a.h).toBeGreaterThan(60)
      expect(Math.min(a.w, a.h)).toBeGreaterThan(48)
      l.places.slice(i + 1).forEach((b) => { if (a.ledge === b.ledge) expect(Math.abs(a.x - b.x)).toBeGreaterThan(a.w + 16); else expect(Math.abs(a.y - b.y)).toBeGreaterThan(a.h + l.thick) })
      for (const h of l.holes) if (h.ledge === a.ledge) expect(Math.abs(a.x - h.x)).toBeGreaterThan((a.w + h.w) / 2 + GOAT.w * l.goat * 0.7)
    }) }
    expect(holed).toBeGreaterThan(400)
  })
})

describe('the run', () => {
  it('can be run clean at every level of every house, and the closet is open afterwards', () => {
    for (let level = 0; level < CLOSETS.length; level++) for (let house = 0; house < HOUSES.length; house++) for (let seed = 0; seed < 8; seed++) {
      const p = at(level, house, seed), closet = wrongOf(p)
      flee(p)
      const seen = on(p, 25, { jumps: true, until: () => p.chase === null })
      expect(seen.filter((e) => e.type === 'trip' || e.type === 'fall' || e.type === 'bonk')).toEqual([])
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
      p.chase!.things = [{ x: 900, kind: 0, hit: -1, w: 0 }]
      on(p, 3, { until: () => 900 - p.chase!.at <= early * 500 })
      p.press({ x: 0, y: 0 })
      if (!on(p, 1.2).some((e) => e.type === 'trip')) clear += 0.01
    }
    expect(clear).toBeGreaterThan(0.22)
  })
  it('a hole leaves room for a tap that is early or late, also at its fastest, and a lamp is for running under', () => {
    for (const [house, level] of [[0, 1], [4, 4]]) {
      let clear = 0
      for (let early = 0; early < 0.8; early += 0.01) {
        const p = at(level, house)
        flee(p)
        const w = p.chase!.things.find((t) => t.kind === HOLE)!.w, speed = speedOf(house, level)
        p.chase!.things = [{ x: 1000, kind: HOLE, hit: -1, w }]
        on(p, 3, { until: () => 1000 - w / 2 - p.chase!.at <= early * speed })
        p.press({ x: 0, y: 0 })
        if (!on(p, 1.2).some((e) => e.type === 'fall')) clear += 0.01
      }
      expect(clear).toBeGreaterThan(0.3)
    }
    for (const jump of [false, true]) {
      const p = at(2)
      flee(p)
      p.chase!.things = [{ x: 900, kind: LAMP, hit: -1, w: 0 }]
      on(p, 3, { until: () => 900 - p.chase!.at < 120 })
      if (jump) p.press({ x: 0, y: 0 })
      expect(on(p, 1.5).filter((e) => e.type === 'bonk')).toHaveLength(jump ? 1 : 0)
    }
  })
  it('a fall costs one piece, and the goat climbs out on the far side and runs on', () => {
    const p = at(2)
    flee(p)
    const hole = { x: 900, kind: HOLE, hit: -1, w: 200 }
    p.chase!.things = [hole]
    let deep = 0, before = 0
    const seen: Event[] = []
    for (let t = 0; t < 3.2 && p.chase?.phase === 'run'; t += FRAME) {
      seen.push(...on(p, FRAME))
      if (!p.chase) break
      expect(p.chase.at).toBeGreaterThanOrEqual(before); before = p.chase.at
      deep = Math.max(deep, p.chase.down)
      if (p.chase.down > 40) expect(Math.abs(p.chase.at - hole.x)).toBeLessThan(hole.w / 2)
    }
    expect(deep).toBeGreaterThan(100)
    expect(seen.filter((e) => e.type === 'take')).toHaveLength(1)
    expect(before).toBeGreaterThan(1000)
    expect(p.chase!.down).toBe(0)
  })
  it('the third stumble loses the house: out in the night with nothing on, and in again at two closets', () => {
    for (const [house, doors] of [[0, [0, 1]], [2, [1, 2]], [4, [3, 4]]] as const) {
      const p = at(2, house)
      flee(p)
      p.chase!.things = p.chase!.things.map((t, i) => ({ ...t, kind: i % 5, w: 0 }))
      const pieces = on(p, 25, { until: () => p.chase === null }).filter((e) => e.type === 'take').map((e) => (e as { piece: number }).piece)
      expect(pieces).toEqual([0, 1, 2])
      expect(p.world).toMatchObject({ place: 'garden', beaten: true, bare: ALL })
      expect(on(p, 4).some((e) => e.type === 'cheer')).toBe(false)
      expect(housesOutside(p.world)).toEqual(doors)
      p.press({ x: GARDEN.doors[1].x, y: GARDEN.y - 100 })
      on(p, 6, { until: () => p.world.place === 'room' && !p.busy })
      expect(p.world).toMatchObject({ house: doors[1], level: 0, beaten: false })
      expect(lost(p.world)).toBe(0)
    }
  })
  it('what was lost stays lost in the next room, but for one piece that comes back', () => {
    const p = at(1)
    p.world.bare = 7 & ~4
    tap(p, p.world.room.way)
    const seen = on(p, 9, { until: () => p.world.level === 2 && !p.busy })
    expect(lost(p.world)).toBe(1)
    seen.push(...on(p, 1))
    expect(seen.filter((e) => e.type === 'dress')).toEqual([{ type: 'dress', piece: 1 }])
    expect(p.missing).toBe(1)
    tap(p, p.world.room.way)
    on(p, 9, { until: () => p.world.level === 3 && !p.busy })
    on(p, 1)
    expect(p.missing).toBe(0)
  })
  it('a tap just before landing jumps again at once', () => {
    const p = at(0)
    flee(p)
    p.chase!.things = []
    p.chase!.length = 9000
    p.press({ x: 0, y: 0 })
    on(p, 2, { until: () => p.chase!.rise < 0 && p.chase!.up < 80 })
    p.press({ x: 0, y: 0 })
    expect(on(p, 0.3).filter((e) => e.type === 'jump')).toHaveLength(1)
    expect(p.chase!.up).toBeGreaterThan(60)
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
    p.world.room = { asking: 'still', looks: p.world.room.looks.map(() => p.world.room.looks[0]), way: p.world.room.way, plan: p.world.room.plan }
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
  it('is lost for good from the moment the last piece is gone, and an older save opens as it was', () => {
    const p = at(3)
    flee(p)
    p.chase!.things = p.chase!.things.map((t, i) => ({ ...t, kind: i % 5, w: 0 }))
    on(p, 25, { until: () => p.chase?.phase === 'caught' })
    expect(again(p).world).toMatchObject({ place: 'garden', beaten: true, bare: ALL })
    const q = at(2, 1, 5), { plan: _p, bare: _b, beaten: _n, ...old } = serialize(q.world)
    q.world.room = { ...q.world.room, plan: 0 }
    expect(deserialize(old, null, makeRng(1))).toEqual({ world: q.world, found: true, anew: false })
    // A room of four in the castle asked something else before.
    const { plan: _q, ...castle } = serialize({ ...q.world, house: 4, level: 1, room: { asking: 'odd', looks: [0, 1, 0, 0].map((knob) => ({ ...q.world.room.looks[0], knob })), way: 1, plan: 0 } })
    expect(deserialize(castle, null, makeRng(1))).toMatchObject({ anew: false, world: { room: { asking: 'odd', way: 1 } } })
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
