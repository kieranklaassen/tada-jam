import { StrictMode, useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AppHome, wantsAppHome } from './AppHome'
import { DemoFrame } from './DemoFrame'
import { demoRoute } from './demos'
import { GameList } from './GameList'
import { findGame, games, showcases } from './games'
import { feel, inApp } from './haptics'
import { JamShell } from './JamShell'
import { NativeHomeBridge } from './NativeHomeBridge'
import { nativeHome, tellHome } from './nativeHome'
import './harness.css'

// Asked once: the address keeps `?app` while games open and close by the hash.
const appHome = wantsAppHome()
// Inside the jam's own app the home is drawn in Swift.
const swiftHome = nativeHome()

type Route = { view: 'home' } | { view: 'play' | 'demo'; key: string }

function currentRoute(): Route {
  const match = window.location.hash.match(/^#\/(play|demo)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)
  return match ? { view: match[1] as 'play' | 'demo', key: match[2] } : { view: 'home' }
}

function App() {
  const [route, setRoute] = useState(currentRoute)

  useEffect(() => {
    const onHash = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // The address changes inside the tap; the page changes when the launch has grown, to wherever the address is by then.
  const pick = (hash: string) => {
    feel('pick')
    window.history.pushState(null, '', hash)
    return () => setRoute(currentRoute())
  }

  const goHome = useCallback(() => {
    feel('pick')
    window.location.hash = ''
  }, [])

  const game = route.view === 'play' ? findGame(route.key) : undefined
  const atHome = !(route.view === 'demo' || (route.view === 'play' && game))
  useEffect(() => {
    if (swiftHome) tellHome(atHome)
  }, [atHome])

  if (game && route.view === 'play') return <JamShell key={route.key} game={game} onExit={goHome} />
  if (route.view === 'demo') return <DemoFrame key={route.key} demoKey={route.key} onExit={goHome} />
  if (swiftHome) return <NativeHomeBridge games={games} />
  if (appHome) return <AppHome games={games} onPick={(key) => pick(`#/play/${key}`)} onPickDemo={(key) => pick(demoRoute(key))} />
  // A showcase needs a keyboard, and the app leaves its files out.
  return <GameList games={games} showcases={inApp() ? [] : showcases} onPick={(key) => pick(`#/play/${key}`)} onPickDemo={(key) => pick(demoRoute(key))} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
