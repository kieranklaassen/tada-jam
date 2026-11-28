// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { HapticKind } from './contract'
import { createHaptics, feel, inApp } from './haptics'

const put = (haptics: boolean) => {
  const haptic = vi.fn()
  vi.stubGlobal('tadaNative', { haptics, haptic, felt: vi.fn() })
  return haptic
}
afterEach(() => vi.unstubAllGlobals())

describe('haptics', () => {
  it('is missing in a browser and on a device that cannot be felt', () => {
    expect(inApp()).toBe(false)
    expect(createHaptics(() => true)).toBeUndefined()
    expect(() => feel('pick')).not.toThrow()
    const haptic = put(false)
    expect(inApp()).toBe(true)
    expect(createHaptics(() => true)).toBeUndefined()
    feel('pick')
    expect(haptic).not.toHaveBeenCalled()
  })

  it('reaches the app only while the child is with the game', () => {
    const haptic = put(true)
    let attended = true
    const haptics = createHaptics(() => attended)!
    haptics.play('burst')
    attended = false
    haptics.play('burst')
    expect(haptic.mock.calls).toEqual([['burst']])
  })

  it('passes on only the kinds the contract names', () => {
    const haptic = put(true)
    createHaptics(() => true)!.play('earthquake' as HapticKind)
    expect(haptic).not.toHaveBeenCalled()
  })
})
