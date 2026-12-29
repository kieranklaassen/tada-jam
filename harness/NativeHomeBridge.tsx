import { useEffect } from 'react'
import foxLandscape from './assets/fox-landscape.webp'
import type { JamGame } from './contract'
import { loadDemoCatalog } from './demos'
import { nativeCatalog, tellCatalog } from './nativeHome'

/** The page under the app's own home: it hands the shelves over and draws nothing but paper. */
export function NativeHomeBridge({ games }: { games: readonly JamGame[] }) {
  useEffect(() => {
    let alive = true
    tellCatalog(nativeCatalog(games, [], foxLandscape))
    void loadDemoCatalog().then((groups) => {
      if (alive) tellCatalog(nativeCatalog(games, groups.flatMap((group) => group.demos), foxLandscape))
    })
    return () => {
      alive = false
    }
  }, [games])
  return <div data-native-home="" style={{ position: 'fixed', inset: 0 }} />
}
