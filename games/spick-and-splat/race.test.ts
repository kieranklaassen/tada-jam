import { describe, expect, it } from 'vitest'
import { FLIGHT, LANE, LAST_TURN, REACH, RUN_X, TURN_EVERY, lengthOf, rowAt, turnAt, turnsLeft } from './course'
import { GATES, GATE_KINDS, ROUNDS, ROWS, SPOTS, castOf, gateOn, plain, rowsOf, through, worth } from './gates'
import { WREATH, glance, verdict, wreathAt } from './judging'
import { RIVALS } from './looks'
import { Race } from './race'
import { makeRng } from './rng'
import { deserialize, freshSave, serialize } from './save'

const SEEDS = Array.from({ length: 60 }, (_, i) => (i * 7919 + 3) >>> 0)
const BELL = { what: 'bell' } as const, TRACK = { what: 'track' } as const
const start = (rival: number, seed = 5, two = false): Race => new Race({ ...freshSave(seed), rival, two, shown: true })
type Choice = (race: Race, row: number, side: 'me' | 'rival') => -1 | 1
const best: Choice = (race, i, side) => {
  const mine = race.marks(side), theirs = race.marks(side === 'me' ? 'rival' : 'me'), row = race.rows[i]
  return worth(mine, row.left, theirs) >= worth(mine, row.right, theirs) ? -1 : 1
}
const worst: Choice = (race, i, side) => (best(race, i, side) < 0 ? 1 : -1)
const dodging = (race: Race, side: 'me' | 'rival'): number | null => { const shot = race.shots.find((s) => s.to === side); return shot ? (shot.x > 0 ? -LANE : LANE) : null }

/** Plays a whole round, going for a side of each row. */
function play(race: Race, choose: Choice, dodge = true, second: Choice | null = null, each: (race: Race) => void = () => {}): Race {
  race.press(BELL, 'me', 0)
  race.press(TRACK, 'me', 0)
  if (second) race.press(TRACK, 'rival', 0)
  for (let guard = 0; race.phase === 'run' && guard < 60 * 60; guard++) {
    const row = race.rows.findIndex((_, i) => rowAt(i) > race.d)
    for (const [side, by] of [['me', choose], ['rival', second]] as const) {
      // What is slung in the last row comes down after it.
      const away = by && dodge ? dodging(race, side) : null
      if (away !== null) race.steer(side, away)
      else if (by && row >= 0) race.steer(side, by(race, row, side) * LANE)
    }
    race.advance(1 / 60)
    each(race)
  }
  return race
}
const share = (rival: number, choose: Choice, dodge: boolean, won: 'me' | 'rival' | 'both'): number => SEEDS.filter((seed) => play(start(rival, seed), choose, dodge).verdict!.wreath === won).length / SEEDS.length

describe('the gates', () => {
  it('each leaves its own mark, and only there', () => {
    const leaves = { shower: { face: 1 }, paint: { face: 1 }, mud: { face: -1 }, pie: { face: -1 }, gown: { clothes: 1 }, suit: { clothes: 1 }, sack: { clothes: -1 }, bag: { clothes: -1 }, coil: { hair: 1 }, blooms: { hair: 1 }, nest: { hair: -1 }, goo: { hair: -1 }, jewels: { front: 1 }, stars: { front: 1 }, sauce: { front: -1 }, ice: { front: -1 }, sling: {} } as const
    for (const kind of GATE_KINDS) expect(through(plain(), kind), kind).toEqual({ ...plain(), ...leaves[kind] })
  })
  it('a shower takes sauce and ice cream off and leaves jewels on, and paint takes nothing off', () => {
    for (const spilt of ['sauce', 'ice'] as const) {
      expect(through(through(plain(), spilt), 'shower')).toEqual({ ...plain(), face: 1 })
      expect(through(through(plain(), spilt), 'paint')).toEqual({ ...plain(), face: 1, front: -1 })
    }
    expect(through(through(plain(), 'jewels'), 'shower')).toEqual({ ...plain(), face: 1, front: 1 })
  })
  it('every round has something fine for every spot, two different gates in a row, and things from its own cast', () => {
    const rounds = new Set<string>()
    for (const seed of SEEDS) {
      const rows = rowsOf(seed)
      rounds.add(JSON.stringify(rows))
      expect(rows).toHaveLength(ROWS)
      const fine = rows.flatMap((row) => [row.left, row.right]).filter((gate) => gate !== 'sling' && GATES[gate].mark > 0)
      expect(new Set(fine).size).toBe(4)
      const things = Object.values(castOf(seed)).flatMap((two) => [two.fine, two.foul])
      for (const row of rows) { expect(row.left).not.toBe(row.right); for (const gate of [row.left, row.right]) if (gate !== 'sling') expect(things).toContain(gate) }
      expect(rowsOf(seed)).toEqual(rows)
    }
    expect(rounds.size).toBe(SEEDS.length)
  })
  it('over a few rounds everything comes by, and every way a round can go', () => {
    const things = new Set<string>(), ways = new Set<string>()
    for (const seed of SEEDS) {
      const rows = rowsOf(seed)
      for (const row of rows) { things.add(row.left); things.add(row.right) }
      const good = (gate: (typeof rows)[number]['left']): boolean => gate === 'sling' || GATES[gate].mark > 0
      ways.add(rows.map((row) => (row.left === 'sling' || row.right === 'sling' ? 's' : row.turning ? 't' : good(row.left) && good(row.right) ? 'f' : !good(row.left) && !good(row.right) ? 'w' : 'p')).join(''))
    }
    expect(things.size).toBe(GATE_KINDS.length)
    expect(ways.size).toBe(ROUNDS.length)
    for (const round of ROUNDS) { expect(round).toHaveLength(ROWS); expect(round[0]).toMatch(/plain|two/); expect(round[ROWS - 1]).toBe('sling') }
    expect(new Set(SEEDS.map((seed) => JSON.stringify(castOf(seed)))).size).toBeGreaterThan(20)
    for (const spot of SPOTS) expect(castOf(3)[spot].fine).not.toBe(castOf(3)[spot].foul)
  })
  it('turning gates end as they are run through, and the last turn leaves time to swerve', () => {
    expect(turnAt(0)).toBe(0)
    expect(turnAt(LAST_TURN - 1.01)).toBe(0)
    expect(turnsLeft(LAST_TURN + 0.01)).toBe(1)
    expect(turnsLeft(LAST_TURN + TURN_EVERY + 0.01)).toBe(2)
    for (const turns of [3, 4]) for (let gap = 30; gap > 0; gap -= 0.02) expect(Math.abs(turnAt(gap, turns) - turnAt(gap - 0.02, turns))).toBeLessThan(0.05)
  })
  it('where a turning pair hangs when it comes in sight does not give it away', () => {
    const first = SEEDS.flatMap((seed) => rowsOf(seed).filter((row) => row.turning).map((row) => turnAt(40, row.turns) % 2))
    const same = first.filter((half) => half === 0).length / first.length
    expect(same).toBeGreaterThan(0.35); expect(same).toBeLessThan(0.65)
  })
})

describe('against the iPad', () => {
  it('playing well mostly wins, playing at random mostly loses, and nobody is unbeatable', () => {
    const table = RIVALS.map((kind, n) => {
      const rng = makeRng(9)
      const random: Choice = () => (rng.next() < 0.5 ? -1 : 1)
      return { kind, best: share(n, best, true, 'me'), bestLoses: share(n, best, true, 'rival'), random: share(n, random, false, 'me'), randomLoses: share(n, random, false, 'rival') }
    })
    for (const one of table) expect(one.best).toBeGreaterThan(one.bestLoses)
    expect(table[0].best).toBeGreaterThan(0.8)
    expect(table[2].randomLoses).toBeGreaterThan(0.6)
    // Each is harder to beat than the one before.
    expect(table[0].best).toBeGreaterThanOrEqual(table[1].best)
    expect(table[1].best).toBeGreaterThan(table[2].best)
  })
  it('a child who plays well but not perfectly really loses to each of them, more often to the next, and still wins some', () => {
    // Nine right in ten where the gates stand still, two in three where they turn, and out of the way of every other clod.
    const lost: number[] = [], won: number[] = []
    for (let rival = 0; rival < RIVALS.length; rival++) {
      const ends = SEEDS.flatMap((seed) => [0, 1].map((again) => {
        const rng = makeRng(seed * 2 + again), sides = new Map<number, boolean>(), away = new Map<number, boolean>()
        const slip = (of: Map<number, boolean>, i: number, chance: number): boolean => { if (!of.has(i)) of.set(i, rng.next() < chance); return of.get(i)! }
        const race = start(rival, seed)
        race.press(BELL, 'me', 0); race.press(TRACK, 'me', 0)
        for (let guard = 0; race.phase === 'run' && guard < 60 * 60; guard++) {
          const row = race.rows.findIndex((_, i) => rowAt(i) > race.d), shot = race.shots.find((s) => s.to === 'me')
          if (shot && slip(away, shot.row, 0.5)) race.steer('me', shot.x > 0 ? -LANE : LANE)
          else if (row >= 0) race.steer('me', (slip(sides, row, race.rows[row].turning ? 0.65 : 0.9) ? best : worst)(race, row, 'me') * LANE)
          race.advance(1 / 60)
        }
        return race.verdict!.wreath
      }))
      lost.push(ends.filter((end) => end === 'rival').length / ends.length)
      won.push(ends.filter((end) => end === 'me').length / ends.length)
    }
    expect(lost[0]).toBeGreaterThan(0.2)
    expect(lost[1]).toBeGreaterThan(lost[0])
    expect(lost[2]).toBeGreaterThan(lost[1])
    expect(won[0]).toBeGreaterThan(0.4)
    expect(won[2]).toBeGreaterThan(0.05)
  })
  it('going for every mess loses to the cat', () => { expect(share(2, worst, false, 'rival')).toBeGreaterThan(0.95) })
  it('beaten, it sends the next one; whoever beat the child stays', () => {
    const won = SEEDS.map((seed) => play(start(0, seed), best)).find((race) => race.verdict!.wreath === 'me')!
    const lost = SEEDS.map((seed) => play(start(0, seed), worst, false)).find((race) => race.verdict!.wreath === 'rival')!
    for (const race of [won, lost]) { race.advance(12); race.press(TRACK, 'me', 0); race.advance(5) }
    expect(won.rival).toBe('parrot')
    expect(lost.rival).toBe('pig')
    // The last of the three stays, and two children send nobody on.
    const again = (from: number, two: boolean): Race => { const race = SEEDS.map((seed) => play(start(from, seed, two), best, true, two ? worst : null)).find((one) => one.verdict!.wreath === 'me')!; race.advance(12); race.press(TRACK, 'me', 0); return race }
    expect(again(2, false).rival).toBe('cat')
    expect(again(0, true).saved.rival).toBe(0)
  })
  it('the parrot and the cat get out of the way of mud more often than the pig', () => {
    const hit = (rival: number): number => SEEDS.filter((seed) => {
      const race = start(rival, seed)
      race.press(BELL, 'me', 0); race.press(TRACK, 'me', 0)
      while (race.d < 1) race.advance(1 / 60)
      race.shots.push({ to: 'rival', from: 0, x: race.other.to, t: 0, row: 0 })
      race.advance(FLIGHT + 0.05)
      return race.saved.other.face < 0
    }).length
    expect(hit(2)).toBeLessThan(hit(0))
  })
  it('its half of the glass steers the child too', () => {
    const race = start(0)
    race.press(BELL, 'me', 0); race.press(TRACK, 'rival', 1)
    race.advance(0.5)
    expect(race.me.x).toBeGreaterThan(0.7)
  })
})

describe('two children', () => {
  it('each steers their own, at the same time', () => {
    const race = start(0, 5, true)
    race.press(BELL, 'me', 0); race.press(TRACK, 'me', -1); race.press(TRACK, 'rival', 1)
    race.advance(0.6)
    expect(race.me.x).toBeLessThan(-0.8)
    expect(race.other.x).toBeGreaterThan(0.8)
    race.letGo('me')
    race.steer('me', 1); race.steer('rival', -1)
    race.advance(0.6)
    expect(race.me.x).toBeLessThan(-0.8)
    expect(race.other.x).toBeLessThan(-0.8)
  })
  it('is fair: the same choices share the wreath, and the better ones win from either side', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      expect(play(start(0, seed, true), best, true, best).verdict!.wreath).toBe('both')
      expect(play(start(0, seed, true), best, true, worst).verdict!.wreath).toBe('me')
      expect(play(start(0, seed, true), worst, true, best).verdict!.wreath).toBe('rival')
    }
  })
  it('each dresses their own', () => {
    const race = start(0, 5, true)
    race.press({ what: 'hair', of: 'rival' }, 'rival', 0)
    expect(race.saved.look2.hair).toBe(3)
    expect(race.saved.look.hair).toBe(0)
  })
  it('the two knobs change who runs on the right', () => {
    const race = start(1)
    race.press({ what: 'duel' }, 'me', 0)
    expect(race.who('rival')).toBe('child')
    race.press({ what: 'solo' }, 'me', 0)
    expect(race.who('rival')).toBe('parrot')
    race.press({ what: 'runner', of: 'rival' }, 'rival', 0)
    expect(race.who('rival')).toBe('cat')
  })
})

describe('the sling', () => {
  const slung = (move: boolean): Race => {
    const race = start(0, SEEDS.find((seed) => rowsOf(seed)[2].left === 'sling' && rowsOf(seed)[2].right !== castOf(seed).face.fine && rowsOf(seed).slice(0, 2).every((row) => row.right !== castOf(seed).face.foul))!, true)
    const side: Choice = (_, i, who) => (i === 2 ? (who === 'me' ? -1 : 1) : 1)
    let landed = false
    play(race, side, move, side, (r) => { if (r.d > rowAt(2) + FLIGHT * 9 && !landed) { landed = true; r.phase = 'judge' } })
    return race
  }
  it('hits whoever stays where they were, and misses whoever moves', () => {
    expect(slung(false).other.gate).toBe(slung(false).cast.face.foul)
    expect(slung(false).marks('rival').face).toBe(-1)
    expect(slung(true).marks('rival').face).not.toBe(-1)
    expect(slung(true).puddles).toHaveLength(1)
  })
})

describe('the run', () => {
  it('nobody touches the other, a post or the edge, however wild the fingers', () => {
    for (const seed of SEEDS.slice(0, 12)) {
      const rng = makeRng(seed), wild: Choice = () => (rng.next() < 0.5 ? -1 : 1)
      play(start(0, seed, true), wild, false, wild, (race) => {
        expect(race.other.x + RUN_X - (race.me.x - RUN_X)).toBeGreaterThan(2)
        for (const one of [race.me, race.other]) {
          expect(Math.abs(one.x)).toBeLessThanOrEqual(REACH)
          for (let i = 0; i < race.rows.length; i++) if (Math.abs(race.d - rowAt(i)) < 0.7) expect(Math.abs(one.x)).toBeGreaterThan(0.75)
        }
      })
    }
  })
  it('a runner takes the gate it is under', () => {
    for (const seed of SEEDS) {
      const race = start(0, seed)
      race.press(BELL, 'me', 0); race.press(TRACK, 'me', LANE)
      while (race.d < rowAt(0) + 0.5) race.advance(1 / 60)
      expect(race.me.gate).toBe(gateOn(race.rows[0], 1))
    }
  })
  it('no finger for a while rests the run, and any touch takes it up', () => {
    const race = start(0)
    race.press(BELL, 'me', 0)
    race.advance(14)
    expect(race.resting).toBe(true)
    const at = race.d
    race.advance(20)
    expect(race.d).toBeCloseTo(at, 1)
    race.press(TRACK, 'me', 1)
    race.advance(1)
    expect(race.d).toBeGreaterThan(at + 2)
  })
  it('is the same on a fast machine and a slow one', () => {
    const run = (fps: number): unknown => {
      const race = start(1)
      race.press(BELL, 'me', 0)
      for (let i = 0; i < fps * 8.5; i++) { if (i % (fps / 2) === 0) race.press(TRACK, 'me', i % fps ? 1.1 : -1.1); race.advance(1 / fps) }
      race.rest()
      expect(race.phase).toBe('run')
      return [race.d.toFixed(6), race.me.x.toFixed(6), race.other.x.toFixed(6), race.saved.me, race.saved.other]
    }
    expect(run(20)).toEqual(run(60))
  })
})

describe('the end', () => {
  it('equal runners share the wreath, and the dirtiest shakes', () => {
    const fine = through(plain(), 'gown'), foul = through(through(plain(), 'mud'), 'nest')
    expect(verdict(plain(), plain())).toEqual({ wreath: 'both', shake: null })
    expect(verdict(fine, foul)).toEqual({ wreath: 'me', shake: 'rival' })
    expect(verdict(foul, fine)).toEqual({ wreath: 'rival', shake: 'me' })
    expect(verdict(foul, foul)).toEqual({ wreath: 'both', shake: 'both' })
  })
  it('the wreath ends up nearest to whoever gets it, whatever they wear', () => {
    const kinds = [-1, 0, 1] as const
    const all = kinds.flatMap((hair) => kinds.flatMap((face) => kinds.flatMap((clothes) => kinds.map((front) => ({ hair, face, clothes, front })))))
    for (const a of all) for (const b of all) {
      const at = wreathAt(WREATH, a, b)
      expect(verdict(a, b).wreath).toBe(Math.abs(at) < 1e-6 ? 'both' : at < 0 ? 'me' : 'rival')
    }
    expect(wreathAt(0, all[0], all[80])).toBe(0)
  })
  it('he looks at the same thing on both before the next thing', () => {
    const seen: string[] = []
    for (let t = 0; t < WREATH; t += 0.05) { const look = glance(t, plain(), plain()); if (look && look.nth === seen.length) seen.push(`${look.spot} ${look.who}`) }
    expect(seen).toEqual(['hair me', 'hair rival', 'face me', 'face rival', 'clothes me', 'clothes rival', 'front me', 'front rival'])
  })
  it('drumming on the glass gets to the wreath and not past it', () => {
    const race = play(start(0), best)
    race.advance(0.2)
    race.press(TRACK, 'me', 0)
    expect(race.t).toBe(WREATH)
    for (let i = 0; i < 10; i++) { race.press(TRACK, 'me', 0); race.advance(0.02) }
    expect(race.phase).toBe('judge')
  })
  it('starts nothing by itself, and a touch brings the next one, clean', () => {
    const race = play(start(0), worst)
    race.advance(60)
    expect(race.over).toBe(true)
    race.press({ what: 'runner', of: 'me' }, 'me', 0); race.press({ what: 'hair', of: 'rival' }, 'rival', 0); race.press({ what: 'judge' }, 'me', 0)
    race.advance(1)
    expect(race.phase).toBe('judge')
    race.press(TRACK, 'me', 0)
    race.advance(4)
    expect(race.phase).toBe('dress')
    expect(race.saved.me).toEqual(plain())
    expect(race.d).toBe(0)
    race.advance(60)
    expect(race.phase).toBe('dress')
  })
  it('running back, nobody goes through a post', () => {
    const race = play(start(0), best)
    race.advance(12)
    race.press(TRACK, 'me', 0)
    for (let i = 0; i < 300 && race.phase === 'rewind'; i++) {
      race.advance(1 / 60)
      for (const one of [race.me, race.other]) for (let r = 0; r < race.rows.length; r++) if (Math.abs(race.d - rowAt(r)) < 0.6) expect(Math.abs(one.x)).toBeGreaterThan(0.75)
    }
    expect(race.phase).toBe('dress')
  })
})

describe('the start', () => {
  it('goes round every choice and comes back, and is kept', () => {
    const race = start(0)
    for (const what of ['face', 'hair', 'clothes', 'worn'] as const) {
      const first = race.saved.look[what], seen = new Set<number>()
      do { race.press({ what, of: 'me' }, 'me', 0); seen.add(race.saved.look[what]) } while (race.saved.look[what] !== first)
      expect(seen.size).toBeGreaterThanOrEqual(4)
    }
    race.press({ what: 'hair', of: 'me' }, 'me', 0)
    race.press(BELL, 'me', 0)
    expect(deserialize(JSON.parse(JSON.stringify(serialize(race.saved))), 1).look.hair).toBe(1)
  })
  it('only the bell starts the run, and every touch is answered with a sound', () => {
    const race = start(0)
    for (const what of ['solo', 'duel', 'duel', 'solo', 'judge', 'track', 'bell', 'track'] as const) {
      expect(race.phase).toBe('dress')
      race.cues.length = 0
      race.press({ what }, 'me', 0)
      expect(race.cues.length).toBeGreaterThan(0)
      if (what === 'bell') break
    }
    expect(race.phase).toBe('run')
  })
})

describe('put away', () => {
  it('in a run, everything waits exactly where it was, the mud in the air too', () => {
    const race = start(0, 9, true)
    race.press(BELL, 'me', 0)
    for (let i = 0; i < 4000 && race.shots.length === 0; i++) {
      const next = race.rows[race.rows.findIndex((_, n) => rowAt(n) > race.d)]
      race.press(TRACK, 'me', next?.right === 'sling' ? LANE : -LANE)
      race.advance(1 / 60)
    }
    race.advance(0.1)
    const before = [race.d, race.shots[0].t, race.shots.length]
    race.rest()
    race.advance(5)
    expect([race.d, race.shots[0].t, race.shots.length]).toEqual(before)
  })
  it('a breath before a row, the row is still to come', () => {
    const race = start(0, 9)
    race.press(BELL, 'me', 0); race.press(TRACK, 'me', LANE)
    race.advance(0.5)
    race.d = rowAt(1) - 0.002
    race.rest()
    const next = new Race(deserialize(JSON.parse(JSON.stringify(serialize(race.saved))), 1))
    next.press(TRACK, 'me', LANE)
    next.advance(1)
    expect(next.me.gate).not.toBe(null)
  })
  it('at any instant, and opened as it was left', () => {
    for (const two of [false, true]) {
      let last = start(2, 9, two)
      last.press({ what: 'hair', of: 'me' }, 'me', 0)
      last.press(BELL, 'me', 0)
      for (let i = 0; i < 40; i++) {
        last.press(TRACK, 'me', i % 3 ? LANE : -LANE)
        last.advance(0.9)
        last.rest()
        const save = JSON.parse(JSON.stringify(serialize(last.saved)))
        const next = new Race(deserialize(save, 1))
        expect(serialize(next.saved)).toEqual(save)
        if (last.phase === 'run') { expect(next.rows).toEqual(last.rows); expect(next.resting).toBe(true); expect(next.d).toBeCloseTo(last.d, 1) }
        if (last.phase === 'judge') { expect(next.over).toBe(true); next.advance(5); expect(next.cues).toEqual([]) }
        last = next
      }
    }
  })
  it('a damaged slot is repaired field by field', () => {
    for (const raw of [null, 3, 'x', [], { v: 2 }, { v: 1 }, { v: 1, phase: 'run' }, { v: 1, phase: 'run', d: NaN, look: 4 }, { v: 1, two: 'yes', look: { hair: 99, face: 2 }, rival: -1, seed: 1.5, phase: 'done', me: { hair: 7, face: -1 } }]) {
      const race = new Race(deserialize(raw, 4))
      race.advance(1); race.press(TRACK, 'me', 0); race.advance(3)
      expect(Number.isFinite(race.d)).toBe(true)
    }
    const save = deserialize({ v: 1, look: { hair: 99, face: 2 }, phase: 'done', me: { hair: 7, face: -1 } }, 4)
    expect(save.look).toEqual({ face: 2, hair: 0, clothes: 0, worn: 0 })
    expect(save.me).toEqual({ ...plain(), face: -1 })
    expect(save.d).toBe(lengthOf(ROWS))
  })
  it('stays far under the cap', () => { expect(JSON.stringify(serialize(freshSave(2 ** 32 - 1))).length).toBeLessThan(2000) })
})
