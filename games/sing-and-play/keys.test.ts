import { describe, expect, it } from 'vitest'
import { KEYS, LONGEST_REST, LOWEST, MOST_STEPS, QUICKEST, WHITES, isBlack, moveOf, onKeys, whiteOf } from './keys'
import { KEY_BOXES, LEVER, fingerOn, keyAt, leverY, placeAt, pulledAt } from './layout'

const sung = (midis: number[], apart = 0.5) => midis.map((midi, i) => ({ midi, at: i * apart, long: apart * 0.8 }))
const steps = (midis: number[]) => midis.map((m) => m - midis[0])

describe('a tune on the keys', () => {
  it('stays where it was sung when it fits, and else moves by octaves', () => {
    expect(moveOf([60, 67])).toBe(0)
    expect(moveOf([67, 79])).toBe(0)
    expect(moveOf([45, 52])).toBe(24)
    expect(moveOf([84, 91])).toBe(-24 + 12)
  })
  it('keeps every step of any tune as wide as the piano, wherever it was sung', () => {
    for (let low = 36; low < 90; low++) for (const wide of [0, 5, 12, 16, 19]) {
      const tune = [low, low + wide, low + Math.floor(wide / 2)], keys = onKeys(sung(tune)).map((s) => s.key)
      expect(steps(keys), `${low} and ${wide}`).toEqual(steps(tune))
      expect(Math.min(...keys)).toBeGreaterThanOrEqual(0)
      expect(Math.max(...keys)).toBeLessThan(KEYS)
    }
  })
  it('folds what is wider than the piano, and stops at the most it keeps', () => {
    const keys = onKeys(sung([40, 60, 85]))
    expect(keys.every((s) => s.key >= 0 && s.key < KEYS)).toBe(true)
    expect(keys.map((s) => (s.key - keys[1].key + 120) % 12)).toEqual([(40 - 60 + 120) % 12, 0, 1])
    expect(onKeys(sung(new Array(80).fill(LOWEST)))).toHaveLength(MOST_STEPS)
    expect(onKeys([])).toEqual([])
  })
  it('keeps the rhythm within what a finger can follow', () => {
    const [first, quick, slow] = onKeys([{ midi: 60, at: 2, long: 0.1 }, { midi: 62, at: 2.1, long: 0.5 }, { midi: 64, at: 9, long: 7 }])
    expect([first.after, quick.after, slow.after, slow.long]).toEqual([0, QUICKEST, LONGEST_REST, LONGEST_REST])
  })
})

describe('the keyboard', () => {
  it('has twelve white keys and its black ones between the right two', () => {
    expect(WHITES).toBe(12)
    expect(Array.from({ length: KEYS }, (_, k) => k).filter(isBlack)).toEqual([1, 3, 6, 8, 10, 13, 15, 18])
    expect(whiteOf(12)).toBe(7)
  })
  it('answers with the key under the finger, and the hand points at the key it means', () => {
    for (let key = 0; key < KEYS; key++) {
      const box = KEY_BOXES[key]
      expect(keyAt(fingerOn(key))).toBe(key)
      expect(keyAt({ x: box.x + box.w / 2, y: box.y + box.h - 6 })).toBe(key)
    }
    expect(keyAt({ x: 590, y: 300 })).toBeNull()
  })
  it('is wide enough for a small finger', () => {
    for (const box of KEY_BOXES) expect(box.w).toBeGreaterThanOrEqual(48)
  })
})

describe('the lever', () => {
  it('goes from the hare to the snail and no further', () => {
    expect([pulledAt(0), pulledAt(LEVER.top), pulledAt(LEVER.bottom), pulledAt(900)]).toEqual([0, 0, 1, 1])
    expect(pulledAt(leverY(0.4))).toBeCloseTo(0.4)
    expect(placeAt({ x: LEVER.x, y: leverY(0.4) })).toBe('lever')
  })
})
