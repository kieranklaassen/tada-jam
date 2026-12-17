// The first version of each Waldorf game, which the owner asked for beside the
// game it became. They are still the lab's demos, so this is the one place
// outside the lab that takes any in: a demo and its stage, in the shape the
// jam's shell runs. They are kept as they are.
import { useEffect, useRef } from 'react'
import type { JamGame } from '../../harness/contract'
import { mountStage } from '../../lab/arcade/kit/stage.ts'
import type { Proto } from '../../lab/arcade/kit/types.ts'
import { proto as adventMarket } from '../../lab/arcade/protos/advent-market/index.ts'
import { proto as barkBoats } from '../../lab/arcade/protos/bark-boats/index.ts'
import { proto as blockCastle } from '../../lab/arcade/protos/block-castle/index.ts'
import { proto as boxFort } from '../../lab/arcade/protos/box-fort/index.ts'
import { proto as breadDay } from '../../lab/arcade/protos/bread-day/index.ts'
import { proto as chalkTown } from '../../lab/arcade/protos/chalk-town/index.ts'
import { proto as dressForWeather } from '../../lab/arcade/protos/dress-for-weather/index.ts'
import { proto as fairyHouse } from '../../lab/arcade/protos/fairy-house/index.ts'
import { proto as farmMorning } from '../../lab/arcade/protos/farm-morning/index.ts'
import { proto as flowerTable } from '../../lab/arcade/protos/flower-table/index.ts'
import { proto as goodnightTeddy } from '../../lab/arcade/protos/goodnight-teddy/index.ts'
import { proto as icePalace } from '../../lab/arcade/protos/ice-palace/index.ts'
import { proto as lanternWalk } from '../../lab/arcade/protos/lantern-walk/index.ts'
import { proto as leafCreatures } from '../../lab/arcade/protos/leaf-creatures/index.ts'
import { proto as mushroomVillage } from '../../lab/arcade/protos/mushroom-village/index.ts'
import { proto as natureWalk } from '../../lab/arcade/protos/nature-walk/index.ts'
import { proto as rainbowWorld } from '../../lab/arcade/protos/rainbow-world/index.ts'
import { proto as sandKingdom } from '../../lab/arcade/protos/sand-kingdom/index.ts'
import { proto as teaTime } from '../../lab/arcade/protos/tea-time/index.ts'
import { proto as tinyIsland } from '../../lab/arcade/protos/tiny-island/index.ts'
import { proto as treetopVillage } from '../../lab/arcade/protos/treetop-village/index.ts'
import { proto as washDay } from '../../lab/arcade/protos/wash-day/index.ts'
import { proto as wetPaint } from '../../lab/arcade/protos/wet-paint/index.ts'
import { proto as woolPicture } from '../../lab/arcade/protos/wool-picture/index.ts'

function old(proto: Proto): JamGame {
  function Mount() {
    const host = useRef<HTMLDivElement>(null)
    useEffect(() => {
      const stage = mountStage(host.current!, proto)
      return () => stage.dispose()
    }, [])
    return <div ref={host} style={{ position: 'absolute', inset: 0 }} />
  }
  const { key, name, ages, emoji } = proto.meta
  return { cartridge: { manifest: { key: `old-${key}`, name: `Old ${name}`, ageBand: ages, permissions: [], windowShape: 'full' }, Mount }, emoji }
}

export const oldGames: readonly JamGame[] = [
  adventMarket,
  barkBoats,
  blockCastle,
  boxFort,
  breadDay,
  chalkTown,
  dressForWeather,
  fairyHouse,
  farmMorning,
  flowerTable,
  goodnightTeddy,
  icePalace,
  lanternWalk,
  leafCreatures,
  mushroomVillage,
  natureWalk,
  rainbowWorld,
  sandKingdom,
  teaTime,
  tinyIsland,
  treetopVillage,
  washDay,
  wetPaint,
  woolPicture,
].map(old)
