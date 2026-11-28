import { expect, it } from 'vitest'
import { feelOf } from './feel'

it('the strongest of what happened is felt, once', () => {
  expect(feelOf(['press.egg', 'egg.set', 'egg.crack'])).toBe('burst')
  expect(feelOf(['set.boot'])).toBe('settle')
  expect(feelOf(['lift'])).toBe('pick')
  expect(feelOf(['press.ground', 'scenery.sheep', 'cry.boot'])).toBeNull()
})
