import { expect, it } from 'vitest'
import { feelOf, shown } from './feel'

const bump = (what: 'sheep' | 'land', speed: number) => feelOf({ type: 'bump', hidden: false, bump: { what, who: 0, with: 1, speed, at: { x: 0, y: 0 } } })

it('a hard knock and a landing are felt, a nudge is not', () => {
  expect(bump('sheep', 600)).toBe('bump')
  expect(bump('sheep', 60)).toBeNull()
  expect(bump('land', 60)).toBe('settle')
  expect(feelOf({ type: 'burp', who: 0, hidden: false })).toBe('burst')
  expect(feelOf({ type: 'asleep' })).toBeNull()
})

it('what the bed shows of itself is not felt', () => {
  expect(shown({ scene: { kind: 'show', t: 0, who: 0, home: 'left', gone: false }, goHome: null })).toBe(true)
  expect(shown({ scene: null, goHome: { who: 0, home: 'left' } })).toBe(true)
  expect(shown({ scene: null, goHome: null })).toBe(false)
})
