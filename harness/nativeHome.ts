import type { JamGame } from './contract'
import { coverOf } from './covers'
import type { Demo } from './demos'
import { fillShelves, keyOf } from './shelves'

// The jam's own app (ios/, scheme TadaJam) draws its home in SwiftUI. The page
// then only hands it what is on the shelves, with the address of each picture
// inside the app, and says when it is at home and when a game is open.

export type NativeTile = { key: string; name: string; ages: readonly [number, number]; emoji: string; picture?: string; demo?: true; first?: true }
export type NativeShelf = { id: string; title: string; label: string; tiles: NativeTile[] }
export type NativeCatalog = { shelves: NativeShelf[]; landscape: string }

type Bridge = { nativeHome?: boolean; home?(on: boolean): void; catalog?(json: string): void }
const bridge = (): Bridge | undefined => (globalThis as { tadaNative?: Bridge }).tadaNative

/** Whether the app draws the home itself. */
export const nativeHome = (): boolean => bridge()?.nativeHome === true && typeof bridge()?.home === 'function'

/** Every game and demo on its shelf, as the app's home shows them. */
export function nativeCatalog(games: readonly JamGame[], demos: readonly Demo[], landscape: string): NativeCatalog {
  const gameKeys = new Set(games.map(keyOf))
  return {
    landscape,
    shelves: fillShelves(games, demos).map((shelf) => ({
      id: shelf.id,
      title: shelf.title,
      label: shelf.label,
      tiles: [
        ...shelf.games.map((game): NativeTile => {
          const { key, name, ageBand } = game.cartridge.manifest
          const picture = coverOf(key)
          return { key, name, ages: ageBand, emoji: game.emoji, ...(picture ? { picture } : {}) }
        }),
        ...shelf.demos.map((demo): NativeTile => {
          const picture = coverOf(`first/${demo.key}`)
          return { key: demo.key, name: demo.name, ages: demo.ages, emoji: demo.emoji, demo: true, ...(picture ? { picture } : {}), ...(gameKeys.has(demo.game ?? demo.key) ? { first: true } : {}) }
        }),
      ],
    })),
  }
}

export function tellCatalog(catalog: NativeCatalog): void {
  bridge()?.catalog?.(JSON.stringify(catalog))
}

/** Says whether the page is at home, so the app shows its home or the game. */
export function tellHome(on: boolean): void {
  bridge()?.home?.(on)
}
