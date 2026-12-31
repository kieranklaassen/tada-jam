import { NIGHT, Stamps, mist, oval, type Ctx } from './airbrush'
import { FEATURE_NAMES, type Look } from './closets'
import { CLOSET_BOX, DOORS, PLANK_BOX, SHADE_BOX, crackAt, paintAjar, paintOpen, paintPlank, paintShade, paintShut } from './closetArt'
import { drawGoat, makeGoat, type GoatPose } from './goat'
import { handPose, type Guidance, type HandPose } from './guidance'
import type { Point } from './stage'
import { CORRIDOR, GARDEN, GROUND, PORTRAIT } from './layout'
import { drawMonster, makeMonsters, type MonsterPose } from './monsters'
import { AJAR, ALL, HOLE, LAMP, OPEN, SHUT, THINGS, TIMES, housesOutside, lodger, lost, type Event, type Play } from './play'
import { EXIT_BOX, FRAME_BOX, HALL, HAND_BOX, HOLE_W, THING_BOX, WISH_BOX, paintExit, paintFrame, paintGarden, paintHall, paintHand, paintHole, paintLow, paintRoom, paintThing, paintWish, holeBox, lampBox, type View as Seen } from './scenery'

// Draws the game as it stands. It reads the play and never changes it. All that
// can be painted ahead is painted when a room is entered or the surface is
// sized; a frame only stamps, and strokes what bends.

const clamp = (t: number) => Math.max(0, Math.min(1, t))
const ease = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k) }
/** Springs past its end and settles. */
const spring = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-7 * t) * Math.cos(13 * t))
const nameOf = (look: Look) => FEATURE_NAMES.map((f) => look[f]).join('')

const PIECES = ['hat', 'coat', 'trousers'] as const
type Plank = { x: number; y: number; vx: number; vy: number; turn: number; spin: number; floor: number; age: number; color: number; size: number }
/** How high over the corridor's floor the low lamp ends: just over the goat's head. */
const LOW = 206
/** The most a frame may stamp. */
export const STAMP_LIMIT = 190

export class View {
  readonly stamps = new Stamps()
  private seen: Seen = [0, 0, 1180, 820]
  private room: unknown = null
  /** Sized since the room was painted. */
  private stale = true
  private planks: Plank[] = []
  private flying: { piece: number; age: number } | null = null
  private n = 0
  private finger: Point = { x: 590, y: 400 }
  private house = -1
  private outside = ''
  private petals = Infinity
  private readonly hand: HandPose = { travel: 0, press: 0, opacity: 0 }

  sized(scale: number, x: number, y: number, w: number, h: number): void {
    this.seen = [x, y, w, h]
    this.stamps.clear(scale)
    this.stale = true
    this.house = -1
    this.outside = ''
    const s = this.stamps
    for (let i = 0; i < THINGS; i++) s.make(`thing${i}`, THING_BOX, 1.15, (c) => paintThing(c, i))
    const low = y + h - CORRIDOR.y + 2, long = CORRIDOR.y - LOW - y
    s.make('hole', holeBox(low), 1.4, (c) => paintHole(c, low)); s.make('low', lampBox(long), 1, (c) => paintLow(c, long))
    s.make('exit', EXIT_BOX, 1.1, (c) => paintExit(c, false)); s.make('exitDoor', EXIT_BOX, 1.1, (c) => paintExit(c, true))
    s.make('wish', WISH_BOX, 1.1, paintWish)
    s.make('hand', HAND_BOX, 1.2, paintHand)
    s.make('frame', FRAME_BOX, 1, paintFrame)
    s.make('shade', SHADE_BOX, 1.4, paintShade)
    s.make('glow', [-120, -120, 240, 240], 0.5, (c) => mist(c, 0, 0, 118, '#fff3a0', 1))
    DOORS.forEach((color, i) => s.make(`plank${i}`, PLANK_BOX, 1.3, (c) => paintPlank(c, color)))
    const all = [0, 1, 2].flatMap((kind) => [0, 1, 2].map((coat) => ({ kind, coat })))
    // The corridor is where the goat and the monsters are largest; every place draws them from these.
    makeGoat(s, CORRIDOR.goat)
    makeMonsters(s, 2, all)
  }

  /** Paints the corridor and the garden of a house, once, behind the dark in which it is entered. */
  private moveIn(p: Play): void {
    const { house, beaten } = p.world, s = this.stamps, [, y, , h] = this.seen
    if (this.house !== house) { this.house = house; s.drop('hall'); s.make('hall', [0, y, HALL, h], 1, (c) => paintHall(c, y, h, house)) }
    const outside = `${house} ${beaten}`
    if (this.outside !== outside) { this.outside = outside; s.drop('garden'); s.make('garden', this.seen, 1, (c) => paintGarden(c, this.seen, housesOutside(p.world), beaten)) }
  }
  /** Paints what a room needs, once. */
  private enter(p: Play): void {
    const { room, level } = p.world, s = this.stamps, size = p.layout.size
    if (this.room === room && !this.stale) return
    if (this.room !== room) this.planks = []
    this.room = room
    this.stale = false
    s.drop('room'); s.drop('shut'); s.drop('ajar'); s.drop('open'); s.drop('way')
    s.make('room', this.seen, 1, (c) => paintRoom(c, this.seen, level, p.world.house, p.layout))
    for (const look of room.looks) {
      const n = nameOf(look)
      s.make(`shut${n}`, CLOSET_BOX, size, (c) => paintShut(c, look)); s.make(`ajar${n}`, CLOSET_BOX, size, (c) => paintAjar(c, look)); s.make(`open${n}`, CLOSET_BOX, size, (c) => paintOpen(c, look, false))
    }
    s.make('way', CLOSET_BOX, size, (c) => paintOpen(c, room.looks[room.way], true))
  }

  look(at: Point): void { this.finger = at }

  notice(e: Event, p: Play): void {
    if (e.type === 'burst') {
      const at = p.layout.places[e.closet], size = p.layout.size, side = Math.sign(at.x - p.goat.x)
      for (let i = 0; i < 9; i++) {
        this.n++
        const r = (k: number) => ((this.n * k) % 1 + 1) % 1
        this.planks.push({ x: at.x + (r(0.618) - 0.5) * 110 * size, y: at.y - (70 + r(0.414) * 140) * size, vx: (side * (60 + r(0.732) * 420) - r(0.271) * 160) * (0.5 + size / 2), vy: -(260 + r(0.337) * 520) * (0.6 + size / 2), turn: r(0.9) * 6, spin: (r(0.55) - 0.5) * 22, floor: at.y - 5 * size, age: 0, color: p.world.room.looks[e.closet].door, size: size * (0.6 + r(0.21) * 0.6) })
      }
    } else if (e.type === 'take') this.flying = { piece: e.piece, age: 0 }
    else if (e.type === 'outside') this.petals = 0
  }

  advance(step: number): void {
    this.petals += step
    for (const k of this.planks) {
      k.age += step
      if (k.y >= k.floor && Math.abs(k.vy) < 60) { k.vx = 0; k.vy = 0; continue }
      k.vy += 2300 * step; k.x += k.vx * step; k.y += k.vy * step; k.turn += k.spin * step
      if (k.y >= k.floor) { k.y = k.floor; k.vy *= -0.42; k.vx *= 0.6; k.spin *= 0.45; if (Math.abs(k.vy) < 60) { k.vy = 0; k.vx = 0; k.turn = Math.round(k.turn / Math.PI) * Math.PI } }
    }
    this.planks = this.planks.filter((k) => k.age < 3)
    if (this.flying) { this.flying.age += step; if (this.flying.age > 0.4) this.flying = null }
  }

  draw(c: Ctx, p: Play | null, guidance: Guidance | null): void {
    this.stamps.stamped = 0
    if (!p) { c.fillStyle = NIGHT; c.fillRect(...this.seen); return }
    this.moveIn(p)
    let eye: Point
    if (p.chase) eye = this.corridor(c, p)
    else if (p.world.place === 'garden') eye = this.garden(c, p, guidance)
    else eye = this.inRoom(c, p, guidance)
    if (p.dark > 0) {
      // As large as it takes to clear the farthest corner, also when the goat is off the stage.
      const [x, y, w, h] = this.seen, far = Math.hypot(Math.max(eye.x - x, x + w - eye.x), Math.max(eye.y - y, y + h - eye.y)) * (1 - ease(p.dark))
      c.fillStyle = NIGHT; c.beginPath(); c.rect(x, y, w, h); oval(eye.x, eye.y, Math.max(0.01, far))(c); c.fill('evenodd')
    }
  }

  private put(c: Ctx, name: string, x: number, y: number, s = 1, turn = 0, sy = s): void {
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(s, sy); this.stamps.put(c, name); c.restore()
  }

  // --- the room ---

  private inRoom(c: Ctx, p: Play, guidance: Guidance | null): Point {
    this.enter(p)
    const w = p.world, l = p.layout, g = p.goat, size = l.size
    this.put(c, 'room', 0, 0)
    if (w.room.asking === 'portrait') this.portrait(c, p)
    const glow = p.busy ? 0 : guidance?.glow ?? 0
    if (glow > 0) { c.save(); c.globalAlpha = glow * (0.5 + 0.12 * Math.sin(p.time * 3)); l.places.forEach((at, i) => { if (w.status[i] !== OPEN) this.put(c, 'glow', at.x, at.y - at.h * 0.52, size * 1.05, 0, size * 1.45) }); c.restore() }
    const outside = g.doing === 'gasp' || g.doing === 'flee' ? p.target : -1
    const through = g.doing === 'enter' ? p.target : -1
    l.places.forEach((at, i) => {
      const since = p.arriving - p.popsAt(i), look = w.room.looks[i], name = nameOf(look)
      if (since <= 0) return
      let x = at.x, y = at.y, s = size, sy = size, turn = 0
      if (p.arriving < TIMES.arrive + TIMES.settle) {
        // Each second closet comes out of the one before it.
        const t = spring(since * 1.2), from = i % 2 ? l.places[i - 1] : at
        x = from.x + (at.x - from.x) * Math.min(1, ease(since * 5)); y = from.y + (at.y - from.y) * Math.min(1, ease(since * 5))
        s = size * Math.max(0.05, 2 - t) * Math.min(1, since * 12); sy = size * Math.max(0.05, t)
      }
      const bump = p.bumped[i]
      if (bump < 0.7) turn += Math.sin(bump * 34) * 0.06 * Math.exp(-bump * 6) * Math.min(1, 0.5 + 0.5 / size)
      if (w.room.asking === 'still' && p.stirs[i] <= 0 && w.status[i] === SHUT) { const t = -p.stirs[i] / TIMES.stir; turn += Math.sin(t * Math.PI * 6) * 0.055 * Math.sin(t * Math.PI); y -= Math.abs(Math.sin(t * Math.PI * 3)) * 7 * size }
      const showing = this.squeeze(p, i)
      if (showing) { s *= showing.wide; sy *= showing.tall }
      this.put(c, 'shade', at.x, at.y - 1, size * 1.9, 0, size * 1.3)
      const state = through === i ? 'way' : w.status[i] === OPEN || showing?.open ? `open${name}` : w.status[i] === AJAR ? `ajar${name}` : `shut${name}`
      this.put(c, state, x, y, s, turn, sy)
      if (w.status[i] === AJAR) this.crack(c, p, i)
      if (w.status[i] === OPEN && outside !== i) this.atHome(c, p, i)
    })
    this.stage(c, p)
    if (outside >= 0) this.letOut(c, p, outside)
    const eye = through >= 0 ? this.goThrough(c, p, l.places[through].x, l.places[through].y - 64 * size, size) : this.standing(c, p)
    for (const k of this.planks) { c.save(); c.globalAlpha = clamp((3 - k.age) * 2); this.put(c, `plank${k.color}`, k.x, k.y, k.size, k.turn); c.restore() }
    // What it is all for, until the first door breaks: the goat is thinking of it.
    if (w.level === 0 && !p.busy && g.x < 130 && w.status.every((s) => s === SHUT)) this.put(c, 'wish', 98, 440 + Math.sin(p.time * 1.7) * 4, 1 + Math.sin(p.time * 2.3) * 0.015)
    if (guidance && !p.busy) this.show(c, p, guidance)
    return eye
  }

  private portrait(c: Ctx, p: Play): void {
    const wrong = p.world.room.way === 0 ? 1 : 0, who = lodger(p.world, wrong), look = p.world.room.looks[wrong]
    const swing = p.tilted < 3 ? Math.sin(p.tilted * 6) * 0.22 * Math.exp(-p.tilted * 1.4) : 0
    c.save(); c.translate(PORTRAIT.x, PORTRAIT.y - PORTRAIT.h / 2 - 34); c.rotate(swing)
    c.strokeStyle = NIGHT; c.lineWidth = 3; c.beginPath(); c.moveTo(-60, 34); c.lineTo(0, 0); c.lineTo(60, 34); c.stroke()
    c.fillStyle = '#ffe28a'; c.beginPath(); oval(0, 0, 6)(c); c.fill()
    c.translate(0, 34 + PORTRAIT.h / 2)
    this.stamps.put(c, 'frame')
    // The monster and its own closet, side by side: this is where they live.
    this.put(c, `shut${nameOf(look)}`, -38, 76, 0.58)
    c.translate(62, 78); c.scale(0.6, 0.6)
    drawMonster(c, this.stamps, who.kind, who.coat, this.pose(p, { look: [-0.7, 0.1] }))
    c.restore()
  }

  private pose(p: Play, more: Partial<MonsterPose> = {}): MonsterPose {
    const blink = (p.time * 0.27) % 1 > 0.965 ? 0.1 : 1
    return { gait: 0, walking: false, look: [0, 0], open: blink, pupil: 1, poked: 0, heard: 0, reach: 0, time: p.time, ...more }
  }
  /** Towards the goat, or the finger, from a place. */
  private towards(x: number, y: number, to: Point): [number, number] {
    const dx = to.x - x, dy = to.y - y, d = Math.max(60, Math.hypot(dx, dy))
    return [dx / d, dy / d]
  }

  private atHome(c: Ctx, p: Play, i: number): void {
    const at = p.layout.places[i], size = p.layout.size, who = lodger(p.world, i), poke = p.bumped[i], odd = p.pokes[i] % 2 === 1
    const heard = p.bleated < 1.1 ? Math.sin(clamp(p.bleated / 1.1) * Math.PI) : 0
    c.save(); c.translate(at.x, at.y - 63 * size); c.scale(size * 1.06, size * 1.06)
    drawMonster(c, this.stamps, who.kind, who.coat, this.pose(p, {
      look: this.towards(at.x, at.y - at.h / 2, { x: p.goat.x, y: p.goat.y - 60 }), pupil: who.kind === 0 && odd ? 1.45 : 1,
      poked: who.kind === 1 ? (odd ? ease(poke * 5) : 1 - ease(poke * 5)) : clamp(1 - poke) * (odd ? 1 : -1), heard, open: who.kind === 0 && heard > 0.3 ? 0 : 1,
    }), p.world.worn[i])
    c.restore()
  }

  private crack(c: Ctx, p: Play, i: number): void {
    const at = p.layout.places[i], size = p.layout.size, x = at.x + crackAt(p.world.room.looks[i]) * size, y = at.y - 142 * size
    const [lx, ly] = this.towards(x, y, { x: p.goat.x, y: p.goat.y - 60 }), open = (p.time * 0.31 + i * 0.37) % 1 > 0.95 ? 0.1 : 1
    c.fillStyle = '#fff'; c.beginPath(); oval(x, y, 12 * size, 14 * size * open)(c); c.fill()
    if (open < 1) return
    c.fillStyle = NIGHT; c.beginPath(); oval(x + lx * 5 * size, y + ly * 5 * size, 5.5 * size, 7 * size)(c); c.fill()
  }

  /** The first showing: a monster waddles across, squeezes into its closet and pulls the door to. */
  private squeeze(p: Play, i: number): { wide: number; tall: number; open: boolean } | null {
    const t = p.showing, home = p.world.room.way === 0 ? 1 : 0
    if (t === null || i !== home) return null
    const b = clamp((t - 2.3) / 0.7), bulge = Math.sin(b * Math.PI * 3) * (1 - b) * 0.12
    return { wide: 1 + bulge, tall: 1 - bulge * 0.6, open: t > 1.7 && t < 2.3 }
  }
  private stage(c: Ctx, p: Play): void {
    const t = p.showing
    if (t === null || t > 2.3) return
    const home = p.world.room.way === 0 ? 1 : 0, at = p.layout.places[home], who = lodger(p.world, home), side = home === 0 ? -1 : 1
    const walk = ease(t / 1.9), start = 590 + side * 720, into = clamp((t - 1.9) / 0.4), size = 1.75 * (1 - 0.12 * into)
    c.save(); c.translate(start + (at.x - start) * walk, GROUND - into * 60 * p.layout.size); c.scale(size, size)
    drawMonster(c, this.stamps, who.kind, who.coat, this.pose(p, { walking: walk < 1, gait: t * 2.4, look: t > 1.2 && t < 1.7 ? [0, 0] : [-side * 0.8, 0] }))
    c.restore()
  }

  /** The monster that was let out: up with a stretch, and after the goat. */
  private letOut(c: Ctx, p: Play, i: number): void {
    const at = p.layout.places[i], g = p.goat, who = lodger(p.world, i), size = p.layout.goat * 1.12, fleeing = g.doing === 'flee'
    const out = spring(g.for * 1.5), x = fleeing ? at.x + g.face * (g.for * g.for) * 900 : at.x, y = at.y - (fleeing ? 0 : 62 * p.layout.size * (1 - clamp(g.for * 3)))
    c.save(); c.translate(x, y); c.scale(size * (fleeing ? 1 : 0.5 + 0.5 * (2 - out)), size * (fleeing ? 1 : 0.4 + 0.6 * out))
    drawMonster(c, this.stamps, who.kind, who.coat, this.pose(p, { look: this.towards(at.x, at.y - 80, { x: g.x, y: g.y - 60 }), pupil: fleeing ? 1 : 0.7, reach: fleeing ? 0.5 : clamp(g.for * 2 - 0.8), walking: fleeing, gait: g.for * 3 }))
    c.restore()
  }

  // --- the goat ---

  private goatPose(p: Play): GoatPose {
    const g = p.goat, t = g.for, stride = (g.ran / (64 * p.size)) * Math.PI
    const look = this.towards(g.x, g.y - 90 * p.size, this.finger)
    const pose: GoatPose = { up: 0, squash: 1 + Math.sin(p.time * 2.6) * 0.012, lean: 0, legs: [0, 0], arms: 0.12 + Math.sin(p.time * 2.6) * 0.04, head: 0, nod: Math.sin(p.time * 2.6) * 0.8, ear: p.flicked < 0.25 ? Math.sin((p.flicked / 0.25) * Math.PI) * 1.2 : Math.sin(p.time * 1.1) > 0.94 ? 0.5 : 0, look: [Math.max(-0.4, look[0] * g.face), look[1]], wide: (p.time * 0.23) % 1 > 0.965 ? 0.1 : 1, mouth: 'shut' }
    // Without its hat, or worse, it keeps looking down at itself.
    if (g.doing === 'stand' && lost(p.world) && (p.time * 0.21) % 1 > 0.72) { pose.look = [0.1, 1]; pose.head = 0.24; pose.arms = 0.7 }
    if (g.doing === 'stand' && p.world.beaten) { pose.mouth = 'small'; pose.arms = 0.9 + Math.sin(p.time * 20) * 0.05; pose.legs = [0.14, -0.14]; if ((p.time * 0.3) % 1 < 0.6) { pose.look = [0.1, 1]; pose.head = 0.24 } }
    if (g.doing === 'stand' && t < 0.3) pose.squash -= Math.sin(clamp(t / 0.3) * Math.PI) * 0.12
    if (g.doing === 'run' || g.doing === 'flee') { pose.legs = [Math.sin(stride) * 0.75, -Math.sin(stride) * 0.75]; pose.arms = Math.sin(stride) * 0.8; pose.lean = 0.16; pose.up = Math.abs(Math.sin(stride)) * 7; pose.ear = 0.5 }
    if (g.doing === 'jump' || g.doing === 'drop') { pose.legs = [0.7, -0.5]; pose.arms = 2.2; pose.squash = 1.08; pose.ear = 0.9; pose.look = [0.3, g.doing === 'drop' ? 0.8 : -0.4]; if (g.doing === 'drop') { pose.wide = 1.3; pose.mouth = 'wide' } if (p.world.place === 'garden') pose.mouth = 'wide' }
    if (g.doing === 'aim') { const k = ease(t / TIMES.aim); pose.lean = 0.5 * k; pose.head = 0.55 * k; pose.nod = 8 * k; pose.squash = 1 - 0.08 * k; pose.legs = [0.5 * k, Math.sin(t * 50) * 0.3]; pose.arms = -0.7 * k; pose.look = [0.9, -0.5] }
    if (g.doing === 'butt') { pose.lean = 1; pose.head = 0.6; pose.nod = 8; pose.legs = [0.9, 0.5]; pose.arms = -1.1; pose.wide = 0.2 }
    if (g.doing === 'gasp') { const k = Math.exp(-t * 5); pose.up = Math.abs(Math.sin(Math.min(1, t * 3) * Math.PI)) * 30; pose.wide = 1.45; pose.mouth = 'wide'; pose.arms = 2.3; pose.squash = 1.05 + k * 0.1; pose.ear = 1.1; pose.look = [0.7, 0]; pose.lean = -0.14 }
    if (g.doing === 'flee') { pose.arms = 2.5 + Math.sin(stride) * 0.3; pose.mouth = 'wide'; pose.wide = 1.35; pose.look = [-0.9, 0] }
    if (p.bleated < 0.4 && g.doing === 'stand') { pose.mouth = 'wide'; pose.head = -0.25 * Math.sin(clamp(p.bleated / 0.4) * Math.PI); pose.squash += 0.05 }
    return pose
  }
  private standing(c: Ctx, p: Play): Point {
    const g = p.goat, s = p.size, pose = this.goatPose(p)
    // Back a step to aim, and into the wood to hit.
    const shift = g.doing === 'aim' ? -16 * ease(g.for / TIMES.aim) : g.doing === 'butt' ? -16 + 34 * clamp(g.for / TIMES.butt) : g.doing === 'gasp' ? -14 * clamp(g.for * 5) : 0
    if (p.showing === null && g.y > -100) {
      const floor = p.world.place === 'garden' ? GARDEN.y : p.layout.ledges.reduce((best, l) => (l.y >= g.y - 2 && l.y < best ? l.y : best), GROUND)
      this.put(c, 'shade', g.x + shift * g.face * s, floor - 1, s * 0.75)
      c.save(); c.translate(g.x + shift * g.face * s, g.y); c.scale(g.face * s, s)
      drawGoat(c, this.stamps, pose, p.missing); c.restore()
      // A piece that comes back drops onto the goat.
      if (p.dressing && p.dressing.for > 0) { const t = clamp(p.dressing.for / TIMES.dress); this.put(c, `goat-${PIECES[p.dressing.piece]}`, g.x, g.y - (70 + 230 * (1 - t * t)) * s, s * (1.35 - 0.35 * t), Math.sin(t * 9) * 0.3 * (1 - t)) }
    }
    return { x: g.x, y: g.y - 60 * s }
  }
  private goThrough(c: Ctx, p: Play, x: number, y: number, size: number): Point {
    const g = p.goat, t = ease(g.for / TIMES.enter), s = p.size * (1 - 0.55 * t), gy = g.y + (y - g.y) * t - Math.sin(t * Math.PI) * 50 * size
    c.save(); c.globalAlpha = 1 - clamp((t - 0.75) * 4); c.translate(g.x + (x - g.x) * t, gy); c.scale(g.face * s, s)
    drawGoat(c, this.stamps, { ...this.goatPose(p), legs: [0.8, -0.6], arms: 2, lean: 0.3, squash: 1.05, look: [0.8, 0] }, p.missing); c.restore()
    return { x: g.x + (x - g.x) * t, y: gy - 50 * s }
  }

  // --- the corridor ---

  private corridor(c: Ctx, p: Play): Point {
    const ch = p.chase!, s = CORRIDOR.goat, y = CORRIDOR.y, gx = CORRIDOR.goatX, [x0, , w] = this.seen, who = lodger(p.world, ch.closet)
    for (let k = Math.floor((x0 + ch.at) / HALL); k * HALL - ch.at < x0 + w; k++) this.put(c, 'hall', k * HALL - ch.at, 0)
    const door = gx + (ch.length - ch.at) + 60
    if (ch.phase !== 'caught' && door < x0 + w + 170) this.put(c, 'exit', door, y, 1.1)
    for (const t of ch.things) {
      const x = gx + t.x - ch.at
      if (x < x0 - 120 - t.w || x > x0 + w + 120 + t.w) continue
      if (t.kind === HOLE) { this.put(c, 'hole', x, y, t.w / HOLE_W, 0, 1); continue }
      if (t.kind === LAMP) { this.put(c, 'low', x, this.seen[1], 1, t.hit >= 0 ? -Math.sin(t.hit * 7) * 0.2 * Math.exp(-t.hit * 1.2) : Math.sin(p.time * 2.2 + t.x) * 0.012); continue }
      const k = Math.max(0, t.hit)
      if (t.hit < 0) this.put(c, 'shade', x, y, 1.1)
      this.put(c, `thing${t.kind}`, x + k * 420, y - Math.max(0, k * 700 - k * k * 1500), 1.15, k * 7)
    }
    const slam = ch.phase === 'slam', shut = slam ? spring(ch.for * 2) : 0
    const stride = (p.goat.ran / 74) * Math.PI, trip = ch.trip === null ? -1 : ch.trip / TIMES.trip
    const pose: GoatPose = { up: Math.abs(Math.sin(stride)) * 8, squash: 1, lean: 0.24, legs: [Math.sin(stride) * 0.95, -Math.sin(stride) * 0.95], arms: 2.5 + Math.sin(stride) * 0.3, head: -0.1, nod: 0, ear: 0.9, look: [-0.8, 0], wide: 1.25, mouth: 'small' }
    if (ch.up > 0) { pose.up = 0; pose.legs = [1, -0.8]; pose.arms = 2.9; pose.squash = 1.09; pose.look = [0.6, 0.5]; pose.mouth = 'shut'; pose.lean = 0.05 }
    if (trip >= 0) { const k = Math.sin(clamp(trip) * Math.PI); pose.lean = 0.24 + k * 1.05; pose.arms = 1.4; pose.up = 0; pose.mouth = 'wide'; pose.wide = 1.5; pose.head = -0.5 * k; pose.legs = [-0.9 * k, -0.4 * k] }
    if (ch.fell) { pose.lean = -0.1; pose.arms = 2.9; pose.wide = 1.5; pose.mouth = 'wide'; pose.look = [-0.5, -0.8]; pose.up = 0; if (ch.down < 40) { pose.legs = [1, -0.8]; pose.squash = 1.08 } }
    if (ch.waiting) { pose.legs = [0.35, -0.35]; pose.up = 0; pose.look = [0.8, 0.5]; pose.wide = 1.4; pose.arms = 1.6 + Math.sin(p.time * 14) * 0.2 }
    if (ch.phase === 'caught') { pose.mouth = 'wide'; pose.wide = 1.5; pose.look = [-0.6, 0] }
    // The monster behind, and what it does at a shut door.
    const mx = slam ? Math.min(door - 178, gx - ch.behind + ch.for * 1500) : gx - ch.behind, hit = slam && gx - ch.behind + ch.for * 1500 > door - 178
    const near = clamp(1 - (ch.behind - 115) / 215), flat = hit ? Math.max(0.55, 1 - Math.exp(-((ch.for - 0.1) * 5)) * 0.8) : 1
    // It hops over a hole, and waits at the edge of one the goat is in.
    let hop = 0
    for (const t of ch.things) if (t.kind === HOLE) { const from = gx + t.x - ch.at - t.w / 2 - 70, k = (mx - from) / (t.w + 140); if (k > 0 && k < 1) hop = Math.sin(k * Math.PI) * 120 }
    const monster = () => {
      if (hop === 0) this.put(c, 'shade', mx, y, 1.7)
      c.save(); c.translate(mx, y - hop); c.scale(2 * flat, 2 * (2 - flat) * (hit ? 0.95 : 1))
      drawMonster(c, this.stamps, who.kind, who.coat, this.pose(p, { walking: !ch.waiting && !hit, gait: ch.time * 1.93, look: [0.9, 0], reach: ch.phase === 'caught' ? 0 : near * 0.9, open: hit ? 0.15 : 1, pupil: hit ? 0.5 : 1 }), p.world.worn[ch.closet] & ~(this.flying ? 1 << this.flying.piece : 0))
      c.restore()
    }
    monster()
    if (!slam) {
      const ahead = ch.phase === 'caught' ? ch.for * ch.for * 520 : 0
      if (ch.down <= 0 && !ch.things.some((t) => t.kind === HOLE && Math.abs(t.x - ch.at) < t.w / 2)) this.put(c, 'shade', gx + ahead, y, 1.3 * (1 - ch.up / 400))
      c.save(); c.translate(gx + ahead, y - ch.up + ch.down); c.scale(s, s); drawGoat(c, this.stamps, pose, lost(p.world)); c.restore()
    } else {
      c.save(); c.translate(door, y); c.scale(1.1 * Math.max(0.02, shut), 1.1); this.stamps.put(c, 'exitDoor'); c.restore()
    }
    if (this.flying) {
      const t = this.flying.age / 0.4, name = PIECES[this.flying.piece]
      this.put(c, `goat-${name}`, gx - (gx - mx) * t, y - 150 + ch.down * (1 - t) - Math.sin(t * Math.PI) * 130, 1.8, -t * 5)
    }
    // The first of all: the goat waits, and a hand shows what a tap does.
    if (ch.waiting) {
      const next = ch.things.find((t) => t.hit < 0), over = next ? next.x - ch.at : 175
      c.fillStyle = '#fff6c0'
      for (let i = 0; i <= 9; i++) { const t = i / 9, wave = 0.5 + 0.5 * Math.sin(p.time * 7 - i * 0.7); c.globalAlpha = 0.5 + 0.5 * wave; c.beginPath(); oval(gx + 40 + t * (over * 2 - 40), y - 120 - Math.sin(t * Math.PI) * 170, 8 + 4 * wave)(c); c.fill() }
      c.globalAlpha = 1
      this.pointer(c, (p.time * 0.5) % 1, { x: gx + over + 40, y: y - 310 })
    }
    return { x: slam ? door : gx, y: y - 110 }
  }

  // --- the garden ---

  private garden(c: Ctx, p: Play, guidance: Guidance | null): Point {
    this.put(c, 'garden', 0, 0)
    const glow = p.busy ? 0 : guidance?.glow ?? 0
    if (glow > 0) { c.save(); c.globalAlpha = glow * 0.6; for (const d of GARDEN.doors) this.put(c, 'glow', d.x, GARDEN.y - d.h * 0.14, 1.1); c.restore() }
    // The one that caught the goat stands beside the house it kept, in everything it took.
    if (p.world.beaten) {
      const d = GARDEN.doors[p.world.house > 0 ? 1 : 0], who = lodger(p.world, 0), x = p.world.house > 0 ? d.x + d.w / 2 + 60 : d.x - d.w / 2 - 70, side = p.world.house > 0 ? -1 : 1, [lx, ly] = this.towards(x, GARDEN.y - 80, { x: p.goat.x, y: p.goat.y - 60 })
      this.put(c, 'shade', x, GARDEN.y, 1)
      c.save(); c.translate(x, GARDEN.y - Math.abs(Math.sin(p.time * 5)) * 16); c.scale(1.2 * side, 1.2)
      drawMonster(c, this.stamps, who.kind, who.coat, this.pose(p, { look: [lx * side, ly], reach: 0.25 + 0.2 * Math.sin(p.time * 5) }), ALL)
      c.restore()
    }
    let eye: Point
    if (p.goat.doing === 'enter') eye = this.goThrough(c, p, p.goat.x, GARDEN.y - 12, 0.4)
    else eye = this.standing(c, p)
    // Out: petals come down over the whole garden.
    if (this.petals < 7) for (let i = 0; i < 70; i++) {
      const r = (k: number) => (i * k + k) % 1, t = this.petals - r(0.618) * 2.5, [x, y, w, h] = this.seen
      if (t < 0) continue
      const fall = y - 20 + t * (190 + r(0.414) * 130), size = 6 + r(0.271) * 6
      if (fall > y + h) continue
      c.fillStyle = ['#ff5fa0', '#ffffff', '#ffd23c', '#8fd41f'][i % 4]; c.beginPath(); oval(x + r(0.732) * w + Math.sin(t * 2 + i) * 30, fall, size, size * (0.35 + 0.3 * Math.abs(Math.sin(t * 4 + i))), t * 2 + i)(c); c.fill()
    }
    if (guidance && !p.busy) this.show(c, p, guidance)
    return eye
  }

  /** The hand shows a move that is always there to make, never which closet: the picture in a room of two, or the goat that can be asked. Where the room itself is to be watched it stays away. */
  private show(c: Ctx, p: Play, guidance: Guidance): void {
    if (guidance.demo === null) return
    if (p.world.place === 'room' && p.world.room.asking === 'still') return
    const g = p.goat, turn = guidance.demoIndex % 2
    let at: Point
    if (p.world.place === 'garden') at = { x: GARDEN.doors[turn].x, y: GARDEN.y - 60 }
    else if (p.world.level === 0) {
      // The picture is where to look. A hand on a closet would tell which one, or send a child to the monster; both glow.
      at = { x: PORTRAIT.x + 40, y: PORTRAIT.y + 40 }
    } else at = { x: g.x, y: g.y - 60 * p.size }
    this.pointer(c, guidance.demo, at)
  }
  private pointer(c: Ctx, t: number, at: Point): void {
    handPose(t, false, this.hand)
    c.save(); c.globalAlpha = this.hand.opacity
    if (this.hand.press > 0.4) { c.strokeStyle = '#fff6c0'; c.lineWidth = 5; c.beginPath(); oval(at.x, at.y, 20 + this.hand.press * 16)(c); c.stroke() }
    this.put(c, 'hand', at.x + 8 * (1 - this.hand.press), at.y + 16 * (1 - this.hand.press), 1.2 - 0.12 * this.hand.press, -0.25)
    c.restore()
  }
}
