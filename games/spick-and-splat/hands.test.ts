import { describe, expect, it } from 'vitest'
import { REACH } from './course'
import { Hands } from './hands'
import { Race } from './race'
import { freshSave } from './save'

const running = (two: boolean): { race: Race; hands: Hands } => {
  const race = new Race({ ...freshSave(5), two, shown: true }), hands = new Hands()
  hands.width = 1000
  race.press({ what: 'bell' }, 'me', 0)
  return { race, hands }
}
const pick = () => ({ what: 'track' }) as const

describe('fingers in a run', () => {
  it('against the iPad either half steers the child', () => {
    const { race, hands } = running(false)
    hands.down(race, 1, { x: 950, y: 500 }, pick)
    expect(race.me.to).toBeCloseTo(REACH)
    hands.move(race, 1, { x: 550, y: 500 })
    expect(race.me.to).toBeCloseTo(-REACH)
    hands.up(race, 1)
    hands.down(race, 2, { x: 250, y: 500 }, pick)
    expect(race.me.to).toBeCloseTo(0)
    hands.move(race, 2, { x: 450, y: 500 })
    expect(race.me.to).toBeCloseTo(REACH)
  })
  it('two children steer at once, each in its own half', () => {
    const { race, hands } = running(true)
    hands.down(race, 1, { x: 60, y: 500 }, pick)
    hands.down(race, 2, { x: 940, y: 500 }, pick)
    expect([race.me.to, race.other.to]).toEqual([-REACH, REACH])
    hands.move(race, 1, { x: 440, y: 500 })
    expect([race.me.to, race.other.to]).toEqual([REACH, REACH])
    // A finger that strays over the middle still belongs to whoever put it down.
    hands.move(race, 1, { x: 700, y: 500 })
    expect([race.me.to, race.other.to]).toEqual([REACH, REACH])
  })
  it('the finger that landed last steers, and lifting another changes nothing', () => {
    const { race, hands } = running(false)
    hands.down(race, 1, { x: 50, y: 500 }, pick)
    hands.down(race, 2, { x: 950, y: 500 }, pick)
    hands.move(race, 1, { x: 120, y: 500 })
    expect(race.me.to).toBeCloseTo(REACH)
    hands.up(race, 1)
    hands.move(race, 2, { x: 750, y: 500 })
    expect(race.me.to).toBeCloseTo(0)
    hands.up(race, 2)
    expect(hands.busy).toBe(false)
    expect(race.me.finger).toBe(false)
  })
  it('lifting the newer finger gives the runner back to the one still down', () => {
    const { race, hands } = running(false)
    hands.down(race, 1, { x: 50, y: 500 }, pick)
    hands.down(race, 2, { x: 950, y: 500 }, pick)
    hands.up(race, 2)
    expect(race.me.to).toBeCloseTo(-REACH)
    expect(race.me.finger).toBe(true)
    hands.move(race, 1, { x: 250, y: 500 })
    expect(race.me.to).toBeCloseTo(0)
  })
  it('a finger held from one round to the next steers again', () => {
    const { race, hands } = running(true)
    hands.down(race, 2, { x: 750, y: 500 }, pick)
    for (let i = 0; i < 60 * 90 && race.phase === 'run'; i++) { hands.move(race, 2, { x: 750 + (i % 9), y: 500 }); race.advance(1 / 60) }
    race.advance(12)
    race.press({ what: 'track' }, 'me', 0)
    race.advance(6)
    expect(race.phase).toBe('dress')
    race.press({ what: 'bell' }, 'me', 0)
    hands.move(race, 2, { x: 940, y: 500 })
    expect(race.other.to).toBeCloseTo(REACH)
    expect(race.other.finger).toBe(true)
  })
  it('the finger that rang the bell steers once it goes somewhere', () => {
    const race = new Race({ ...freshSave(5), shown: true }), hands = new Hands()
    hands.width = 1000
    hands.down(race, 1, { x: 500, y: 300 }, () => ({ what: 'bell' }))
    expect(race.phase).toBe('run')
    hands.move(race, 1, { x: 503, y: 300 })
    expect(race.me.finger).toBe(false)
    hands.move(race, 1, { x: 800, y: 300 })
    expect(race.me.to).toBeGreaterThan(1)
  })
})
