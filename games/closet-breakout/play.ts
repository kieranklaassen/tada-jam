import { makeRoom, type Room } from './closets'
import type { Point } from './stage'
import { CORRIDOR, GARDEN, GOAT, LAYOUTS, PORTRAIT, type Layout } from './layout'
import { below, makeRng, type Rng } from './rng'
import { BLEAT_SHARE, CAUGHT_GOES_BACK, CLOTHES, HOUSES, LEVELS, RUN, STIR } from './rules'

// The whole game over attended time, with no drawing and no sound: what a tap
// does, where the goat is, the run, and what is worth saving. The view and the
// voices read it and its events.

export const SHUT = 0, AJAR = 1, OPEN = 2
export type Status = typeof SHUT | typeof AJAR | typeof OPEN

/** What a save holds. */
export type World = {
  place: 'room' | 'garden'
  house: number
  level: number
  room: Room
  status: Status[]
  /** What the monster of each closet took, one bit for each of the clothes. */
  worn: number[]
  /** Decides which monster lives where. */
  folk: number
  /** The first showing has been, and the first jump. */
  shown: boolean
  jumped: boolean
}

export type Event =
  | { type: 'perk' } | { type: 'step' } | { type: 'jump' } | { type: 'land'; hard: boolean } | { type: 'scrape' }
  | { type: 'burst'; closet: number; way: boolean } | { type: 'bleat' } | { type: 'crack'; closet: number } | { type: 'squirm'; closet: number; odd: boolean }
  | { type: 'pop'; closet: number } | { type: 'flee' } | { type: 'hush' } | { type: 'bounce' } | { type: 'trip'; thing: number } | { type: 'take'; piece: number } | { type: 'caught' }
  | { type: 'slam' } | { type: 'through' } | { type: 'stir'; closet: number } | { type: 'tilt' } | { type: 'waddle' } | { type: 'squeeze'; closet: number } | { type: 'outside' } | { type: 'cheer' } | { type: 'knock'; house: number }

type Leg = { x0: number; y0: number; x1: number; y1: number; lasts: number; high: number }
type Aim = { closet: number } | { house: number } | { spot: true }
type Goat = {
  x: number; y: number; face: 1 | -1
  doing: 'stand' | 'run' | 'jump' | 'aim' | 'butt' | 'gasp' | 'flee' | 'enter' | 'drop'
  /** Seconds in what it is doing. */
  for: number
  /** Ground covered, for the legs. */
  ran: number
}

type Thing = { x: number; kind: number; hit: number }
export const THINGS = 5
type Chase = {
  closet: number
  /** How far the goat has come, and where the door is. */
  at: number; length: number
  things: Thing[]
  /** Above the floor, and the speed up. */
  up: number; rise: number
  /** How far behind the monster is. */
  behind: number
  /** Seconds since the last trip, or null. */
  trip: number | null
  phase: 'run' | 'slam' | 'caught'
  for: number
  time: number
  /** Standing still before the first thing, until the first tap ever. */
  waiting: boolean
}

export const TIMES = { aim: 0.24, butt: 0.09, gasp: 0.85, flee: 0.6, enter: 0.5, drop: 0.5, wipe: 0.34, slam: 1.15, caught: 1.5, trip: 0.8, arrive: 1.5, settle: 0.7, showing: 4.2, stir: 0.55 } as const
const FAST = 640
const BEHIND = 330
const JUMP = { rise: 1060, fall: 2900 } as const
const ALL = (1 << CLOTHES.length) - 1

export function freshRoom(world: World, level: number, rng: Rng): void {
  world.level = level
  world.room = makeRoom(world.house, level, Math.floor(rng.next() * 4294967296))
  world.status = world.room.looks.map(() => SHUT)
  world.worn = world.room.looks.map(() => 0)
  world.folk = below(rng, 1000)
}
export function freshWorld(house: number, rng: Rng): World {
  const world: World = { place: 'room', house, level: 0, room: { asking: 'odd', looks: [], way: 0 }, status: [], worn: [], folk: 0, shown: false, jumped: false }
  freshRoom(world, 0, rng)
  return world
}
/** Which of the three monsters lives in a closet, and in which of three coats. */
export const lodger = (world: World, closet: number): { kind: number; coat: number } => {
  const n = (closet * 37 + world.folk) >>> 0
  return { kind: n % 3, coat: Math.floor(n / 3) % 3 }
}
/** What the goat has lost in this room. */
export const lost = (world: World): number => world.worn.reduce((a, b) => a | b, 0)
/** The two houses in the garden: the one before, which is easier, and the next, which is bigger. At either end of the order one of them is the house just left. */
export const housesOutside = (world: World): [number, number] => {
  const big = Math.min(world.house + 1, HOUSES.length - 1)
  return [Math.max(0, Math.min(world.house - 1, big - 1)), big]
}

export class Play {
  readonly world: World
  readonly events: Event[] = []
  /** Set when the world changed in a way worth saving, until the Mount has saved it. */
  changed = false
  goat: Goat = { x: 120, y: 0, face: 1, doing: 'stand', for: 0, ran: 0 }
  chase: Chase | null = null
  /** The dark ring that closes and opens between two places: 0 open, 1 shut. */
  dark = 0
  /** Seconds since the room was entered; the closets pop up in it. Infinity once they stand. */
  arriving = Infinity
  /** Seconds into the first showing, or null. */
  showing: number | null = null
  time = 0
  /** Which closet is stirring and for how long, in a room where all but one do. */
  stirs: number[] = []
  /** Seconds since a closet was last touched, bumped or looked out of. */
  bumped: number[] = []
  tilted = Infinity
  /** Seconds since the finger last landed, whatever it asked for. */
  flicked = Infinity
  bleated = Infinity
  private legs: Leg[] = []
  private leg = 0
  private aim: Aim | null = null
  private wiping: { t: number; then: () => void; done: boolean } | null = null
  private readonly rng: Rng
  private paced = 0
  /** How often the monster of each open closet was touched since the room was entered. */
  pokes: number[] = []
  /** Hops of joy still to come, out in the garden. */
  private cheers = 0
  /** Where the goat goes next, decided and saved as soon as it is certain, and entered in the dark. */
  private next: World | null = null

  constructor(world: World, rng: Rng = makeRng(1), opened = false) {
    this.world = world
    this.rng = rng
    this.settle()
    this.pokes = world.room.looks.map(() => 0)
    // A room found as it was left stands ready. Only a first visit shows anything by itself.
    if (!opened && world.place === 'room' && !world.shown) {
      world.shown = true
      this.changed = true
      this.showing = 0
      this.goat.doing = 'drop'
      this.goat.for = -TIMES.showing
      this.goat.y = -200
    }
  }

  /** What a put-away now should find again. */
  get toSave(): World { return this.next ?? this.world }
  get layout(): Layout { return LAYOUTS[this.world.level] }
  /** The size the goat is drawn at here. */
  get size(): number { return this.chase ? CORRIDOR.goat : this.world.place === 'garden' ? GARDEN.goat : this.layout.goat }
  /** Something is moving that the child is watching. */
  get busy(): boolean { return this.goat.doing !== 'stand' || (this.chase !== null && !this.chase.waiting) || this.wiping !== null || this.arriving < TIMES.arrive || this.showing !== null }
  /** The closet the goat is on its way to. */
  get target(): number { return this.aim && 'closet' in this.aim ? this.aim.closet : -1 }

  private settle(): void {
    const w = this.world
    this.legs = []; this.aim = null; this.chase = null; this.cheers = 0
    this.bumped = w.room.looks.map(() => Infinity)
    this.stirs = w.room.looks.map((_, i) => 1.4 + ((i * 0.618) % 1) * 2.6)
    const y = w.place === 'garden' ? GARDEN.y : this.layout.ledges[this.layout.ledges.length - 1].y
    this.goat = { x: w.place === 'garden' ? 590 : 48 * this.layout.goat, y, face: 1, doing: 'stand', for: 0, ran: 0 }
  }

  // --- the finger ---

  /** The finger lands. The answer starts here, and the act with it. */
  press(at: Point): void {
    this.flicked = 0
    this.cheers = 0
    if (this.wiping) { this.events.push({ type: 'perk' }); return }
    if (this.chase) { this.jump(); return }
    if (this.showing !== null) { this.events.push({ type: 'perk' }); this.endShowing(); return }
    if (this.arriving < TIMES.arrive) { this.arriving = Infinity; this.landNow(); return }
    // Too busy to be sent anywhere, but never deaf.
    if (this.goat.doing === 'gasp' || this.goat.doing === 'flee' || this.goat.doing === 'enter' || this.goat.doing === 'butt') { this.events.push({ type: 'perk' }); return }
    if (this.goat.doing === 'drop') this.landNow()
    if (this.onGoat(at)) { this.bleat(); return }
    if (this.world.place === 'garden') {
      const house = GARDEN.doors.findIndex((d) => Math.abs(at.x - d.x) < d.w / 2 + 20 && at.y > GARDEN.y - d.h - 30 && at.y < GARDEN.y + 30)
      if (house >= 0) { this.events.push({ type: 'perk' }); this.go(GARDEN.doors[house].x, 0, { house }) } else { this.events.push({ type: 'perk' }); this.go(at.x, 0, { spot: true }) }
      return
    }
    const closet = this.closetAt(at)
    if (closet >= 0) {
      this.bumped[closet] = 0
      if (this.world.status[closet] === OPEN) { this.events.push({ type: 'squirm', closet, odd: ++this.pokes[closet] % 2 === 1 }); return }
      this.events.push({ type: 'perk' })
      // Tapped again on the way there: it is going already.
      if (this.target === closet && this.goat.doing !== 'stand') return
      const spot = this.spotFor(closet)
      this.go(spot, this.layout.places[closet].ledge, { closet })
      return
    }
    if (this.world.room.asking === 'portrait' && Math.abs(at.x - PORTRAIT.x) < PORTRAIT.w / 2 && Math.abs(at.y - PORTRAIT.y) < PORTRAIT.h / 2) { this.tilted = 0; this.events.push({ type: 'tilt' }); return }
    const ledges = this.layout.ledges
    let ledge = ledges.findIndex((l) => at.y <= l.y + 12)
    if (ledge < 0) ledge = ledges.length - 1
    this.events.push({ type: 'perk' })
    this.go(this.clearOf(at.x, ledge), ledge, { spot: true })
  }

  /** The nearest place on a ledge where the goat stands in front of as little as can be: a closet behind it cannot be looked at. */
  private clearOf(x: number, ledge: number): number {
    const row = this.layout.places.filter((p) => p.ledge === ledge), half = GOAT.w * this.layout.goat * 0.45, start = 48 * this.layout.goat
    if (row.every((p) => Math.abs(p.x - x) > p.w / 2 + half)) return x
    const spots = row.slice(1).map((p, i) => (p.x + row[i].x) / 2)
    if (row[0].x - row[0].w / 2 > start + half) spots.push(start)
    return spots.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best))
  }

  closetAt(at: Point): number {
    return this.layout.places.findIndex((p) => Math.abs(at.x - p.x) <= p.w / 2 + 8 && at.y <= p.y + 10 && at.y >= p.y - p.h - 8)
  }
  private onGoat(at: Point): boolean {
    const s = this.size
    return this.goat.doing === 'stand' && Math.abs(at.x - this.goat.x) < Math.max(26, GOAT.w * s * 0.42) && at.y < this.goat.y + 6 && at.y > this.goat.y - GOAT.h * s
  }
  /** Beside the closet, on the side the goat comes from, and on the stage. */
  private spotFor(closet: number): number {
    const p = this.layout.places[closet], away = p.w / 2 + GOAT.w * this.layout.goat * 0.4
    const left = p.x - away, right = p.x + away, edge = GOAT.w * this.layout.goat * 0.3
    if (left < edge) return right
    if (right > 1180 - edge) return left
    return Math.abs(this.goat.x - left) <= Math.abs(this.goat.x - right) ? left : right
  }

  private ledgeOf(y: number): number {
    if (this.world.place === 'garden') return 0
    let best = 0
    this.layout.ledges.forEach((l, i) => { if (Math.abs(l.y - y) < Math.abs(this.layout.ledges[best].y - y)) best = i })
    return best
  }

  private go(x: number, ledge: number, aim: Aim): void {
    const g = this.goat, garden = this.world.place === 'garden', edge = GOAT.w * this.size * 0.3
    const tx = Math.min(1180 - edge, Math.max(edge, x))
    const from = this.ledgeOf(g.y), heights = garden ? [GARDEN.y] : this.layout.ledges.map((l) => l.y)
    this.legs = []
    let hx = g.x
    // In the air it lands first, where it was going to.
    if (g.doing === 'jump' && Math.abs(g.y - heights[from]) > 2) { this.legs.push({ x0: g.x, y0: g.y, x1: g.x, y1: heights[from], lasts: 0.12, high: 0 }) }
    const steps = Math.abs(ledge - from), dx = tx - hx, reach = Math.min(Math.abs(dx), steps * 230) * Math.sign(dx)
    const speed = FAST * (0.7 + 0.3 * this.size)
    const run = dx - reach
    if (Math.abs(run) > 3) { this.legs.push({ x0: hx, y0: heights[from], x1: hx + run, y1: heights[from], lasts: Math.abs(run) / speed, high: 0 }); hx += run }
    for (let k = 1; k <= steps; k++) {
      const a = from + (ledge > from ? k - 1 : 1 - k), b = from + (ledge > from ? k : -k), rising = heights[b] < heights[a], gap = Math.abs(heights[b] - heights[a])
      this.legs.push({ x0: hx, y0: heights[a], x1: hx + reach / steps, y1: heights[b], lasts: rising ? 0.4 : 0.34, high: rising ? gap * 0.42 + 26 : 36 })
      hx += reach / steps
    }
    // Nowhere to go: a hop on the spot.
    if (this.legs.length === 0) this.legs.push({ x0: hx, y0: heights[from], x1: tx, y1: heights[from], lasts: 0.36, high: 'spot' in aim ? 46 * this.size : 10 })
    else if ('spot' in aim) this.legs.push({ x0: tx, y0: heights[ledge], x1: tx, y1: heights[ledge], lasts: 0.34, high: 40 * this.size })
    this.aim = aim
    this.leg = 0
    this.startLeg()
  }
  private startLeg(): void {
    const g = this.goat, l = this.legs[0]
    g.doing = l.high > 0 || l.y0 !== l.y1 ? 'jump' : 'run'
    g.for = 0
    if (Math.abs(l.x1 - l.x0) > 2) g.face = l.x1 > l.x0 ? 1 : -1
    if (g.doing === 'jump' && l.high > 12) this.events.push({ type: 'jump' })
  }

  private bleat(): void {
    this.bleated = 0
    this.events.push({ type: 'bleat' })
    if (this.world.place !== 'room') return
    const wrong = this.world.status.map((_, i) => i).filter((i) => i !== this.world.room.way)
    const shut = wrong.filter((i) => this.world.status[i] === SHUT)
    const cracked = this.world.status.filter((x) => x === AJAR).length
    if (wrong.length < 2 || cracked >= Math.ceil(wrong.length * BLEAT_SHARE) || shut.length === 0) return
    const closet = shut[below(this.rng, shut.length)]
    this.world.status[closet] = AJAR
    this.bumped[closet] = 0
    this.events.push({ type: 'crack', closet })
    this.changed = true
  }

  private jump(): void {
    const c = this.chase!
    if (c.phase !== 'run' || c.up > 0.5 || (c.trip !== null && c.trip < 0.45)) { this.events.push({ type: 'perk' }); return }
    c.waiting = false
    if (!this.world.jumped) { this.world.jumped = true; this.changed = true }
    c.rise = JUMP.rise
    c.up = 1
    this.events.push({ type: 'jump' })
  }

  // --- time ---

  advance(step: number): void {
    if (step <= 0) return
    this.time += step
    this.tilted += step
    this.flicked += step
    this.bleated += step
    for (let i = 0; i < this.bumped.length; i++) this.bumped[i] += step
    if (this.wiping) this.wipe(step)
    if (this.chase) { this.run(step); return }
    if (this.wiping && this.wiping.t < TIMES.wipe) return
    if (this.showing !== null) this.show(step)
    if (this.arriving < Infinity) this.arrive(step)
    if (this.world.place === 'room' && this.world.room.asking === 'still') this.stir(step)
    this.move(step)
  }

  private wipe(step: number): void {
    const w = this.wiping!
    w.t += step
    if (!w.done && w.t >= TIMES.wipe) { w.done = true; w.then() }
    this.dark = w.t < TIMES.wipe ? w.t / TIMES.wipe : Math.max(0, 2 - w.t / TIMES.wipe)
    if (w.t >= TIMES.wipe * 2) { this.wiping = null; this.dark = 0 }
  }
  private goDark(then: () => void): void { if (!this.wiping) this.wiping = { t: 0, then, done: false } }

  private show(step: number): void {
    const before = this.showing!
    this.showing = before + step
    const beat = (at: number) => before < at && this.showing! >= at
    for (let i = 0; i < 4; i++) if (beat(0.25 + i * 0.42)) this.events.push({ type: 'waddle' })
    const closet = this.world.room.way === 0 ? 1 : 0
    if (beat(2.3)) { this.events.push({ type: 'squeeze', closet }); this.bumped[closet] = 0 }
    if (beat(3)) this.bumped[closet] = 0
    if (this.showing >= TIMES.showing) this.endShowing()
  }
  private endShowing(): void {
    this.showing = null
    const g = this.goat
    if (g.doing === 'drop') g.for = 0
  }

  private arrive(step: number): void {
    const before = this.arriving
    this.arriving += step
    this.world.room.looks.forEach((_, i) => { const at = this.popsAt(i); if (before < at && this.arriving >= at) this.events.push({ type: 'pop', closet: i }) })
    // They settle a moment after the last is up, and then stand exactly alike.
    if (this.arriving >= TIMES.arrive + TIMES.settle) this.arriving = Infinity
  }
  /** When a closet pops up: every other one first, and then the one beside each. */
  popsAt(closet: number): number {
    const n = this.world.room.looks.length, half = n / 2
    return (closet % 2 === 0 ? 0.1 : 0.72) + (Math.floor(closet / 2) / half) * 0.4
  }

  private stir(step: number): void {
    this.world.room.looks.forEach((_, i) => {
      if (this.world.status[i] !== SHUT || i === this.world.room.way) return
      this.stirs[i] -= step
      if (this.stirs[i] < -TIMES.stir) this.stirs[i] = STIR.from + this.rng.next() * (STIR.to - STIR.from)
      else if (this.stirs[i] <= 0 && this.stirs[i] + step > 0) this.events.push({ type: 'stir', closet: i })
    })
  }

  private landNow(): void {
    const g = this.goat
    g.y = this.world.place === 'garden' ? GARDEN.y : this.layout.ledges[this.layout.ledges.length - 1].y
    g.doing = 'stand'; g.for = 0
    this.events.push({ type: 'land', hard: true })
    if (this.cheers > 0) this.cheer()
  }
  private cheer(): void { this.cheers--; this.events.push({ type: 'cheer' }); this.go(this.goat.x, 0, { spot: true }) }

  private move(step: number): void {
    const g = this.goat
    g.for += step
    if (g.doing === 'drop') {
      const floor = this.world.place === 'garden' ? GARDEN.y : this.layout.ledges[this.layout.ledges.length - 1].y
      const t = Math.max(0, g.for) / TIMES.drop
      g.y = floor - (1 - t * t) * 900
      if (t >= 1) this.landNow()
    } else if (g.doing === 'run' || g.doing === 'jump') {
      let left = step
      while (left > 0 && this.legs.length) {
        const l = this.legs[0], was = l.lasts <= 0 ? 1 : this.leg / l.lasts
        this.leg += left
        const t = l.lasts <= 0 ? 1 : Math.min(1, this.leg / l.lasts)
        g.ran += Math.abs((t - was) * (l.x1 - l.x0))
        g.x = l.x0 + (l.x1 - l.x0) * t
        g.y = l.y0 + (l.y1 - l.y0) * t - 4 * l.high * t * (1 - t)
        if (g.doing === 'run' && Math.floor(g.ran / (46 * this.size)) !== this.paced) { this.paced = Math.floor(g.ran / (46 * this.size)); this.events.push({ type: 'step' }) }
        if (t < 1) break
        left = this.leg - l.lasts
        if (g.doing === 'jump' && l.high > 12) this.events.push({ type: 'land', hard: l.y1 !== l.y0 })
        this.legs.shift()
        this.leg = 0
        if (this.legs.length) this.startLeg()
        else { this.reached(); break }
      }
    } else if (g.doing === 'aim' && g.for >= TIMES.aim) { g.doing = 'butt'; g.for = 0 }
    else if (g.doing === 'butt' && g.for >= TIMES.butt) this.hit()
    else if (g.doing === 'gasp' && g.for >= TIMES.gasp) { g.doing = 'flee'; g.for = 0; g.face = g.face === 1 ? -1 : 1; this.events.push({ type: 'flee' }) }
    else if (g.doing === 'flee') {
      g.x += g.face * step * 900; g.ran += step * 900
      if (g.for >= TIMES.flee) this.goDark(() => this.startChase())
    } else if (g.doing === 'enter' && g.for >= TIMES.enter) this.goDark(() => this.onward())
  }

  private reached(): void {
    const g = this.goat, aim = this.aim
    g.for = 0
    g.doing = 'stand'
    if (!aim || 'spot' in aim) { if (this.cheers > 0) this.cheer(); return }
    if ('house' in aim) {
      g.doing = 'enter'
      this.events.push({ type: 'knock', house: aim.house })
      this.decide((next) => { next.house = housesOutside(next)[aim.house]; next.place = 'room'; freshRoom(next, 0, this.rng) })
      return
    }
    g.face = this.layout.places[aim.closet].x > g.x ? 1 : -1
    g.doing = 'aim'
    this.events.push({ type: 'scrape' })
  }

  private hit(): void {
    const g = this.goat, w = this.world, closet = (this.aim as { closet: number }).closet, way = closet === w.room.way
    this.bumped[closet] = 0
    this.events.push({ type: 'burst', closet, way })
    g.for = 0
    if (way) {
      g.doing = 'enter'
      this.events.push({ type: 'through' })
      this.decide((next) => { if (next.level + 1 < LEVELS) freshRoom(next, next.level + 1, this.rng); else { next.place = 'garden'; next.worn = next.worn.map(() => 0) } })
      return
    }
    g.doing = 'gasp'
    w.status[closet] = OPEN
    this.changed = true
  }

  /** Settles what comes next and has it saved, while what is on the screen plays out. */
  private decide(change: (next: World) => void): void {
    this.next = { ...this.world }
    change(this.next)
    this.changed = true
  }
  private onward(): void {
    Object.assign(this.world, this.next)
    this.next = null
    if (this.world.place === 'room') this.enterRoom()
    else {
      this.settle()
      this.cheers = 3
      this.goat.doing = 'drop'
      this.goat.y = -200
      this.events.push({ type: 'outside' })
    }
  }
  private enterRoom(): void {
    this.settle()
    this.pokes = this.world.room.looks.map(() => 0)
    this.arriving = 0
    // In a still room they all stir at once to begin with, all but one, so that nobody takes it for decoration.
    this.stirs = this.stirs.map(() => STIR.first)
    this.goat.doing = 'drop'
    this.goat.for = -0.5
    this.goat.y = -200
  }

  // --- the run ---

  private startChase(): void {
    const count = RUN.things[this.world.level], things: Thing[] = []
    let x: number = RUN.lead, last = -1
    for (let i = 0; i < count; i++) {
      let kind = below(this.rng, THINGS)
      if (kind === last) kind = (kind + 1) % THINGS
      last = kind
      things.push({ x, kind, hit: -1 })
      x += RUN.apart + this.rng.next() * RUN.spread
    }
    this.chase = { closet: (this.aim as { closet: number }).closet, at: 0, length: x + 120, things, up: 0, rise: 0, behind: BEHIND, trip: null, phase: 'run', for: 0, time: 0, waiting: false }
  }

  private run(step: number): void {
    const c = this.chase!, g = this.goat
    c.time += step
    c.for += step
    if (c.phase === 'slam') { if (c.for >= TIMES.slam) this.goDark(() => this.backInRoom()); return }
    if (c.phase === 'caught') {
      c.at += step * 900
      g.ran += step * 900
      c.behind += step * 700
      if (c.for >= TIMES.caught) this.goDark(() => this.onward())
      return
    }
    const next = c.things.find((t) => t.hit < 0 && t.x > c.at - 40)
    // The first jump of all waits for the finger.
    if (!this.world.jumped && next && next.x - c.at < 175) { if (!c.waiting) { c.waiting = true; this.events.push({ type: 'hush' }) } return }
    const slow = c.trip === null ? 1 : 0.35 + 0.65 * Math.min(1, c.trip / TIMES.trip)
    const before = c.at
    c.at += RUN.speed * slow * step
    g.ran += c.at - before
    if (c.up > 0) {
      c.rise -= JUMP.fall * step
      c.up += c.rise * step
      if (c.up <= 0) { c.up = 0; c.rise = 0; this.events.push({ type: 'land', hard: false }) }
    } else if (Math.floor(g.ran / 78) !== this.paced) { this.paced = Math.floor(g.ran / 78); this.events.push({ type: 'step' }) }
    for (const t of c.things) if (t.hit >= 0) t.hit += step
    if (Math.floor(c.time / 0.52) !== Math.floor((c.time - step) / 0.52)) this.events.push({ type: 'bounce' })
    if (c.trip !== null) {
      const was = c.trip
      c.trip += step
      c.behind = BEHIND - 215 * Math.sin(Math.min(1, c.trip / TIMES.trip) * Math.PI)
      if (was < TIMES.trip / 2 && c.trip >= TIMES.trip / 2 && this.take()) return
      if (c.trip >= TIMES.trip) { c.trip = null; c.behind = BEHIND }
    } else {
      const hit = c.things.find((t) => t.hit < 0 && Math.abs(t.x - c.at) < HIT.reach && c.up < HIT.high)
      if (hit) { hit.hit = 0; c.trip = 0; this.events.push({ type: 'trip', thing: hit.kind }) }
    }
    if (c.at >= c.length && c.trip === null) { c.phase = 'slam'; c.for = 0; c.up = 0; this.events.push({ type: 'slam' }) }
  }

  /** The monster has reached the goat and takes the next piece. True when it was the last. */
  private take(): boolean {
    const c = this.chase!, gone = lost(this.world), piece = CLOTHES.findIndex((_, i) => !(gone & (1 << i)))
    this.world.worn[c.closet] |= 1 << piece
    this.changed = true
    this.events.push({ type: 'take', piece })
    if (lost(this.world) !== ALL) return false
    c.phase = 'caught'; c.for = 0; c.trip = null; c.up = 0
    this.events.push({ type: 'caught' })
    this.decide((next) => freshRoom(next, Math.max(0, next.level - CAUGHT_GOES_BACK), this.rng))
    return true
  }

  private backInRoom(): void {
    this.settle()
    this.events.push({ type: 'land', hard: false })
  }

}

/** A thing trips the goat when its middle is this near and the goat is not this high. */
export const HIT = { reach: 46, high: 62 } as const
