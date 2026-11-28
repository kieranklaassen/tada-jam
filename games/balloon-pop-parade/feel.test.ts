import { expect, it } from 'vitest'
import { feelOf } from './feel'

it('a pop is felt when it is heard, and most sounds are only heard', () => {
  expect(feelOf({ voice: 'pop', after: 0 })).toBe('burst')
  expect(feelOf({ voice: 'pop', after: 0.4 })).toBeNull()
  expect(feelOf({ voice: 'rustle', after: 0 })).toBeNull()
})
