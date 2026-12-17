import type { CSSProperties } from 'react'
import { useLaunch, type Open } from '../../harness/useLaunch'
import { firstPictureOf, firsts, games, keyOf, pictureOf } from './games'

// Every game at once, as a picture of itself in a frame with cut corners. There
// are no words and nothing to choose first: a child points at a picture.

const COLUMNS = 7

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

type Frame = { route: string; name: string; picture: string | undefined }

/** What hangs on the wall, as the address each opens: every game, and a game's first version right after it. */
export const frames: readonly Frame[] = games.flatMap((game) => {
  const key = keyOf(game)
  const name = game.cartridge.manifest.name
  const own = { route: `play/${key}`, name, picture: pictureOf(key) }
  return firsts.includes(key) ? [own, { route: `demo/${key}`, name: `${name}, the first one`, picture: firstPictureOf(key) }] : [own]
})

export function Home({ onOpen }: { onOpen: Open }) {
  const launch = useLaunch(onOpen, '0px')
  return (
    <ul className="wall" style={{ '--columns': COLUMNS, '--rows': Math.ceil(frames.length / COLUMNS) } as CSSProperties}>
      {frames.map(({ route, name, picture }, place) => {
        const cut = { clipPath: cuts(place) }
        return (
          <li key={route}>
            <button type="button" className="wall-frame" data-game={route} aria-label={name} style={cut} onClick={(event) => launch(route, event.currentTarget.firstElementChild as HTMLElement)}>
              <span className="wall-picture" style={cut}>
                <img src={picture} alt="" draggable={false} />
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
