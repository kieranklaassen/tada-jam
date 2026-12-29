import * as THREE from 'three'
import type { Look, Who } from '../looks'
import { BELL, C, ENAMEL, FELT, METAL, SATIN, ball, bellAt, cone, join, paint, pipe, ring, rod, turned, type Shape } from './look'

// What a runner is put together from, each part one shape in its own colours.
// Everybody is a bell with a ball for a head and two beaters for feet. A part
// stands with its owner's middle at 0, facing +z, the ground at 0; what goes
// on a head has the middle of the head at 0.

export const BODY_AT = 0.3, HEAD_AT = 1.66, HEAD_R = 0.47
type At = readonly [number, number, number]

/** Set against the bell's side, `a` round from the front and `h` up it, and turned to face outward. */
const onBell = (shape: Shape, a: number, h: number, out = 0): Shape => shape.rotateY(a).translate(Math.sin(a) * (bellAt(h) + out), BODY_AT + h, Math.cos(a) * (bellAt(h) + out))
/** Set against the head, `a` round from the front and `e` up. */
const onHead = (shape: Shape, a: number, e: number, out = 0): Shape => shape.rotateX(-e).rotateY(a).translate(Math.sin(a) * Math.cos(e) * (HEAD_R + out), Math.sin(e) * (HEAD_R + out), Math.cos(a) * Math.cos(e) * (HEAD_R + out))
const button = (r: number, colour: string, shine = ENAMEL, flat = 0.4): Shape => paint(ball(r, [0, 0, 0], [1, 1, flat], 10), colour, shine)

/** Where the bell stands: the rim's beading in brass, so that it reads as a bell in every coat. */
const bell = (colour: string | ((x: number, y: number, z: number) => string), wide = 1, shine = ENAMEL): Shape[] => [
  paint(turned(BELL.map(([r, h]) => [r * wide, h]), 26).translate(0, BODY_AT, 0), colour, shine),
  paint(ring(0.555 * wide, 0.035, 26, 6).rotateX(Math.PI / 2).translate(0, BODY_AT + 0.03, 0), C.brass, METAL),
]

const CLOTHES = [['#2f9fe0', '#fff6e2'], ['#ff5d5d', '#fff6e2'], ['#8f5fd0', '#ffd23f'], ['#ffb428', '#2f6fd6']] as const
export function clothes(which: number, wide: number): Shape {
  const [main, other] = CLOTHES[which], parts: Shape[] = []
  if (which === 0) {
    parts.push(...bell(main, wide))
    for (let row = 0; row < 4; row++) for (let i = 0; i < 7; i++) parts.push(onBell(button(0.075 - row * 0.008, other), ((i + (row % 2) / 2) / 7) * Math.PI * 2, 0.16 + row * 0.2, (wide - 1) * 0.4).scale(1, 1, 1))
  } else if (which === 1) parts.push(...bell((_, y) => (Math.floor((y - BODY_AT) / 0.125) % 2 ? main : other), wide))
  else if (which === 2) {
    parts.push(...bell(main, wide))
    // Petals hang round the rim and round the neck.
    for (let i = 0; i < 9; i++) parts.push(onBell(paint(ball(0.2, [0, -0.02, 0], [0.8, 1.1, 0.3], 10), i % 2 ? other : '#ff8fc0'), (i / 9) * Math.PI * 2, 0.16, (wide - 1) * 0.5))
    for (let i = 0; i < 7; i++) parts.push(onBell(paint(ball(0.13, [0, -0.02, 0], [0.9, 1.1, 0.35], 8), other), (i / 7) * Math.PI * 2, 0.82, 0))
  } else {
    parts.push(...bell((x, _, z) => (z > 0 && Math.abs(x) < 0.05 ? other : main), wide))
    for (let i = 0; i < 3; i++) parts.push(onBell(button(0.075, C.brass, METAL), 0.24, 0.26 + i * 0.2, 0.01 + (wide - 1) * 0.5), onBell(button(0.075, C.brass, METAL), -0.24, 0.26 + i * 0.2, 0.01 + (wide - 1) * 0.5))
    parts.push(paint(ring(0.31, 0.085, 20, 7).rotateX(Math.PI / 2).translate(0, BODY_AT + 0.86, 0), other, FELT))
  }
  return join(parts)
}

/** Three tiers with a gold hem, twice as wide as whoever is in it. */
export function gown(): Shape {
  const parts: Shape[] = []
  for (const [top, low, r0, r1, colour] of [[1.02, 0.7, 0.36, 0.5, C.gownPale], [0.78, 0.42, 0.42, 0.6, C.gown], [0.5, 0.14, 0.5, 0.69, C.gownPale]] as const) {
    // The hem goes in and out like a frill.
    const g = new THREE.CylinderGeometry(r0, r1, top - low, 36, 1, true), p = g.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.06 * Math.cos(a * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    g.computeVertexNormals()
    parts.push(paint(g.translate(0, BODY_AT + (top + low) / 2 - 0.08, 0), colour, SATIN))
    const hem = Array.from({ length: 18 }, (_, i): At => { const a = (i / 18) * Math.PI * 2, r = r1 * (1 + 0.06 * Math.cos(a * 9)); return [Math.cos(a) * r, BODY_AT + low - 0.08, Math.sin(a) * r] })
    parts.push(paint(pipe(hem, 0.035, 54, 5, true), C.gold, METAL))
  }
  parts.push(paint(turned(BELL.filter(([, h]) => h >= 0.7).map(([r, h]) => [r * 1.04, h]), 22).translate(0, BODY_AT, 0), C.gown, SATIN))
  // The bow behind, since a runner is seen from behind.
  for (const s of [-1, 1]) parts.push(paint(ball(0.24, [s * 0.26, BODY_AT + 0.68, -0.47], [1.1, 0.75, 0.4], 12), C.gold, SATIN), paint(rod([s * 0.05, BODY_AT + 0.66, -0.5], [s * 0.2, BODY_AT + 0.2, -0.7], 0.06, 0.09), C.gold, SATIN))
  parts.push(paint(ball(0.1, [0, BODY_AT + 0.68, -0.52], [1, 1, 0.7], 10), C.ruby))
  return join(parts)
}

export function sack(): Shape {
  const lumpy = (g: Shape): Shape => {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.09 * Math.sin(a * 5 + y * 9) + 0.05 * Math.sin(a * 3 - y * 14); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    g.computeVertexNormals()
    return g
  }
  const parts: Shape[] = [
    paint(lumpy(turned([[0.5, 0.06], [0.66, 0], [0.7, 0.16], [0.62, 0.36], [0.46, 0.5], [0.58, 0.64], [0.52, 0.82], [0.34, 0.98], [0, 1.02]], 24)).translate(0, BODY_AT, 0), C.sack, FELT),
    paint(ring(0.47, 0.045, 22, 6).rotateX(Math.PI / 2).translate(0, BODY_AT + 0.5, 0), C.string, FELT),
  ]
  for (const [a, h, colour, turn] of [[0.5, 0.24, C.patch, 0.2], [-0.7, 0.74, '#a8564a', -0.3], [Math.PI - 0.35, 0.68, C.patch, 0.25], [Math.PI + 0.6, 0.22, '#a8564a', -0.15], [Math.PI - 0.7, 0.2, '#d0a83c', 0.3]] as const) {
    const patch = join([paint(new THREE.BoxGeometry(0.32, 0.28, 0.05), colour, FELT), ...[-1, 1].flatMap((s) => [-0.09, 0.03, 0.13].map((x) => paint(new THREE.BoxGeometry(0.03, 0.09, 0.03).translate(x, s * 0.14, 0.03), C.string, FELT)))])
    parts.push(onBell(patch.rotateZ(turn), a, h, h > 0.5 ? 0.19 : 0.13))
  }
  for (const s of [-1, 1]) parts.push(paint(rod([s * 0.03, BODY_AT + 0.5, 0.5], [s * 0.16, BODY_AT + 0.3, 0.66], 0.03), C.string, FELT))
  return join(parts)
}

export const SKINS = ['#ffcf9f', '#9a5c38', '#7fd3f7', '#ffa3c4', '#ffe25e'] as const
const BASE: Readonly<Record<Who, { head: string; wide: number; hair: string; limb: string; beater: string }>> = {
  child: { head: '', wide: 1, hair: '', limb: C.wood, beater: '#e63a34' },
  pig: { head: '#ff9fb0', wide: 1.2, hair: '#e2569a', limb: '#ff9fb0', beater: '#8a4a5a' },
  parrot: { head: '#35b558', wide: 0.9, hair: '#fbc81f', limb: '#ffb428', beater: '#ff8a1f' },
  cat: { head: '#8d86b8', wide: 0.84, hair: '#3d3566', limb: '#8d86b8', beater: '#fff6e2' },
}
export const wideOf = (who: Who): number => BASE[who].wide
const HAIR = ['#ff7a1f', '#4d2c20', '#e0389a', '#ffd046'] as const
export const hairColour = (who: Who, look: Look): string => (who === 'child' ? HAIR[look.hair] : BASE[who].hair)
export const skin = (who: Who, look: Look): string => (who === 'child' ? SKINS[look.face] : BASE[who].head)

const ear = (s: number, colour: string, inner: string, r0: number, h: number, tilt: number, at: At): Shape => join([paint(cone(0.02, r0, h, 4).scale(1, 1, 0.55), colour), paint(cone(0.01, r0 * 0.6, h * 0.7, 4).scale(1, 1, 0.4).translate(0, -h * 0.08, r0 * 0.28), inner)]).rotateZ(-s * tilt).translate(at[0] * s, at[1], at[2])

export function head(who: Who, colour: string): Shape {
  const parts: Shape[] = [paint(ball(HEAD_R, [0, 0, 0], [1, 0.96, 0.97], 22), colour)]
  if (who === 'child') {
    parts.push(paint(ball(0.095, [0, -0.02, HEAD_R + 0.03], [1.1, 0.9, 0.9], 12), '#ff7a5c'))
    for (const s of [-1, 1]) parts.push(paint(ball(0.12, [s * HEAD_R, 0, 0], [0.6, 1, 0.8], 10), colour), onHead(button(0.1, C.cheek, SATIN, 0.25), s * 0.78, -0.24, -0.005))
  } else if (who === 'pig') {
    parts.push(paint(new THREE.CylinderGeometry(0.19, 0.2, 0.2, 18).rotateX(Math.PI / 2).translate(0, -0.06, HEAD_R + 0.05), '#ff7f98'))
    for (const s of [-1, 1]) parts.push(paint(ball(0.045, [s * 0.075, -0.05, HEAD_R + 0.155], [0.8, 1.2, 0.4], 8), '#8f2f48'), ear(s, '#ff8aa0', '#ffc4cf', 0.2, 0.34, 0.75, [0.38, 0.32, 0.12]))
  } else if (who === 'parrot') {
    // A beak like a hook, and a pale ring round each eye.
    parts.push(paint(cone(0.03, 0.17, 0.34, 12).rotateX(Math.PI / 2 + 0.75).translate(0, -0.08, HEAD_R + 0.13), '#ffb428'), paint(ball(0.17, [0, 0.02, HEAD_R - 0.03], [1, 0.9, 0.8], 12), '#ffb428'))
    for (const s of [-1, 1]) parts.push(onHead(button(0.19, C.cream, SATIN, 0.2), s * 0.46, 0.2, -0.02), onHead(button(0.09, '#e63a34', SATIN, 0.3), s * 0.95, -0.2))
  } else {
    parts.push(paint(ball(0.15, [0.08, -0.14, HEAD_R - 0.05], [1, 0.75, 0.7], 12), C.cream), paint(ball(0.15, [-0.08, -0.14, HEAD_R - 0.05], [1, 0.75, 0.7], 12), C.cream), paint(ball(0.055, [0, -0.05, HEAD_R + 0.06], [1.2, 0.8, 0.7], 8), '#ff7f98'))
    for (const s of [-1, 1]) {
      parts.push(ear(s, colour, '#ffb3c4', 0.17, 0.38, 0.35, [0.27, 0.46, 0]))
      for (const y of [-0.04, 0.06]) parts.push(paint(rod([s * 0.2, -0.14, HEAD_R + 0.02], [s * 0.6, -0.14 + y * 2, HEAD_R - 0.12], 0.012, 0.008, 5), C.cream))
    }
  }
  return join(parts)
}

export const EYES_AT: Readonly<Record<Who, number>> = { child: 0.13, pig: 0.17, parrot: 0.13, cat: 0.13 }
export function eyes(who: Who): Shape {
  const r = who === 'pig' ? 0.1 : who === 'cat' ? 0.135 : 0.125, a = who === 'pig' ? 0.34 : 0.38
  return join([-1, 1].flatMap((s) => {
    const x = Math.sin(s * a) * HEAD_R, z = Math.cos(a) * HEAD_R - 0.02
    return [paint(ball(r, [x, 0, z], [1, 1.12, 0.62], 14), who === 'cat' ? '#d8f06a' : C.white), paint(ball(r * 0.56, [x - s * 0.02, 0, z + r * 0.42], [who === 'cat' ? 0.6 : 1, 1.15, 0.5], 10), C.black), paint(ball(r * 0.18, [x - s * 0.02 - 0.03, r * 0.35, z + r * 0.68], [1, 1, 0.5], 6), C.white)]
  }))
}
export const MOUTH_AT: Readonly<Record<Who, At>> = { child: [0, -0.2, HEAD_R - 0.05], pig: [0, -0.3, HEAD_R - 0.08], parrot: [0, -0.24, HEAD_R - 0.02], cat: [0, -0.26, HEAD_R - 0.04] }
export const mouth = (): Shape => join([paint(ball(0.13, [0, 0, 0], [1.15, 0.8, 0.4], 14), C.mouth, SATIN), paint(ball(0.08, [0, -0.045, 0.028], [1.05, 0.55, 0.4], 10), C.tongue, SATIN)])

/** The cap of hair, tilted back off the face. */
const cap = (colour: string, r = HEAD_R + 0.045): Shape => paint(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, 1.62).rotateX(-0.62), colour, SATIN)

export function hair(which: number, colour: string, who: Who): Shape {
  const parts: Shape[] = []
  if (which === 0) {
    parts.push(cap(colour))
    for (const s of [-1, 1]) {
      parts.push(paint(ring(0.075, 0.04, 12, 6).rotateY(Math.PI / 2 - s * 0.4).translate(s * 0.47, 0.22, -0.05), C.go))
      for (const [r, x, y] of [[0.17, 0.62, 0.26], [0.15, 0.78, 0.12], [0.11, 0.86, -0.06]] as const) parts.push(paint(ball(r, [s * x, y, -0.06], [1, 1, 1], 12), colour, SATIN))
    }
    for (const x of [-0.16, 0, 0.16]) parts.push(paint(ball(0.13, [x, 0.36, 0.3], [1, 0.6, 0.7], 10), colour, SATIN))
  } else if (which === 1) {
    // A cloud: curls all over the top and the back.
    for (let i = 0; i < 26; i++) {
      const y = 1 - (i / 25) * 1.25, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * r, z = Math.sin(a) * r
      if (z > 0.35 && y < 0.62) continue
      parts.push(paint(ball(0.18 + (i % 3) * 0.015, [x * 0.47, y * 0.47 + 0.06, z * 0.47 - 0.04], [1, 1, 1], 10), colour, SATIN))
    }
  } else if (which === 2) {
    // A crest from the brow to the nape, flat feathers one behind the other.
    for (let i = 0; i < 7; i++) {
      const a = -0.95 + i * 0.44, long = 0.44 - Math.abs(i - 2.4) * 0.05
      parts.push(paint(ball(0.16, [0, 0, 0], [0.42, long / 0.16, 1], 10).translate(0, HEAD_R + long * 0.45, 0).rotateX(-a), i % 2 ? colour : who === 'child' ? '#ffd046' : '#e63a34', SATIN))
    }
  } else {
    parts.push(cap(colour))
    for (const x of [-0.18, 0, 0.18]) parts.push(paint(ball(0.13, [x, 0.36, 0.28], [1, 0.55, 0.7], 10), colour, SATIN))
    // One long plait down the back, with a ribbon.
    for (let i = 0; i < 6; i++) parts.push(paint(ball(0.15 - i * 0.012, [(i % 2 ? 1 : -1) * 0.045, -0.08 - i * 0.17, -0.5 - Math.sin(i * 0.5) * 0.13], [1.15, 0.8, 0.9], 10), colour, SATIN))
    const y = -1.06, z = -0.6
    parts.push(paint(ball(0.07, [0, y, z], [1, 1, 1], 8), '#e63a34'), ...[-1, 1].map((s) => paint(ball(0.13, [s * 0.14, y + 0.02, z], [1, 0.7, 0.45], 10), '#e63a34')))
  }
  return join(parts)
}

/** Hair done: as tall again as the head, with pearls on pins. */
export function coil(colour: string): Shape {
  const parts: Shape[] = [cap(colour)]
  for (let i = 0; i < 5; i++) parts.push(paint(ring(0.235 - i * 0.032, 0.115 - i * 0.008, 20, 8).rotateX(Math.PI / 2 + 0.12).translate(0, 0.46 + i * 0.165, -0.03), colour, SATIN))
  parts.push(paint(ball(0.13, [0, 1.24, -0.03], [1, 0.9, 1], 12), colour, SATIN))
  for (const [a, y] of [[0.5, 0.6], [2.2, 0.72], [3.7, 0.58], [5, 0.86], [1.3, 0.98]]) parts.push(paint(rod([Math.sin(a) * 0.2, y, Math.cos(a) * 0.2 - 0.03], [Math.sin(a) * 0.42, y + 0.1, Math.cos(a) * 0.42 - 0.03], 0.018, 0.018, 5), C.gold, METAL), paint(ball(0.07, [Math.sin(a) * 0.44, y + 0.11, Math.cos(a) * 0.44 - 0.03], [1, 1, 1], 10), C.pearl))
  return join(parts)
}

export function nest(colour: string): Shape {
  const parts: Shape[] = [cap(colour)]
  // Sticks and hair on end, laid round one way and then the other.
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4, tilt = 0.25 + ((i * 7) % 5) * 0.09, r = 0.3 + ((i * 3) % 4) * 0.04, y = 0.42 + ((i * 5) % 6) * 0.035
    const x = Math.cos(a) * r, z = Math.sin(a) * r, dx = -Math.sin(a) * 0.26 + Math.cos(a) * tilt * 0.5, dz = Math.cos(a) * 0.26 + Math.sin(a) * tilt * 0.5
    parts.push(paint(rod([x - dx, y - tilt * 0.12, z - dz], [x + dx, y + tilt * 0.55, z + dz], 0.028, 0.012, 5), i % 3 === 0 ? C.twig : i % 3 === 1 ? '#c69a55' : colour, FELT))
  }
  // Whoever lives in it.
  parts.push(paint(ball(0.2, [0, 0.62, 0], [1, 0.9, 1.15], 14), C.bird), paint(ball(0.145, [0, 0.84, 0.1], [1, 1, 1], 14), C.bird), paint(cone(0.01, 0.06, 0.16, 8).rotateX(Math.PI / 2).translate(0, 0.82, 0.31), C.beak), paint(ball(0.12, [0, 0.58, 0.15], [1, 1, 0.7], 10), C.cream), paint(cone(0.09, 0.03, 0.26, 6).scale(1, 1, 0.4).rotateX(-1.05).translate(0, 0.72, -0.3), C.bird))
  for (const s of [-1, 1]) parts.push(paint(ball(0.045, [s * 0.075, 0.89, 0.21], [1, 1, 0.7], 8), C.white), paint(ball(0.024, [s * 0.078, 0.89, 0.243], [1, 1, 0.7], 6), C.black))
  return join(parts)
}

export type Worn = { on: 'head' | 'body'; shape: Shape }
export function worn(which: number): Worn {
  if (which === 0) {
    const parts: Shape[] = [paint(rod([-0.05, 0.14, HEAD_R + 0.08], [0.05, 0.14, HEAD_R + 0.08], 0.022, 0.022, 6), '#e63a34')]
    for (const s of [-1, 1]) parts.push(paint(ring(0.165, 0.035, 22, 7).rotateY(s * 0.3).translate(s * 0.2, 0.14, HEAD_R + 0.03), '#e63a34'), paint(rod([s * 0.36, 0.15, HEAD_R - 0.03], [s * (HEAD_R + 0.04), 0.12, 0], 0.02, 0.02, 6), '#e63a34'))
    return { on: 'head', shape: join(parts) }
  }
  if (which === 1) {
    // A bow as wide as its owner, tied behind.
    const parts: Shape[] = [paint(ring(0.41, 0.06, 24, 7).rotateX(Math.PI / 2).translate(0, BODY_AT + 0.48, 0), '#17b0a0', SATIN), paint(ball(0.12, [0, BODY_AT + 0.5, -0.52], [1, 1, 0.8], 12), '#ffd23f')]
    for (const s of [-1, 1]) parts.push(paint(ball(0.29, [s * 0.34, BODY_AT + 0.58, -0.54], [1.15, 0.8, 0.38], 14), '#17b0a0', SATIN), paint(rod([s * 0.06, BODY_AT + 0.45, -0.55], [s * 0.26, BODY_AT + 0.08, -0.72], 0.07, 0.1), '#17b0a0', SATIN))
    return { on: 'body', shape: join(parts) }
  }
  if (which === 2) {
    const stripe = (_: number, y: number): string => (Math.floor(y * 9) % 2 ? '#fff6e2' : '#f58220')
    const parts: Shape[] = [paint(ring(0.3, 0.12, 24, 9).rotateX(Math.PI / 2).scale(1, 0.95, 1).translate(0, BODY_AT + 0.93, 0), (x, _, z) => (Math.floor((Math.atan2(z, x) + 4) * 3) % 2 ? '#fff6e2' : '#f58220'), FELT)]
    parts.push(paint(pipe([[0.16, BODY_AT + 0.92, -0.34], [0.24, BODY_AT + 0.82, -0.56], [0.27, BODY_AT + 0.5, -0.72], [0.3, BODY_AT + 0.2, -0.86]], 0.1, 14, 8), stripe, FELT))
    return { on: 'body', shape: join(parts) }
  }
  const parts: Shape[] = []
  for (const s of [-1, 1]) for (const [r, x, y, colour] of [[0.31, 0.44, 0.86, '#fffaf0'], [0.23, 0.38, 0.46, '#ffd6ea'], [0.14, 0.5, 0.92, '#8fdcf5']] as const) parts.push(paint(ball(r, [0, 0, 0], [1, 1.15, 0.2], 14).rotateY(s * 0.42).translate(s * x, BODY_AT + y, -0.46 - x * 0.18 - (r < 0.2 ? 0.05 : 0)), colour))
  return { on: 'body', shape: join(parts) }
}

// --- what the gates leave ------------------------------------------------------

const blot = (r: number, colour: string, shine = SATIN): Shape => join([paint(ball(r, [0, 0, 0], [1, 1, 0.34], 12), colour, shine), ...[0.4, 1.7, 2.9, 4.4].map((a, i) => paint(ball(r * (0.42 - i * 0.05), [Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, -r * 0.05], [1, 1, 0.4], 8), colour, shine)), paint(rod([0, -r * 0.6, 0.01], [0, -r * 1.7, 0], r * 0.2, r * 0.26, 7), colour, shine)])

export const mudHead = (): Shape => join([onHead(blot(0.17, C.mud), 0.75, 0.42), onHead(blot(0.13, C.mudDark), -0.72, -0.1), onHead(blot(0.2, C.mud), Math.PI - 0.4, 0.1, 0.03), onHead(blot(0.16, C.mudDark), Math.PI + 0.6, 0.35, 0.03), paint(ball(0.2, [0.12, HEAD_R + 0.02, -0.05], [1.4, 0.5, 1.2], 12), C.mud, SATIN)])
export const mudBody = (): Shape => join([onBell(blot(0.15, C.mud), 0.6, 0.3, 0.05), onBell(blot(0.12, C.mudDark), -0.8, 0.55, 0.05), onBell(blot(0.2, C.mud), Math.PI + 0.3, 0.5, 0.06), onBell(blot(0.16, C.mudDark), Math.PI - 0.7, 0.24, 0.06), onBell(blot(0.12, C.mud), Math.PI - 0.5, 0.75, 0.05)])
export function sauceBody(): Shape {
  const parts = [onBell(blot(0.21, C.sauce, ENAMEL), 0.05, 0.62, 0.05), onBell(blot(0.13, C.mustard, ENAMEL), 0.62, 0.46, 0.06), onBell(blot(0.12, C.mustard, ENAMEL), -0.55, 0.72, 0.05), onBell(blot(0.21, C.sauce, ENAMEL), Math.PI + 0.1, 0.68, 0.06), onBell(blot(0.15, C.mustard, ENAMEL), Math.PI - 0.62, 0.45, 0.07)]
  return join(parts)
}
/** A noodle over one ear and a meatball. */
export const sauceHead = (): Shape => join([
  paint(pipe([[0.12, 0.52, 0.18], [0.34, 0.45, 0.16], [0.52, 0.2, 0.14], [0.55, -0.1, 0.2], [0.5, -0.36, 0.1]], 0.045, 20, 6), C.noodle), paint(pipe([[0.02, 0.53, 0.1], [0.3, 0.52, 0.02], [0.55, 0.22, 0.02], [0.6, -0.16, 0.06]], 0.045, 18, 6), C.noodle), paint(pipe([[0.16, 0.55, -0.1], [0.38, 0.44, -0.16], [0.55, 0.12, -0.14], [0.52, -0.28, -0.2]], 0.045, 18, 6), C.noodle), onHead(blot(0.14, C.sauce, ENAMEL), 0.35, 0.72, 0.04), onHead(blot(0.14, C.sauce, ENAMEL), Math.PI - 0.2, 0.3, 0.05),
])
export function crown(): Shape {
  const parts: Shape[] = [paint(new THREE.CylinderGeometry(0.37, 0.34, 0.15, 20, 1, true).translate(0, 0.42, -0.02), C.gold, METAL), paint(ring(0.345, 0.035, 22, 6).rotateX(Math.PI / 2).translate(0, 0.35, -0.02), C.gold, METAL)]
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = Math.sin(a) * 0.38, z = Math.cos(a) * 0.38 - 0.02; parts.push(paint(cone(0.015, 0.1, 0.26, 6).translate(x, 0.58, z), C.gold, METAL), paint(ball(0.06, [x, 0.74, z], [1, 1, 1], 8), i % 2 ? C.ruby : '#35c5e8')) }
  return join(parts)
}
export function beads(): Shape {
  return join(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, low = 0.5 + 0.5 * Math.cos(a), h = 0.84 - low * 0.2; return paint(ball(0.1, [Math.sin(a) * (bellAt(h) + 0.09), BODY_AT + h, Math.cos(a) * (bellAt(h) + 0.09)], [1, 1, 1], 10), ['#ff3f6d', '#ffcc3d', '#35c5e8', '#fffaf0'][i % 4]) }))
}
export const bubbles = (): Shape => join([[0.72, 0.1, 0.13], [2.5, 0.34, 0.1], [3.9, -0.05, 0.15], [5.2, 0.42, 0.11], [1.7, 0.5, 0.08]].map(([a, y, r]) => paint(ball(r, [Math.sin(a) * 0.74, y, Math.cos(a) * 0.74], [1, 1, 1], 12), '#c4f0ff')))

// --- limbs --------------------------------------------------------------------

/** An arm hangs from its shoulder at 0. The parrot's are wings. */
export function arm(who: Who, side: number, colour: string): Shape {
  if (who === 'parrot') return join([0, 1, 2].map((i) => paint(ball(0.17, [side * (0.12 + i * 0.05), -0.2 - i * 0.12, -i * 0.05], [0.55, 1.5 - i * 0.2, 0.9], 10), ['#35b558', '#fbc81f', '#2f9fe0'][i], SATIN)))
  return join([paint(rod([0, 0, 0], [side * 0.14, -0.4, 0.02], 0.062, 0.055), colour), paint(ball(0.105, [side * 0.15, -0.46, 0.02], [1, 1, 1], 12), who === 'child' ? colour : BASE[who].beater)])
}
/** A leg is a beater: a stick with a round head, standing on the ground at 0. */
export const foot = (who: Who): Shape => join([paint(rod([0, 0.1, 0], [0, 0.42, 0], 0.045), BASE[who].limb, SATIN), paint(ball(0.155, [0, 0.13, 0.05], [1, 0.82, 1.35], 14), BASE[who].beater, who === 'cat' ? FELT : ENAMEL)])
export function tail(who: Who): Shape | null {
  if (who === 'pig') return paint(pipe(Array.from({ length: 12 }, (_, i): At => [Math.cos(i * 1.05) * 0.1, Math.sin(i * 1.05) * 0.1, -i * 0.028]), 0.032, 34, 6), '#ff8aa0')
  if (who === 'cat') return join([paint(pipe([[0, 0, 0], [0, 0.05, -0.28], [0.05, 0.35, -0.42], [0, 0.75, -0.34], [-0.06, 0.95, -0.44]], 0.065, 22, 8), BASE.cat.head), paint(ball(0.1, [-0.07, 0.98, -0.46], [1, 1.2, 1], 10), C.cream)])
  if (who === 'parrot') return join([-1, 0, 1].map((i) => paint(ball(0.12, [i * 0.1, -0.12, -0.3], [0.7, 0.35, 2.4], 10).rotateY(i * 0.22), ['#e63a34', '#2f9fe0', '#fbc81f'][i + 1], SATIN)))
  return null
}
