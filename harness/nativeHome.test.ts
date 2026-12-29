import { afterEach, describe, expect, it, vi } from 'vitest'
import type { JamGame } from './contract'
import { nativeCatalog, nativeHome, tellCatalog, tellHome } from './nativeHome'

// What the page hands the jam app's SwiftUI home: every game and demo once, on its shelf.

const game = (key: string, name: string, ageBand: [number, number]): JamGame => ({
  emoji: '🧪',
  cartridge: { manifest: { key, name, ageBand, permissions: [] }, Mount: () => null },
})
const demo = (key: string, extra: object = {}) => ({ key, name: key, emoji: '🎲', ages: [3, 7] as [number, number], pitch: '', question: 'Q?', ...extra })

describe('the app home catalog', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('has every game and demo once, and says which demos are first versions', () => {
    const games = [game('ant-hill', 'Ant Hill', [9, 12]), game('block-castle', 'Block Castle', [3, 7])]
    const catalog = nativeCatalog(games, [demo('sock-race'), demo('pond', { game: 'ant-hill' })], '/assets/land.webp')
    const tiles = catalog.shelves.flatMap((shelf) => shelf.tiles)
    expect(tiles.map((tile) => `${tile.demo ? 'first/' : ''}${tile.key}`).sort()).toEqual(['ant-hill', 'block-castle', 'first/pond', 'first/sock-race'])
    expect(tiles.find((tile) => tile.key === 'pond')).toMatchObject({ demo: true, first: true, ages: [3, 7] })
    expect(tiles.find((tile) => tile.key === 'sock-race')?.first).toBeUndefined()
    expect(catalog.shelves.find((shelf) => shelf.id === 'build')?.tiles.map((tile) => tile.key)).toEqual(['block-castle'])
    expect(catalog.landscape).toBe('/assets/land.webp')
  })

  it('talks to the app only where the app draws the home', () => {
    expect(nativeHome()).toBe(false)
    tellHome(true)
    const home = vi.fn()
    const catalog = vi.fn()
    vi.stubGlobal('tadaNative', { nativeHome: true, home, catalog })
    expect(nativeHome()).toBe(true)
    tellHome(false)
    tellCatalog({ shelves: [], landscape: '' })
    expect(home).toHaveBeenCalledWith(false)
    expect(JSON.parse(catalog.mock.calls[0][0])).toEqual({ shelves: [], landscape: '' })
  })
})
