import type { CSSProperties } from 'react'
import { useLaunch, type Open } from '../../harness/useLaunch'
import { games, keyOf, pictureOf } from './games'

// Every game at once, as a picture of itself in a frame with cut corners. There
// are no words and nothing to choose first: a child points at a picture.

/** Two walls in one: the games over their first versions, both in full rows. */
const columns = (key: string) => (key.startsWith('old-') ? 8 : 9)
const ROWS = Math.ceil(games.reduce((rows, game) => rows + 1 / columns(keyOf(game)), 0) - 0.001)

/**
 * A frame's four cuts, as a clip path. Each is a little longer one way than the
 * other, and no two neighbours match, as if every frame was sawn by hand. They
 * come from the frame's place on the wall, so they are the same on every visit.
 */
export function cuts(place: number): string {
  const cut = (n: number) => 10 + ((place * 7 + n * 5) % 11)
  const [a, b, c, d, e, f, g, h] = Array.from({ length: 8 }, (_, n) => cut(n))
  return `polygon(${a}% 0, ${100 - b}% 0, 100% ${c}%, 100% ${100 - d}%, ${100 - e}% 100%, ${f}% 100%, 0 ${100 - g}%, 0 ${h}%)`
}

export function Home({ onOpen }: { onOpen: Open }) {
  const launch = useLaunch(onOpen, '0px')
  return (
    <ul className="wall" style={{ '--rows': ROWS } as CSSProperties}>
      {games.map((game, place) => {
        const key = keyOf(game)
        const cut = { clipPath: cuts(place) }
        return (
          <li key={key} style={{ '--columns': columns(key) } as CSSProperties}>
            <button type="button" className="wall-frame" data-game={key} aria-label={game.cartridge.manifest.name} style={cut} onClick={(event) => launch(key, event.currentTarget.firstElementChild as HTMLElement)}>
              <span className="wall-picture" style={cut}>
                <img src={pictureOf(key)} alt="" draggable={false} />
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
