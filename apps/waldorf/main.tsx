import { StrictMode, useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../harness/harness.css'
import { DemoFrame } from '../../harness/DemoFrame'
import { feel } from '../../harness/haptics'
import { JamShell } from '../../harness/JamShell'
import { findGame, firsts } from './games'
import { Home } from './Home'
import { cutTheCorners } from './pen'
import { Surround } from './Surround'
import './waldorf.css'

// A game (#/play/<key>), or a game's first version from the lab (#/demo/<key>).
const currentRoute = () => window.location.hash.match(/^#\/((?:play|demo)\/[a-z0-9-]+)$/)?.[1] ?? ''

function App() {
  const [route, setRoute] = useState(currentRoute)

  useEffect(() => {
    const onHash = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const open = useCallback((picked: string) => {
    feel('pick')
    window.history.pushState(null, '', `#/${picked}`)
    return () => setRoute(currentRoute())
  }, [])

  const goHome = useCallback(() => {
    feel('pick')
    window.location.hash = ''
  }, [])

  const [view, key = ''] = route.split('/')
  const game = view === 'play' ? findGame(key) : undefined
  const first = view === 'demo' && firsts.includes(key)
  return (
    <>
      {game ? <JamShell key={key} game={game} onExit={goHome} /> : first ? <DemoFrame key={key} demoKey={key} onExit={goHome} /> : <Home onOpen={open} />}
      <Surround />
    </>
  )
}

// Before any game is mounted: some keep the pictures they make first.
cutTheCorners(CanvasRenderingContext2D.prototype)
cutTheCorners(Path2D.prototype)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
