import { REACH } from './course'
import { TAP_SLOP, type Point } from './input'
import type { Side } from './judging'
import type { Race, Target } from './race'

// Fingers, as many as there are. At the start and at the end each one answers
// for itself. In a run a finger steers whoever's half of the glass it is on:
// with two children the left half is the left runner's and the right half the
// right one's, and against the iPad both halves are the child's. The middle of
// a half covers the whole run, so nobody has to reach.

/** How much of a half a finger crosses to take a runner from edge to edge: the middle two thirds. */
export const REACHES = 1.5

/** `half` is the half it landed on in a run; the finger that rang the bell, in the middle, has the whole glass. */
type Finger = { side: Side; half: Side | null; at: Point; from: Point; /** It has something to do with the running. */ steers: boolean }

export class Hands {
  private readonly fingers = new Map<number, Finger>()
  /** The finger that steers each runner: the one that landed last. */
  private readonly on: Record<Side, number | null> = { me: null, rival: null }
  width = 1

  get busy(): boolean { return this.fingers.size > 0 }

  sideOf(x: number): Side { return x < this.width / 2 ? 'me' : 'rival' }
  /** Where in the run a finger is, by the half it landed on. */
  place(half: Side | null, x: number): number {
    const u = half === null ? x / this.width : x / (this.width / 2) - (half === 'me' ? 0 : 1)
    return Math.max(-REACH, Math.min(REACH, (u * 2 - 1) * REACHES * REACH))
  }

  down(race: Race, id: number, at: Point, pick: (at: Point) => Target): void {
    const half = this.sideOf(at.x), side: Side = race.saved.two ? half : 'me', running = race.phase === 'run'
    this.fingers.set(id, { side, half: running || race.saved.two ? half : null, at, from: at, steers: running })
    if (running) this.on[side] = id
    race.press(running ? { what: 'track' } : pick(at), side, this.place(half, at.x))
  }

  move(race: Race, id: number, at: Point): void {
    const finger = this.fingers.get(id)
    if (!finger) return
    finger.at = at
    // The finger that rang the bell stays on the glass. It steers once it has gone somewhere.
    if (!finger.steers && race.phase === 'run' && Math.hypot(at.x - finger.from.x, at.y - finger.from.y) > TAP_SLOP) {
      finger.steers = true
      this.on[finger.side] = id
      race.press({ what: 'track' }, finger.side, this.place(finger.half, at.x))
      return
    }
    if (!finger.steers || this.on[finger.side] !== id) return
    const x = this.place(finger.half, at.x)
    // A finger that stayed on the glass from the last round takes hold again.
    if (race.phase === 'run' && !race.runner(finger.side).finger) race.press({ what: 'track' }, finger.side, x)
    else race.steer(finger.side, x)
  }

  /** A lift, and a finger the browser took away: the runner goes on where it was heading. */
  up(race: Race | null, id: number): void {
    const finger = this.fingers.get(id)
    this.fingers.delete(id)
    if (!finger || this.on[finger.side] !== id) return
    // Another finger that was steering and is still down has the runner back.
    const still = [...this.fingers].reverse().find(([, other]) => other.steers && other.side === finger.side)
    this.on[finger.side] = still ? still[0] : null
    if (still) race?.steer(finger.side, this.place(still[1].half, still[1].at.x))
    else race?.letGo(finger.side)
  }

  clear(): void { this.fingers.clear(); this.on.me = this.on.rival = null }
}
