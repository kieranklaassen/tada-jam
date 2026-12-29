import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import '@fontsource/albert-sans/500.css'
import '@fontsource/albert-sans/700.css'
import foxLandscape from './assets/fox-landscape.webp'
import tadaMark from './assets/tada-mark.svg'
import type { JamGame } from './contract'
import { Cover } from './Cover'
import { loadDemoCatalog, type Demo } from './demos'
import { hush, plop, rattle } from './appSound'
import { AGES, readPrefs, writePrefs } from './prefs'
import { demoMatches, fillShelves, fitsAge, fitsBand, keyOf, matches, type FilledShelf } from './shelves'
import { useLaunch, type Open } from './useLaunch'
import './home.css'
import './app-home.css'

// The home the jam's app shows: one screen, like an app a child opens, not a
// page to read. The games stand in a row that turns sideways under a finger,
// shelf after shelf; the dock at the bottom jumps to a shelf. What a grown-up
// sets (the child's age, a word to look for) is behind a held button.

/** Whether the home should be the app's: inside the app, opened from the home screen, or asked for with `?app`. */
export function wantsAppHome(): boolean {
  if (typeof window === 'undefined') return false
  if ((globalThis as { tadaNative?: unknown }).tadaNative) return true
  if (new URLSearchParams(window.location.search).has('app')) return true
  return window.matchMedia?.('(display-mode: standalone)').matches === true
}

// What was open when a game was picked, so coming home is coming back to the
// same place. It lives as long as the page does and is saved nowhere.
const left = { query: '', scroll: 0, demos: [] as readonly Demo[] }

const HOLD_MS = 900
const NOD_MS = 4000

const pickOne = <T,>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)]

type Tile = { kind: 'game'; game: JamGame } | { kind: 'demo'; demo: Demo; first: boolean }
type Row = { id: string; title: string; label: string; face?: string; emoji: string; tiles: Tile[] }

type Props = { games: readonly JamGame[]; onPick: Open; onPickDemo: Open }

export function AppHome({ games, onPick, onPickDemo }: Props) {
  const [childAge, setChildAge] = useState(() => readPrefs().childAge)
  const [query, setQuery] = useState(left.query)
  const [demos, setDemos] = useState(left.demos)
  const [sheet, setSheet] = useState(false)
  const [current, setCurrent] = useState<string | null>(null)
  const strip = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    void loadDemoCatalog().then((groups) => {
      left.demos = groups.flatMap((group) => group.demos)
      if (alive) setDemos(left.demos)
    })
    return () => {
      alive = false
    }
  }, [])

  const gameKeys = useMemo(() => new Set(games.map(keyOf)), [games])
  const shelves = useMemo(() => fillShelves(games, demos), [games, demos])
  const fitting = useMemo(() => games.filter((game) => fitsAge(game, childAge)), [games, childAge])
  const [featured, setFeatured] = useState<JamGame | undefined>(() => pickOne(fitting) ?? games[0])

  const searching = query.trim() !== ''
  const rows = useMemo(() => {
    const tilesOf = (s: FilledShelf, keep: (fits: boolean) => boolean): Tile[] => [
      ...s.games.filter((game) => keep(fitsAge(game, childAge)) && (!searching || matches(game, query))).map((game): Tile => ({ kind: 'game', game })),
      ...s.demos.filter((demo) => keep(fitsBand(demo.ages, childAge)) && (!searching || demoMatches(demo, query))).map((demo): Tile => ({ kind: 'demo', demo, first: gameKeys.has(demo.game ?? demo.key) })),
    ]
    const faceOf = (tiles: Tile[]) => tiles.find((tile) => tile.kind === 'game')
    const row = (id: string, title: string, label: string, tiles: Tile[]): Row => {
      const face = faceOf(tiles)
      return { id, title, label, tiles, face: face?.kind === 'game' ? keyOf(face.game) : undefined, emoji: face?.kind === 'game' ? face.game.emoji : '🎲' }
    }
    if (searching) return [row('found', 'Found', 'Found', shelves.flatMap((s) => tilesOf(s, () => true)))].filter((r) => r.tiles.length > 0)
    const now = shelves.map((s) => row(s.id, s.title, s.label, tilesOf(s, (fits) => fits)))
    const other = row('other', 'Made for other ages', 'Other ages', shelves.flatMap((s) => tilesOf(s, (fits) => !fits)))
    return [...now, other].filter((r) => r.tiles.length > 0)
  }, [shelves, childAge, gameKeys, query, searching])

  // Back from a game, the row is where it was.
  useLayoutEffect(() => {
    const root = strip.current
    if (!root || !left.scroll) return
    // Snapping would pull it to the start of a shelf; it comes back with the next touch.
    root.style.scrollSnapType = 'none'
    root.scrollTo?.({ left: left.scroll })
    const snap = () => root.style.removeProperty('scroll-snap-type')
    root.addEventListener('pointerdown', snap, { once: true })
    return () => root.removeEventListener('pointerdown', snap)
  }, [])

  // The dock lights the shelf whose pictures fill the left of the screen.
  useEffect(() => {
    const root = strip.current
    if (!root) return
    let frame = 0
    const look = () => {
      frame = 0
      const line = root.scrollLeft + root.clientWidth / 3
      const shelves = [...root.querySelectorAll<HTMLElement>('[data-row]')]
      const here = shelves.filter((element) => element.offsetLeft <= line).pop()
      setCurrent(here?.dataset.row ?? null)
    }
    const onScroll = () => {
      frame ||= window.requestAnimationFrame(look)
    }
    look()
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      root.removeEventListener('scroll', onScroll)
      window.cancelAnimationFrame(frame)
    }
  }, [rows])

  useEffect(() => {
    const quiet = () => document.hidden && hush()
    document.addEventListener('visibilitychange', quiet)
    return () => document.removeEventListener('visibilitychange', quiet)
  }, [])

  // While nothing is touched, a picture in view nods now and then.
  useEffect(() => {
    const root = strip.current
    if (!root || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let last: Element | undefined
    const nod = window.setInterval(() => {
      if (document.hidden) return
      const box = root.getBoundingClientRect()
      const inView = [...root.querySelectorAll('.app-tile')].filter((element) => {
        const rect = element.getBoundingClientRect()
        return rect.left >= box.left && rect.right <= box.right
      })
      last?.classList.remove('is-nodding')
      last = pickOne(inView)
      last?.classList.add('is-nodding')
    }, NOD_MS)
    const still = () => last?.classList.remove('is-nodding')
    root.addEventListener('pointerdown', still)
    return () => {
      window.clearInterval(nod)
      root.removeEventListener('pointerdown', still)
    }
  }, [])

  const leave = useCallback(
    (open: Open): Open => (key) => {
      left.scroll = strip.current?.scrollLeft ?? 0
      return open(key)
    },
    [],
  )
  const launch = useLaunch(useMemo(() => leave(onPick), [leave, onPick]), '28px')
  const launchDemo = useLaunch(useMemo(() => leave(onPickDemo), [leave, onPickDemo]), '28px')

  const goTo = (id: string) => {
    const element = strip.current?.querySelector<HTMLElement>(`[data-row="${id}"]`)
    if (!element || !strip.current) return
    strip.current.scrollTo?.({ left: element.offsetLeft - strip.current.offsetLeft - 24, behavior: 'smooth' })
  }
  const chooseAge = (age: number | null) => {
    setChildAge(age)
    writePrefs({ ...readPrefs(['meadow', 'boring']), childAge: age })
  }
  const search = (text: string) => {
    left.query = text
    setQuery(text)
  }
  const roll = () => {
    rattle()
    setFeatured((was) => pickOne(fitting.filter((game) => game !== was)) ?? was)
  }

  const tile = (t: Tile, index: number) => {
    const order = { '--i': Math.min(index, 14) } as CSSProperties
    if (t.kind === 'game') {
      const key = keyOf(t.game)
      return (
        <li key={key} className="app-tile" style={order}>
          <button type="button" className="app-tile-button" onPointerDown={() => plop(key)} onClick={(event) => launch(key, cover(event.currentTarget))}>
            <Cover id={key} emoji={t.game.emoji} art={t.game.tile} />
            <span className="app-tile-name">{t.game.cartridge.manifest.name}</span>
          </button>
        </li>
      )
    }
    return (
      <li key={`first/${t.demo.key}`} className="app-tile is-first" style={order}>
        <button type="button" className="app-tile-button" aria-label={`${t.demo.name}${t.first ? ', first version' : ''}`} onPointerDown={() => plop(t.demo.key)} onClick={(event) => launchDemo(t.demo.key, cover(event.currentTarget))}>
          <Cover id={`first/${t.demo.key}`} emoji={t.demo.emoji} />
          <span className="app-tile-name">{t.demo.name}</span>
        </button>
      </li>
    )
  }

  return (
    <div className="app" onTouchStart={() => {}}>
      <div className="app-sky" aria-hidden>
        <span className="app-cloud" style={{ '--y': '1%', '--d': '70s', '--s': 0.6 } as CSSProperties} />
        <span className="app-cloud" style={{ '--y': '3%', '--d': '95s', '--s': 0.4, animationDelay: '-50s' } as CSSProperties} />
        <img className="app-land" src={foxLandscape} alt="" draggable={false} />
      </div>

      <p className="app-mark" aria-label="tada.computer jam">
        <img src={tadaMark} alt="" width={30} height={26} />
        <span>jam</span>
      </p>

      <div className="app-strip" ref={strip}>
        <ul className="app-row" aria-label="Games">
          {featured && !searching && (
            <li className="app-tile app-hero" data-row="hero">
              <button type="button" className="app-tile-button" aria-label={`Play ${featured.cartridge.manifest.name}`} onPointerDown={() => plop(keyOf(featured))} onClick={(event) => launch(keyOf(featured), cover(event.currentTarget))}>
                <Cover key={keyOf(featured)} id={keyOf(featured)} emoji={featured.emoji} art={featured.tile} eager />
                <span className="app-hero-play" aria-hidden>
                  <svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor">
                    <path d="M7 4.6v14.8c0 .9 1 1.5 1.8 1l11.6-7.4a1.2 1.2 0 0 0 0-2L8.8 3.6c-.8-.5-1.8.1-1.8 1Z" />
                  </svg>
                </span>
                <span className="app-tile-name">{featured.cartridge.manifest.name}</span>
              </button>
              <button type="button" className="app-dice" aria-label="Another game" onClick={roll}>
                <Dice />
              </button>
            </li>
          )}
          {rows.map((r, rowIndex) => (
            <li key={r.id} className="app-shelf" data-row={r.id}>
              <h2 className="app-shelf-title">{r.title}</h2>
              <ul className="app-shelf-tiles" aria-label={r.title}>
                {r.tiles.map((t, index) => tile(t, rowIndex * 4 + index))}
              </ul>
            </li>
          ))}
          {searching && rows.length === 0 && (
            <li className="app-nothing">
              <button type="button" onClick={() => search('')}>
                Show all games
              </button>
            </li>
          )}
        </ul>
      </div>

      <nav className="app-dock" aria-label="Shelves">
        {rows.map((r) => (
          <button key={r.id} type="button" className="app-dock-pick" aria-current={current === r.id ? 'true' : undefined} onPointerDown={() => plop(r.id)} onClick={() => goTo(r.id)}>
            <Cover id={r.face ?? r.id} emoji={r.emoji} eager />
            <span className="app-dock-label">{r.label}</span>
          </button>
        ))}
      </nav>

      <HoldButton onHeld={() => setSheet(true)} />

      {sheet && (
        <div className="app-sheet-backdrop" onClick={() => setSheet(false)} onKeyDown={(event) => event.key === 'Escape' && setSheet(false)}>
          <section className="app-sheet" role="dialog" aria-label="For grown-ups" onClick={(event) => event.stopPropagation()}>
            <header className="app-sheet-head">
              <h2>For grown-ups</h2>
              <button type="button" className="app-sheet-done" onClick={() => setSheet(false)}>
                Done
              </button>
            </header>
            <input className="app-search" type="search" placeholder="Find a game" aria-label="Find a game by name" value={query} onChange={(event) => search(event.target.value)} />
            <fieldset className="app-ages">
              <legend>Playing today</legend>
              {AGES.map((age) => (
                <label key={String(age)} className="app-age">
                  <input type="radio" name="app-age" checked={childAge === age} onChange={() => chooseAge(age)} aria-label={age === null ? 'any age' : `age ${age}`} />
                  <span aria-hidden>{age ?? 'any'}</span>
                </label>
              ))}
            </fieldset>
          </section>
        </div>
      )}
    </div>
  )
}

const cover = (button: HTMLElement) => button.querySelector<HTMLElement>('.home-cover') ?? button

/** The grown-ups' way in: a press held for a moment, so a child's tap does nothing. */
function HoldButton({ onHeld }: { onHeld: () => void }) {
  const timer = useRef<number | undefined>(undefined)
  const [holding, setHolding] = useState(false)
  const stop = () => {
    window.clearTimeout(timer.current)
    setHolding(false)
  }
  const start = () => {
    setHolding(true)
    timer.current = window.setTimeout(() => {
      setHolding(false)
      onHeld()
    }, HOLD_MS)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <button
      type="button"
      className={`app-hold${holding ? ' is-holding' : ''}`}
      aria-label="For grown-ups, hold"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && onHeld()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
      </svg>
    </button>
  )
}

function Dice() {
  return (
    <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden>
      <rect x="3" y="3" width="26" height="26" rx="7" fill="#fff" stroke="currentColor" strokeWidth="2.4" />
      {[
        [10, 10],
        [22, 10],
        [16, 16],
        [10, 22],
        [22, 22],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.6" fill="currentColor" />
      ))}
    </svg>
  )
}
