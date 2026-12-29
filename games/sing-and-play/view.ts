import { BIRD, EYE, EYES, HORN, KEY_BOXES, LEVER, MOUTH, ROW, fingerOn, leverY } from './layout'
import { handPose, type Guidance, type HandPose } from './guidance'
import { KEYS, LOWEST, isBlack } from './keys'
import { BLUE, CREAM, GREEN, INK, NIGHT, ORANGE, PINK, PURPLE, RED, YELLOW, colorOf, disc, half, ring, scrap, shape, sheet, strip, surface, type Pen } from './paper'
import { THINKS, type Event, type Play } from './play'
import { makeRng, pick } from './rng'
import { STAGE, type Point } from './stage'

// The drawing. The paper ground, the piano's body and what never moves are
// painted once for a size of the surface; the face, the keys, the horn, the
// lever, the bird and the scraps are laid down every frame.

type Scrap = { x: number; y: number; vx: number; vy: number; turn: number; spin: number; r: number; kind: number; color: string; left: number; to: Point | null }

const COLORS = [RED, ORANGE, YELLOW, GREEN, BLUE, PINK, PURPLE]
/** The most scraps in the air. */
export const MOST_SCRAPS = 70
const TAU = Math.PI * 2

/** A value on a spring: everything here moves with weight, and none of it with the same spring. */
class Spring {
  value: number
  private speed = 0
  constructor(value: number, private readonly pull: number, private readonly drag: number) { this.value = value }
  to(target: number, step: number): void {
    // Two halves, so that a slow frame does not throw it.
    for (let i = 0; i < 2; i++) {
      this.speed += ((target - this.value) * this.pull - this.speed * this.drag) * (step / 2)
      this.value += this.speed * (step / 2)
    }
  }
  kick(speed: number): void { this.speed += speed }
}

export class View {
  /** Pieces of paper laid down in the last frame. */
  drawn = 0
  private time = 0
  private ground: HTMLCanvasElement | null = null
  private groundAt = { x: 0, y: 0, w: 1, h: 1 }
  private body: HTMLCanvasElement | null = null
  private readonly scraps: Scrap[] = []
  private readonly rng = makeRng(7)
  private readonly keys = Array.from({ length: KEYS }, () => new Spring(0, 900, 34))
  private readonly struck = new Array<number>(KEYS).fill(9)
  private readonly horn = new Spring(0, 260, 17)
  private readonly loud = new Spring(0, 500, 40)
  private readonly gazeX = new Spring(0, 90, 15)
  private readonly gazeY = new Spring(0, 90, 15)
  private readonly brow = new Spring(0, 160, 13)
  private readonly jump = new Spring(0, 190, 9)
  private readonly beak = new Spring(0, 700, 38)
  private readonly hop = new Spring(0, 240, 11)
  private readonly lever = new Spring(0.35, 420, 26)
  private blink = 3
  private lookAt: Point | null = null
  private lookFor = 0
  private caughtAt = 0
  private birdTill = 0
  private readonly pose: HandPose = { travel: 0, press: 0, opacity: 0 }

  /** Paints what stands still, for a surface that shows the stage from (left, top) at this many pixels a unit. */
  sized(scale: number, left: number, top: number, width: number, height: number): void {
    const ground = surface.make(width * scale, height * scale)
    ground.pen.setTransform(scale, 0, 0, scale, -left * scale, -top * scale)
    this.paintGround(ground.pen, left, top, width, height)
    this.ground = ground.canvas
    this.groundAt = { x: left, y: top, w: width, h: height }
    const body = surface.make(STAGE.width * scale, STAGE.height * scale)
    body.pen.setTransform(scale, 0, 0, scale, 0, 0)
    this.paintBody(body.pen)
    this.body = body.canvas
  }

  look(at: Point): void {
    this.lookAt = at
    this.lookFor = 1.2
  }

  notice(e: Event, play: Play): void {
    switch (e.type) {
      case 'key': {
        this.struck[e.key] = 0
        this.keys[e.key].kick(e.by === 'light' ? 9 : 16)
        const top = KEY_BOXES[e.key]
        const many = e.by === 'right' ? 9 : e.by === 'child' ? 5 : 3
        for (let i = 0; i < many; i++) this.throw(top.x + top.w / 2, MOUTH.y + 8, colorOf(e.key), 260 + 240 * this.rng.next())
        if (e.by !== 'light') this.look(fingerOn(e.key))
        if (e.by === 'right') { this.jump.kick(-150); this.hop.kick(-260) }
        break
      }
      case 'bird':
        this.birdTill = this.time + e.long
        if (play.phase === 'birdsong') this.fly({ x: BIRD.x - 40, y: BIRD.y - 10 }, e.key, 15)
        this.hop.kick(-200)
        break
      case 'open': this.horn.kick(9); this.brow.kick(60); break
      case 'shut': this.horn.kick(-9); this.jump.kick(90); break
      case 'hurray':
        this.jump.kick(-420)
        this.hop.kick(-560)
        break
      case 'puzzled': this.brow.kick(-120); break
      case 'click': this.jump.kick(24); break
    }
    if (play.phase !== 'listening') this.caughtAt = 0
  }

  /** The bird was tapped, the piano's face, or the horn while it has no ear for it. */
  tickle(who: 'bird' | 'face' | 'horn'): void {
    if (who === 'horn') { this.horn.kick(3.5); return }
    if (who === 'bird') { this.hop.kick(-420); this.birdTill = this.time + 0.25 } else { this.brow.kick(150); this.jump.kick(-120); this.blink = 0 }
  }

  advance(step: number, play: Play, held: ReadonlySet<number>): void {
    this.time += step
    const { phase } = play, listening = phase === 'listening' || phase === 'birdsong'
    for (let key = 0; key < KEYS; key++) {
      this.struck[key] += step
      this.keys[key].to(held.has(key) ? 1 : this.struck[key] < 0.16 ? 0.8 : 0, step)
    }
    this.horn.to(listening ? 1 : phase === 'asking' ? 0.35 : 0, step)
    const loud = Math.min(1, play.voice.loud * 7)
    this.loud.to(loud, step)
    this.lever.to(play.memory.lever, step)
    this.brow.to(listening ? 16 : phase === 'thinking' ? 8 : phase === 'puzzled' ? -10 : phase === 'joy' ? 22 : 0, step)
    this.jump.to(phase === 'joy' ? -14 * Math.abs(Math.sin(play.time * 7)) : 0, step)
    this.hop.to(0, step)
    // While the piano listens the bird opens and shuts its beak without a sound: sing.
    const asks = phase === 'listening' && !play.sang ? 0.5 + 0.5 * Math.sin(this.time * 6) : loud
    this.beak.to(this.time < this.birdTill ? 1 : phase === 'listening' ? asks : 0, step)

    this.lookFor -= step
    const at = this.gaze(play)
    this.gazeX.to(at.x, step)
    this.gazeY.to(at.y, step)
    this.blink -= step
    if (this.blink < -0.16) this.blink = 2 + 3.5 * this.rng.next()

    // What is sung flies into the horn as papers, high or low as it was sung.
    this.caughtAt -= step
    if (phase === 'listening' && play.voice.midi !== null && this.caughtAt <= 0) {
      this.caughtAt = 0.09
      this.fly({ x: 590, y: 470 }, Math.round(play.voice.midi) - LOWEST, 8 + 9 * loud)
    }
    for (let i = this.scraps.length - 1; i >= 0; i--) {
      const s = this.scraps[i]
      s.left -= step
      if (s.to) {
        s.vx += ((s.to.x - s.x) * 26 - s.vx * 5) * step
        s.vy += ((s.to.y - s.y) * 26 - s.vy * 5) * step
        if (Math.hypot(s.to.x - s.x, s.to.y - s.y) < 34) { s.left = 0; this.loud.kick(3) }
      } else s.vy += 1100 * step
      s.x += s.vx * step
      s.y += s.vy * step
      s.turn += s.spin * step
      if (s.left <= 0 || s.y > 1100) this.scraps.splice(i, 1)
    }
  }

  draw(pen: Pen, play: Play | null, guidance: Guidance | null): void {
    this.drawn = 0
    if (!this.ground || !this.body) return
    pen.drawImage(this.ground, this.groundAt.x, this.groundAt.y, this.groundAt.w, this.groundAt.h)
    if (!play) return
    const shake = play.phase === 'puzzled' ? 10 * Math.sin(play.time * 15) * Math.max(0, 1 - play.time / 0.9) : 0
    const glow = guidance?.glow ?? 0
    pen.save()
    pen.translate(shake, this.jump.value)
    this.drawBird(pen, play)
    pen.drawImage(this.body, 0, 0, STAGE.width, STAGE.height)
    this.drawFace(pen, play)
    this.drawRow(pen, play)
    this.drawLever(pen)
    this.drawHorn(pen, play, play.next && play.phase !== 'turn' ? glow : 0)
    this.drawKeys(pen, play)
    pen.restore()
    if (play.phase === 'thinking') this.drawThought(pen, play)
    for (const s of this.scraps) scrap(pen, s.kind, s.x, s.y, s.r * Math.min(1, s.left * 5), s.turn, s.color)
    this.drawn += this.scraps.length
    this.drawHand(pen, play, guidance)
  }

  // --- What moves -----------------------------------------------------------

  private throw(x: number, y: number, color: string, speed: number): void {
    if (this.scraps.length >= MOST_SCRAPS) return
    const way = (this.rng.next() - 0.5) * 1.1
    this.scraps.push({ x, y, vx: Math.sin(way) * speed, vy: -Math.cos(way) * speed, turn: this.rng.next() * TAU, spin: (this.rng.next() - 0.5) * 12, r: 8 + 9 * this.rng.next(), kind: Math.floor(this.rng.next() * 4), color, left: 1.5, to: null })
  }

  private fly(from: Point, key: number, r: number): void {
    if (this.scraps.length >= MOST_SCRAPS) return
    const high = Math.max(-1, Math.min(1.4, (key - 7) / 10))
    this.scraps.push({ x: from.x, y: from.y - 40 * high, vx: -120, vy: -420 * high - 160, turn: 0, spin: 5, r, kind: 0, color: colorOf(key), left: 1.6, to: HORN })
  }

  private gaze(play: Play): Point {
    const to = (p: Point): Point => {
      const x = p.x - 590, y = p.y - 262, long = Math.hypot(x, y) || 1, far = Math.min(1, long / 260)
      return { x: (x / long) * far, y: (y / long) * far }
    }
    switch (play.phase) {
      case 'asking': case 'listening': return to(HORN)
      case 'birdsong': return to(BIRD)
      case 'thinking': return { x: 0.75 * Math.sin(play.time * 3.4), y: -0.8 }
      case 'puzzled': return to({ x: 590, y: 700 })
      case 'lights': case 'turn': if (play.lit !== null && this.lookFor <= 0) return to(fingerOn(play.lit))
    }
    if (this.lookFor > 0 && this.lookAt) return to(this.lookAt)
    return { x: 0.35 * Math.sin(this.time * 0.6), y: 0.15 }
  }

  private drawFace(pen: Pen, play: Play): void {
    const { phase } = play
    const shut = this.blink < 0 ? 1 - Math.abs(this.blink + 0.08) / 0.08 : 0
    EYES.forEach((eye, side) => {
      const out = side ? 1 : -1
      if (phase === 'joy') {
        // Eyes shut with joy: two bows.
        pen.beginPath()
        pen.arc(eye.x, eye.y + 26, EYE * 0.66, Math.PI * 1.1, Math.PI * 1.9)
        pen.strokeStyle = CREAM
        pen.lineWidth = 20
        pen.stroke()
      } else {
        disc(pen, eye.x, eye.y, EYE, CREAM, 3)
        const x = eye.x + this.gazeX.value * 36, y = eye.y + this.gazeY.value * 34
        disc(pen, x, y, 36, INK, 0)
        disc(pen, x - 12, y - 13, 11, CREAM, 0)
        const lid = Math.max(shut, phase === 'thinking' ? 0.3 : 0)
        if (lid > 0) {
          pen.save()
          pen.beginPath()
          pen.rect(eye.x - EYE - 3, eye.y - EYE - 3, EYE * 2 + 6, (EYE * 2 + 6) * lid)
          pen.clip()
          disc(pen, eye.x, eye.y, EYE + 1, NIGHT, 2)
          pen.restore()
        }
      }
      const up = this.brow.value * (phase === 'puzzled' && side ? -2 : 1), tilt = phase === 'puzzled' ? 8 : phase === 'thinking' ? -9 : 4
      strip(pen, eye.x - 50, eye.y - EYE - 12 - up + tilt * out, eye.x + 50, eye.y - EYE - 12 - up - tilt * out, 17, YELLOW)
      this.drawn += 5
    })
    // Two round cheeks, which grow when it is pleased.
    const cheek = 25 + (phase === 'joy' ? 9 : 0)
    disc(pen, 344, 316, cheek, PINK)
    disc(pen, 836, 316, cheek, PINK)
    this.drawn += 2
  }

  private drawRow(pen: Pen, play: Play): void {
    const { tune } = play.memory
    if (!tune.length || ['asking', 'listening', 'birdsong', 'thinking'].includes(play.phase)) return
    const apart = Math.min(66, (ROW.w - 44) / tune.length), r = Math.min(24, apart * 0.44), from = ROW.x + ROW.w / 2 - (apart * (tune.length - 1)) / 2
    const come = play.phase === 'lights' ? play.at : play.memory.step - 1
    tune.forEach((step, i) => {
      const x = from + i * apart, y = ROW.y + ROW.h - 30 - (step.key / (KEYS - 1)) * (ROW.h - 60)
      const now = i === play.at && (play.phase === 'turn' || play.phase === 'lights')
      const size = now ? r * (1.15 + 0.12 * Math.sin(this.time * 7)) : r
      if (now) disc(pen, x, y, size + 6, CREAM, 0)
      if (now || i <= come || play.memory.done) disc(pen, x, y, size, colorOf(step.key))
      else { disc(pen, x, y, size, INK, 0); ring(pen, x, y, size - 2, 4, colorOf(step.key)) }
      this.drawn += 1
    })
  }

  private drawLever(pen: Pen): void {
    const y = leverY(this.lever.value), top = leverY(0), bottom = leverY(1)
    sheet(pen, LEVER.x - 13, top - 16, 26, bottom - top + 32, 13, INK, 2)
    // The arm, from its pin at the side to the knob.
    const pin = { x: LEVER.x + 96, y: (top + bottom) / 2 }
    strip(pen, pin.x, pin.y, LEVER.x, y, 20, YELLOW)
    disc(pen, pin.x, pin.y, 17, ORANGE)
    disc(pen, LEVER.x, y, LEVER.r, RED, 3)
    half(pen, LEVER.x - 3, y - 8, 21, -Math.PI / 2, PINK, 0)
    // The hare runs as fast as the lights, and the snail as slowly: whoever the lever is nearer to moves.
    const hare = 1 - this.lever.value, snail = this.lever.value
    pen.save()
    pen.translate(LEVER.x, top - 72 - 7 * hare * Math.abs(Math.sin(this.time * 9)))
    strip(pen, -10, -6, -24, -44, 14, CREAM)
    strip(pen, 8, -6, 14, -48, 14, CREAM)
    disc(pen, 0, 4, 24, CREAM)
    disc(pen, -9, 0, 4, INK, 0)
    disc(pen, 9, 0, 4, INK, 0)
    disc(pen, 0, 10, 5, PINK, 0)
    pen.restore()
    pen.save()
    pen.translate(LEVER.x + 5 * snail * Math.sin(this.time * 1.6), bottom + 66)
    strip(pen, -46, 14, 34, 14, 17, GREEN)
    strip(pen, -38, 10, -46, -16, 8, GREEN)
    disc(pen, -47, -20, 7, YELLOW)
    disc(pen, 4, -5, 26, ORANGE)
    disc(pen, 4, -5, 16, YELLOW)
    disc(pen, 4, -5, 7, ORANGE)
    pen.restore()
    this.drawn += 19
  }

  private drawHorn(pen: Pen, play: Play, glow: number): void {
    const open = Math.max(0, this.horn.value), loud = Math.max(0, this.loud.value), r = HORN.r
    pen.save()
    pen.translate(HORN.x, HORN.y)
    if (glow > 0) for (let i = 0; i < 12; i++) {
      const way = (i / 12) * TAU + this.time * 0.5, near = r + 16 + 6 * Math.sin(this.time * 5), far = near + 26 * glow
      strip(pen, Math.cos(way) * near, Math.sin(way) * near, Math.cos(way) * far, Math.sin(way) * far, 9, YELLOW, 0)
    }
    pen.rotate(0.03 * Math.sin(this.time * 1.3) - 0.05 * open)
    // Wide open its petals stand out from behind it.
    for (let i = 0; i < 10; i++) {
      const way = (i / 10) * TAU, far = r * (0.6 + 0.33 * open + 0.08 * loud)
      disc(pen, Math.cos(way) * far, Math.sin(way) * far, 34 * Math.min(1, open), i % 2 ? PINK : YELLOW)
    }
    disc(pen, 0, 0, r * 0.84, ORANGE, 3)
    disc(pen, 0, 0, r * (0.66 + 0.08 * loud), INK, 2)
    disc(pen, 0, 0, r * (0.46 + 0.14 * loud), RED)
    disc(pen, 0, 0, r * (0.22 + 0.12 * loud), YELLOW)
    // Two shutters over the middle: they slide apart when it opens.
    const slide = Math.min(1, open) * r * 0.98
    if (open < 0.95) {
      pen.save()
      pen.beginPath()
      pen.arc(0, 0, r * 0.85, 0, TAU)
      pen.clip()
      half(pen, -slide, 0, r * 0.74, Math.PI, GREEN, 3)
      half(pen, slide, 0, r * 0.74, 0, GREEN, 3)
      disc(pen, -slide - 16, 0, 8, YELLOW)
      disc(pen, slide + 16, 0, 8, YELLOW)
      pen.restore()
    }
    pen.restore()
    // The waves of a speaker, beside it: they stand still when it is shut, and run in when it listens.
    for (let i = 0; i < 3; i++) {
      const listens = play.phase === 'listening' || play.phase === 'birdsong'
      const far = r + 22 + ((i * 20 + (listens ? 60 - ((this.time * 60) % 60) : 0)) % 60)
      pen.beginPath()
      pen.arc(HORN.x, HORN.y, far, -0.5, 0.5)
      pen.strokeStyle = listens ? CREAM : BLUE
      pen.lineWidth = listens ? 9 : 6
      pen.stroke()
    }
    this.drawn += 22
  }

  private drawKeys(pen: Pen, play: Play): void {
    for (const black of [false, true]) for (let key = 0; key < KEYS; key++) {
      if (isBlack(key) !== black) continue
      const box = KEY_BOXES[key], lit = play.lit === key, down = this.keys[key].value, y = box.y + down * 9
      const color = colorOf(key), waits = lit && play.phase === 'turn'
      const flash = !lit && this.struck[key] < 0.22
      sheet(pen, box.x + 2, y - 6, box.w - 4, box.h, black ? 8 : 12, lit || flash ? color : black ? INK : CREAM, black ? 3 : 2)
      if (!lit) { this.drawn += 1; continue }
      // A light: the whole key in its colour, and a paper that lands on it where the finger goes.
      const at = fingerOn(key), lands = Math.min(1, play.litFor / 0.18), beat = waits ? 1 + 0.12 * Math.sin(this.time * 6) : 1
      const r = (black ? 19 : 30) * (1.7 - 0.7 * lands) * beat
      ring(pen, at.x, at.y + down * 9, r + 9, 7, CREAM)
      disc(pen, at.x, at.y + down * 9, r, CREAM, 0)
      disc(pen, at.x, at.y + down * 9, r * 0.5, color, 0)
      this.drawn += 4
    }
  }

  private drawBird(pen: Pen, play: Play): void {
    const open = Math.max(0, this.beak.value), up = this.hop.value + (play.phase === 'joy' ? -16 * Math.abs(Math.sin(play.time * 9)) : 2 * Math.sin(this.time * 2.1))
    pen.save()
    strip(pen, BIRD.x - 14, BIRD.y + 34, BIRD.x - 16, BIRD.y + 74, 7, ORANGE)
    strip(pen, BIRD.x + 12, BIRD.y + 34, BIRD.x + 12, BIRD.y + 74, 7, ORANGE)
    pen.translate(BIRD.x, BIRD.y + up * 0.5)
    pen.rotate(-0.12 * open)
    shape(pen, [36, 6, 88, -26, 78, 30], RED)
    disc(pen, 0, 0, 50, YELLOW, 3)
    half(pen, 14, 6, 30, Math.PI / 2 + 0.3 * Math.sin(this.time * (play.phase === 'joy' ? 22 : 2)), ORANGE)
    shape(pen, [-6, -46, 4, -76, 16, -44], RED)
    shape(pen, [-44, -20 - 4 * open, -90, -12 - 26 * open, -46, -4], ORANGE)
    shape(pen, [-46, -4, -84, -4 + 20 * open, -42, 12 + 4 * open], ORANGE)
    disc(pen, -20, -16, 12, CREAM, 0)
    disc(pen, -23, -15, 6, INK, 0)
    pen.restore()
    this.drawn += 10
  }

  /** Three papers go round over its head while it thinks, and close in as the thought comes. */
  private drawThought(pen: Pen, play: Play): void {
    const done = Math.min(1, play.time / THINKS), wide = 150 * (1 - done * done) + 14
    for (let i = 0; i < 6; i++) {
      const way = play.time * 4.2 + (i / 6) * TAU, grow = Math.min(1, play.time * 4)
      scrap(pen, i % 3, 590 + Math.cos(way) * wide, 120 + Math.sin(way) * wide * 0.34, 20 * grow, way * 1.5, COLORS[i])
    }
    this.drawn += 6
  }

  private drawHand(pen: Pen, play: Play, guidance: Guidance | null): void {
    let at: Point | null = null, press = 0, opacity = 0
    if (play.hand) { at = play.hand; press = play.hand.press; opacity = play.hand.opacity }
    else if (guidance?.demo != null && play.next) {
      const pose = handPose(guidance.demo, false, this.pose)
      at = play.next; press = pose.press; opacity = pose.opacity
    }
    if (!at || opacity <= 0) return
    pen.save()
    pen.globalAlpha = opacity
    pen.translate(at.x + 6 + 16 * (1 - press), at.y + 4 + 26 * (1 - press))
    pen.rotate(-0.32)
    const scale = 1.04 - 0.06 * press
    pen.scale(scale, scale)
    sheet(pen, -15, -4, 30, 92, 15, CREAM, 4)
    sheet(pen, 12, 62, 26, 50, 13, CREAM, 4)
    sheet(pen, 34, 70, 24, 46, 12, CREAM, 4)
    sheet(pen, -44, 78, 30, 52, 15, CREAM, 4)
    disc(pen, 12, 118, 48, CREAM, 0)
    half(pen, 0, 8, 9, -Math.PI / 2, PINK, 0)
    sheet(pen, -28, 156, 80, 40, 6, BLUE, 3)
    pen.restore()
    this.drawn += 7
  }

  // --- What stands still ----------------------------------------------------

  private paintGround(pen: Pen, left: number, top: number, width: number, height: number): void {
    const rng = makeRng(21)
    pen.fillStyle = INK
    pen.fillRect(left, top, width, height)
    // Sugar paper: a coarse grain, light and dark.
    for (let i = 0; i < 5200; i++) {
      pen.fillStyle = i % 2 ? '#22212a' : '#0f0e14'
      pen.fillRect(left + rng.next() * width, top + rng.next() * height, 1 + 2 * rng.next(), 1 + rng.next())
    }
    // Papers all over it, away from the bird.
    for (let row = 0; row * 104 < height + 60; row++) for (let i = 0; i * 118 < width + 60; i++) {
      const x = left + i * 118 + (row % 2) * 59 + (rng.next() - 0.5) * 40, y = top + row * 104 + 30 + (rng.next() - 0.5) * 34
      const kind = Math.floor(rng.next() * 4), r = 13 + 17 * rng.next(), turn = rng.next() * TAU, color = pick(rng, COLORS)
      if (Math.hypot(x - BIRD.x, y - BIRD.y) < 110) continue
      scrap(pen, kind, x, y, r, turn, color)
      // A corner that has let go shows the white gum behind it.
      if (kind === 1 && r > 22) scrap(pen, 2, x + r * 0.5, y - r * 0.5, r * 0.32, turn, CREAM)
    }
  }

  private paintBody(pen: Pen): void {
    // The piano: one big sheet with a lid, two candle arms' worth of trimmings, and a mouth.
    shape(pen, [22, 196, 60, 178, 1122, 182, 1160, 198, 1166, 836, 14, 836], BLUE, 4)
    pen.save()
    pen.clip()
    // One gloss streak over the whole sheet.
    pen.globalAlpha = 0.13
    shape(pen, [640, 170, 760, 170, 420, 840, 260, 840], CREAM, 0)
    shape(pen, [800, 170, 836, 170, 520, 840, 470, 840], CREAM, 0)
    pen.restore()
    shape(pen, [2, 172, 1176, 166, 1172, 200, 8, 204], RED, 3)
    // The panel the face looks out of.
    sheet(pen, 300, 214, 580, 256, 34, NIGHT, 3)
    sheet(pen, ROW.x, ROW.y, ROW.w, ROW.h, 24, INK, 3)
    // Where the horn and the lever sit.
    disc(pen, HORN.x, HORN.y + 16, 142, NIGHT, 3)
    sheet(pen, 902, 106, 226, 366, 40, NIGHT, 3)
    for (const [x, y, kind, color] of [[66, 440, 2, YELLOW], [276, 444, 1, GREEN], [92, 222, 0, PINK], [276, 224, 3, ORANGE]] as const) scrap(pen, kind, x, y, 18, x, color)
    // The mouth: red lips round a row of teeth.
    sheet(pen, MOUTH.x, MOUTH.y, MOUTH.w, MOUTH.h, 44, RED, 5)
    sheet(pen, MOUTH.x + 16, MOUTH.y + 15, MOUTH.w - 32, MOUTH.h - 30, 26, INK, 2)
  }
}
