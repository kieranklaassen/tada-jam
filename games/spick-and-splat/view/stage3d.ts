import * as THREE from 'three'
import { BAR, FLIGHT, LANE, RUN_X, STAND_X, between, lengthOf, rowAt, turnAt } from '../course'
import { GATES, GATE_KINDS, ROWS, SPOTS, type Dressing, type GateKind } from '../gates'
import { WREATH, glance, wreathAt, type Side } from '../judging'
import { PARTS, following, type Part } from '../looks'
import type { Race, Target } from '../race'
import { stepOf } from '../tune'
import { C, ENAMEL, FELT, RAINBOW, SATIN, ball, join, makeLook, paint, type Shape } from './look'
import * as parts from './parts'
import { Runner3D, Wardrobe, acting } from './runner3d'
import * as things from './things'

// The scene, built once and then only posed. It reads the race; the one thing it
// changes is to empty `splashes` once it has drawn them. Everything there is many of is instanced; whatever comes and
// goes is hidden and not removed.

export type Guide = { targets: readonly Target[]; glow: number; hand: { x: number; y: number; press: number; opacity: number } | null }
export type Pixel = { x: number; y: number }

const SIDES = [['me', -1], ['rival', 1]] as const
const signOf = (side: Side): -1 | 1 => (side === 'me' ? -1 : 1)
/** How far from the middle the two stand at the start: near to each other, and then each runs out into its own run. */
const START_X = 1.27, RACK_X = 3
const LONG = lengthOf(ROWS) + 4, BARS = Math.ceil(LONG / BAR), FROM = -4
const BITS = 150, DROPS = 5
/** Where the haze has swallowed everything. */
const FAR = 95
const clamp = (n: number, a: number, b: number): number => Math.min(b, Math.max(a, n))
const ease = (k: number): number => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, k: number): number => a + (b - a) * k
const PLAYER = ['#ff8a1f', '#2f9fe0'] as const

/** The colour of a bar follows its note. */
const barHue = (bar: number): number => ((stepOf(bar) % 8) + 8) % 8
const drop3d = (): Shape => paint(ball(1, [0, 0, 0], [1, 1, 1], 7), '#ffffff', ENAMEL)
const puddle3d = (): Shape => join([[0, 0, 0.6], [0.5, 0.2, 0.34], [-0.45, 0.34, 0.3], [-0.2, -0.52, 0.32], [0.42, -0.42, 0.22]].map(([x, z, r]) => paint(ball(r, [x, 0, z], [1, 0.12, 1], 12), C.white, SATIN)))
const paintGround = (shape: Shape): Shape => paint(shape, (x, _, z) => ['#57a765', '#5dad69', '#64b56d', '#59aa62'][Math.abs(Math.round(Math.sin(x * 0.31 + z * 0.17) * 1.6 + Math.cos(z * 0.23 - x * 0.11) * 1.6)) % 4], FELT)
/** What flies up out of each gate. */
const BURST: Readonly<Record<GateKind, readonly string[]>> = {
  shower: [C.water, C.foam, '#4fb4ea'], paint: ['#ff4fa0', '#ffd23f', '#35b5e8'], mud: [C.mud, C.mudDark], pie: [C.whip, C.custard, C.wafer],
  gown: ['#ff9fc6', '#ffcc3d', '#fff6e2'], suit: [C.gold, C.nightPale, '#fff6e2'], sack: ['#d8bd8a', '#b9935a'], bag: [C.bin, '#ffdf3f', '#d9402f'],
  coil: ['#ffd046', '#ff9fc6', '#fff6e2'], blooms: ['#ff6d9f', '#b78cf0', '#ffb428', '#3f9e4d'], nest: ['#8a5a30', '#c69a55', '#3ea7e0'], goo: [C.goo, C.gooDark],
  jewels: ['#ffcc3d', '#ff3f6d', '#35c5e8'], stars: [C.gold, '#fff6e2', '#2f6fd6'], sauce: [C.sauce, C.mustard, C.noodle], ice: [C.pink, C.mint, C.whip], sling: [C.mud],
}
const SPLATS = [[-0.35, 1.05, 0.3], [0.5, 1.4, 0.26], [0.1, 2.75, 0.22], [-0.72, 2.0, 0.22], [0.66, 2.2, 0.2], [-0.1, 0.75, 0.24], [0.3, 1.95, 0.16], [-0.5, 1.5, 0.2], [0.75, 0.95, 0.26]] as const

export function runnerX(race: Race, side: Side): number {
  const s = signOf(side), one = race.runner(side), middle = mix(START_X, RUN_X, ease(race.d / 7))
  return mix(s * middle + one.x, s * STAND_X, race.onStand)
}

export class Stage {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(36, 1.44, 0.3, 220)
  private readonly look = makeLook()
  private readonly wardrobe = new Wardrobe()
  readonly runners: Readonly<Record<Side, Runner3D>>
  private readonly acts = { me: acting('child', { face: 0, hair: 0, clothes: 0, worn: 0 }, { hair: 0, face: 0, clothes: 0, front: 0 }), rival: acting('pig', { face: 0, hair: 0, clothes: 0, worn: 0 }, { hair: 0, face: 0, clothes: 0, front: 0 }) }
  private readonly bars: Readonly<Record<Side, THREE.InstancedMesh>>
  private readonly screws: THREE.InstancedMesh
  private readonly bed: THREE.InstancedMesh
  /** Where the bars leave off. */
  private laid = 0
  private readonly shaken: Readonly<Record<Side, Set<number>>> = { me: new Set(), rival: new Set() }
  private readonly frames: Record<'fine' | 'foul' | 'sling' | 'cog', THREE.InstancedMesh>
  private readonly signs = new Map<GateKind, THREE.InstancedMesh>()
  private readonly drops: THREE.InstancedMesh
  /** What comes down in a gate. */
  private readonly wet: Partial<Record<GateKind, THREE.Color>> = { shower: new THREE.Color('#7fd3f7'), mud: new THREE.Color('#6b3f1f'), sauce: new THREE.Color(C.sauce), pie: new THREE.Color(C.whip), ice: new THREE.Color(C.pink), goo: new THREE.Color(C.goo) }
  private readonly bits: THREE.InstancedMesh
  private readonly bitState = Array.from({ length: BITS }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, r: 0, life: 0 }))
  private nextBit = 0
  private readonly shadows: THREE.InstancedMesh
  private readonly rings: THREE.InstancedMesh
  private readonly landing: THREE.InstancedMesh
  private readonly blobs: THREE.InstancedMesh
  private readonly puddles: THREE.InstancedMesh
  private readonly drums: THREE.InstancedMesh[]
  private readonly drumAt: { x: number; z: number; mesh: number; n: number }[] = []
  private readonly startGroup = new THREE.Group()
  private readonly bell: THREE.Mesh
  private readonly knobs: Readonly<Record<'solo' | 'duel', THREE.Mesh>>
  private readonly racks: Readonly<Record<Side, { group: THREE.Group; items: Record<Part, THREE.Mesh> }>>
  private readonly endGroup = new THREE.Group()
  private readonly judge = new THREE.Group()
  private readonly stands: Readonly<Record<Side, THREE.Mesh>>
  private readonly face: Record<'eyes' | 'pupils' | 'browL' | 'browR' | 'lipL' | 'lipR' | 'mouth', THREE.Mesh>
  private readonly splats: THREE.InstancedMesh
  private readonly glass: THREE.Mesh
  private readonly pane: THREE.Mesh
  private readonly arm: THREE.Mesh
  private readonly wreaths: Readonly<Record<Side, THREE.Mesh>>
  private readonly glow: THREE.Sprite[]
  private readonly hand: THREE.Sprite
  private readonly shapes: Shape[] = []
  private readonly own: { dispose(): void }[] = []
  private readonly m = new THREE.Matrix4()
  private readonly q = new THREE.Quaternion()
  private readonly e = new THREE.Euler()
  private readonly v = new THREE.Vector3()
  private readonly s = new THREE.Vector3()
  private readonly c = new THREE.Color()
  private width = 1180
  private height = 820
  private chance = 7
  private readonly white = new THREE.Color('#ffffff')
  private readonly up = new THREE.Vector3(0, 1, 0)

  constructor() {
    const { scene, look } = this
    scene.background = look.sky
    scene.fog = new THREE.Fog('#d9ecd8', 26, FAR)
    this.runners = { me: new Runner3D('me', look, this.wardrobe), rival: new Runner3D('rival', look, this.wardrobe) }
    scene.add(this.runners.me.root, this.runners.rival.root)

    this.bars = { me: this.many('bars-me', things.bar(), BARS), rival: this.many('bars-rival', things.bar(), BARS) }
    this.screws = this.many('screws', things.screws(), BARS * 2)
    this.bed = this.many('bed', things.bed(), 2)
    for (const [side, s] of SIDES) {
      for (let i = 0; i < BARS; i++) {
        this.restBar(side, i)
        this.bars[side].setColorAt(i, this.c.set(RAINBOW[barHue(i + FROM)]))
        this.put(this.screws, i * 2 + (s > 0 ? 1 : 0), s * RUN_X, 0, -(i + FROM + 0.5) * BAR)
      }
    }
    this.frames = { fine: this.many('gates-fine', things.fineArch(), ROWS * 4), foul: this.many('gates-foul', things.foulArch(), ROWS * 4), sling: this.many('gates-sling', things.slingArch(), ROWS * 2), cog: this.many('axles', things.cog(), ROWS * 2) }
    for (const kind of GATE_KINDS) this.signs.set(kind, this.many(`sign-${kind}`, things.sign(kind), ROWS * 2))
    this.drops = this.many('drops', drop3d(), ROWS * 4 * DROPS)
    this.bits = this.many('bits', drop3d(), BITS)
    this.blobs = this.many('blobs', drop3d(), 4)
    this.puddles = this.many('puddles', puddle3d(), 6)

    // The meadow, and what grows on it.
    this.scenery()
    this.drums = ['#e63a34', '#2f6fd6', '#7a4bc0'].map((colour) => this.many('drum', things.drum(colour), 14))
    for (let i = 0; i < 40; i++) {
      const s = i % 2 ? 1 : -1, z = -(2 + Math.floor(i / 2) * 8.6 + (s > 0 ? 3 : 0))
      this.drumAt.push({ x: s * (6.4 + ((i * 7) % 5) * 0.32), z, mesh: i % 3, n: i })
    }

    // The start.
    this.startGroup.position.z = 0.55
    this.mesh('start-post', things.startPost(), this.startGroup)
    const flags = things.bunting()
    this.shapes.push(flags)
    this.mesh('start-flags', flags, this.startGroup).position.z = -1.9
    const back = this.mesh('end-flags', flags, this.endGroup)
    back.position.set(0, 1.5, -7.2)
    back.scale.set(1.35, 1.12, 1)
    this.bell = this.mesh('start-bell', things.startBell(), this.startGroup)
    this.bell.position.set(0, 2.56, 0.14)
    this.knobs = { solo: this.mesh('knob-solo', things.robotKnob(), this.startGroup), duel: this.mesh('knob-duel', things.pairKnob(), this.startGroup) }
    scene.add(this.startGroup)
    const rack = things.rack()
    this.shapes.push(rack)
    const makeRack = (side: Side, s: number): { group: THREE.Group; items: Record<Part, THREE.Mesh> } => {
      const group = new THREE.Group()
      group.position.set(s * RACK_X, 0, 0.35)
      this.mesh(`rack-${side}`, rack, group)
      const items = Object.fromEntries(PARTS.map((part) => [part, this.mesh(`tray-${side}-${part}`, null, group)])) as Record<Part, THREE.Mesh>
      scene.add(group)
      return { group, items }
    }
    this.racks = { me: makeRack('me', -1), rival: makeRack('rival', 1) }

    // The end.
    this.stands = { me: this.mesh('stand-me', things.stand('#e63a34'), this.endGroup), rival: this.mesh('stand-rival', things.stand('#2f6fd6'), this.endGroup) }
    for (const [side, s] of SIDES) this.stands[side].position.set(s * STAND_X, 0, -1.6)
    this.mesh('deck', things.deck(), this.endGroup).position.z = -3.75
    this.mesh('cord', things.cord(), this.endGroup).position.z = -1.6
    this.judge.position.z = -4.6
    this.judge.userData.jamObject = 'judge'
    this.mesh('judge-body', things.judgeBody(), this.judge)
    this.face = {
      eyes: this.mesh('judge-eyes', things.judgeEyes(), this.judge), pupils: this.mesh('judge-pupils', things.judgePupils(), this.judge), browL: this.mesh('judge-brow-left', things.judgeBrow(-1), this.judge), browR: this.mesh('judge-brow-right', things.judgeBrow(1), this.judge),
      lipL: this.mesh('moustache-left', things.moustache(-1), this.judge), lipR: this.mesh('moustache-right', things.moustache(1), this.judge), mouth: this.mesh('judge-mouth', things.judgeMouth(), this.judge),
    }
    this.splats = this.many('judge-splats', puddle3d(), SPLATS.length, this.judge)
    this.glass = this.mesh('reading-glass', things.glass(), this.endGroup)
    this.glass.userData.jamObject = 'reading-glass'
    const clear = new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0.24, depthWrite: false }), disc = new THREE.CircleGeometry(0.42, 28)
    this.pane = new THREE.Mesh(disc, clear)
    this.pane.name = 'glass-pane'
    this.glass.add(this.pane)
    this.arm = this.mesh('judge-arm', things.armRod(), this.endGroup)
    this.arm.userData.jamObject = 'reading-glass'
    const leaves = things.wreath()
    this.shapes.push(leaves)
    this.wreaths = { me: this.mesh('wreath-me', leaves, this.endGroup), rival: this.mesh('wreath-rival', leaves, this.endGroup) }
    this.endGroup.add(this.judge)
    scene.add(this.endGroup)

    // Flat things on the ground, and what shows an idle child the next move.
    const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dark = new THREE.MeshBasicMaterial({ map: look.round, color: '#2a2350', transparent: true, opacity: 0.42, depthWrite: false }), hoop = new THREE.RingGeometry(0.62, 0.78, 40).rotateX(-Math.PI / 2), paintOn = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false })
    this.shadows = this.decal('shadow-blobs', flat, dark, 12)
    this.rings = this.decal('player-rings', hoop, paintOn, 2)
    this.landing = this.decal('landing-rings', hoop, paintOn, 4)
    SIDES.forEach((_, i) => this.rings.setColorAt(i, this.c.set(PLAYER[i])))
    for (let i = 0; i < 4; i++) this.landing.setColorAt(i, this.white)
    const halo = new THREE.SpriteMaterial({ map: look.round, color: '#fff3a0', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })
    this.glow = Array.from({ length: 2 }, () => { const one = new THREE.Sprite(halo.clone()); one.name = 'glow'; one.renderOrder = 8; scene.add(one); this.own.push(one.material); return one })
    const glove = new THREE.SpriteMaterial({ map: look.hand, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, toneMapped: false })
    this.hand = new THREE.Sprite(glove)
    this.hand.name = 'ghost-hand'
    this.hand.center.set(0.35, 0.92)
    this.hand.renderOrder = 9
    scene.add(this.hand)
    this.own.push(clear, disc, flat, dark, hoop, paintOn, halo, glove)
  }

  // --- building ------------------------------------------------------------------

  private mesh(name: string, shape: Shape | null, on: THREE.Object3D): THREE.Mesh {
    const one = new THREE.Mesh(shape ?? undefined, this.look.enamel)
    one.name = name
    if (shape) this.shapes.push(shape)
    on.add(one)
    return one
  }
  private many(name: string, shape: Shape, count: number, on: THREE.Object3D = this.scene): THREE.InstancedMesh {
    const one = new THREE.InstancedMesh(shape, this.look.enamel, count)
    one.name = name
    one.frustumCulled = false
    this.shapes.push(shape)
    // Every one has colours of its own from the start, so that they all share one program.
    for (let i = 0; i < count; i++) { one.setColorAt(i, this.white); this.hide(one, i) }
    on.add(one)
    this.own.push(one)
    return one
  }
  private decal(name: string, shape: Shape, material: THREE.Material, count: number): THREE.InstancedMesh {
    const one = new THREE.InstancedMesh(shape, material, count)
    one.name = name
    one.frustumCulled = false
    one.renderOrder = 2
    this.scene.add(one)
    this.own.push(one)
    return one
  }
  private put(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, turn = 0, sx = 1, sy = sx, sz = sx, roll = 0): void {
    mesh.setMatrixAt(i, this.m.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(0, turn, roll)), this.s.set(sx, sy, sz)))
    mesh.instanceMatrix.needsUpdate = true
  }
  /** Out of sight under the ground. */
  private hide(mesh: THREE.InstancedMesh, i: number): void { this.put(mesh, i, 0, -9, 0, 0, 0.001) }
  private restBar(side: Side, i: number, dip = 0, tip = 0): void {
    // A low bar is longer than a high one.
    const hue = barHue(i + FROM), s = signOf(side)
    this.put(this.bars[side], i, s * RUN_X, -dip, -(i + FROM + 0.5) * BAR, 0, 1 - hue * 0.014, 1, 1, tip)
  }
  private roll(): number { this.chance = (Math.imul(this.chance, 1664525) + 1013904223) >>> 0; return this.chance / 2 ** 32 }

  private scenery(): void {
    const ground = new THREE.PlaneGeometry(260, 300, 26, 30).rotateX(-Math.PI / 2).translate(0, -0.62, -110)
    const meadow = this.mesh('meadow', paintGround(ground), this.scene)
    meadow.matrixAutoUpdate = false
    const hills = this.many('hills', things.hill(), 22), colours = ['#5fae68', '#7cc274', '#4a9c62', '#9fd184']
    for (let i = 0; i < 22; i++) {
      const s = i % 2 ? 1 : -1, z = -(6 + Math.floor(i / 2) * 17), big = 7 + this.roll() * 6
      this.put(hills, i, s * (17 + this.roll() * 12), -1.2, z, this.roll() * 3, big * 1.3, 3 + this.roll() * 4.5, big)
      hills.setColorAt(i, this.c.set(colours[i % 4]))
    }
    const trees = this.many('cymbal-trees', things.cymbalTree(), 20)
    for (let i = 0; i < 20; i++) this.put(trees, i, (i % 2 ? 1 : -1) * (10.9 + this.roll() * 2.8), -0.55, -(1 + i * 8.8 + this.roll() * 3), this.roll() * 6, 1.1 + this.roll() * 0.6)
    const flowers = this.many('bell-flowers', things.bellFlower(), 130)
    for (let i = 0; i < 130; i++) {
      const s = i % 2 ? 1 : -1
      this.put(flowers, i, s * (5.15 + this.roll() ** 1.6 * 7), -0.6, 4.4 - (i / 130) * (LONG + 26), this.roll() * 6, 0.9 + this.roll() * 0.9)
      flowers.setColorAt(i, this.c.set(['#ff6d8f', '#ffd23f', '#fff6e2', '#b78cf0', '#ff9a4d'][i % 5]))
    }
  }

  resize(width: number, height: number): void {
    this.width = width; this.height = height
    this.camera.aspect = width / height
    // As wide as the start needs, on any surface; a taller one sees more sky and track.
    const across = 0.5
    this.camera.fov = Math.max(34, (Math.atan(across / this.camera.aspect) * 360) / Math.PI)
    this.camera.updateProjectionMatrix()
  }

  // --- each frame ------------------------------------------------------------------

  update(race: Race, guide: Guide | null, step: number): void {
    this.placeCamera(race)
    this.poseRunners(race)
    this.ringBars(race)
    this.placeGates(race)
    this.fling(race, step)
    this.poseStart(race)
    this.poseEnd(race)
    this.lookOn(race)
    this.showGuide(race, guide)
  }

  private placeCamera(race: Race): void {
    const { camera } = this, z = -race.d
    const go = race.phase === 'dress' ? 0 : ease(race.d / 9), stop = race.phase === 'judge' ? ease(race.t / 0.9) : race.phase === 'rewind' ? 1 - ease(race.t / 0.7) : 0
    const at = this.v.set(0, mix(mix(2.2, 5.9, go), 3.0, stop), z + mix(mix(8.15, 8.3, go), 8.4, stop))
    // Put away or opened at the end, the camera stands where the end is.
    if (stop > 0) at.z = mix(at.z, -race.end - 1.6 + 9.2, stop)
    camera.position.copy(at)
    camera.lookAt(0, mix(mix(1.5, 1.3, go), 2.45, stop), mix(z + mix(-0.4, -4.6, go), -race.end - 1.6, stop))
    camera.updateMatrixWorld()
  }

  private poseRunners(race: Race): void {
    const seen = race.phase === 'judge' ? glance(race.t, race.saved.me, race.saved.other) : null
    SIDES.forEach(([side, s], i) => {
      const a = this.acts[side], one = race.runner(side), wreath = race.wreathOn(side)
      a.who = race.who(side); a.look = race.look(side); a.marks = race.marks(side); a.cast = race.cast
      a.x = runnerX(race, side); a.y = race.height(side); a.z = -race.depth()
      // Whoever is new at the start drops in.
      if (side === 'rival' && race.phase === 'dress') a.y += 2.6 * (1 - ease((race.time - race.came) / 0.28)) ** 2
      a.turn = one.turn; a.d = race.phase === 'rewind' ? -race.d : race.d; a.speed = race.phase === 'rewind' ? 1 : race.phase === 'run' ? race.speed : 0
      a.time = race.time + i * 0.23; a.sway = one.vx; a.between = between(race.d, race.rows.length); a.gate = one.gate; a.since = one.since; a.poked = one.poked
      a.shake = race.shaking(side); a.still = race.phase === 'judge' ? race.onStand : 0
      a.sorry = race.verdict && race.phase === 'judge' && race.verdict.wreath !== 'both' && race.verdict.wreath !== side ? ease((race.t - WREATH - 0.5) / 0.6) : 0
      a.proud = ease(wreath * 2 - 1) * (race.verdict?.wreath === 'both' ? 0.6 : 1)
      const mine = seen?.who === side
      a.gazeX = race.phase === 'dress' ? (side === 'me' && !race.tried ? -0.45 : -s * 0.5) * (0.5 + 0.5 * Math.sin(race.time * 0.9 + i)) : seen && !mine ? -s * 0.7 : 0
      a.gazeY = mine ? 0.5 : 0
      for (const part of PARTS) a.fresh[part] = race.time - one.changed[part]
      this.runners[side].update(a)
      const z = -race.depth(), on = race.onStand * 0.34 + race.raised(side), r = 1.5 - Math.min(0.5, (a.y - on) * 0.4)
      this.put(this.shadows, i, a.x, 0.02 + on, z, 0, r, 1, r)
      const yours = race.who(side) === 'child' && race.phase !== 'judge'
      this.put(this.rings, i, a.x, 0.03, z, 0, yours ? 1 : 0)
    })
  }

  /** The bars go as far as the round does, and there the deck begins. */
  private layBars(end: number): void {
    if (this.laid === end) return
    this.laid = end
    const n = Math.floor((end + 0.45) / BAR) - FROM, long = n * BAR
    this.bars.me.count = this.bars.rival.count = n
    this.screws.count = n * 2
    for (const [, s] of SIDES) this.put(this.bed, s > 0 ? 1 : 0, s * RUN_X, 0, -(long / 2 + FROM * BAR), 0, 1, 1, long)
  }

  private ringBars(race: Race): void {
    this.layBars(race.end)
    for (const [side] of SIDES) {
      const now = new Map<number, number>()
      for (const one of race.struck) if (one.side === side) now.set(one.bar - FROM, race.time - one.at)
      for (const i of this.shaken[side]) if (!now.has(i)) { if (i >= 0 && i < BARS) this.restBar(side, i); this.shaken[side].delete(i) }
      for (const [i, t] of now) {
        if (i < 0 || i >= BARS) continue
        const swing = Math.exp(-t * 5)
        this.restBar(side, i, Math.max(-0.015, Math.sin(t * 34 + 0.9) * 0.11 * swing), Math.sin(t * 27) * 0.02 * swing)
        this.bars[side].setColorAt(i, this.c.set(RAINBOW[barHue(i + FROM)]).lerp(this.white, 0.55 * Math.exp(-t * 7)))
        this.bars[side].instanceColor!.needsUpdate = true
        this.shaken[side].add(i)
      }
    }
  }

  private placeGates(race: Race): void {
    const count = { fine: 0, foul: 0, sling: 0, cog: 0 }, signs = new Map<GateKind, number>()
    let drop = 0
    race.rows.forEach((row, n) => {
      const z = -rowAt(n), gap = rowAt(n) - race.d
      // Behind the child, or lost in the haze.
      if (gap < -10 || gap > FAR) return
      // Two gates with the same crooked posts stand one a little behind the other, so that their thorns pass.
      const apart = !row.turning && row.left !== 'sling' && row.right !== 'sling' && GATES[row.left].mark === GATES[row.right].mark ? 0.14 : 0
      const turn = row.turning ? turnAt(gap, row.turns) * Math.PI : 0, turning = turn % Math.PI !== 0
      for (const [, s] of SIDES) {
        if (row.turning) this.put(this.frames.cog, count.cog++, s * RUN_X, 0, z, turn * 2)
        for (const [kind, lane] of [[row.left, -1], [row.right, 1]] as const) {
          const x = s * RUN_X + Math.cos(turn) * lane * LANE, zz = z - Math.sin(turn) * lane * LANE - lane * apart
          const frame = kind === 'sling' ? 'sling' : GATES[kind].mark > 0 ? 'fine' : 'foul'
          this.put(this.frames[frame], count[frame]++, x, 0, zz, turn)
          // It nods as the runner comes under it.
          const near = Math.max(0, 1 - Math.abs(gap) / 3), bob = Math.sin(race.time * 3 + n + lane) * 0.05 + near * 0.12 * Math.sin(race.time * 20), i = signs.get(kind) ?? 0
          signs.set(kind, i + 1)
          this.put(this.signs.get(kind)!, i, x, 4.0 + bob, zz, turn + Math.sin(race.time * 1.6 + n) * 0.22)
          const wet = this.wet[kind]
          if (wet && !turning) for (let k = 0; k < DROPS; k++) {
            const fall = (race.time * (kind === 'shower' ? 1.5 : 0.8) + k / DROPS + k * 0.37) % 1
            this.put(this.drops, drop, x + ((k * 0.41) % 1 - 0.5) * 1.3, 3.1 - fall * 3.0, zz, 0, kind === 'shower' ? 0.055 : 0.09, kind === 'shower' ? 0.2 : 0.13, 0.055)
            this.drops.setColorAt(drop++, wet)
          }
        }
      }
    })
    for (const key of ['fine', 'foul', 'sling', 'cog'] as const) { this.frames[key].count = count[key]; this.frames[key].visible = count[key] > 0 }
    for (const [kind, mesh] of this.signs) { mesh.count = signs.get(kind) ?? 0; mesh.visible = mesh.count > 0 }
    this.drops.count = drop
    this.drops.visible = drop > 0
    if (this.drops.instanceColor) this.drops.instanceColor.needsUpdate = true
  }

  /** Bits thrown up by a gate, blobs in the air, and what missed. */
  private fling(race: Race, step: number): void {
    for (const { who, gate } of race.splashes) this.burst(gate, runnerX(race, who), 1.3 + race.height(who), -race.depth(), 22, race.speed)
    race.splashes.length = 0
    if (race.shaking('me') > 0 || race.shaking('rival') > 0) for (const [side, s] of SIDES) if (race.shaking(side) > 0 && step > 0 && this.roll() < step * 55) {
      const foul = this.foulOn(race, side)
      this.burst(foul[Math.floor(this.roll() * foul.length)] ?? 'mud', runnerX(race, side), 1.6 + race.height(side), -race.depth(), 2, 0, [-s * 1.2, 2.5, -5.5])
    }
    let flying = 0
    this.bitState.forEach((bit, i) => {
      if (bit.life <= 0) { if (bit.y > -5) { bit.y = -9; this.hide(this.bits, i) } return }
      flying++
      bit.life -= step
      bit.vy -= 14 * step
      bit.x += bit.vx * step; bit.y += bit.vy * step; bit.z += bit.vz * step
      if (bit.y < bit.r) { bit.y = bit.r; bit.vy *= -0.35; bit.vx *= 0.6; bit.vz *= 0.6 }
      const r = bit.r * clamp(bit.life * 4, 0, 1)
      this.put(this.bits, i, bit.x, bit.y, bit.z, i, Math.max(0.001, r))
    })
    this.bits.visible = flying > 0
    this.colourClods(race.cast.face.foul)
    this.blobs.visible = this.landing.visible = race.shots.length > 0
    if (race.shots.length > 0) for (let i = 0; i < 4; i++) {
      const shot = race.shots[i]
      if (!shot) { this.hide(this.blobs, i); this.put(this.landing, i, 0, -9, 0, 0, 0); continue }
      const k = shot.t / FLIGHT, s = signOf(shot.to), x = mix(-s * RUN_X + shot.from, s * RUN_X + shot.x, k)
      // It keeps up with the runners, over an arc between the two runs, while the ring where it will land closes in.
      this.put(this.blobs, i, x, 1 + Math.sin(k * Math.PI) * 3.4 - k * 0.6, -race.d, race.time * 9, 0.34 + 0.1 * Math.sin(race.time * 30), 0.36, 0.36)
      const r = 1.5 - 0.6 * k + 0.12 * Math.sin(race.time * 24)
      this.put(this.landing, i, s * RUN_X + shot.x, 0.05, -race.d, race.time * 4, r, 1, r)
    }
    this.puddles.visible = race.puddles.length > 0
    if (race.puddles.length > 0) for (let i = 0; i < 6; i++) {
      const one = race.puddles[race.puddles.length - 1 - i]
      if (one) this.put(this.puddles, i, signOf(one.side) * RUN_X + one.x, 0.015, -one.d, one.x * 9, 0.8 * ease((race.time - one.at) / 0.15 + 0.2))
      else this.hide(this.puddles, i)
    }
  }

  private clods: Dressing | null = null
  /** What is slung, and lies where it missed, is what makes a face foul in this round. */
  private colourClods(foul: Dressing): void {
    if (this.clods === foul) return
    this.clods = foul
    const [one, dark] = BURST[foul]
    this.signs.get('sling')!.geometry = this.wardrobe.get(`sling ${foul}`, () => things.sign('sling', foul))
    for (let i = 0; i < 4; i++) { this.blobs.setColorAt(i, this.c.set(one)); this.landing.setColorAt(i, this.c.set(foul === 'pie' ? '#ffffff' : dark)) }
    for (let i = 0; i < 6; i++) this.puddles.setColorAt(i, this.c.set(one))
    for (const mesh of [this.blobs, this.landing, this.puddles]) mesh.instanceColor!.needsUpdate = true
  }
  private shaker = ''
  /** The judge gets on him what whoever shook had on. */
  private colourSplats(race: Race): void {
    const shake = race.verdict?.shake, foul = shake ? this.foulOn(race, shake === 'rival' ? 'rival' : 'me') : [], key = foul.join()
    if (this.shaker === key || foul.length === 0) return
    this.shaker = key
    SPLATS.forEach((_, i) => { const from = BURST[foul[i % foul.length]]; this.splats.setColorAt(i, this.c.set(from[(i >> 1) % 2])) })
    this.splats.instanceColor!.needsUpdate = true
  }
  /** Everything foul a runner has on. */
  private foulOn(race: Race, side: Side): Dressing[] { const marks = race.marks(side); return SPOTS.filter((spot) => marks[spot] < 0).map((spot) => race.cast[spot].foul) }
  private burst(gate: GateKind, x: number, y: number, z: number, n: number, speed: number, push: readonly [number, number, number] = [0, 0, 0]): void {
    const colours = BURST[gate]
    for (let k = 0; k < n; k++) {
      const i = this.nextBit, bit = this.bitState[i], a = this.roll() * 7, out = 1 + this.roll() * 2.6
      this.nextBit = (i + 1) % BITS
      Object.assign(bit, { x: x + Math.cos(a) * 0.4, y: y + this.roll() * 0.8 - 0.4, z, vx: Math.cos(a) * out + push[0], vy: 2 + this.roll() * 4 + push[1], vz: Math.sin(a) * out - speed * 5.5 + push[2], r: 0.06 + this.roll() * 0.1, life: 0.6 + this.roll() * 0.5 })
      this.bits.setColorAt(i, this.c.set(colours[k % colours.length]))
    }
    this.bits.instanceColor!.needsUpdate = true
  }

  private poseStart(race: Race): void {
    const near = race.d < 24
    this.startGroup.visible = near
    const t = race.time - race.rang, asks = race.phase === 'dress' && race.tried ? Math.sin(race.time * 5) * 0.12 : 0
    this.bell.rotation.z = (t < 2.5 ? Math.sin(t * 13) * 0.7 * Math.exp(-t * 1.6) : 0) + asks
    // The knob that is on stands out, larger and lit up by its own size; the other is pushed in.
    const kick = 1 + 0.25 * Math.sin(clamp((race.time - race.came) / 0.3, 0, 1) * Math.PI)
    for (const [key, x, on] of [['solo', -0.36, !race.saved.two], ['duel', 0.36, race.saved.two]] as const) {
      const knob = this.knobs[key]
      knob.position.set(x, 0.97, on ? 0.3 : 0.1)
      knob.scale.setScalar(on ? 1.18 * kick : 0.82)
    }
    for (const [side, s] of SIDES) {
      const { group, items } = this.racks[side], here = near && race.who(side) === 'child'
      group.visible = here
      if (!here) continue
      group.position.y = side === 'rival' ? -3.4 * (1 - ease((race.time - race.came) / 0.35)) : 0
      const look = race.look(side), skin = parts.SKINS
      for (const part of PARTS) {
        const next = following(look, part), item = items[part], [x, y, z] = things.TRAYS[part], jump = Math.max(0, 1 - (race.time - race.runner(side).changed[part]) / 0.3)
        const then = { ...look, [part]: next }, hue = parts.hairColour('child', then)
        let size = 0.62, lift = 0
        if (part === 'hair') { item.geometry = this.wardrobe.get(`hair ${next} ${hue}`, () => parts.hair(next, hue, 'child')); lift = next === 3 || next === 5 ? 0.12 : -0.08 }
        else if (part === 'face') { item.geometry = this.wardrobe.get(`bust ${skin[next]}`, () => parts.bust(skin[next])); size = 0.6 }
        else if (part === 'clothes') { item.geometry = this.wardrobe.get(`outfit ${next}`, () => parts.outfit(next)); size = next > 3 ? 0.85 : 0.95 }
        else { item.geometry = this.wardrobe.get(`worn ${next}`, () => parts.worn(next)); const onHead = parts.ON_HEAD.includes(next); size = onHead ? 0.72 : next === 4 ? 0.62 : 1.05; lift = onHead ? -0.05 : -9 }
        // Whatever it is, its lowest place stands on the tray.
        if (!item.geometry.boundingBox) item.geometry.computeBoundingBox()
        const floor = (part === 'worn' ? -0.3 : -0.4) - item.geometry.boundingBox!.min.y * size
        lift = part === 'clothes' ? floor : Math.max(lift, floor)
        item.position.set(x, y + lift + jump * 0.35, z)
        item.scale.setScalar(size * (1 - jump * 0.6))
        // What is worn behind is shown from behind.
        item.rotation.y = (part === 'worn' && !parts.ON_HEAD.includes(next) ? Math.PI : 0) + Math.sin(race.time * 0.9 + x * 3) * 0.5 + jump * 5 * s
      }
    }
  }

  private poseEnd(race: Race): void {
    this.endGroup.position.z = -race.end
    this.endGroup.visible = race.end - race.d < FAR
    const t = race.t, judging = race.phase === 'judge', now = race.time, me = race.saved.me, other = race.saved.other
    const look = judging ? glance(t, me, other) : null, seen = look && look.k > 0.3 ? Math.sin(clamp((look.k - 0.3) / 0.7, 0, 1) * Math.PI) : 0
    const bong = now - race.bonged, ring = bong < 1.6 ? Math.sin(bong * 16) * 0.1 * Math.exp(-bong * 2.4) : 0
    const { judge, face } = this
    let lean = 0, hop = 0, yaw = 0, tilt = ring, brow = 0, droop = 0, curl = 0, open = 0.35
    if (look) {
      const s = signOf(look.who)
      yaw = s * 0.42; lean = 0.13
      if (look.mark < 0) { lean -= seen * 0.34; brow = seen * 0.16; open = 0.35 + seen * 0.9; droop = look.spot === 'clothes' || look.spot === 'hair' ? seen : 0; curl = look.spot === 'front' || look.spot === 'face' ? seen * 1.3 : 0; tilt += seen * Math.sin(t * 40) * 0.03 }
      else if (look.mark > 0) { hop = seen * 0.3; brow = seen * 0.22; curl = seen; open = 0.35 + seen * 0.6; if (look.spot === 'clothes') lean += seen * 0.3 }
      else brow = -seen * 0.06
    }
    const splashed = race.splashed
    if (splashed > 0) { const away = Math.sin(clamp((t - WREATH - 0.9) / 1.4, 0, 1) * Math.PI); lean -= away * 0.22; droop = Math.max(droop, 0.55); open = Math.max(open, away * 1.4) }
    judge.rotation.set(lean, yaw, tilt)
    judge.position.y = hop + 0.02 * Math.sin(now * 1.7)
    const gaze = look ? signOf(look.who) * 0.05 : Math.sin(now * 0.6) * 0.04, blink = (now * 0.23) % 1 > 0.97 ? 0.1 : 1, z = 1.02
    face.eyes.position.set(0, things.JUDGE.eyes, z); face.eyes.scale.y = blink * (1 + (look?.mark ? seen * 0.3 : 0))
    face.pupils.position.set(gaze, things.JUDGE.eyes - (look ? 0.05 : 0), z + 0.06); face.pupils.scale.y = blink
    for (const [one, s] of [[face.browL, -1], [face.browR, 1]] as const) { one.position.set(s * 0.32, things.JUDGE.eyes + 0.36 + brow, z - 0.03); one.rotation.z = -s * (look && look.mark < 0 ? -0.45 : 0.1) * (look ? seen : 0.4) }
    for (const [one, s] of [[face.lipL, -1], [face.lipR, 1]] as const) { one.position.set(s * 0.02, things.JUDGE.lip, 1.24); one.rotation.z = s * (curl * 0.6 - droop * 0.75 + 0.04 * Math.sin(now * 2)) }
    face.mouth.position.set(0, things.JUDGE.lip - 0.26, 1.2); face.mouth.scale.y = open
    this.splats.visible = splashed > 0
    if (splashed > 0) this.colourSplats(race)
    if (splashed > 0) SPLATS.forEach(([x, y, r], i) => {
      const k = ease(splashed * 2.2 - i * 0.12)
      this.splats.setMatrixAt(i, this.m.compose(this.v.set(x, y, Math.sqrt(Math.max(0.1, 1.24 - x * x)) + 0.07), this.q.setFromEuler(this.e.set(Math.PI / 2, 0, 0)), this.s.setScalar(k < 0.3 ? 0.0001 : r * k)))
      this.splats.instanceMatrix.needsUpdate = true
    })

    // The glass goes to what he looks at, held out in front of the runner; at rest he has it by his side.
    const rest = [2.05, 1.7, -3.5] as const, to: [number, number, number] = [...rest]
    if (look) {
      const s = signOf(look.who), high = { hair: 2.62, face: 2.22, clothes: 1.2, front: 1.66 }[look.spot]
      to[0] = s * STAND_X; to[1] = high; to[2] = -0.55
    }
    const k = look ? ease(look.k / 0.3) : 1
    if (look && k < 1) {
      const from = look.nth === 0 ? rest : [-to[0], to[1], to[2]]
      for (const i of [0, 1, 2] as const) to[i] = mix(from[i], to[i], k)
    }
    this.glass.position.set(...to)
    this.glass.rotation.set(0, 0, look ? 0.5 * Math.sign(to[0]) : 0.12)
    this.pane.visible = look !== null
    // At rest his arm reaches from his side to the handle; while he looks, the glass is shown without it.
    const hand = this.v.set(0, -1.02, 0).applyEuler(this.glass.rotation).add(this.glass.position), side = Math.sign(hand.x) || 1
    this.arm.position.set(side * 1.15, 1.55, -4.2)
    const d = this.s.copy(hand).sub(this.arm.position), long = d.length()
    this.arm.quaternion.setFromUnitVectors(this.up, d.normalize())
    this.arm.scale.set(1, long, 1)
    this.arm.visible = !look

    // The wreath on its cord, and then on somebody.
    const slid = judging ? wreathAt(t, me, other) : 0, both = race.verdict?.wreath === 'both'
    for (const [name, s] of SIDES) {
      this.stands[name].position.y = race.raised(name)
      const wreath = this.wreaths[name], on = race.wreathOn(name), falls = judging && t >= WREATH
      wreath.visible = name === 'me' ? !falls || on > 0 : falls && on > 0
      const x = slid * STAND_X * 0.98
      if (!falls || on === 0) { wreath.position.set(x, things.CORD - 0.66, -1.6); wreath.rotation.set(0, 0, judging ? Math.sin(t * 5) * 0.09 : Math.sin(now * 1.5) * 0.07); wreath.scale.setScalar(1); continue }
      const over = ease(on / (both ? 0.45 : 0.25)), down = ease((on - 0.3) / 0.7)
      // Laid round the neck, it moves with whoever wears it.
      const neck = 1.53 + this.runners[name].root.position.y
      wreath.position.set(mix(x, s * STAND_X, over), mix(things.CORD - 0.66, neck, down * down), -1.6)
      wreath.rotation.set(-Math.PI / 2 * ease(on * 1.6), 0, 0)
      wreath.scale.setScalar(mix(name === 'me' ? 1 : 0.93, 0.88, down))
    }
    this.put(this.shadows, 2, 0, -0.5, -race.end - 4.6, 0, 5, 1, 4)
    this.put(this.shadows, 3, -STAND_X, 0.02, -race.end - 1.6, 0, 2.6, 1, 2.6)
    this.put(this.shadows, 4, STAND_X, 0.02, -race.end - 1.6, 0, 2.6, 1, 2.6)
  }

  private lookOn(race: Race): void {
    const count = [0, 0, 0]
    let shaded = 0
    this.drumAt.forEach((one) => {
      const ahead = -one.z - race.d
      if (ahead < -11 || ahead > 72) return
      const n = one.n, i = count[one.mesh]++
      // Each turns to watch the runners go by, and rolls a little on the beat.
      const mine = one.x < 0 ? -RUN_X : RUN_X, near = clamp(1 - Math.abs(one.z + race.d) / 16, 0, 1)
      const turn = Math.atan2(mine - one.x, -race.d - one.z), beat = Math.abs(Math.sin(race.time * 6.2 + n)) * near * (race.speed > 0.2 || race.phase === 'judge' ? 1 : 0.35)
      this.put(this.drums[one.mesh], i, one.x, -0.6 + beat * 0.22, one.z, turn, 1.08 + beat * 0.03, 1.08 - beat * 0.05, 1.08, Math.sin(race.time * 3 + n) * 0.05)
      if (shaded < 7) this.put(this.shadows, 5 + shaded++, one.x, -0.59, one.z, 0, 2.2, 1, 2.2)
    })
    this.drums.forEach((mesh, i) => { mesh.count = count[i]; mesh.visible = count[i] > 0 })
    for (; shaded < 7; shaded++) this.hide(this.shadows, 5 + shaded)
  }

  private showGuide(race: Race, guide: Guide | null): void {
    this.glow.forEach((one, i) => {
      const target = guide?.targets[i], at = target && guide.glow > 0 ? this.where(race, target) : null
      one.visible = at !== null
      if (!at) return
      one.position.copy(at.at)
      one.scale.setScalar(at.r * (3.3 + 0.4 * Math.sin(race.time * 3.4)))
      one.material.opacity = guide!.glow * (0.5 + 0.2 * Math.sin(race.time * 3.4))
    })
    const hand = guide?.hand
    this.hand.visible = !!hand && hand.opacity > 0.01
    if (!hand || !this.hand.visible) return
    const far = 4, high = 2 * far * Math.tan((this.camera.fov * Math.PI) / 360), wide = high * this.camera.aspect
    this.v.set((hand.x / this.width - 0.5) * wide, (0.5 - hand.y / this.height) * high, -far)
    this.hand.position.copy(this.v).applyMatrix4(this.camera.matrixWorld)
    this.hand.material.opacity = hand.opacity
    this.hand.scale.setScalar(high * 0.17 * (1 - 0.16 * hand.press))
  }

  // --- where things are for a finger -------------------------------------------------

  private readonly spot = new THREE.Vector3()
  /** The middle of a thing and how far a finger may be from it. */
  where(race: Race, target: Target): { at: THREE.Vector3; r: number } | null {
    const at = this.spot, near = race.phase === 'dress'
    if ('of' in target) {
      const { of, what } = target, x = runnerX(race, of), y = race.height(of), z = -race.depth()
      if (near && what !== 'runner' && race.who(of) === 'child') { const [tx, ty, tz] = things.TRAYS[what]; return { at: at.set(signOf(of) * RACK_X + tx, ty, 0.35 + tz), r: 0.5 } }
      return { at: at.set(x, y + 1.3, z), r: 0.75 }
    }
    switch (target.what) {
      case 'bell': return near ? { at: at.set(0, 2.15, 0.69), r: 0.5 } : null
      case 'solo': return near ? { at: at.set(-0.36, 0.97, 0.85), r: 0.36 } : null
      case 'duel': return near ? { at: at.set(0.36, 0.97, 0.85), r: 0.36 } : null
      case 'judge': return race.phase === 'judge' ? { at: at.set(0, 2.3, -race.end - 3.6), r: 0.95 } : null
      case 'track': return race.phase === 'judge' ? { at: at.set(0, 0.1, -race.end + 0.9), r: 0.8 } : { at: at.set(0, 0, -race.depth() - 3), r: 1 }
    }
  }
  /** A point of the scene in the surface's own pixels. */
  toPixels(at: THREE.Vector3): Pixel {
    const p = this.v.copy(at).project(this.camera)
    return { x: (p.x * 0.5 + 0.5) * this.width, y: (0.5 - p.y * 0.5) * this.height }
  }

  /** What is under a finger. The parts of a runner answer as themselves, and nothing is smaller than a fingertip. */
  pick(race: Race, at: Pixel): Target {
    let best: Target = { what: 'track' }, least = 1
    const offer = (target: Target, x: number, y: number, z: number, r: number, min = 26): void => {
      const p = this.toPixels(this.spot.set(x, y, z)), edge = this.toPixels(this.spot.set(x + r, y, z)), size = Math.max(min, Math.abs(edge.x - p.x)), away = Math.hypot(at.x - p.x, at.y - p.y) / size
      if (away < least) { least = away; best = target }
    }
    if (race.phase !== 'dress' && race.phase !== 'judge') return best
    for (const [of] of SIDES) {
      const x = runnerX(race, of), y = race.height(of), z = -race.depth()
      for (const [what, h, r] of [['hair', 2.2, 0.36], ['face', 1.86, 0.36], ['clothes', 0.9, 0.56], ['worn', 1.38, 0.2]] as const) offer({ what, of }, x, y + h, z, r)
      if (race.phase === 'dress' && race.who(of) === 'child') for (const part of PARTS) { const [tx, ty, tz] = things.TRAYS[part]; offer({ what: part, of }, signOf(of) * RACK_X + tx, ty - 0.05, 0.35 + tz, 0.56) }
    }
    for (const what of ['bell', 'solo', 'duel', 'judge'] as const) { const one = this.where(race, { what }); if (one) offer({ what }, one.at.x, one.at.y, one.at.z, one.r, what === 'bell' ? 44 : 30) }
    return best
  }

  dispose(): void {
    for (const shape of this.shapes) shape.dispose()
    for (const one of this.own) one.dispose()
    this.wardrobe.dispose()
    this.look.dispose()
  }
}
