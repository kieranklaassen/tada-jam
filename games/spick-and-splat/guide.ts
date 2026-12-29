import { LANE, REACH } from './course'
import { REACHES } from './hands'
import type { Race, Target } from './race'
import type { Beat, Spot } from './round'
import { OVER } from './judging'

// What an idle child is shown: one thing that glows, and a hand that does it.
// And the round the game plays by itself on a first visit.

export type Hint = { target: Target; slide: boolean }
/** `nth` is which showing of this idle stretch it is. */
export function hint(race: Race, nth: number): Hint | null {
  if (race.phase === 'dress') {
    // Now and then the hand shows the other way to play.
    if (nth % 2 === 1) return { target: { what: race.saved.two ? 'solo' : 'duel' }, slide: false }
    return { target: race.tried ? { what: 'bell' } : { what: 'hair', of: 'me' }, slide: false }
  }
  if (race.phase === 'run') return race.resting ? { target: { what: 'track' }, slide: true } : null
  return race.over ? { target: { what: 'track' }, slide: false } : null
}

/** Where on the glass the hand goes for a place across the child's run: over the run itself, on the left. */
export const laneSpot = (width: number, height: number, x: number): Spot => ({ x: (width / 4) * (1 + x / (REACHES * REACH)), y: height * 0.8 })
/** The finger's way in a run: from one side of it to the other. */
export const slideOf = (width: number, height: number, k: number): Spot => laneSpot(width, height, LANE * Math.sin(k * Math.PI * 2))

/** `on` is where a thing is on the glass, `lane` where a finger goes for a side of the run. */
export function openingBeats(race: Race, on: (target: Target) => Spot, lane: (x: number) => Spot): Beat[] {
  const at = (d: number) => (): boolean => race.phase !== 'dress' && race.d >= d
  return [
    { wait: 1.4, from: () => on({ what: 'hair', of: 'me' }) },
    { wait: 0.5, from: () => on({ what: 'clothes', of: 'me' }) },
    { wait: 0.7, from: () => on({ what: 'bell' }) },
    { wait: 0, ready: at(3), from: () => lane(0), to: () => lane(-LANE), carry: 0.4 },
    { wait: 0, ready: at(18.5), from: () => lane(-LANE), to: () => lane(LANE), carry: 0.4 },
    { wait: 1.4, ready: () => race.phase === 'judge' && race.t >= OVER, from: () => on({ what: 'track' }) },
  ]
}
