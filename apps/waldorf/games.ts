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

// The first version of a game, the lab's demo it grew from, hung beside it. It plays in a frame of the lab's own page,
// which waldorf:build builds with these demos alone (LAB_ONLY in package.json).
export const firsts: readonly string[] = ['advent-market']

// Taken from this app and not from the jam, whose games have no cut corners: APP=waldorf npm run covers. A first
// version has none either, so its picture is the jam's (harness/covers/first/).
const pictures = import.meta.glob<string>(['./covers/*.webp', './covers/first/*.webp'], { eager: true, query: '?url', import: 'default' })

export const keyOf = (game: JamGame): string => game.cartridge.manifest.key

export const pictureOf = (key: string): string | undefined => pictures[`./covers/${key}.webp`]

export const findGame = (key: string): JamGame | undefined => games.find((game) => keyOf(game) === key)

export const firstPictureOf = (key: string): string | undefined => pictures[`./covers/first/${key}.webp`]
