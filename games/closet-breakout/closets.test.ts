import { describe, expect, it } from 'vitest'
import { BY_SIZE, FACES, LEDGES, differences, makeRoom, same, standsOut } from './closets'
import { CLOSETS, HOUSES, LEVELS } from './rules'

const every = (f: (house: number, level: number, seed: number) => void) => {
  for (let house = 0; house < HOUSES.length; house++) for (let level = 0; level < LEVELS; level++) for (let seed = 0; seed < 150; seed++) f(house, level, seed)
}

describe('a room', () => {
  it('has twice the closets of the one before', () => {
    for (let i = 1; i < LEVELS; i++) expect(CLOSETS[i]).toBe(CLOSETS[i - 1] * 2)
    for (const n of CLOSETS) expect(LEDGES[n].reduce((a, b) => a + b)).toBe(n)
  })
  it('has exactly one closet that stands out, and it is the way on', () => {
    every((h, l, s) => {
      const room = makeRoom(h, l, s)
      expect(room.looks).toHaveLength(CLOSETS[l])
      if (room.asking !== 'still') expect(standsOut(room), `${HOUSES[h].id} ${l} ${s}`).toEqual([room.way])
      else expect(room.looks.every((x) => same(x, room.looks[0]))).toBe(true)
    })
  })
  it('makes the difference the size its house asks for, and one that can be seen', () => {
    every((h, l, s) => {
      const room = makeRoom(h, l, s), [asking, size] = HOUSES[h].levels[l]
      if (asking === 'still') return
      const nearest = room.looks.filter((o) => !same(o, room.looks[room.way])).map((o) => differences(o, room.looks[room.way])).sort((a, b) => a.length - b.length)[0]
      expect(nearest).toHaveLength(1)
      expect(BY_SIZE[size]).toContain(nearest[0])
      if (nearest[0] === 'turn') expect(FACES.has(room.looks[room.way].hole)).toBe(true)
    })
  })
  it('puts the way on everywhere, and is the same for the same seed', () => {
    const ways = new Set(Array.from({ length: 200 }, (_, s) => makeRoom(0, 2, s).way))
    expect(ways.size).toBe(8)
    expect(makeRoom(3, 4, 9)).toEqual(makeRoom(3, 4, 9))
  })
})
