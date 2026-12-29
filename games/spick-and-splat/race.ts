import type { HapticKind } from '../types'
import type { Note } from './audio'
import { BAR, FLIGHT, HIT, HOMING, LANE, REACH, keepOff, lengthOf, paceAt, rowAt, turnsLeft } from './course'
import { FIRST_CAST, GATES, SHOWN, castOf, gateOn, plain, rowsOf, through, type Cast, type GateKind, type Marks, type Row } from './gates'
import { ARRIVE, OVER, SHAKE, WREATH, WREATH_ON, glance, has, verdict, type Side, type Verdict } from './judging'
import { RIVALS, following, lookOf, type Look, type Part, type RivalKind, type Who } from './looks'
import { MINDS, chooses, dodges } from './rival'
import type { Save } from './save'
import { stepOf } from './tune'
import * as voices from './voices'

// The whole game with no picture in it. It takes presses on named things, a
// place for each runner to go to, and the seconds of each frame; the Mount, the
// round the game plays by itself and the tests all drive it through the same
// calls. What is to be heard and felt is queued; what is to be seen is read off
// it. `me` is whoever runs on the left, `rival` whoever runs on the right: the
// iPad's animal, or the second child.

export type Target = { what: Part; of: Side } | { what: 'runner'; of: Side } | { what: 'bell' | 'solo' | 'duel' | 'judge' | 'track' }
export type Phase = 'dress' | 'run' | 'judge' | 'rewind'
/** The rules run in steps this long, so they play the same on every machine. */
const STEP = 1 / 60
/** With no finger for this long in a run, both stop and wait. */
export const PATIENCE = 9
const STAND = { on: 1.6, high: 0.34, up: 0.75 }

export type Runner = {
  x: number
  vx: number
  /** Where it is making for. */
  to: number
  /** 0 with the face to the child, 1 with the face to the track. */
  turn: number
  /** What it ran through last or was hit by, and seconds since. */
  gate: GateKind | null
  since: number
  poked: number
  finger: boolean
  /** When each thing it wears was last changed. */
  changed: Record<Part, number>
}
export type Splash = { who: Side; gate: GateKind }
/** A blob in the air: at whom, where across the thrower's run it left from, where across the other's it comes down, and how long it has flown. */
export type Shot = { to: Side; from: number; x: number; t: number; row: number }
/** A blob that missed, on the bars. */
export type Puddle = { side: Side; x: number; d: number; at: number }

const runner = (x: number): Runner => ({ x, vx: 0, to: x, turn: 0, gate: null, since: 99, poked: 99, finger: false, changed: { face: -9, hair: -9, clothes: -9, worn: -9 } })
const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n))
const smooth = (k: number): number => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t) }
const across = (side: Side): Side => (side === 'me' ? 'rival' : 'me')

export class Race {
  readonly saved: Save
  phase: Phase
  time = 0
  /** Seconds into the judge's scene, or into the run back. */
  t = 0
  d: number
  /** 0..1 of full pace. */
  speed = 0
  resting = false
  rows: readonly Row[]
  /** What hangs in this round's gates and is thrown in it. */
  cast: Cast
  readonly me: Runner
  readonly other: Runner
  verdict: Verdict | null = null
  readonly shots: Shot[] = []
  readonly puddles: Puddle[] = []
  /** Bars struck lately: which, in whose run, and when. */
  readonly struck: { bar: number; side: Side; at: number }[] = []
  /** Gates run through and blobs that hit, since the picture last looked. */
  readonly splashes: Splash[] = []
  readonly cues: (readonly Note[])[] = []
  readonly feels: HapticKind[] = []
  /** Something to save: soon, or at once. */
  dirty: 'soon' | 'now' | null = null
  /** The round the game plays by itself: nothing it does is saved. */
  readonly demo: boolean
  rang = -9
  bonged = -9
  /** When another rival came to the start. */
  came = -9
  /** Something has been tried on since the start of this round. */
  tried = false
  private still = 0
  private from = 0
  private lasts = 2
  private nextLook = -1
  private rung = false
  private shaken = false
  private taps = 0
  /** Which side the rival has decided on, and for which row. */
  private mind = { row: -1, side: -1 as -1 | 1 }

  constructor(saved: Save, demo = false) {
    this.saved = saved
    this.demo = demo
    this.rows = demo ? SHOWN : rowsOf(saved.seed)
    this.cast = demo ? FIRST_CAST : castOf(saved.seed)
    this.d = saved.phase === 'dress' ? 0 : saved.d
    this.me = runner(saved.x)
    this.other = runner(saved.rx)
    this.phase = saved.phase === 'done' ? 'judge' : saved.phase
    if (saved.phase === 'run') { this.resting = true; this.me.turn = this.other.turn = 1 }
    if (saved.phase === 'done') {
      // As it was left: the wreath is on, and nothing plays again.
      this.t = OVER
      this.nextLook = 8
      this.rung = this.shaken = true
      this.verdict = verdict(saved.me, saved.other)
      this.me.x = this.other.x = 0
    }
  }

  get rival(): RivalKind { return RIVALS[this.saved.rival] }
  who(side: Side): Who { return side === 'me' || this.saved.two ? 'child' : this.rival }
  look(side: Side): Look { return side === 'me' ? this.saved.look : this.saved.two ? this.saved.look2 : lookOf(this.rival, this.saved.look) }
  runner(side: Side): Runner { return side === 'me' ? this.me : this.other }
  marks(side: Side): Marks { return side === 'me' ? this.saved.me : this.saved.other }
  get end(): number { return lengthOf(this.rows.length) }
  /** The wreath is on and a touch begins the next round. */
  get over(): boolean { return this.phase === 'judge' && this.t >= OVER }

  // --- the fingers -------------------------------------------------------------

  /** A finger lands on something. Answered at once, whatever it is. `side` is whose half of the glass it is on. */
  press(target: Target, side: Side, x: number): void {
    this.still = 0
    if (this.phase === 'dress') { this.pressStart(target); return }
    if (this.phase === 'run') {
      const hand = this.saved.two ? side : 'me'
      this.runner(hand).finger = true
      if (this.resting) { this.resting = false; this.cues.push(voices.off) }
      this.steer(hand, x)
      this.cues.push(voices.swerve(this.runner(hand).to - this.runner(hand).x))
      return
    }
    if (this.phase === 'rewind') { this.cues.push(voices.tick); return }
    if (!this.over) {
      if (this.t < WREATH) this.skip()
      else this.cues.push(voices.tick)
      return
    }
    if ('of' in target) this.poke(target.of)
    else if (target.what === 'judge') { this.bonged = this.time; this.cues.push(voices.judgePoked) }
    else this.back()
  }

  /** The finger is over this place in that runner's run. */
  steer(side: Side, x: number): void {
    const one = this.runner(side)
    if (this.phase !== 'run' || !one.finger) return
    this.still = 0
    one.to = clamp(x, -REACH, REACH)
  }
  /** The finger is gone: the runner goes on where it was heading. */
  letGo(side: Side): void { this.runner(side).finger = false }

  private pressStart(target: Target): void {
    const saved = this.saved
    if ('of' in target) {
      if (this.who(target.of) !== 'child') this.nextRival()
      else this.change(target.of, target.what === 'runner' ? 'clothes' : target.what)
      return
    }
    if (target.what === 'bell') { this.go(); return }
    if (target.what === 'solo' && !saved.two) { this.nextRival(); return }
    if (target.what === 'solo' || target.what === 'duel') {
      const two = target.what === 'duel'
      if (two === saved.two) { this.poke('me'); this.poke('rival'); return }
      saved.two = two
      this.came = this.time
      this.cues.push(two ? voices.together : voices.poked(this.rival))
      this.feels.push('settle')
      this.dirty = 'now'
      return
    }
    // The track rings under a finger as it does under a foot, one bar after another.
    const bar = 1 + (this.taps++ % 6)
    this.strike(bar)
    this.cues.push(voices.bar(stepOf(bar), false))
  }

  /** The same bar of both runs. */
  private strike(bar: number): void { this.struck.push({ bar, side: 'me', at: this.time }, { bar, side: 'rival', at: this.time }) }

  private nextRival(): void {
    this.saved.rival = (this.saved.rival + 1) % RIVALS.length
    this.came = this.time
    this.cues.push(voices.poked(this.rival))
    this.feels.push('pick')
    this.dirty = 'soon'
  }

  private change(side: Side, part: Part): void {
    const look = this.look(side)
    look[part] = following(look, part)
    this.runner(side).changed[part] = this.time
    this.tried = true
    this.cues.push(voices.dressed(part, look[part]))
    this.feels.push('pick')
    this.dirty = 'soon'
  }

  private poke(side: Side): void {
    this.runner(side).poked = 0
    this.cues.push(voices.poked(this.who(side)))
  }

  private go(): void {
    this.phase = 'run'
    this.rang = this.time
    for (const one of [this.me, this.other]) { one.to = one.x; one.finger = false }
    this.still = 0
    this.saved.phase = 'run'
    this.cues.push(voices.bell)
    this.feels.push('bump')
    this.keep('now')
  }

  /** A touch in the judge's scene: straight to the wreath, and never past it. */
  private skip(): void {
    this.t = WREATH
    this.nextLook = 8
    this.me.x = this.other.x = 0
    this.cues.push(voices.tick)
  }

  private back(): void {
    const saved = this.saved
    // Beaten, the iPad sends somebody harder to beat; whoever beat the child stays for another go.
    if (!this.demo && !saved.two && this.verdict?.wreath === 'me' && saved.rival < RIVALS.length - 1) saved.rival++
    this.phase = 'rewind'
    this.t = 0
    this.from = this.end + STAND.on
    this.lasts = 1 + this.from / 110
    // The next round is dealt from this one's number, so a saved round is always the same round.
    saved.seed = (Math.imul(saved.seed, 1664525) + 1013904223) >>> 0
    saved.me = plain(); saved.other = plain()
    saved.phase = 'dress'
    this.puddles.length = 0
    this.me.gate = this.other.gate = null
    this.tried = false
    this.cues.push(voices.runBack(this.lasts))
    this.feels.push('burst')
    this.keep('now')
  }

  private keep(when: 'soon' | 'now'): void {
    const saved = this.saved
    saved.d = saved.phase === 'dress' ? 0 : Math.min(this.d, this.end)
    saved.x = saved.phase === 'run' ? this.me.x : 0
    saved.rx = saved.phase === 'run' ? this.other.x : 0
    if (this.dirty !== 'now') this.dirty = when
  }

  /** The game is put away: where everybody is goes into the save. All stands still where it is, and what is in the air stays there. */
  rest(): void {
    this.me.finger = this.other.finger = false
    if (this.phase === 'run') { this.resting = true; this.speed = 0 }
    this.keep('now')
  }

  // --- time --------------------------------------------------------------------

  private owed = 0
  advance(seconds: number): void {
    this.owed += seconds
    // To the nearest step: frames a hair short or long of one still get one each.
    while (this.owed >= STEP / 2) { this.owed -= STEP; this.step(STEP) }
  }

  private step(dt: number): void {
    this.time += dt
    const ahead = this.phase === 'run' ? 1 : 0
    for (const one of [this.me, this.other]) { one.since += dt; one.poked += dt; one.turn += (ahead - one.turn) * Math.min(1, dt * 9) }
    while (this.struck.length > 0 && this.time - this.struck[0].at > 1.5) this.struck.shift()
    if (this.phase === 'run') this.runOn(dt)
    else if (this.phase === 'judge') this.judge(dt)
    else if (this.phase === 'rewind') this.runBack(dt)
  }

  private runOn(dt: number): void {
    if (!this.me.finger && !this.other.finger) this.still += dt
    if (this.still > PATIENCE) this.resting = true
    this.speed += ((this.resting ? 0 : 1) - this.speed) * Math.min(1, dt * 6)
    if (this.resting && this.speed < 0.02) this.speed = 0
    const before = this.d
    this.d = Math.min(this.end, this.d + paceAt(this.d, this.end) * this.speed * dt)
    const bar = Math.floor(this.d / BAR)
    if (bar !== Math.floor(before / BAR)) {
      this.strike(bar)
      this.cues.push(voices.bar(stepOf(bar), false), voices.bar(stepOf(bar) + 2, true))
    }
    if (!this.saved.two) this.other.to = this.rivalWants()
    // Both come to the middle for the stands. Whoever still has something coming down on it is not helped out of the way.
    const homing = (side: Side): boolean => this.end - this.d < HOMING && !this.shots.some((s) => s.to === side)
    this.glide(this.me, homing('me') ? 0 : this.me.to, dt)
    this.glide(this.other, homing('rival') ? 0 : this.other.to, dt)
    this.fly(dt * this.speed)
    this.rows.forEach((row, i) => {
      const at = rowAt(i)
      if (row.turning && turnsLeft(at - before, row.turns) !== turnsLeft(at - this.d, row.turns)) this.cues.push(voices.turning(turnsLeft(at - this.d)))
      if (before < at && this.d >= at) { this.pass('me', row, i); this.pass('rival', row, i) }
    })
    if (this.d >= this.end) this.arrive()
  }

  private rivalWants(): number {
    const x = this.other.x
    // Out of the way of what is coming, if it is one who looks up.
    const shot = this.shots.find((s) => s.to === 'rival')
    if (shot && !this.demo && dodges(this.rival, this.saved.seed, shot.row)) return shot.t > 0.25 ? (shot.x > 0 ? -LANE : LANE) : x
    const i = this.rows.findIndex((_, n) => rowAt(n) > this.d)
    if (i < 0) return x
    if (rowAt(i) - this.d > MINDS[this.rival].sees) return x < 0 ? -LANE * 0.6 : LANE * 0.6
    const child = this.me.to < 0 ? -1 : 1
    // The round shown by itself has its sides fixed.
    if (this.demo) return i === 0 ? LANE : -LANE
    // The parrot keeps an eye on the child until late. The others make up their minds once.
    if (this.mind.row !== i || (this.rival === 'parrot' && rowAt(i) - this.d > 4.4)) this.mind = { row: i, side: chooses(this.rival, this.saved.seed, i, this.rows[i], this.saved.other, this.saved.me, child) }
    return this.mind.side * LANE
  }

  private glide(one: Runner, to: number, dt: number): void {
    const quick = 14
    one.vx = clamp(one.vx + ((to - one.x) * quick * quick - one.vx * 2 * quick) * dt, -11, 11)
    let x = one.x + one.vx * dt
    for (let i = 0; i < this.rows.length; i++) {
      const off = keepOff(rowAt(i) - this.d)
      if (off === 0) continue
      // Beside a post a runner stays on its own side of it.
      const side = one.x < 0 ? -1 : 1
      if (x * side < off) { x = side * off; if (one.vx * side < 0) one.vx = 0 }
    }
    one.x = clamp(x, -REACH, REACH)
  }

  private pass(side: Side, row: Row, i: number): void {
    const gate = gateOn(row, this.runner(side).x)
    if (gate === 'sling') {
      const to = across(side), at = this.runner(to)
      this.shots.push({ to, from: this.runner(side).x, x: at.x, t: 0, row: i })
      this.cues.push(voices.sling)
      const one = this.runner(side)
      one.gate = gate; one.since = 0
      if (this.isChild(side)) this.feels.push('burst')
      return
    }
    this.mark(side, gate)
  }

  private mark(side: Side, gate: Exclude<GateKind, 'sling'>): void {
    const one = this.runner(side)
    if (side === 'me') this.saved.me = through(this.saved.me, gate)
    else this.saved.other = through(this.saved.other, gate)
    one.gate = gate
    one.since = 0
    this.splashes.push({ who: side, gate })
    this.cues.push(voices.gate(gate, !this.isChild(side)))
    if (this.isChild(side)) this.feels.push(GATES[gate].mark > 0 ? 'settle' : 'bump')
    this.keep('now')
  }
  private isChild(side: Side): boolean { return side === 'me' || this.saved.two }

  /** What is in the air comes down where its runner was when it was slung: on the runner, or beside it on the bars. */
  private fly(dt: number): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i]
      shot.t += dt
      if (shot.t < FLIGHT) continue
      this.shots.splice(i, 1)
      if (Math.abs(this.runner(shot.to).x - shot.x) < HIT) this.mark(shot.to, this.cast.face.foul)
      else { this.puddles.push({ side: shot.to, x: shot.x, d: this.d, at: this.time }); this.cues.push(voices.missed) }
    }
  }

  private arrive(): void {
    this.phase = 'judge'
    this.t = 0
    this.speed = 0
    this.nextLook = 0
    this.rung = this.shaken = false
    this.shots.length = 0
    this.verdict = verdict(this.saved.me, this.saved.other)
    this.me.finger = this.other.finger = false
    this.saved.phase = 'done'
    this.cues.push(voices.arrived)
    this.keep('now')
  }

  private judge(dt: number): void {
    if (this.t >= OVER) return
    this.t += dt
    for (const one of [this.me, this.other]) { one.x += -one.x * Math.min(1, dt * 8); one.vx = 0 }
    const look = glance(this.t, this.saved.me, this.saved.other)
    // He has the glass on the thing before he makes a face at it.
    if (look && look.nth >= this.nextLook && look.k > 0.3) { this.nextLook = look.nth + 1; this.cues.push(voices.found(look.spot, look.mark)) }
    if (this.t >= WREATH && !this.rung) { this.rung = true; this.cues.push(voices.wreath); this.feels.push('settle') }
    if (this.t >= SHAKE && !this.shaken) { this.shaken = true; if (this.verdict!.shake) { this.cues.push(voices.shake); this.feels.push('burst') } }
  }

  private runBack(dt: number): void {
    this.t += dt
    const k = clamp(this.t / this.lasts, 0, 1), before = this.d
    this.d = this.from * (1 - smooth(k))
    const bar = Math.floor(this.d / BAR)
    if (bar !== Math.floor(before / BAR)) this.strike(bar)
    // Each down one side of its run, clear of every post, and to its place once the first row is behind it.
    const home = this.d < rowAt(0) - 4 || this.d > this.end - 4
    for (const [one, x] of [[this.me, home ? 0 : -LANE], [this.other, home ? 0 : LANE]] as const) { one.x += (x - one.x) * Math.min(1, dt * 14); one.vx = 0; one.to = one.x }
    if (k < 1) return
    this.phase = 'dress'
    this.d = 0
    this.t = 0
    this.verdict = null
    this.rows = this.demo ? SHOWN : rowsOf(this.saved.seed)
    this.cast = this.demo ? FIRST_CAST : castOf(this.saved.seed)
    this.me.x = this.other.x = 0
  }

  // --- what the picture asks -----------------------------------------------------

  /** How far the two are up on to the stands, 0..1. */
  get onStand(): number { return this.phase === 'judge' ? smooth(this.t / (ARRIVE * 0.6)) : this.phase === 'rewind' ? 1 - smooth(this.t / 0.3) : 0 }
  /** The winner's stand goes up when the wreath is on. Shared, neither does. */
  raised(side: Side): number { return this.verdict?.wreath === side ? STAND.up * (this.phase === 'rewind' ? 1 - smooth(this.t / 0.3) : smooth(this.wreathOn(side) * 2 - 1)) : 0 }
  height(side: Side): number { return STAND.high * this.onStand + this.raised(side) + this.hop * 0.7 }
  /** Up on to the stands, and off them again. */
  private get hop(): number { return this.phase === 'judge' || this.phase === 'rewind' ? Math.sin(clamp(this.t / (this.phase === 'judge' ? ARRIVE * 0.6 : 0.3), 0, 1) * Math.PI) : 0 }
  depth(): number { return this.phase === 'judge' ? this.end + STAND.on * this.onStand : this.d }

  /** Whether that one's wreath is on its way or on: 0..1. */
  wreathOn(side: Side): number {
    if (this.phase !== 'judge' || !this.verdict || !has(side, this.verdict.wreath)) return 0
    return clamp((this.t - WREATH) / (WREATH_ON - WREATH), 0, 1)
  }
  shaking(side: Side): number {
    if (this.phase !== 'judge' || !this.verdict || !has(side, this.verdict.shake)) return 0
    return this.t > SHAKE && this.t < OVER ? (this.t - SHAKE) / (OVER - SHAKE) : 0
  }
  /** How splashed the judge is, 0..1. */
  get splashed(): number {
    return this.phase === 'judge' && this.verdict?.shake ? clamp((this.t - SHAKE) / 0.5, 0, 1) : 0
  }
}
