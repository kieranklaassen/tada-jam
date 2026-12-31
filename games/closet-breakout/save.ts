import { FEATURES, FEATURE_NAMES, PLANS, standsOut, type Look } from './closets'
import { FIRST_VISIT } from './config'
import { ALL, AJAR, OPEN, SHUT, freshRoom, freshWorld, lost, type Status, type World } from './play'
import type { Rng } from './rng'
import { CLOSETS, CLOTHES, HOUSES, LEVELS } from './rules'

// The saved state: small plain JSON, versioned, read defensively. The closets
// are saved feature by feature, one digit each, and never as a seed. A damaged
// room is laid out again on the same level of the same house.

const STATE_VERSION = 1
export type Saved = { v: number; place: string; house: string; level: number; asking: string; looks: string[]; way: number; plan: number; status: number[]; worn: number[]; bare: number; beaten: boolean; folk: number; shown: boolean; jumped: boolean }

export function serialize(w: World): Saved {
  return {
    v: STATE_VERSION, place: w.place, house: HOUSES[w.house].id, level: w.level, asking: w.room.asking,
    looks: w.room.looks.map((l) => FEATURE_NAMES.map((f) => l[f]).join('')),
    way: w.room.way, plan: w.room.plan, status: [...w.status], worn: [...w.worn], bare: w.bare, beaten: w.beaten, folk: w.folk, shown: w.shown, jumped: w.jumped,
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const whole = (v: unknown, below: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < below

function firstHouse(age: number | null): number {
  let id = FIRST_VISIT[0].house
  if (age !== null) for (const row of FIRST_VISIT) if (age >= row.fromAge) id = row.house
  return Math.max(0, HOUSES.findIndex((h) => h.id === id))
}

/** Whether `raw` was read: only then is the room found as it was left. `anew` says a room was laid out again, which is worth saving. */
export function deserialize(raw: unknown, age: number | null, rng: Rng): { world: World; found: boolean; anew: boolean } {
  if (!isRecord(raw) || raw.v !== STATE_VERSION) return { world: freshWorld(firstHouse(age), rng), found: false, anew: false }
  const known = HOUSES.findIndex((h) => h.id === raw.house)
  const world = freshWorld(known < 0 ? firstHouse(age) : known, rng)
  world.shown = raw.shown === true
  world.jumped = raw.jumped === true
  world.place = raw.place === 'garden' ? 'garden' : 'room'
  const level = whole(raw.level, LEVELS) ? raw.level : 0
  // Any way of asking that some house has here, so that a room saved before the table changed is still found.
  const asking = [...HOUSES.map((h) => h.levels[level][0]), ...(level > 0 ? ['odd' as const] : [])].find((a) => a === raw.asking)
  const n = CLOSETS[level]
  const looks = Array.isArray(raw.looks) ? raw.looks.map(lookOf) : []
  const sound = known >= 0 && asking !== undefined && looks.length === n && looks.every((l) => l !== null) && whole(raw.way, n)
  if (sound) {
    world.level = level
    world.room = { asking, looks: looks as Look[], way: raw.way as number, plan: whole(raw.plan, PLANS) ? raw.plan : 0 }
    const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
    world.status = world.room.looks.map((_, i): Status => { const s = list(raw.status)[i]; return i !== world.room.way && (s === AJAR || s === OPEN) ? s : SHUT })
    world.worn = world.room.looks.map((_, i) => { const s = list(raw.worn)[i]; return world.status[i] === OPEN && whole(s, 1 << CLOTHES.length) ? s : 0 })
    world.folk = whole(raw.folk, 1000) ? raw.folk : 0
    world.bare = whole(raw.bare, ALL + 1) ? raw.bare : 0
  }
  // Out in the garden it wears everything, or nothing.
  if (world.place === 'garden') { world.beaten = raw.beaten === true; world.bare = world.beaten ? ALL : 0; world.worn = world.worn.map(() => 0) }
  // A room nobody could solve, or a goat with nothing left to lose, is a damaged one too.
  const anew = !sound || (world.place === 'room' && lost(world) === ALL) || (asking !== 'still' && (standsOut(world.room).length !== 1 || standsOut(world.room)[0] !== world.room.way))
  if (anew) { freshRoom(world, level, rng); if (world.place === 'room' && world.bare === ALL) world.bare = 0 }
  return { world, found: true, anew }
}

function lookOf(v: unknown): Look | null {
  if (typeof v !== 'string' || v.length !== FEATURE_NAMES.length) return null
  const look = {} as Look
  for (let i = 0; i < v.length; i++) {
    const n = v.charCodeAt(i) - 48, f = FEATURE_NAMES[i]
    if (!whole(n, FEATURES[f])) return null
    look[f] = n
  }
  return look
}
