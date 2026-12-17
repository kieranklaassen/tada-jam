// The Waldorf games: every game whose origin in this repo says so, and no other.
// They are named one by one, so nothing else of the jam gets into the build.
// games.test.ts holds the list to that rule.
import type { JamGame } from '../../harness/contract'
import { game as adventMarket } from '../../games/advent-market'
import { game as barkBoats } from '../../games/bark-boats'
import { game as blockCastle } from '../../games/block-castle'
import { game as boxFort } from '../../games/box-fort'
import { game as breadDay } from '../../games/bread-day'
import { game as darkGarden } from '../../games/dark-garden'
import { game as dressForWeather } from '../../games/dress-for-weather'
import { game as fairyHouse } from '../../games/fairy-house'
import { game as farmMorning } from '../../games/farm-morning'
import { game as flowerTable } from '../../games/flower-table'
import { game as glowPegs } from '../../games/glow-pegs'
import { game as goodnightTeddy } from '../../games/goodnight-teddy'
import { game as icePalace } from '../../games/ice-palace'
import { game as lanternWalk } from '../../games/lantern-walk'
import { game as leafCreatures } from '../../games/leaf-creatures'
import { game as motherHolle } from '../../games/mother-holle'
import { game as mushroomVillage } from '../../games/mushroom-village'
import { game as natureWalk } from '../../games/nature-walk'
import { game as rainbowWorld } from '../../games/rainbow-world'
import { game as sandKingdom } from '../../games/sand-kingdom'
import { game as somethingInTheShoe } from '../../games/something-in-the-shoe'
import { game as tapeTown } from '../../games/tape-town'
import { game as teaTime } from '../../games/tea-time'
import { game as tinyIsland } from '../../games/tiny-island'
import { game as treetopVillage } from '../../games/treetop-village'
import { game as washDay } from '../../games/wash-day'
import { game as wetPaint } from '../../games/wet-paint'
import { game as woolPicture } from '../../games/wool-picture'

// In the order they hang on the wall.
export const games: readonly JamGame[] = [
  adventMarket,
  barkBoats,
  blockCastle,
  boxFort,
  breadDay,
  darkGarden,
  dressForWeather,
  fairyHouse,
  farmMorning,
  flowerTable,
  glowPegs,
  goodnightTeddy,
  icePalace,
  lanternWalk,
  leafCreatures,
  motherHolle,
  mushroomVillage,
  natureWalk,
  rainbowWorld,
  sandKingdom,
  somethingInTheShoe,
  tapeTown,
  teaTime,
  tinyIsland,
  treetopVillage,
  washDay,
  wetPaint,
  woolPicture,
]

const pictures = import.meta.glob<string>(
  [
    '../../harness/covers/advent-market.webp',
    '../../harness/covers/bark-boats.webp',
    '../../harness/covers/block-castle.webp',
    '../../harness/covers/box-fort.webp',
    '../../harness/covers/bread-day.webp',
    '../../harness/covers/dark-garden.webp',
    '../../harness/covers/dress-for-weather.webp',
    '../../harness/covers/fairy-house.webp',
    '../../harness/covers/farm-morning.webp',
    '../../harness/covers/flower-table.webp',
    '../../harness/covers/glow-pegs.webp',
    '../../harness/covers/goodnight-teddy.webp',
    '../../harness/covers/ice-palace.webp',
    '../../harness/covers/lantern-walk.webp',
    '../../harness/covers/leaf-creatures.webp',
    '../../harness/covers/mother-holle.webp',
    '../../harness/covers/mushroom-village.webp',
    '../../harness/covers/nature-walk.webp',
    '../../harness/covers/rainbow-world.webp',
    '../../harness/covers/sand-kingdom.webp',
    '../../harness/covers/something-in-the-shoe.webp',
    '../../harness/covers/tape-town.webp',
    '../../harness/covers/tea-time.webp',
    '../../harness/covers/tiny-island.webp',
    '../../harness/covers/treetop-village.webp',
    '../../harness/covers/wash-day.webp',
    '../../harness/covers/wet-paint.webp',
    '../../harness/covers/wool-picture.webp',
  ],
  { eager: true, query: '?url', import: 'default' },
)

export const keyOf = (game: JamGame): string => game.cartridge.manifest.key

export const pictureOf = (key: string): string | undefined => pictures[`../../harness/covers/${key}.webp`]

export const findGame = (key: string): JamGame | undefined => games.find((game) => keyOf(game) === key)
