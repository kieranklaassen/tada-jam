import * as THREE from 'three'
import { BAR } from '../course'
import type { GateKind } from '../gates'
import { BELL, C, ENAMEL, FELT, METAL, RAINBOW, SATIN, ball, bellAt, cone, join, paint, pipe, ring, rod, slab, star, turned, type Shape } from './look'
import * as parts from './parts'

// Everything that is not a runner: the bars, the gates and what hangs over
// them, the start, the judge and his corner, and who looks on.

type At = readonly [number, number, number]

// --- the track ------------------------------------------------------------------

/** One bar, white, to take the colour of its note. Its top is the ground. */
export const bar = (): Shape => paint(slab(4.2, 0.2, BAR * 0.86, 0.045).translate(0, -0.1, 0), C.white)
export const screws = (): Shape => join([-1, 1].map((s) => paint(new THREE.CylinderGeometry(0.06, 0.115, 0.055, 10).translate(s * 1.78, 0.025, 0), C.steel, METAL)))
/** The frame under one run, one unit long. */
export const bed = (): Shape => join([
  ...[-1, 1].map((s) => paint(new THREE.BoxGeometry(0.3, 0.34, 1).translate(s * 1.62, -0.42, 0), C.wood, SATIN)),
  ...[-1, 1].map((s) => paint(new THREE.BoxGeometry(0.2, 0.09, 0.998).translate(s * 1.62, -0.25, 0), '#d2453c', FELT)),
  paint(new THREE.BoxGeometry(3.0, 0.1, 0.996).translate(0, -0.5, 0), C.woodDark, FELT),
])

// --- the gates ------------------------------------------------------------------

const POST = 1.04
/** Fine: a round green arch with bell flowers and leaves on it. */
export function fineArch(): Shape {
  const path: At[] = [[-POST, -0.1, 0], [-POST, 1.2, 0], [-POST, 2.35, 0], [-0.78, 3.0, 0], [0, 3.28, 0], [0.78, 3.0, 0], [POST, 2.35, 0], [POST, 1.2, 0], [POST, -0.1, 0]]
  const bits: Shape[] = [paint(pipe(path, 0.1, 30, 7), C.go)]
  for (const [i, [x, y]] of ([[-POST, 0.7], [-POST, 1.6], [-1.0, 2.5], [-0.62, 3.08], [0.62, 3.08], [1.0, 2.5], [POST, 1.6], [POST, 0.7]] as const).entries()) {
    bits.push(paint(ball(0.16, [x, y, 0], [1, 1, 1.1], 8), i % 2 ? '#fff6e2' : '#ffd23f'), paint(ball(0.07, [x, y, 0.15], [1, 1, 1], 6), i % 2 ? '#ffb428' : '#ff8a1f'), paint(ball(0.15, [x + 0.16 * Math.sign(-x), y - 0.17, 0], [1, 0.45, 0.4], 6), '#7ed957', SATIN))
  }
  return join(bits)
}
/** Foul: crooked red sticks with thorns, and something running down them. */
export function foulArch(): Shape {
  const path: At[] = [[-POST, -0.1, 0], [-0.93, 0.8, 0.05], [-1.12, 1.6, -0.05], [-0.95, 2.45, 0.05], [-0.98, 3.1, 0], [-0.3, 3.32, 0.05], [0.3, 3.08, -0.05], [1.0, 3.25, 0], [0.95, 2.4, 0.05], [1.12, 1.6, -0.05], [0.94, 0.8, 0.05], [POST, -0.1, 0]]
  const bits: Shape[] = []
  for (let i = 1; i < path.length; i++) bits.push(paint(rod(path[i - 1], path[i], 0.1, 0.1, 6), i % 2 ? C.stop : C.stopDark), paint(ball(0.115, path[i], [1, 1, 1], 7), C.stopDark))
  for (const [x, y, dx] of [[-1.0, 1.2, -1], [-1.02, 2.1, 1], [-1, 2.9, -1], [1.0, 1.2, 1], [1.02, 2.1, -1], [1, 2.9, 1]] as const) bits.push(paint(cone(0.005, 0.085, 0.3, 5).rotateZ(-dx * 1.35).translate(x + dx * 0.17, y, 0), '#3a2030'))
  for (const [x, long] of [[-0.62, 0.34], [-0.28, 0.52], [0.05, 0.26], [0.42, 0.46], [0.7, 0.3]] as const) bits.push(paint(rod([x, 3.16, 0], [x, 3.16 - long, 0], 0.06, 0.075, 7), C.mudDark, SATIN), paint(ball(0.095, [x, 3.16 - long, 0], [1, 1.2, 1], 8), C.mudDark, SATIN))
  return join(bits)
}
/** The sling: two blue posts and a yellow beam. */
export const slingArch = (): Shape => join([
  ...[-1, 1].flatMap((s) => [paint(rod([s * POST, -0.1, 0], [s * POST, 3.1, 0], 0.1), '#2f6fd6'), paint(ball(0.17, [s * POST, 3.15, 0], [1, 1, 1], 10), '#ffd23f'), ...[0.5, 1.3, 2.1].map((y) => paint(ring(0.11, 0.045, 12, 6).rotateX(Math.PI / 2).translate(s * POST, y, 0), '#ffd23f'))]),
  paint(rod([-POST, 3.12, 0], [POST, 3.12, 0], 0.11), '#ffd23f'),
])
/** What says that a pair turns: a cog on the axle, and a round plate that it turns on. */
export function cog(): Shape {
  const bits: Shape[] = [paint(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 20).translate(0, 3.95, 0), C.brass, METAL), paint(ball(0.17, [0, 4.08, 0], [1, 0.8, 1], 10), '#e63a34'), paint(rod([0, 0, 0], [0, 4, 0], 0.07), C.steel, METAL)]
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; bits.push(paint(new THREE.BoxGeometry(0.15, 0.15, 0.1).rotateY(-a).translate(Math.cos(a) * 0.17, 3.95, Math.sin(a) * 0.17), C.brass, METAL)) }
  return join(bits)
}

const wig = (): Shape => paint(ball(0.44, [0, 0, 0], [1, 0.95, 0.95], 16), '#ffe1c2', SATIN)
/** The thing itself, large, on top of its gate: about one and a quarter across, its middle at 0. */
export function sign(kind: GateKind, clod = 'mud'): Shape {
  // What lies in the spoon of the sling.
  const what = clod === 'pie' ? C.whip : C.mud
  switch (kind) {
    case 'paint': return join([
      // A box of face paints with its brush.
      paint(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 26).scale(1, 1, 0.8).rotateX(Math.PI / 2).translate(0, -0.05, 0), '#fff6e2', SATIN), ...['#ff4fa0', '#ffd23f', '#35b5e8', '#52b848', '#8f5fd0'].map((colour, i) => { const a = 0.5 + i * 0.95; return paint(ball(0.15, [Math.cos(a) * 0.38, -0.05 + Math.sin(a) * 0.29, 0.07], [1, 1, 0.5], 12), colour) }),
      paint(rod([0.52, -0.5, 0.2], [-0.12, 0.42, 0.2], 0.045, 0.06), '#e63a34'), paint(rod([-0.12, 0.42, 0.2], [-0.2, 0.54, 0.2], 0.07, 0.075), C.steel, METAL), paint(ball(0.1, [-0.24, 0.6, 0.2], [0.8, 1.5, 0.8], 10), '#ff4fa0', SATIN),
    ])
    case 'pie': return join([
      paint(new THREE.CylinderGeometry(0.62, 0.44, 0.26, 24), C.wafer, SATIN), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return paint(ball(0.115, [Math.cos(a) * 0.6, 0.12, Math.sin(a) * 0.6], [1, 0.75, 1], 8), '#e9b565', SATIN) }), paint(ball(0.52, [0, 0.13, 0], [1, 0.42, 1], 18), C.whip, SATIN),
      ...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257; return paint(ball(0.16, [Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3], [1, 0.9, 1], 10), i % 2 ? C.custard : C.whip, SATIN) }), paint(ball(0.15, [0, 0.47, 0], [1, 1, 1], 14), '#d81e3a'), paint(rod([0, 0.55, 0], [0.09, 0.76, 0], 0.018), '#3f9e4d'),
    ]).rotateX(0.62)
    case 'suit': return join([parts.suit(), ...[-1, 1].map((s) => paint(rod([s * 0.2, parts.SHOULDER.y, 0], [s * 0.45, parts.SHOULDER.y - 0.36, 0], 0.075, 0.055, 12), C.night, ENAMEL))]).translate(0, -0.93, 0).scale(1.12, 1.12, 1.12)
    case 'bag': return parts.bag().translate(0, -0.95, 0).scale(1.2, 1.2, 1.2)
    case 'blooms': return join([wig(), parts.blooms('#6b3a22')]).scale(0.95, 0.95, 0.95).translate(0, -0.42, 0)
    case 'goo': return join([wig(), parts.goo('#8a4a2a')]).scale(1.05, 1.05, 1.05).translate(0, -0.3, 0)
    case 'stars': return join([paint(star(0.62, 0.16), C.gold), paint(star(0.34, 0.28), '#fff6e2'), ...[[-0.62, 0.5, 0.2], [0.66, 0.36, 0.17], [0.72, -0.24, 0.14]].map(([x, y, r]) => paint(star(r, 0.12), '#2f6fd6').translate(x, y, 0)), paint(pipe([[-0.62, 0.45, -0.06], [0, 0.18, -0.1], [0.66, 0.32, -0.06]], 0.035, 14, 6), C.steel, METAL)])
    case 'ice': return join([
      paint(cone(0.03, 0.3, 0.78, 16).rotateX(Math.PI).translate(0, -0.33, 0), (x, y) => (Math.floor(y * 9 + x * 7) % 2 ? C.wafer : '#c98838'), SATIN), paint(ring(0.3, 0.05, 20, 7).rotateX(Math.PI / 2).translate(0, 0.05, 0), '#c98838', SATIN), paint(ball(0.36, [-0.17, 0.27, 0], [1, 0.95, 1], 16), C.pink, SATIN), paint(ball(0.34, [0.2, 0.3, 0.02], [1, 0.95, 1], 16), C.mint, SATIN), paint(ball(0.3, [0, 0.62, 0], [1, 0.95, 1], 16), C.whip, SATIN), paint(ball(0.1, [0, 0.93, 0], [1, 1, 1], 12), '#d81e3a'),
      ...[[-0.34, 0.02, 0.22, C.pink], [0.3, 0, 0.3, C.mint], [-0.08, 0.02, 0.36, C.pink]].map(([x, y, z, colour]) => paint(ball(0.08, [x as number, y as number, (z as number)], [1, 1.9, 0.8], 9), colour as string, SATIN)),
    ]).rotateZ(-0.2)
    case 'shower': return join([
      paint(cone(0.16, 0.62, 0.36, 20).translate(0, 0.05, 0), C.steel, METAL), paint(new THREE.CylinderGeometry(0.62, 0.6, 0.1, 20).translate(0, -0.17, 0), '#eef7fb'), paint(pipe([[0, 0.2, 0], [0, 0.52, 0], [0.18, 0.68, 0], [0.46, 0.6, 0]], 0.1, 16, 8), C.steel, METAL),
      ...[-0.4, -0.13, 0.14, 0.4].flatMap((x, i) => [0, 1].map((k) => paint(ball(0.075, [x + k * 0.1, -0.36 - k * 0.24 - (i % 2) * 0.08, 0.1 - k * 0.1], [1, 1.7, 1], 8), '#2f9fe0'))),
    ])
    case 'mud': return join([
      join([paint(new THREE.CylinderGeometry(0.5, 0.36, 0.72, 20, 1, true), '#8fa3b5', METAL), paint(new THREE.CylinderGeometry(0.43, 0.3, 0.66, 20), C.mudDark, SATIN), paint(ring(0.5, 0.05, 20, 6).rotateX(Math.PI / 2).translate(0, 0.36, 0), '#8fa3b5', METAL), paint(ball(0.47, [0, 0.34, 0], [1, 0.4, 1], 14), C.mud, SATIN)]).rotateZ(1.0).translate(0.22, 0.18, 0),
      paint(pipe([[-0.2, 0.32, 0], [-0.44, 0.16, 0], [-0.5, -0.3, 0]], 0.19, 12, 9), C.mud, SATIN), paint(ball(0.24, [-0.5, -0.4, 0], [1, 1.15, 1], 12), C.mud, SATIN), paint(ball(0.1, [-0.16, -0.32, 0.1], [1, 1.4, 1], 8), C.mud, SATIN), paint(ball(0.08, [-0.78, -0.12, 0.05], [1, 1.4, 1], 8), C.mudDark, SATIN),
    ])
    case 'gown': return parts.gown().translate(0, -0.66, 0).scale(0.95, 0.95, 0.95)
    case 'sack': return parts.sack().translate(0, -0.83, 0).scale(1.2, 1.2, 1.2)
    case 'coil': return join([wig(), parts.coil('#e0389a')]).scale(0.86, 0.86, 0.86).translate(0, -0.32, 0)
    case 'nest': return join([wig(), parts.nest('#5b4030')]).scale(1.1, 1.1, 1.1).translate(0, -0.38, 0)
    case 'jewels': return join([parts.crown().translate(0, -0.4, 0).scale(1.55, 1.45, 1.55), ...Array.from({ length: 13 }, (_, i) => { const a = -0.1 - (i / 12) * (Math.PI - 0.2); return paint(ball(0.12, [Math.cos(a) * 0.64, 0.1 + Math.sin(a) * 0.62, 0.3], [1, 1, 1], 8), ['#ff3f6d', '#ffcc3d', '#35c5e8', '#fffaf0'][i % 4]) })])
    case 'sauce': return join([['#e2321f', -0.32, 0.5], ['#ffc52b', 0.32, -0.5]].flatMap(([colour, x, turn]) => {
      const bottle = join([paint(new THREE.CylinderGeometry(0.27, 0.29, 0.62, 16), colour as string), paint(cone(0.09, 0.27, 0.2, 16).translate(0, 0.41, 0), colour as string), paint(cone(0.02, 0.09, 0.26, 10).translate(0, 0.62, 0), C.cream)]).rotateZ(Math.PI - (turn as number)).translate(x as number * 1.1, 0.2, 0)
      return [bottle, paint(ball(0.2, [(x as number) * 0.55, -0.55, 0], [1.2, 0.8, 1], 12), colour as string), paint(ball(0.1, [(x as number) * 0.3, -0.32, 0.05], [1, 1.5, 1], 8), colour as string)]
    }))
    case 'sling': return join([paint(rod([-0.7, -0.42, 0], [0.42, 0.34, 0], 0.075), C.wood, SATIN), paint(ball(0.36, [0.6, 0.44, 0], [1.1, 0.5, 1], 14).rotateZ(0.1), C.wood, SATIN), paint(ball(0.29, [0.56, 0.62, 0], [1.05, 0.95, 1], 14), what, SATIN), paint(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 14).rotateX(Math.PI / 2).translate(-0.1, -0.1, 0), '#e63a34'), paint(ball(0.1, [0.98, 0.98, 0], [1, 1, 1], 8), what, SATIN), paint(ball(0.07, [1.16, 1.14, 0], [1, 1, 1], 8), what, SATIN)]).translate(-0.1, -0.1, 0)
  }
}

// --- the start --------------------------------------------------------------------

/** A post with an arm for the bell and a shelf for the two knobs. */
export const startPost = (): Shape => join([
  paint(new THREE.CylinderGeometry(0.3, 0.33, 0.2, 20).translate(0, -0.5, -0.25), C.wood, SATIN), paint(rod([0, -0.5, -0.25], [0, 2.75, -0.25], 0.085), C.wood, SATIN), paint(pipe([[0, 2.7, -0.25], [0, 2.86, -0.1], [0, 2.8, 0.12], [0, 2.62, 0.14]], 0.06, 14, 7), C.brass, METAL), paint(ball(0.12, [0, 2.86, -0.25], [1, 1, 1], 10), '#e63a34'),
  paint(slab(1.36, 0.14, 0.42, 0.04).translate(0, 0.42, 0.06), C.wood, SATIN), paint(rod([0, 0.42, -0.25], [0, 0.42, 0.1], 0.07), C.wood, SATIN),
])
export const startBell = (): Shape => join([paint(turned(BELL.map(([r, h]) => [r * 0.8, h * 0.72 - 0.72]), 26), C.brass, METAL), paint(ring(0.44, 0.03, 26, 6).rotateX(Math.PI / 2).translate(0, -0.68, 0), '#e63a34'), paint(rod([0, -0.4, 0], [0, -0.86, 0], 0.03), C.brassDark, METAL), paint(ball(0.1, [0, -0.86, 0], [1, 1, 1], 10), '#e63a34'), paint(ring(0.07, 0.025, 12, 6).translate(0, 0.02, 0), C.brass, METAL)])
/** The iPad's own knob: a wind-up head with an aerial. */
export function robotKnob(): Shape {
  const bits = [paint(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 22).rotateX(Math.PI / 2), '#2f6fd6'), paint(slab(0.36, 0.3, 0.12, 0.03).translate(0, 0, 0.1), C.steel, METAL), paint(rod([0, 0.15, 0.1], [0, 0.27, 0.1], 0.018, 0.018, 6), C.steel, METAL), paint(ball(0.045, [0, 0.29, 0.1], [1, 1, 1], 8), '#e63a34'), paint(new THREE.BoxGeometry(0.2, 0.035, 0.03).translate(0, -0.085, 0.17), C.black)]
  for (const s of [-1, 1]) bits.push(paint(ball(0.055, [s * 0.085, 0.045, 0.16], [1, 1, 0.5], 10), '#ffe25e'), paint(ball(0.025, [s * 0.085, 0.045, 0.19], [1, 1, 0.5], 6), C.black), paint(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8).rotateZ(Math.PI / 2).translate(s * 0.2, 0, 0.1), '#ffb428'))
  return join(bits)
}
/** Two children's heads, side by side. */
export function pairKnob(): Shape {
  const bits = [paint(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 22).rotateX(Math.PI / 2), '#f58220')]
  for (const [s, skin, hair] of [[-1, '#ffcf9f', '#8a3a1f'], [1, '#9a5c38', '#2a2330']] as const) {
    bits.push(paint(ball(0.125, [s * 0.12, -0.02, 0.12], [1, 1, 0.7], 14), skin, SATIN), paint(ball(0.13, [s * 0.12, 0.05, 0.085], [1.04, 0.85, 0.7], 12), hair, SATIN), paint(ball(0.05, [s * 0.23, 0.08, 0.1], [1, 1, 0.8], 8), hair, SATIN))
    for (const e of [-1, 1]) bits.push(paint(ball(0.017, [s * 0.12 + e * 0.045, -0.015, 0.205], [1, 1.2, 0.6], 6), C.black))
    bits.push(paint(pipe([[s * 0.12 - 0.04, -0.06, 0.2], [s * 0.12, -0.08, 0.205], [s * 0.12 + 0.04, -0.06, 0.2]], 0.01, 6, 5), C.mouth))
  }
  return join(bits)
}
/** Four round trays on a stand, two above two. */
export const TRAYS: Readonly<Record<'hair' | 'face' | 'clothes' | 'worn', At>> = { hair: [-0.47, 2.0, 0], face: [0.47, 2.0, 0], clothes: [-0.47, 0.72, 0], worn: [0.47, 0.72, 0] }
/** Its foot leaves the bar under it room to ring. */
export const rack = (): Shape => join([
  paint(rod([0, 0.1, -0.62], [0, 1.72, -0.62], 0.08), C.wood, SATIN), paint(new THREE.CylinderGeometry(0.44, 0.52, 0.1, 20).translate(0, 0.095, -0.62), C.wood, SATIN),
  ...Object.values(TRAYS).flatMap(([x, y], i) => [paint(new THREE.CylinderGeometry(0.44, 0.4, 0.1, 24).translate(x, y - 0.5, 0), RAINBOW[[0, 5, 2, 3][i]]), paint(new THREE.CylinderGeometry(0.39, 0.39, 0.03, 24).translate(x, y - 0.435, 0), C.cream, FELT), paint(rod([0, y - 0.66, -0.62], [x, y - 0.56, 0], 0.05), C.wood, SATIN)]),
])

/** Felt flags and small bells on a string from post to post, over the start and behind the judge. */
export function bunting(): Shape {
  const W = 5.1, y = (x: number): number => 3.72 + 0.62 * (x / W) ** 2, path = Array.from({ length: 13 }, (_, i): At => { const x = -W + (i * W) / 6; return [x, y(x), 0] })
  const bits: Shape[] = [paint(pipe(path, 0.03, 40, 5), C.string, FELT)]
  for (const s of [-1, 1]) bits.push(paint(rod([s * W, -0.6, 0], [s * W, 4.4, 0], 0.1), C.wood, SATIN), paint(ball(0.2, [s * W, 4.5, 0], [1, 1, 1], 12), C.brass, METAL))
  for (let i = 0; i < 16; i++) {
    const x = -W + 0.32 + (i * (W * 2 - 0.64)) / 15, top = y(x)
    if (i % 4 === 3) { bits.push(paint(turned(BELL.map(([r, h]) => [r * 0.42, h * 0.46]), 14).translate(x, top - 0.47, 0), C.brass, METAL), paint(ball(0.07, [x, top - 0.49, 0], [1, 1, 1], 8), '#e63a34')); continue }
    bits.push(paint(new THREE.CylinderGeometry(0.33, 0.02, 0.62, 3).rotateY(Math.PI).scale(1, 1, 0.12).translate(x, top - 0.33, 0), RAINBOW[(i * 3) % RAINBOW.length], FELT))
  }
  return join(bits)
}

// --- the end ----------------------------------------------------------------------

/** A round stand, long below its own top so that it can go up. */
export const stand = (colour: string): Shape => join([paint(new THREE.CylinderGeometry(0.82, 0.86, 1.2, 28).translate(0, -0.34, 0), colour), paint(new THREE.CylinderGeometry(0.74, 0.74, 0.03, 28).translate(0, 0.345, 0), C.cream, FELT), paint(ring(0.8, 0.055, 28, 6).rotateX(Math.PI / 2).translate(0, 0.29, 0), C.brass, METAL), paint(ring(0.845, 0.03, 28, 6).rotateX(Math.PI / 2).translate(0, -0.35, 0), C.brass, METAL)])
/** What the judge and the stands are on: a wooden deck with a felt cloth, where the bars leave off. */
export const deck = (): Shape => join([paint(slab(7.4, 0.5, 6.5, 0.05).translate(0, -0.29, 0), C.wood, SATIN), paint(slab(6.8, 0.05, 6.1, 0.02).translate(0, -0.03, 0), '#c9453f', FELT)])
/** Two posts and a cord from one to the other. */
export const CORD = 4.72
export const cord = (): Shape => join([
  ...[-1, 1].flatMap((s) => [paint(rod([s * 3.1, -0.2, 0], [s * 3.1, CORD + 0.2, 0], 0.1), C.wood, SATIN), paint(ball(0.2, [s * 3.1, CORD + 0.3, 0], [1, 1, 1], 12), C.brass, METAL), ...[0.9, 1.9, 2.9, 3.9].map((y, i) => paint(ring(0.11, 0.05, 12, 6).rotateX(Math.PI / 2).translate(s * 3.1, y, 0), RAINBOW[i * 2]))]),
  paint(pipe([[-3.1, CORD + 0.1, 0], [0, CORD, 0], [3.1, CORD + 0.1, 0]], 0.03, 16, 5), C.string, FELT),
])
/** Leaves and small bells round a ring, standing up, its middle at 0. */
export function wreath(): Shape {
  const bits: Shape[] = [paint(ring(0.53, 0.085, 30, 7), C.goDark, SATIN)]
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = 0.53; bits.push(paint(ball(0.135, [0, 0, 0], [0.55, 1.2, 0.5], 8).rotateZ(a + 0.7).translate(Math.cos(a) * (r + (i % 2 ? 0.08 : -0.03)), Math.sin(a) * (r + (i % 2 ? 0.08 : -0.03)), i % 2 ? 0.05 : -0.02), i % 3 ? '#5fc04a' : '#8ae05f', SATIN)) }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; bits.push(paint(ball(0.1, [Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0.1], [1, 1, 1], 10), i % 2 ? C.gold : '#e63a34', i % 2 ? METAL : ENAMEL)) }
  return join(bits)
}

/** The judge: a bell as tall as two of them, with opinions. His feet are at 0 and he faces +z. */
export const JUDGE = { eyes: 2.35, lip: 1.78 }
const JR = 2.75, JH = 3.3
const judgeR = (y: number): number => bellAt(y / JH) * JR
export function judgeBody(): Shape {
  const bits: Shape[] = [paint(turned(new THREE.SplineCurve(BELL.map(([r, h]) => new THREE.Vector2(r * JR, h * JH))).getPoints(34).map((p) => [Math.max(0, p.x), p.y]), 44), '#dd9a26', METAL), paint(ring(judgeR(0.16), 0.07, 40, 7).rotateX(Math.PI / 2).translate(0, 0.16, 0), C.brassDark, METAL), paint(ring(judgeR(0.62) + 0.01, 0.05, 40, 7).rotateX(Math.PI / 2).translate(0, 0.62, 0), '#e63a34'), paint(ring(judgeR(0.78) + 0.01, 0.035, 40, 7).rotateX(Math.PI / 2).translate(0, 0.78, 0), C.cream)]
  // The handle, like a topknot, and a collar with a sash.
  bits.push(paint(rod([0, JH, 0], [0, JH + 0.5, 0], 0.16, 0.13, 14), C.wood, SATIN), paint(ball(0.26, [0, JH + 0.62, 0], [1, 1, 1], 16), C.wood, SATIN), paint(ring(0.2, 0.06, 18, 7).rotateX(Math.PI / 2).translate(0, JH + 0.06, 0), '#e63a34'))
  bits.push(paint(ball(0.2, [0, JUDGE.eyes - 0.34, judgeR(JUDGE.eyes - 0.34) + 0.06], [0.95, 1.05, 1], 14), '#ff7a5c'))
  for (const s of [-1, 1]) bits.push(paint(ball(0.15, [s * 0.52, JUDGE.lip + 0.12, judgeR(JUDGE.lip + 0.1) - 0.13], [1, 0.8, 0.5], 10), '#ff9d7a', SATIN))
  return join(bits)
}
export const judgeEyes = (): Shape => join([-1, 1].map((s) => paint(ball(0.23, [s * 0.29, 0, 0], [1, 1.1, 0.55], 16), C.white)))
export const judgePupils = (): Shape => join([-1, 1].map((s) => paint(ball(0.095, [s * 0.29, 0, 0.1], [1, 1.1, 0.6], 10), C.black)))
export const judgeBrow = (s: number): Shape => paint(ball(0.13, [0, 0, 0], [2.2, 0.8, 0.9], 12).rotateZ(-s * 0.12), '#6b3c22', FELT)
/** Half a moustache, hung at its middle. */
export const moustache = (s: number): Shape => join([[0.12, 0, 0.17], [0.32, -0.02, 0.15], [0.5, 0.05, 0.115], [0.63, 0.16, 0.08], [0.7, 0.28, 0.05]].map(([x, y, r]) => paint(ball(r, [s * x, y, 0], [1.2, 0.95, 0.75], 10), '#6b3c22', FELT)))
export const judgeMouth = (): Shape => paint(ball(0.17, [0, 0, 0], [1.2, 0.8, 0.4], 12), C.mouth, SATIN)
/** A reading glass: a brass ring with a handle down to where he holds it. The glass itself is clear. */
export const glass = (): Shape => join([paint(ring(0.46, 0.06, 32, 8), C.brass, METAL), paint(rod([0, -0.5, 0], [0, -0.98, 0], 0.06, 0.075), '#e63a34'), paint(ball(0.13, [0, -1.02, 0], [1, 1, 1], 12), C.brass, METAL)])
export const armRod = (): Shape => paint(new THREE.CylinderGeometry(0.075, 0.095, 1, 10).translate(0, 0.5, 0), C.brassDark, METAL)

// --- who looks on -------------------------------------------------------------------

/** A drum with a face, looking along +z. */
export function drum(shell: string): Shape {
  const bits: Shape[] = [paint(new THREE.CylinderGeometry(0.72, 0.66, 1.1, 20).translate(0, 0.62, 0), shell), paint(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 20).translate(0, 1.2, 0), C.cream, FELT)]
  for (const y of [0.1, 1.15]) bits.push(paint(ring(0.72 - (y < 1 ? 0.05 : 0), 0.055, 20, 4).rotateX(Math.PI / 2).translate(0, y, 0), C.brass, METAL))
  for (const s of [-1, 1]) bits.push(paint(ball(0.17, [s * 0.24, 0.8, 0.64], [1, 1.1, 0.45], 10), C.white), paint(ball(0.085, [s * 0.22, 0.79, 0.72], [1, 1.1, 0.4], 6), C.black), paint(rod([s * 0.62, 1.32, 0.05], [s * 0.9, 1.75, 0.05], 0.045), C.wood, SATIN), paint(ball(0.13, [s * 0.92, 1.8, 0.05], [1, 1, 1], 8), '#e63a34', FELT))
  bits.push(paint(ball(0.14, [0, 0.47, 0.68], [1.3, 0.7, 0.35], 8), C.mouth, SATIN))
  return join(bits)
}
/** A tree of cymbals on a stand. */
export const cymbalTree = (): Shape => join([paint(rod([0, -0.1, 0], [0, 3.4, 0], 0.09), C.wood, SATIN), ...[[1.25, 1.3], [2.05, 1.0], [2.75, 0.7], [3.35, 0.42]].flatMap(([y, r], i) => [paint(turned([[r, -0.14], [r * 0.98, -0.11], [r * 0.3, 0.02], [0.13, 0.13], [0, 0.15]], 18).rotateZ(i % 2 ? 0.07 : -0.07).translate(0, y, 0), i % 2 ? '#ffd76a' : C.brass, METAL)]), paint(ball(0.12, [0, 3.56, 0], [1, 1, 1], 8), '#e63a34')])
/** A flower whose head is a small bell. White, to take a colour. */
export const bellFlower = (): Shape => join([paint(pipe([[0, 0, 0], [0, 0.4, 0], [0.08, 0.68, 0.04], [0.24, 0.7, 0.08]], 0.028, 6, 4), C.white, FELT), paint(turned([[0.2, -0.26], [0.17, -0.2], [0.13, -0.08], [0.09, 0], [0, 0.02]], 10).translate(0.26, 0.7, 0.08), C.white)])
export const hill = (): Shape => paint(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), C.white, FELT)
