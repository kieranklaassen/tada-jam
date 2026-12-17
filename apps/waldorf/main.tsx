import { StrictMode, useCallback, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../harness/harness.css'
import { feel } from '../../harness/haptics'
import { JamShell } from '../../harness/JamShell'
import { Corners } from './Corners'
import { gatherFrames } from './frames'
import { findGame } from './games'
import { Home } from './Home'
import { cutTheCorners } from './pen'
import { soften, soundsLike } from './sound'
import { Surround } from './Surround'
import './waldorf.css'

const currentKey = () => window.location.hash.match(/^#\/play\/([a-z0-9-]+)$/)?.[1] ?? ''

function App() {
  const [key, setKey] = useState(currentKey)

  useEffect(() => {
    const onHash = () => setKey(currentKey())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const open = useCallback((picked: string) => {
    feel('pick')
    window.history.pushState(null, '', `#/play/${picked}`)
    return () => setKey(currentKey())
  }, [])

  const goHome = useCallback(() => {
    feel('pick')
    window.location.hash = ''
  }, [])

  const game = findGame(key)
  // Before the game under it is mounted.
  useMemo(() => soundsLike(key), [key])
  return (
    <>
      {game ? (
        <>
          <JamShell key={key} game={game} onExit={goHome} />
          <Corners key={`${key} bent`} />
        </>
      ) : (
        <Home onOpen={open} />
      )}
      <Surround />
    </>
  )
}

// Before any game is mounted: some keep the pictures they make first, or how they ask for a frame.
gatherFrames(window)
cutTheCorners(CanvasRenderingContext2D.prototype)
cutTheCorners(Path2D.prototype)
soften()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
