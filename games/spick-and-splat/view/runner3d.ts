import * as THREE from 'three'
import { gait, jog, still, stepAt, type Pose } from '../gait'
import { FIRST_CAST, wornAt, type Cast, type GateKind, type Marks } from '../gates'
import type { Look as Dress, Who } from '../looks'
import type { Look, Shape } from './look'
import * as parts from './parts'

// One runner as a puppet: a root on the ground, a body that leans and
// squashes, a head on it, and two feet that stay out of the leaning. What it
// wears and what the gates left on it are parts put on and taken off; each
// shape is made once, the first time somebody needs it.

export class Wardrobe {
  private readonly kept = new Map<string, Shape>()
  get(key: string, make: () => Shape): Shape {
    let shape = this.kept.get(key)
    if (!shape) this.kept.set(key, (shape = make()))
    return shape
  }
  dispose(): void { for (const shape of this.kept.values()) shape.dispose() }
}

export type Acting = {
  who: Who
  look: Dress
  marks: Marks
  /** What a mark stands for in this round. */
  cast: Cast
  x: number; y: number; z: number
  /** 0 facing the child, 1 facing down the track. */
  turn: number
  /** Place on the track for its feet, how fast it goes (0..1), and the seconds its jogging runs on. */
  d: number; speed: number; time: number
  /** How fast it is moving across its run, for the lean. */
  sway: number
  /** 0..1 how close it is to going between the posts of a gate, where it folds its arms in. */
  between: number
  /** What it ran through last, how long ago, and how long ago it was touched. */
  gate: GateKind | null; since: number; poked: number
  /** 0..1 through shaking itself; how far it is standing still; how proud it is, and how put out. */
  shake: number; still: number; proud: number; sorry: number
  /** Where it looks: -1..1 left to right, and up. */
  gazeX: number; gazeY: number
  /** Seconds since each part was changed at the start. */
  fresh: { face: number; hair: number; clothes: number; worn: number }
}
const NONE = 99
export const acting = (who: Who, look: Dress, marks: Marks): Acting => ({ who, look, marks, cast: FIRST_CAST, x: 0, y: 0, z: 0, turn: 0, d: 0, speed: 0, time: 0, sway: 0, between: 0, gate: null, since: NONE, poked: NONE, shake: 0, still: 0, proud: 0, sorry: 0, gazeX: 0, gazeY: 0, fresh: { face: NONE, hair: NONE, clothes: NONE, worn: NONE } })

/** A jump that dies away: 0, up, and wobbling back to 0. */
const boing = (t: number, length = 0.6): number => (t < 0 || t > length ? 0 : Math.sin((t / length) * Math.PI * 3) * (1 - t / length) ** 1.5)
const hump = (t: number, a: number, b: number): number => { const k = (t - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) }
const ease = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t) }

/** How a leg reaches its foot, `down` below the hip and `ahead` of it: the turn of the thigh and of the shin, the knee to the front. */
export function legTo(down: number, ahead: number): { thigh: number; shin: number } {
  const { THIGH, SHIN } = parts, far = Math.min(THIGH + SHIN - 0.004, Math.max(0.2, Math.hypot(down, ahead))), aim = Math.atan2(ahead, Math.max(0.05, down))
  const bend = Math.acos((THIGH * THIGH + far * far - SHIN * SHIN) / (2 * THIGH * far)), knee = aim + bend
  const shin = Math.atan2(Math.sin(aim) * far - Math.sin(knee) * THIGH, Math.cos(aim) * far - Math.cos(knee) * THIGH)
  return { thigh: -knee, shin: -shin }
}

export class Runner3D {
  readonly root = new THREE.Group()
  private readonly hip = new THREE.Vector3()
  readonly head = new THREE.Group()
  private readonly lean = new THREE.Group()
  private readonly meshes: Record<'body' | 'headBall' | 'eyes' | 'mouth' | 'hair' | 'wornHead' | 'wornBody' | 'armL' | 'armR' | 'thighL' | 'thighR' | 'footL' | 'footR' | 'tail' | 'faceMark' | 'bodyMark' | 'frontHead' | 'frontBody', THREE.Mesh>
  private readonly pose: Pose = still()
  private readonly onSpot: Pose = still()
  private readonly wardrobe: Wardrobe

  constructor(name: string, look: Look, wardrobe: Wardrobe) {
    this.wardrobe = wardrobe
    this.root.name = name
    this.root.userData.jamObject = name
    const mesh = (part: string, on: THREE.Object3D): THREE.Mesh => { const m = new THREE.Mesh(undefined, look.enamel); m.name = `${name}-${part}`; on.add(m); return m }
    this.root.add(this.lean)
    this.lean.add(this.head)
    this.head.position.y = parts.HEAD_AT
    this.meshes = {
      body: mesh('body', this.lean), headBall: mesh('head', this.head), eyes: mesh('eyes', this.head), mouth: mesh('mouth', this.head), hair: mesh('hair', this.head), wornHead: mesh('worn-head', this.head), wornBody: mesh('worn', this.lean),
      armL: mesh('arm-left', this.lean), armR: mesh('arm-right', this.lean), thighL: mesh('thigh-left', this.root), thighR: mesh('thigh-right', this.root), footL: mesh('foot-left', this.root), footR: mesh('foot-right', this.root), tail: mesh('tail', this.lean),
      faceMark: mesh('mark-head', this.head), bodyMark: mesh('mark-body', this.lean), frontHead: mesh('front-head', this.head), frontBody: mesh('front-body', this.lean),
    }
  }

  private wear(part: keyof Runner3D['meshes'], key: string | null, make: () => Shape): void {
    const mesh = this.meshes[part]
    mesh.visible = key !== null
    if (key !== null) mesh.geometry = this.wardrobe.get(key, make)
  }

  private worn = ''
  private dress({ who, look, marks, cast }: Acting): void {
    // Most frames nobody changes anything.
    const face = wornAt(cast, 'face', marks.face), hair = wornAt(cast, 'hair', marks.hair), clothes = wornAt(cast, 'clothes', marks.clothes), front = wornAt(cast, 'front', marks.front)
    const all = `${who} ${look.face} ${look.hair} ${look.clothes} ${look.worn} ${face} ${hair} ${clothes} ${front}`
    if (all === this.worn) return
    this.worn = all
    const tint = parts.skin(who, look), hue = parts.hairColour(who, look)
    const { sleeve, long, thigh, shin } = clothes === null ? parts.LIMBS[look.clothes] : clothes === 'suit' ? parts.SUIT : parts.BARE, bare = parts.limb(who, look)
    this.wear('headBall', `head ${who} ${tint}`, () => parts.head(who, tint))
    this.wear('eyes', `eyes ${who}`, () => parts.eyes(who))
    this.wear('mouth', 'mouth', parts.mouth)
    this.wear('hair', hair ? `${hair} ${hue} ${who === 'child'}` : `hair ${look.hair} ${hue}`, () => (hair ? parts.HAIR_DONE[hair as keyof typeof parts.HAIR_DONE](hue, who) : parts.hair(look.hair, hue, who)))
    this.wear('body', clothes ?? `clothes ${look.clothes}`, () => (clothes ? parts.PUT_ON[clothes as keyof typeof parts.PUT_ON]() : parts.clothes(look.clothes)))
    const onHead = parts.ON_HEAD.includes(look.worn)
    this.wear('wornHead', onHead ? `worn ${look.worn}` : null, () => parts.worn(look.worn))
    this.wear('wornBody', onHead ? null : `worn ${look.worn}`, () => parts.worn(look.worn))
    this.wear('armL', `arm ${who} ${tint} ${sleeve} ${long} left`, () => parts.arm(who, -1, tint, sleeve, long))
    this.wear('armR', `arm ${who} ${tint} ${sleeve} ${long} right`, () => parts.arm(who, 1, tint, sleeve, long))
    for (const part of ['thighL', 'thighR'] as const) this.wear(part, `thigh ${thigh ?? bare} ${thigh !== null}`, () => parts.thigh(thigh ?? bare, thigh !== null))
    for (const part of ['footL', 'footR'] as const) this.wear(part, `shin ${who} ${shin ?? bare} ${shin !== null}`, () => parts.shin(who, shin ?? bare, shin !== null))
    this.wear('tail', who === 'child' ? null : `tail ${who}`, () => parts.tail(who)!)
    this.wear('faceMark', face === 'paint' ? `paint ${who === 'child'}` : face, () => (face === 'paint' ? parts.facePaint(who) : face === 'shower' ? parts.bubbles() : face === 'pie' ? parts.pieHead() : parts.mudHead()))
    this.wear('bodyMark', face === 'mud' || face === 'pie' ? `${face} body` : null, () => (face === 'pie' ? parts.pieBody() : parts.mudBody()))
    this.wear('frontHead', front && `${front} head`, () => parts.DOWN_THE_FRONT[front as keyof typeof parts.DOWN_THE_FRONT][0]())
    this.wear('frontBody', front && `${front} body`, () => parts.DOWN_THE_FRONT[front as keyof typeof parts.DOWN_THE_FRONT][1]())
  }

  update(a: Acting): void {
    this.dress(a)
    const { pose, onSpot, meshes: m } = this, t = a.time, far = a.speed
    gait(a.who, stepAt(a.d), 1, pose)
    gait(a.who, jog(a.who, t), 0, onSpot)
    const mix = (x: number, y: number): number => (x + (y - x) * far) * (1 - a.still)
    const since = a.since, gate = a.gate
    // What each gate does to a runner for the moment after it.
    let spin = 0, jump = 0, tall = 0, wobble = 0, chin = 0, wide = 0
    if (gate === 'shower' || gate === 'paint') { wobble = Math.sin(since * 46) * 0.16 * hump(since, 0, 0.9); tall = 0.06 * hump(since, 0, 0.5) }
    else if (gate === 'mud' || gate === 'pie') { tall = -0.3 * hump(since, 0, 0.45); wobble = Math.sin(since * 17) * 0.24 * hump(since, 0.05, 0.9) }
    else if (gate === 'gown' || gate === 'suit') { spin = ease(since / 0.65) * Math.PI * 2; jump = 0.45 * hump(since, 0, 0.65); chin = -0.35 * hump(since, 0.6, 2) }
    else if (gate === 'sack' || gate === 'bag') { tall = -0.36 * hump(since, 0, 0.35); jump = 0.16 * hump(since, 0.32, 0.6) }
    else if (gate === 'coil' || gate === 'blooms') { tall = 0.24 * hump(since, 0, 0.55); chin = -0.2 * hump(since, 0.4, 1.8) }
    else if (gate === 'nest' || gate === 'goo') { jump = 0.38 * hump(since, 0, 0.4); wobble = Math.sin(since * 30) * 0.12 * hump(since, 0.2, 0.9) }
    else if (gate === 'jewels' || gate === 'stars') { jump = 0.28 * hump(since, 0, 0.35) + 0.16 * hump(since, 0.35, 0.6); chin = -0.4 * hump(since, 0.5, 2) }
    else if (gate === 'sauce' || gate === 'ice') { tall = -0.16 * hump(since, 0, 0.3); wobble = Math.sin(since * 21) * 0.2 * hump(since, 0, 0.8) }
    const poke = boing(a.poked), shaking = hump(a.shake, 0, 0.72), rattle = Math.sin(t * 58) * shaking
    const born = Math.min(a.fresh.clothes, a.fresh.worn), puff = boing(born), pop = boing(a.fresh.face), spring = boing(a.fresh.hair, 0.8)
    if (a.poked < 0.7) { jump += 0.4 * hump(a.poked, 0, 0.4); if (a.who === 'cat') spin += ease(a.poked / 0.6) * Math.PI * 2 }
    jump += a.proud * 0.3 * Math.abs(Math.sin(t * 5.5))
    wide += puff * 0.12 + poke * 0.1

    this.root.position.set(a.x, a.y, a.z)
    this.root.rotation.y = a.turn * Math.PI + spin
    const up = mix(onSpot.up, pose.up) + jump, breathe = a.still * Math.sin(t * 2.4) * 0.015
    const size = Math.max(0.55, mix(onSpot.tall - 1, pose.tall - 1) + 1 + tall + breathe - puff * 0.1 - a.proud * 0.04 * Math.sin(t * 5) - a.sorry * 0.1)
    this.lean.scale.set(1 / Math.sqrt(size) + wide, size, 1 / Math.sqrt(size) + wide)
    const faces = 1 - 2 * a.turn
    this.lean.rotation.set(mix(onSpot.pitch, pose.pitch), mix(onSpot.yaw, pose.yaw) + rattle * 0.7, mix(onSpot.roll, pose.roll) - a.sway * 0.05 * faces + wobble + rattle * 0.12)
    const wide3 = parts.wideOf(a.who)
    for (const one of [m.body, m.bodyMark, m.frontBody, m.wornBody]) { one.scale.x = wide3; one.scale.z = wide3 }
    const gowned = wornAt(a.cast, 'clothes', a.marks.clothes) === 'gown'
    // Tipped over, it rolls on its rim and not through the bar.
    const { x: tip, z: roll } = this.lean.rotation, [rim, low] = gowned ? [0.57, 0.11] : [0.36, 0.38]
    this.lean.position.y = Math.max(up, 0.03 + rim * wide3 * this.lean.scale.x * Math.sin(Math.min(1.2, Math.hypot(tip, roll))) - low * size)
    // The head comes after the body, and looks back at the child once something has happened to it.
    const back = a.turn > 0.5 ? ease((since - 0.35) / 0.25) * (1 - ease((since - 1.75) / 0.35)) * (gate ? 1 : 0) : 0
    this.head.rotation.set(mix(onSpot.headPitch, pose.headPitch) + chin + a.sorry * 0.34 - a.gazeY * 0.5 - back * 0.25, mix(onSpot.headYaw, pose.headYaw) + a.gazeX * 0.6 + a.sorry * 0.25 * Math.sin(t * 1.3) + back * Math.PI * (a.x < 0 ? -1 : 1) - rattle * 0.9, mix(onSpot.headRoll, pose.headRoll) + a.sway * 0.03 * faces - wobble * 0.6 + poke * 0.2)
    this.head.position.y = parts.HEAD_AT + pop * 0.06
    this.head.scale.setScalar(parts.HEAD_SIZE * (1 + pop * 0.1))
    m.hair.scale.set(1 - spring * 0.08, 1 + spring * 0.3, 1 - spring * 0.08)

    const blink = (t * 0.37 + (a.who === 'pig' ? 0.4 : 0)) % 1 > 0.965 ? 0.12 : 1, startled = hump(since, 0, 0.7)
    m.eyes.position.y = parts.EYES_AT[a.who]
    m.eyes.scale.set(1 + startled * 0.12, blink * (1 + startled * 0.35), 1)
    const at = parts.MOUTH_AT[a.who], open = Math.max(0.42, 1.5 * startled, 1.25 * hump(a.poked, 0, 0.6), a.gate ? 1.1 * back : 0, 1.15 * a.proud, 1.3 * hump(Math.min(a.fresh.face, a.fresh.hair, born), 0, 0.7))
    m.mouth.position.set(...at)
    m.mouth.scale.set(1.1 - open * 0.1, open, 1)

    const shoulder = parts.SHOULDER.x * wide3
    for (const [arm, side, swing] of [[m.armL, -1, mix(onSpot.armL, pose.armL)], [m.armR, 1, mix(onSpot.armR, pose.armR)]] as const) {
      const cheer = Math.max(hump(a.poked, 0, 0.6), a.proud * (0.75 + 0.25 * Math.sin(t * 7 + side)), startled * 0.7, Math.min(1, Math.abs(a.sway) * 0.09))
      arm.position.set(side * shoulder, parts.SHOULDER.y, 0)
      const out = mix(onSpot.out, pose.out) + 0.18 + cheer * 1.9 + shaking * 0.8
      arm.rotation.set(-swing, 0, side * (out + (Math.min(out, 0) - out) * a.between))
    }
    this.lean.updateMatrix()
    for (const [thigh, shin, side, p, q] of [[m.thighL, m.footL, -1, pose.left, onSpot.left], [m.thighR, m.footR, 1, pose.right, onSpot.right]] as const) {
      const hip = this.hip.set(side * parts.HIP.x * wide3, parts.HIP.y, 0).applyMatrix4(this.lean.matrix)
      const y = mix(q.y, p.y) + jump + (a.who === 'cat' ? up * 0.4 : 0) + (a.who === 'parrot' ? up * 0.92 : 0) + parts.ANKLE
      // A shoe tips with its shin, toe down behind and heel down in front, and still stands on the bar.
      const ahead = mix(q.z, p.z) - hip.z, level = legTo(hip.y - y, ahead).shin
      const leg = legTo(hip.y - y - Math.abs(Math.sin(level)) * (level > 0 ? 0.17 : 0.08), ahead)
      thigh.position.copy(hip)
      thigh.rotation.x = leg.thigh
      shin.position.set(hip.x, hip.y - Math.cos(leg.thigh) * parts.THIGH, hip.z - Math.sin(leg.thigh) * parts.THIGH)
      shin.rotation.x = leg.shin
    }
    if (m.tail.visible) {
      m.tail.position.set(0, parts.BODY_AT + 0.1, -0.16 * wide3 - (a.marks.clothes !== 0 || a.look.clothes !== 1 ? 0.13 : 0))
      m.tail.rotation.set(0, mix(onSpot.tail, pose.tail) * 0.6 + Math.sin(t * 6) * 0.2 * a.proud, Math.sin(t * 2.2) * 0.16)
    }
    if (wornAt(a.cast, 'face', a.marks.face) === 'shower') m.faceMark.rotation.y = t * 1.3
    else m.faceMark.rotation.y = 0
    if (gowned) m.body.rotation.y = Math.sin(t * 5) * 0.08
    else m.body.rotation.y = 0
    // A thing just put on comes down on to its place.
    m.frontHead.position.y = a.gate === 'jewels' || a.gate === 'stars' ? 1.1 * (1 - ease(since / 0.32)) ** 2 : 0
  }
}
