import * as THREE from 'three'
import type { Look, Who } from '../looks'
import { C, ENAMEL, FELT, METAL, SATIN, ball, cone, join, paint, pipe, ring, rod, star, turned, type Shape } from './look'

// What a runner is put together from, each part one shape in its own colours.
// Everybody is built as a child is: about three and a half heads tall, with a
// neck, a waist, elbows and knees. A part stands with its owner's middle at 0,
// facing +z, the ground at 0; what goes on a head has the middle of the head
// at 0, in the head's own larger units (`HEAD_SIZE`).

export const BODY_AT = 0.74, HEAD_AT = 1.88, HEAD_R = 0.47, HEAD_SIZE = 0.7
/** Hip and shoulder, and the two halves of a leg. */
export const HIP = { x: 0.108, y: 0.805 }, SHOULDER = { x: 0.225, y: BODY_AT + 0.64 }, THIGH = 0.37, SHIN = 0.37, ANKLE = 0.075
type At = readonly [number, number, number]

/** From the hips to the neck: how wide at each height. A body is flatter than it is wide. */
const TORSO: readonly (readonly [number, number])[] = [[0, -0.05], [0.13, -0.045], [0.205, 0], [0.215, 0.1], [0.178, 0.3], [0.195, 0.44], [0.225, 0.58], [0.21, 0.67], [0.13, 0.745], [0.085, 0.79], [0, 0.8]]
const DEEP = 0.7
function torsoAt(h: number): number {
  for (let i = 2; i < TORSO.length; i++) if (h <= TORSO[i][1]) { const [r0, h0] = TORSO[i - 1], [r1, h1] = TORSO[i]; return r0 + (r1 - r0) * Math.max(0, (h - h0) / (h1 - h0)) }
  return 0.085
}
/** Set against the body, `a` round from the front and `h` up from the hips, and turned to face outward. */
const onBody = (shape: Shape, a: number, h: number, out = 0): Shape => shape.rotateY(a).translate(Math.sin(a) * (torsoAt(h) + out), BODY_AT + h, Math.cos(a) * (torsoAt(h) * DEEP + out))
/** Set against the head, `a` round from the front and `e` up. */
const onHead = (shape: Shape, a: number, e: number, out = 0): Shape => shape.rotateX(-e).rotateY(a).translate(Math.sin(a) * Math.cos(e) * (HEAD_R + out), Math.sin(e) * (HEAD_R + out), Math.cos(a) * Math.cos(e) * (HEAD_R + out))
const button = (r: number, colour: string, shine = ENAMEL, flat = 0.4): Shape => paint(ball(r, [0, 0, 0], [1, 1, flat], 10), colour, shine)

type Tint = string | ((x: number, y: number, z: number) => string)
/** In thin rings, so that a stripe has somewhere to begin. */
const RINGS = Array.from({ length: 19 }, (_, i): readonly [number, number] => [torsoAt(i * 0.04), i * 0.04])
const torso = (colour: Tint, shine = SATIN): Shape => paint(turned(typeof colour === 'string' ? TORSO : [TORSO[0], TORSO[1], ...RINGS, ...TORSO.slice(-2)], 20).scale(1, 1, DEEP).translate(0, BODY_AT, 0), colour, shine)
/** A skirt from the waist down, through rings of so wide at so high. */
const skirt = (rings: readonly (readonly [number, number])[], colour: Tint, deep = 0.82): Shape => paint(turned([...rings, [rings[rings.length - 1][0] * 0.9, rings[rings.length - 1][1] + 0.03], [0.12, 0.05]], 24).scale(1, 1, deep).translate(0, BODY_AT, 0), colour, SATIN)
const band = (r: number, tube: number, h: number, colour: string, shine = SATIN, deep = DEEP): Shape => paint(ring(r, tube, 26, 7).rotateX(Math.PI / 2).scale(1, 1, deep).translate(0, BODY_AT + h, 0), colour, shine)
const puffs = (colour: string): Shape[] => [-1, 1].map((s) => paint(ball(0.095, [s * 0.225, BODY_AT + 0.62, 0], [1, 0.95, 0.95], 12), colour, SATIN))

/** In a gown or a sack, arms and legs are bare. */
export const BARE = { sleeve: null, long: false, thigh: null, shin: null }
/** What each choice of clothes leaves to see of the arms and legs: a sleeve, a thigh and a shin, or bare. */
export const LIMBS: readonly { sleeve: string | null; long: boolean; thigh: string | null; shin: string | null }[] = [
  // Shorts of the dress's own blue, so that a lifted knee never shows through it as skin.
  { sleeve: null, long: false, thigh: '#2f9fe0', shin: null },
  { sleeve: '#ff5d5d', long: false, thigh: '#2f5fb0', shin: null },
  { sleeve: '#8f5fd0', long: true, thigh: '#ff8fc0', shin: '#ff8fc0' },
  { sleeve: '#ffb428', long: true, thigh: '#2f5fb0', shin: '#2f5fb0' },
  { sleeve: '#ffd23f', long: false, thigh: '#3f74bd', shin: '#3f74bd' },
  { sleeve: '#2fa866', long: true, thigh: '#454b6e', shin: '#454b6e' },
]
/** The arms and legs of the suit of stars. */
export const SUIT = { sleeve: C.night, long: true, thigh: C.night, shin: C.night }
/** Part of a turned shape: `wide` round to either side of `middle`, which is 0 in front. */
const partly = (profile: readonly (readonly [number, number])[], middle: number, wide: number, segments = 14): Shape => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), segments, middle - wide, wide * 2)
export function clothes(which: number): Shape {
  if (which === 0) {
    // A summer dress with dots.
    const parts = [torso('#2f9fe0'), skirt([[0.182, 0.3], [0.235, 0.14], [0.29, -0.04], [0.325, -0.16]], '#2f9fe0', 1.2), band(0.183, 0.022, 0.3, '#fff6e2'), band(0.32, 0.014, -0.155, '#fff6e2', SATIN, 1.2), band(0.115, 0.026, 0.745, '#fff6e2'), ...puffs('#2f9fe0')]
    for (const [n, r, h] of [[8, 0.252, 0.08], [10, 0.298, -0.07]] as const) for (let i = 0; i < n; i++) { const a = ((i + (n === 8 ? 0.5 : 0)) / n) * Math.PI * 2; parts.push(button(0.034, '#fff6e2').rotateY(a).translate(Math.sin(a) * r, BODY_AT + h, Math.cos(a) * r * 1.2)) }
    for (const [a, h] of [[0.35, 0.45], [-0.35, 0.45], [0, 0.58], [Math.PI, 0.55], [Math.PI - 0.5, 0.42], [Math.PI + 0.5, 0.42]] as const) parts.push(onBody(button(0.03, '#fff6e2'), a, h))
    return join(parts)
  }
  if (which === 1) {
    // A striped shirt over blue shorts.
    return join([torso((_, y) => (y < BODY_AT + 0.16 ? '#2f5fb0' : Math.floor((y - BODY_AT) / 0.08) % 2 ? '#ff5d5d' : '#fff6e2')), paint(turned([[0.19, 0.3], [0.21, 0.2], [0.224, 0.11], [0.21, 0.1]], 24).scale(1, 1, 0.74).translate(0, BODY_AT, 0), '#ff5d5d', SATIN), band(0.12, 0.024, 0.74, '#fff6e2')])
  }
  if (which === 2) {
    // A dancer's skirt of petals.
    const parts = [torso('#8f5fd0'), skirt([[0.182, 0.3], [0.24, 0.17], [0.31, 0.02], [0.33, -0.05]], '#6f42b0', 0.94), band(0.183, 0.024, 0.3, '#ffd23f')]
    for (const [n, h, r, tilt, long] of [[9, 0.03, 0.3, 0.55, 0.15], [8, 0.14, 0.245, 0.6, 0.12]] as const) for (let i = 0; i < n; i++) { const a = ((i + (n === 8 ? 0.5 : 0)) / n) * Math.PI * 2; parts.push(paint(ball(0.1, [0, 0, 0], [1, long / 0.1, 0.22], 10).rotateX(-tilt), i % 2 ? '#ffd23f' : '#ff8fc0', SATIN).rotateY(a).translate(Math.sin(a) * r, BODY_AT + h, Math.cos(a) * r * 0.94)) }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; parts.push(paint(ball(0.05, [Math.sin(a) * 0.125, BODY_AT + 0.735, Math.cos(a) * 0.1], [1, 0.6, 1], 8), '#ffd23f', SATIN)) }
    return join(parts)
  }
  if (which === 4) {
    // Dungarees over a yellow shirt.
    const blue = '#3f74bd', pale = '#79a6e0', over = (h: number): readonly [number, number] => [torsoAt(h) + 0.014, h]
    const parts = [torso((_, y) => (y < BODY_AT + 0.28 ? blue : '#ffd23f')), partly([over(0.26), over(0.36), over(0.46), over(0.56), [torsoAt(0.56) - 0.03, 0.565]], 0, 0.72).scale(1, 1, DEEP).translate(0, BODY_AT, 0), band(0.187, 0.02, 0.29, pale), band(0.115, 0.024, 0.745, '#fff6e2')]
    parts[1] = paint(parts[1], blue, SATIN)
    for (const s of [-1, 1]) {
      parts.push(paint(pipe([[s * 0.1, BODY_AT + 0.54, 0.165], [s * 0.115, BODY_AT + 0.67, 0.135], [s * 0.12, BODY_AT + 0.735, 0.02], [s * 0.1, BODY_AT + 0.67, -0.135], [s * 0.05, BODY_AT + 0.48, -0.16], [0, BODY_AT + 0.3, -0.145]], 0.02, 18, 6), blue, SATIN), onBody(button(0.03, C.brass, METAL), s * 0.5, 0.53, 0.02))
      parts.push(onBody(paint(new THREE.BoxGeometry(0.1, 0.1, 0.02), pale, SATIN), Math.PI + s * 0.5, 0.14, 0.008))
    }
    parts.push(onBody(paint(new THREE.BoxGeometry(0.13, 0.1, 0.02), pale, SATIN), 0, 0.42, 0.022), onBody(paint(ball(0.03, [0, 0, 0], [1, 1, 0.4], 8), '#e63a34'), 0, 0.43, 0.036))
    return join(parts)
  }
  if (which === 5) {
    // A soft green jumper with a hood, a pocket and a star on the back.
    const green = '#2fa866', dark = '#1f8049'
    const parts = [torso((_, y) => (y < BODY_AT + 0.1 ? '#454b6e' : green)), paint(turned([[0.19, 0.34], [0.226, 0.22], [0.238, 0.1], [0.22, 0.085]], 24).scale(1, 1, 0.76).translate(0, BODY_AT, 0), green, SATIN), band(0.226, 0.022, 0.09, dark, SATIN, 0.76), band(0.12, 0.034, 0.745, dark, SATIN, 0.85)]
    parts.push(paint(ball(0.15, [0, BODY_AT + 0.68, -0.15], [1.15, 0.85, 0.62], 14), green, SATIN), paint(ball(0.1, [0, BODY_AT + 0.755, -0.13], [1.1, 0.5, 0.7], 12), dark, SATIN))
    parts.push(onBody(paint(new THREE.BoxGeometry(0.2, 0.1, 0.03), dark, SATIN), 0, 0.23, 0.026), onBody(paint(star(0.1, 0.03), '#ffd23f'), Math.PI, 0.42, 0.012), ...[-1, 1].map((s) => paint(rod([s * 0.05, BODY_AT + 0.71, 0.13], [s * 0.055, BODY_AT + 0.54, 0.165], 0.011, 0.011, 6), '#fff6e2', SATIN)))
    return join(parts)
  }
  // A coat with brass buttons and a blue collar.
  const parts = [torso('#ffb428'), skirt([[0.19, 0.32], [0.225, 0.16], [0.25, 0], [0.262, -0.07]], (x, _, z) => (z > 0.05 && Math.abs(x) < 0.022 ? '#d98a12' : '#ffb428'), 0.92), band(0.192, 0.024, 0.3, '#d98a12'), band(0.125, 0.045, 0.735, '#2f5fb0', FELT, 0.8)]
  for (const h of [0.6, 0.47]) for (const a of [0.32, -0.32]) parts.push(onBody(button(0.032, C.brass, METAL), a, h, 0.004))
  parts.push(...[-1, 1].map((s) => paint(new THREE.BoxGeometry(0.1, 0.02, 0.02).translate(s * 0.15, BODY_AT + 0.1, 0.19), '#d98a12', SATIN)))
  return join(parts)
}

/** Clothes with nobody in them, for a tray: with the sleeves they come with. */
export function outfit(which: number): Shape {
  const { sleeve, long } = LIMBS[which]
  return join([clothes(which), ...(sleeve === null ? [] : [-1, 1].map((s) => paint(rod([s * 0.2, SHOULDER.y, 0], [s * (long ? 0.42 : 0.33), SHOULDER.y - (long ? 0.38 : 0.14), 0], 0.075, long ? 0.055 : 0.078, 12), sleeve, SATIN)))])
}
/** A child's head with a face on it and no hair, for a tray. */
export const bust = (colour: string): Shape => join([head('child', colour), eyes('child').translate(0, EYES_AT.child, 0), mouth().scale(1, 0.5, 1).translate(...MOUTH_AT.child)])

/** A ball gown: a fitted bodice, and three tiers with a gold hem down to the ankles. */
export function gown(): Shape {
  const parts: Shape[] = [torso(C.gown), ...puffs(C.gownPale), band(0.186, 0.028, 0.3, C.gold, METAL)]
  for (const [top, low, r0, r1, colour] of [[-0.2, -0.6, 0.36, 0.52, C.gownPale], [0.1, -0.26, 0.27, 0.42, C.gown], [0.31, 0.04, 0.18, 0.31, C.gownPale]] as const) {
    // The hem goes in and out like a frill.
    const g = new THREE.CylinderGeometry(r0, r1, top - low, 36, 1, true), p = g.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.06 * Math.cos(a * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    g.computeVertexNormals()
    parts.push(paint(g.scale(1, 1, 0.9).translate(0, BODY_AT + (top + low) / 2, 0), colour, SATIN))
    const hem = Array.from({ length: 18 }, (_, i): At => { const a = (i / 18) * Math.PI * 2, r = r1 * (1 + 0.06 * Math.cos(a * 9)); return [Math.cos(a) * r, BODY_AT + low, Math.sin(a) * r * 0.9] })
    parts.push(paint(pipe(hem, 0.022, 54, 4, true), C.gold, METAL))
  }
  // The bow behind, since a runner is seen from behind.
  for (const s of [-1, 1]) parts.push(paint(ball(0.13, [s * 0.14, BODY_AT + 0.31, -0.19], [1.15, 0.75, 0.4], 12), C.gold, SATIN), paint(rod([s * 0.03, BODY_AT + 0.29, -0.2], [s * 0.13, BODY_AT - 0.05, -0.36], 0.03, 0.05), C.gold, SATIN))
  parts.push(paint(ball(0.055, [0, BODY_AT + 0.31, -0.21], [1, 1, 0.7], 10), C.ruby))
  return join(parts)
}

/** A suit of stars: midnight blue with tails, gold edges, and a white front with a bow tie. */
export function suit(): Shape {
  const over = (h: number): readonly [number, number] => [torsoAt(h) + 0.012, h]
  const parts: Shape[] = [torso(C.night, ENAMEL), paint(partly([over(0.3), over(0.42), over(0.54), over(0.64), over(0.7)], 0, 0.42, 10).scale(1, 1, DEEP).translate(0, BODY_AT, 0), '#fff6e2', SATIN), band(0.19, 0.026, 0.29, C.gold, METAL), band(0.12, 0.034, 0.74, C.nightPale, SATIN, 0.85)]
  for (const s of [-1, 1]) {
    // Lapels, a bow tie, gold on the shoulders, and two long tails behind.
    parts.push(paint(pipe([[s * 0.1, BODY_AT + 0.74, 0.09], [s * 0.115, BODY_AT + 0.6, 0.165], [s * 0.085, BODY_AT + 0.44, 0.165], [s * 0.05, BODY_AT + 0.31, 0.15]], 0.026, 10, 6), C.gold, METAL), paint(ball(0.055, [s * 0.052, BODY_AT + 0.69, 0.155], [1.1, 0.75, 0.5], 10), C.ruby), paint(ball(0.1, [s * 0.225, BODY_AT + 0.66, 0], [1, 0.45, 0.95], 12), C.gold, METAL))
    const tail = ball(0.11, [0, -0.27, 0], [0.95, 2.6, 0.24], 14).rotateX(0.2).rotateZ(s * 0.07)
    parts.push(paint(tail, C.night, ENAMEL).translate(s * 0.1, BODY_AT + 0.27, -0.165), paint(star(0.065, 0.025).rotateY(Math.PI), C.gold).translate(s * 0.135, BODY_AT - 0.14, -0.29))
  }
  for (const [a, h, r] of [[Math.PI, 0.52, 0.095], [Math.PI - 0.75, 0.38, 0.05], [Math.PI + 0.75, 0.38, 0.05], [1.05, 0.46, 0.045], [-1.05, 0.52, 0.045], [Math.PI - 0.8, 0.62, 0.04], [Math.PI + 0.8, 0.62, 0.04]] as const) parts.push(onBody(paint(star(r, 0.03), C.gold), a, h, 0.014))
  return join(parts)
}

/** A rubbish bag, knotted round the neck, with a banana and a tin still on it. */
export function bag(): Shape {
  const profile = [[0.24, -0.34], [0.31, -0.33], [0.335, -0.16], [0.325, 0.08], [0.3, 0.3], [0.285, 0.5], [0.22, 0.66], [0.13, 0.75], [0, 0.76]] as const, g = turned(profile, 30), p = g.attributes.position
  // Creased from top to bottom, as thin plastic is.
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.045 * Math.sin(a * 9 + y * 5) + 0.035 * Math.sin(a * 5 - y * 16); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
  g.computeVertexNormals()
  const parts: Shape[] = [paint(g.scale(1, 1, 0.8).translate(0, BODY_AT, 0), C.bin, ENAMEL), band(0.14, 0.03, 0.735, '#ffd23f', SATIN, 0.9)]
  for (const s of [-1, 1]) parts.push(paint(ball(0.075, [s * 0.09, BODY_AT + 0.74, 0.14], [1.3, 0.55, 0.5], 10).translate(0, 0, 0), '#ffd23f', SATIN))
  // A brown old banana is stuck to the back, and one more in front.
  for (const [x, y, z, tip] of [[-0.1, 0.4, -0.25, -0.5], [0.12, 0.16, 0.265, 0.5]] as const)
    parts.push(join([paint(pipe([[-0.15, 0.07, 0], [-0.09, -0.02, 0], [0, -0.055, 0], [0.09, -0.02, 0], [0.15, 0.07, 0]], 0.042, 12, 7), '#f2c62e', SATIN), ...[-0.155, 0.155].map((e) => paint(ball(0.024, [e, 0.085, 0], [1, 1.3, 1], 6), '#6b4a1c', SATIN))]).rotateZ(tip).translate(x, BODY_AT + y, z))
  parts.push(join([paint(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14), C.steel, METAL), paint(new THREE.CylinderGeometry(0.063, 0.063, 0.08, 14), '#e63a34')]).rotateZ(0.5).translate(0.14, BODY_AT + 0.28, -0.26), paint(ball(0.07, [-0.15, BODY_AT + 0.42, 0.225], [1, 1.1, 0.5], 10), '#d9402f', SATIN), paint(ball(0.045, [-0.15, BODY_AT + 0.43, 0.255], [1, 1.1, 0.4], 8), '#fff1c9', SATIN))
  return join(parts)
}

/** An old sack with holes for the arms, tied with string. */
export function sack(): Shape {
  const lumpy = (g: Shape): Shape => {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.08 * Math.sin(a * 5 + y * 9) + 0.04 * Math.sin(a * 3 - y * 14); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    g.computeVertexNormals()
    return g
  }
  const profile = [[0.28, -0.3], [0.33, -0.33], [0.335, -0.2], [0.29, 0.06], [0.2, 0.28], [0.255, 0.42], [0.27, 0.58], [0.225, 0.7], [0.12, 0.77], [0, 0.78]] as const
  const at = (h: number): number => { for (let i = 2; i < profile.length; i++) if (h <= profile[i][1]) { const [r0, h0] = profile[i - 1], [r1, h1] = profile[i]; return r0 + (r1 - r0) * ((h - h0) / (h1 - h0)) } return 0 }
  const parts: Shape[] = [paint(lumpy(turned(profile, 24)).scale(1, 1, 0.8).translate(0, BODY_AT, 0), C.sack, FELT), band(0.205, 0.024, 0.28, C.string, FELT, 0.82)]
  for (const [a, h, colour, turn] of [[0.5, -0.1, C.patch, 0.2], [-0.6, 0.5, '#a8564a', -0.3], [Math.PI - 0.35, 0.52, C.patch, 0.25], [Math.PI + 0.6, -0.12, '#a8564a', -0.15], [Math.PI - 0.7, 0, '#d0a83c', 0.3]] as const) {
    const patch = join([paint(new THREE.BoxGeometry(0.17, 0.15, 0.03), colour, FELT), ...[-1, 1].flatMap((s) => [-0.05, 0.015, 0.07].map((x) => paint(new THREE.BoxGeometry(0.016, 0.05, 0.018).translate(x, s * 0.075, 0.016), C.string, FELT)))])
    const r = at(h) + 0.012
    parts.push(patch.rotateZ(turn).rotateY(a).translate(Math.sin(a) * r, BODY_AT + h, Math.cos(a) * r * 0.82))
  }
  for (const s of [-1, 1]) parts.push(paint(rod([s * 0.015, BODY_AT + 0.28, 0.18], [s * 0.08, BODY_AT + 0.14, 0.25], 0.015), C.string, FELT))
  return join(parts)
}

export const SKINS = ['#ffd3ae', '#9a5c38', '#e9b083', '#6b3f2a', '#c98a5c'] as const
const BASE: Readonly<Record<Who, { head: string; wide: number; hair: string; limb: string; beater: string }>> = {
  child: { head: '', wide: 1, hair: '', limb: '', beater: '#e63a34' },
  pig: { head: '#ff9fb0', wide: 1.14, hair: '#e2569a', limb: '#ff9fb0', beater: '#8a4a5a' },
  parrot: { head: '#35b558', wide: 0.96, hair: '#fbc81f', limb: '#ffb428', beater: '#ff8a1f' },
  cat: { head: '#8d86b8', wide: 0.9, hair: '#3d3566', limb: '#8d86b8', beater: '#fff6e2' },
}
export const wideOf = (who: Who): number => BASE[who].wide
const HAIR = ['#c4602a', '#4d2c20', '#2b211f', '#e5bd62', '#6b3a22', '#a8482c'] as const
export const hairColour = (who: Who, look: Look): string => (who === 'child' ? HAIR[look.hair] : BASE[who].hair)
export const limb = (who: Who, look: Look): string => (who === 'child' ? SKINS[look.face] : BASE[who].limb)
export const skin = (who: Who, look: Look): string => (who === 'child' ? SKINS[look.face] : BASE[who].head)

const ear = (s: number, colour: string, inner: string, r0: number, h: number, tilt: number, at: At): Shape => join([paint(cone(0.02, r0, h, 4).scale(1, 1, 0.55), colour), paint(cone(0.01, r0 * 0.6, h * 0.7, 4).scale(1, 1, 0.4).translate(0, -h * 0.08, r0 * 0.28), inner)]).rotateZ(-s * tilt).translate(at[0] * s, at[1], at[2])

export function head(who: Who, colour: string): Shape {
  // The neck goes down into the collar. A child's face is longer than it is wide, and narrows to the chin.
  const parts: Shape[] = [paint(rod([0, -0.3, -0.03], [0, -0.56, -0.02], 0.12, 0.125, 12), colour, SATIN)]
  if (who === 'child') {
    const face = ball(HEAD_R, [0, 0, 0], [0.92, 1.02, 0.95], 22), p = face.attributes.position
    for (let i = 0; i < p.count; i++) { const k = 1 - 0.24 * Math.max(0, -p.getY(i) / HEAD_R - 0.1) ** 1.4; p.setX(i, p.getX(i) * k); if (p.getZ(i) < 0) p.setZ(i, p.getZ(i) * k) }
    face.computeVertexNormals()
    parts.push(paint(face, colour, SATIN))
  }
  else parts.push(paint(ball(HEAD_R, [0, 0, 0], [1, 0.96, 0.97], 22), colour, SATIN))
  if (who === 'child') {
    parts.push(paint(ball(0.052, [0, -0.045, HEAD_R - 0.02], [0.95, 0.85, 1.05], 12), colour, SATIN))
    for (const s of [-1, 1]) parts.push(paint(ball(0.095, [s * HEAD_R * 0.93, 0, 0], [0.5, 1, 0.75], 10), colour, SATIN))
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

export const EYES_AT: Readonly<Record<Who, number>> = { child: 0.09, pig: 0.17, parrot: 0.13, cat: 0.13 }
export function eyes(who: Who): Shape {
  const r = who === 'pig' ? 0.09 : who === 'cat' ? 0.115 : who === 'child' ? 0.086 : 0.1, a = who === 'pig' ? 0.34 : 0.38
  return join([-1, 1].flatMap((s) => {
    const x = Math.sin(s * a) * HEAD_R, z = Math.cos(a) * HEAD_R - 0.02
    return [paint(ball(r, [x, 0, z], [1, 1.12, 0.62], 14), who === 'cat' ? '#d8f06a' : C.white), ...(who === 'child' ? [paint(ball(r * 0.62, [x - s * 0.012, 0, z + r * 0.33], [1, 1.1, 0.5], 12), '#6b4326')] : []), paint(ball(r * (who === 'child' ? 0.36 : 0.56), [x - s * 0.015, 0, z + r * (who === 'child' ? 0.52 : 0.42)], [who === 'cat' ? 0.6 : 1, 1.15, 0.5], 10), C.black), paint(ball(r * 0.18, [x - s * 0.02 - 0.03, r * 0.35, z + r * 0.68], [1, 1, 0.5], 6), C.white)]
  }))
}
export const MOUTH_AT: Readonly<Record<Who, At>> = { child: [0, -0.225, HEAD_R - 0.09], pig: [0, -0.3, HEAD_R - 0.08], parrot: [0, -0.24, HEAD_R - 0.02], cat: [0, -0.26, HEAD_R - 0.04] }
export const mouth = (): Shape => join([paint(pipe([[-0.135, 0.085, 0.0], [-0.07, 0.02, 0.035], [0, 0, 0.045], [0.07, 0.02, 0.035], [0.135, 0.085, 0.0]], 0.02, 14, 6), C.mouth, SATIN), paint(ball(0.1, [0, 0, 0], [1.15, 0.7, 0.4], 14), C.mouth, SATIN), paint(ball(0.06, [0, -0.032, 0.022], [1.05, 0.55, 0.4], 10), C.tongue, SATIN)])

/** A child has brows, in the colour of its hair. */
const brows = (colour: string, who?: Who): Shape[] => (who !== 'child' ? [] : [-1, 1].map((s) => paint(rod([s * 0.09, 0.235, HEAD_R * 0.87], [s * 0.23, 0.235, HEAD_R * 0.77], 0.017, 0.012, 6), colour, SATIN)))
/** The cap of hair, tilted back off the face. */
const cap = (colour: string, r = HEAD_R + 0.045): Shape => paint(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, 1.62).rotateX(-0.62), colour, SATIN)

export function hair(which: number, colour: string, who: Who): Shape {
  const parts: Shape[] = brows(colour, who)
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
  } else if (which === 2 && who === 'child') {
    // Cut short, with a fringe swept to one side.
    parts.push(cap(colour))
    for (let i = 0; i < 6; i++) parts.push(paint(ball(0.12, [-0.26 + i * 0.1, 0.37 + Math.sin(i * 0.7) * 0.04, 0.3 - Math.abs(i - 2.5) * 0.035], [1.15, 0.62, 0.75], 10).rotateZ(-0.12), colour, SATIN))
    for (const [x, y, z] of [[-0.12, 0.5, -0.02], [0.08, 0.52, -0.08], [0, 0.48, -0.24], [-0.2, 0.4, -0.2], [0.22, 0.42, -0.12]]) parts.push(paint(ball(0.13, [x, y, z], [1.1, 0.55, 1.1], 10), colour, SATIN))
  } else if (which === 2) {
    // A crest from the brow to the nape, flat feathers one behind the other.
    for (let i = 0; i < 7; i++) {
      const a = -0.95 + i * 0.44, long = 0.44 - Math.abs(i - 2.4) * 0.05
      parts.push(paint(ball(0.16, [0, 0, 0], [0.42, long / 0.16, 1], 10).translate(0, HEAD_R + long * 0.45, 0).rotateX(-a), i % 2 ? colour : '#e63a34', SATIN))
    }
  } else if (which === 4) {
    // Two buns, high up, each with a ribbon round it.
    parts.push(cap(colour))
    for (let i = 0; i < 5; i++) parts.push(paint(ball(0.12, [-0.22 + i * 0.11, 0.37, 0.31 - Math.abs(i - 2) * 0.03], [1, 0.62, 0.7], 10), colour, SATIN))
    for (const s of [-1, 1]) {
      const bun = [paint(ball(0.2, [0, 0.13, 0], [1, 0.92, 1], 14), colour, SATIN), paint(ring(0.135, 0.05, 16, 7).rotateX(Math.PI / 2).translate(0, 0.21, 0), colour, SATIN), paint(ring(0.14, 0.036, 16, 6).rotateX(Math.PI / 2).translate(0, -0.02, 0), '#17b0a0')]
      parts.push(join(bun).rotateZ(-s * 0.5).translate(s * 0.27, 0.45, -0.06))
    }
  } else if (which === 5) {
    // Long and loose, down over the shoulders at the back, with a band.
    parts.push(cap(colour))
    for (const x of [-0.17, 0.02, 0.2]) parts.push(paint(ball(0.13, [x, 0.36, 0.28], [1.05, 0.55, 0.7], 10), colour, SATIN))
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i - 4) * 0.36, x = Math.sin(a), z = Math.cos(a)
      parts.push(paint(pipe([[x * 0.4, 0.2, z * 0.4], [x * 0.5, -0.12, z * 0.5], [x * 0.5, -0.45, z * 0.5 - 0.03], [x * (0.52 + (i % 2) * 0.05), -0.74 - (i % 2) * 0.07, z * 0.53 - 0.06]], 0.11, 8, 7), colour, SATIN), paint(ball(0.108, [x * (0.52 + (i % 2) * 0.05), -0.74 - (i % 2) * 0.07, z * 0.53 - 0.06], [1, 1.2, 1], 8), colour, SATIN))
    }
    parts.push(paint(ring(HEAD_R + 0.055, 0.036, 26, 6, Math.PI).translate(0, 0.05, 0).rotateX(-0.25), '#ffd23f'))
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
export function coil(colour: string, who?: Who): Shape {
  const parts: Shape[] = [cap(colour), ...brows(colour, who)]
  for (let i = 0; i < 5; i++) parts.push(paint(ring(0.235 - i * 0.032, 0.115 - i * 0.008, 16, 6).rotateX(Math.PI / 2 + 0.12).translate(0, 0.46 + i * 0.165, -0.03), colour, SATIN))
  parts.push(paint(ball(0.13, [0, 1.24, -0.03], [1, 0.9, 1], 12), colour, SATIN))
  for (const [a, y] of [[0.5, 0.6], [2.2, 0.72], [3.7, 0.58], [5, 0.86], [1.3, 0.98]]) parts.push(paint(rod([Math.sin(a) * 0.2, y, Math.cos(a) * 0.2 - 0.03], [Math.sin(a) * 0.42, y + 0.1, Math.cos(a) * 0.42 - 0.03], 0.018, 0.018, 5), C.gold, METAL), paint(ball(0.07, [Math.sin(a) * 0.44, y + 0.11, Math.cos(a) * 0.44 - 0.03], [1, 1, 1], 8), C.pearl))
  return join(parts)
}

/** Hair full of flowers: a high crown of leaves, and blooms as large as a hand. */
export function blooms(colour: string, who?: Who): Shape {
  const parts: Shape[] = [cap(colour), ...brows(colour, who), paint(ring(0.36, 0.09, 18, 6).rotateX(Math.PI / 2).translate(0, 0.4, -0.05), '#3f9e4d', SATIN), paint(ball(0.33, [0, 0.52, -0.05], [1, 0.75, 1], 14), '#3f9e4d', SATIN)]
  const flower = (r: number, petal: string, heart: string): Shape => join([...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return paint(ball(r * 0.42, [Math.cos(a) * r * 0.62, 0, Math.sin(a) * r * 0.62], [1, 0.42, 1], 7), petal, SATIN) }), paint(ball(r * 0.34, [0, r * 0.14, 0], [1, 0.7, 1], 8), heart)])
  const lay = (one: Shape, a: number, up: number, far: number, y: number): Shape => one.rotateX(Math.PI / 2 - up).rotateY(a).translate(Math.sin(a) * far * Math.cos(up), y + far * Math.sin(up), Math.cos(a) * far * Math.cos(up) - 0.05)
  for (const [a, up, r, petal, heart] of [[0.35, 0.5, 0.27, '#ff6d9f', '#ffd23f'], [1.65, 0.45, 0.24, '#fff6e2', '#ff9a4d'], [2.85, 0.5, 0.29, '#ffb428', '#a8482c'], [4.05, 0.45, 0.25, '#b78cf0', '#ffd23f'], [5.25, 0.5, 0.25, '#6cc7f2', '#fff6e2'], [0, 1.5, 0.29, '#ff5d5d', '#ffd23f']] as const) parts.push(lay(flower(r, petal, heart), a, up, 0.39, 0.48))
  return join(parts)
}
/** Slime from the crown down, in long drips, with two eyes that somebody left in it. */
export function goo(colour: string, who?: Who): Shape {
  const parts: Shape[] = [cap(colour), ...brows(colour, who), paint(new THREE.SphereGeometry(HEAD_R + 0.1, 22, 8, 0, Math.PI * 2, 0, 1.05).rotateX(-0.42), C.goo), paint(ball(0.3, [0, 0.52, -0.1], [1.1, 0.62, 1], 10), C.goo)]
  for (let i = 0; i < 11; i++) {
    const a = 0.55 + (i / 10) * (Math.PI * 2 - 1.1), long = 0.2 + ((i * 7) % 5) * 0.09, r = HEAD_R + 0.045, x = Math.sin(a) * r, z = Math.cos(a) * r - 0.02, top = 0.2 - 0.12 * Math.cos(a)
    parts.push(paint(rod([x * 0.93, top + 0.12, z * 0.93], [x, top - long, z], 0.07, 0.048, 6), C.goo), paint(ball(0.068, [x, top - long, z], [1, 1.25, 1], 7), i % 3 ? C.goo : C.gooDark))
  }
  for (const [x, long] of [[-0.2, 0.09], [0.04, 0.03], [0.24, 0.14]]) parts.push(paint(rod([x, 0.45, HEAD_R * 0.62], [x, 0.36 - long, HEAD_R * 0.93], 0.06, 0.045, 6), C.goo), paint(ball(0.06, [x, 0.36 - long, HEAD_R * 0.94], [1, 1.2, 1], 7), C.goo))
  // A few strands stuck up in points.
  for (const [x, z, h] of [[-0.16, -0.05, 0.3], [0.02, -0.16, 0.42], [0.18, -0.02, 0.34]]) parts.push(paint(cone(0.012, 0.1, h, 9).rotateZ(-x * 1.3).translate(x * 1.3, 0.62 + h / 2, z), C.gooDark))
  for (const s of [-1, 1]) parts.push(paint(ball(0.095, [s * 0.13, 0.72, 0.16], [1, 1, 1], 9), C.white), paint(ball(0.048, [s * 0.12, 0.735, 0.24], [1, 1, 0.6], 8), C.black))
  return join(parts)
}

export function nest(colour: string, who?: Who): Shape {
  const parts: Shape[] = [cap(colour), ...brows(colour, who)]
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

export function worn(which: number): Shape {
  if (which === 0) {
    const parts: Shape[] = [paint(rod([-0.05, 0.14, HEAD_R + 0.08], [0.05, 0.14, HEAD_R + 0.08], 0.022, 0.022, 6), '#e63a34')]
    for (const s of [-1, 1]) parts.push(paint(ring(0.165, 0.035, 22, 7).rotateY(s * 0.3).translate(s * 0.2, 0.14, HEAD_R + 0.03), '#e63a34'), paint(rod([s * 0.36, 0.15, HEAD_R - 0.03], [s * (HEAD_R + 0.04), 0.12, 0], 0.02, 0.02, 6), '#e63a34'))
    return join(parts)
  }
  if (which === 1) {
    // A sash, tied in a bow behind.
    const y = BODY_AT + 0.3, parts: Shape[] = [band(0.2, 0.034, 0.3, '#17b0a0', SATIN, 0.8), paint(ball(0.055, [0, y, -0.22], [1, 1, 0.8], 12), '#ffd23f')]
    for (const s of [-1, 1]) parts.push(paint(ball(0.15, [s * 0.16, y + 0.05, -0.22], [1.15, 0.75, 0.38], 14).rotateZ(s * 0.05), '#17b0a0', SATIN), paint(rod([s * 0.03, y - 0.02, -0.23], [s * 0.13, y - 0.3, -0.33], 0.03, 0.05), '#17b0a0', SATIN))
    return join(parts)
  }
  if (which === 2) {
    const stripe = (_: number, y: number): string => (Math.floor(y * 14) % 2 ? '#fff6e2' : '#f58220'), y = BODY_AT + 0.76
    const parts: Shape[] = [paint(ring(0.135, 0.062, 24, 9).rotateX(Math.PI / 2).scale(1, 0.95, 0.95).translate(0, y, 0), (x, _, z) => (Math.floor((Math.atan2(z, x) + 4) * 3) % 2 ? '#fff6e2' : '#f58220'), FELT)]
    parts.push(paint(pipe([[0.07, y, -0.14], [0.1, y - 0.06, -0.24], [0.11, y - 0.26, -0.29], [0.13, y - 0.48, -0.37]], 0.05, 14, 8).scale(1.2, 1, 1), stripe, FELT))
    return join(parts)
  }
  if (which === 4) {
    // A hero's cape with a gold collar and a star.
    const red = '#e63a34', out = [[0.135, 0.76], [0.235, 0.66], [0.3, 0.4], [0.385, 0.1], [0.47, -0.24]] as const, inside = out.map(([r, h]): readonly [number, number] => [r - 0.022, h]).reverse()
    const y = BODY_AT, back = Math.PI
    return join([paint(partly([...inside, ...out, inside[0]], back, 1.2, 18).scale(0.9, 1, 0.86).translate(0, y, -0.02), red, SATIN), paint(ring(0.13, 0.034, 24, 7).rotateX(Math.PI / 2).translate(0, y + 0.765, 0), C.gold, METAL), paint(ball(0.05, [0, y + 0.755, 0.14], [1, 1, 0.6], 10), C.gold, METAL), paint(star(0.14, 0.03).rotateX(0.2).rotateY(Math.PI), '#ffd23f').translate(0, y + 0.3, -0.31)])
  }
  if (which === 5) {
    // Large headphones.
    const parts: Shape[] = [paint(ring(HEAD_R + 0.085, 0.045, 26, 8, Math.PI).translate(0, 0.02, -0.02), '#fff6e2')]
    for (const s of [-1, 1]) parts.push(paint(new THREE.CylinderGeometry(0.19, 0.19, 0.13, 20).rotateZ(Math.PI / 2).translate(s * (HEAD_R + 0.065), 0, -0.02), '#8f5fd0'), paint(new THREE.CylinderGeometry(0.12, 0.13, 0.05, 18).rotateZ(Math.PI / 2).translate(s * (HEAD_R + 0.145), 0, -0.02), '#ffd23f'), paint(ring(0.15, 0.05, 18, 7).rotateY(Math.PI / 2).translate(s * (HEAD_R + 0.005), 0, -0.02), '#2a2350', FELT))
    return join(parts)
  }
  // A pair of butterfly wings.
  const parts: Shape[] = []
  for (const s of [-1, 1]) for (const [r, x, y, colour] of [[0.23, 0.26, 0.62, '#fffaf0'], [0.16, 0.21, 0.32, '#ffd6ea'], [0.1, 0.3, 0.66, '#8fdcf5']] as const) parts.push(paint(ball(r, [0, 0, 0], [1, 1.2, 0.12], 14).rotateY(s * 0.42).translate(s * x, BODY_AT + y, -0.2 - x * 0.2 - (r < 0.12 ? 0.03 : 0)), colour))
  return join(parts)
}

// --- what the gates leave ------------------------------------------------------

const blot = (r: number, colour: string, shine = SATIN): Shape => join([paint(ball(r, [0, 0, 0], [1, 1, 0.34], 10), colour, shine), ...[0.4, 1.7, 2.9, 4.4].map((a, i) => paint(ball(r * (0.42 - i * 0.05), [Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, -r * 0.05], [1, 1, 0.4], 7), colour, shine)), paint(rod([0, -r * 0.6, 0.01], [0, -r * 1.7, 0], r * 0.2, r * 0.26, 7), colour, shine)])

export const mudHead = (): Shape => join([onHead(blot(0.17, C.mud), 0.75, 0.42), onHead(blot(0.13, C.mudDark), -0.72, -0.1), onHead(blot(0.2, C.mud), Math.PI - 0.4, 0.1, 0.03), onHead(blot(0.16, C.mudDark), Math.PI + 0.6, 0.35, 0.03), paint(ball(0.2, [0.12, HEAD_R + 0.02, -0.05], [1.4, 0.5, 1.2], 12), C.mud, SATIN)])
export const mudBody = (): Shape => join([onBody(blot(0.085, C.mud), 0.5, 0.5, 0.03), onBody(blot(0.07, C.mudDark), -0.6, 0.36, 0.03), onBody(blot(0.11, C.mud), Math.PI + 0.3, 0.52, 0.03), onBody(blot(0.09, C.mudDark), Math.PI - 0.6, 0.34, 0.03), onBody(blot(0.07, C.mud), Math.PI - 0.5, 0.64, 0.03)])
/** A butterfly painted round the eyes, and a star on each cheek. */
export function facePaint(who: Who): Shape {
  const parts: Shape[] = [], up = who === 'child' ? 0.2 : 0.3
  for (const s of [-1, 1]) {
    for (const [a, e, r, tall, colour] of [[0.62, up + 0.2, 0.17, 1.15, '#ff4fa0'], [0.66, up + 0.19, 0.115, 1.1, '#ffd23f'], [0.78, up - 0.14, 0.12, 0.9, '#35b5e8'], [0.8, up - 0.14, 0.07, 0.9, '#fff6e2']] as const) parts.push(onHead(paint(ball(r, [0, 0, 0], [1, tall, 0.12], 12), colour, SATIN), s * a, e, r < 0.13 && r !== 0.12 ? -0.002 : -0.012))
    parts.push(onHead(paint(star(0.075, 0.03), '#ffd23f'), s * 0.72, -0.36, 0.006), onHead(paint(ball(0.02, [0, 0, 0], [1, 1, 0.5], 6), '#ff4fa0'), s * 0.14, up + 0.4, 0.006))
  }
  return join(parts)
}
/** What is left of a cream pie: cream over the forehead and round the face, the crust on top, a cherry. */
export const pieHead = (): Shape => join([
  ...[[0.05, 0.92, 0.2], [0.6, 0.72, 0.17], [-0.55, 0.75, 0.18], [1.05, 0.2, 0.17], [-1.05, 0.12, 0.18], [0.95, -0.3, 0.15], [-0.85, -0.42, 0.14], [2.4, 0.35, 0.2], [-2.3, 0.3, 0.18], [3.1, 0.1, 0.19]].map(([a, e, r], i) => onHead(paint(ball(r, [0, 0, 0], [1.1, 0.95, 0.42], 9), i % 3 ? C.whip : C.custard, SATIN), a, e, 0.01)),
  onHead(paint(rod([0, 0, 0], [0, -0.2, 0.02], 0.05, 0.04, 8), C.whip, SATIN), 1, -0.38, 0.03), onHead(paint(rod([0, 0, 0], [0, -0.15, 0.02], 0.045, 0.038, 8), C.whip, SATIN), -0.9, -0.5, 0.03),
  join([paint(new THREE.CylinderGeometry(0.33, 0.25, 0.09, 20), C.wafer, SATIN), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return paint(ball(0.06, [Math.cos(a) * 0.32, 0.045, Math.sin(a) * 0.32], [1, 0.8, 1], 8), '#e9b565', SATIN) }), paint(ball(0.25, [0, 0.05, 0], [1, 0.45, 1], 12), C.whip, SATIN), paint(ball(0.085, [0.03, 0.2, 0], [1, 1, 1], 9), '#d81e3a')]).rotateZ(-0.24).rotateX(-0.16).translate(0.1, HEAD_R + 0.1, -0.06),
])
export const pieBody = (): Shape => join([onBody(blot(0.085, C.whip), 0.5, 0.5, 0.03), onBody(blot(0.07, C.custard), -0.6, 0.36, 0.03), onBody(blot(0.11, C.whip), Math.PI + 0.3, 0.52, 0.03), onBody(blot(0.09, C.custard), Math.PI - 0.6, 0.34, 0.03), onBody(blot(0.07, C.whip), Math.PI - 0.5, 0.64, 0.03)])
/** Two stars on springs, and a sash with a star before and behind. */
export const starHead = (): Shape => join([paint(ring(HEAD_R + 0.07, 0.034, 26, 7, Math.PI).translate(0, 0.02, 0.03), C.gold, METAL), ...[-1, 1].flatMap((s) => [paint(pipe(Array.from({ length: 13 }, (_, i): At => [s * (0.24 + i * 0.012) + Math.cos(i * 1.6) * 0.028, 0.48 + i * 0.026, 0.03 + Math.sin(i * 1.6) * 0.028]), 0.014, 40, 5), C.steel, METAL), paint(star(0.2, 0.07).rotateZ(-s * 0.18), C.gold).translate(s * 0.42, 0.95, 0.03)])])
export function starBody(): Shape {
  const round = Array.from({ length: 16 }, (_, i): At => { const a = (i / 16) * Math.PI * 2, h = 0.5 + 0.17 * Math.sin(a), r = torsoAt(h) + 0.024; return [Math.sin(a) * r, BODY_AT + h, Math.cos(a) * (r * DEEP + 0.008)] })
  return join([paint(pipe(round, 0.034, 48, 6, true), '#2f6fd6', SATIN), onBody(paint(star(0.12, 0.04), C.gold), 0, 0.5, 0.068), onBody(paint(star(0.13, 0.04), C.gold), Math.PI, 0.5, 0.068)])
}
/** An ice cream upside down on the head: the scoop has run, and the cone stands up like a hat. */
export const iceHead = (): Shape => join([
  join([paint(cone(0.02, 0.2, 0.5, 14).translate(0, 0.4, 0), (_, y, z) => (Math.floor(y * 13 + z * 5) % 2 ? C.wafer : '#c98838'), SATIN), paint(ring(0.2, 0.035, 18, 6).rotateX(Math.PI / 2).translate(0, 0.16, 0), '#c98838', SATIN), paint(ball(0.27, [0, 0.03, 0], [1.05, 0.68, 1.05], 16), C.pink, SATIN)]).rotateZ(-0.2).rotateX(-0.06).translate(0.08, HEAD_R + 0.05, 0),
  ...[[0.3, 0.86, 0.3], [-0.75, 0.86, 0.22], [1.35, 0.82, 0.4], [2.5, 0.86, 0.36], [3.6, 0.84, 0.44], [-1.7, 0.84, 0.3]].flatMap(([a, e, long], i) => { const r = HEAD_R + 0.05, colour = i % 2 ? C.mint : C.pink, from: At = [Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r], low = e - long * 1.6, to: At = [Math.sin(a) * Math.cos(low) * r, Math.sin(low) * r, Math.cos(a) * Math.cos(low) * r], half = (e + low) / 2, mid: At = [Math.sin(a) * Math.cos(half) * r, Math.sin(half) * r, Math.cos(a) * Math.cos(half) * r]; return [paint(pipe([from, mid, to], 0.055, 10, 7), colour, SATIN), paint(ball(0.068, to, [1, 1.1, 1], 9), colour, SATIN)] }),
])
export const iceBody = (): Shape => join([onBody(blot(0.12, C.pink), 0.05, 0.54, 0.03), onBody(blot(0.075, C.mint), 0.6, 0.4, 0.035), onBody(blot(0.07, C.mint), -0.5, 0.6, 0.03), onBody(blot(0.12, C.pink), Math.PI + 0.1, 0.56, 0.03), onBody(blot(0.085, C.mint), Math.PI - 0.6, 0.38, 0.035)])
export const sauceBody = (): Shape => join([onBody(blot(0.12, C.sauce, ENAMEL), 0.05, 0.54, 0.03), onBody(blot(0.075, C.mustard, ENAMEL), 0.6, 0.4, 0.035), onBody(blot(0.07, C.mustard, ENAMEL), -0.5, 0.6, 0.03), onBody(blot(0.12, C.sauce, ENAMEL), Math.PI + 0.1, 0.56, 0.03), onBody(blot(0.085, C.mustard, ENAMEL), Math.PI - 0.6, 0.38, 0.035)])
/** A noodle over one ear and a meatball. */
export const sauceHead = (): Shape => join([
  paint(pipe([[0.12, 0.52, 0.18], [0.34, 0.45, 0.16], [0.52, 0.2, 0.14], [0.55, -0.1, 0.2], [0.5, -0.36, 0.1]], 0.045, 20, 6), C.noodle), paint(pipe([[0.02, 0.53, 0.1], [0.3, 0.52, 0.02], [0.55, 0.22, 0.02], [0.6, -0.16, 0.06]], 0.045, 18, 6), C.noodle), paint(pipe([[0.16, 0.55, -0.1], [0.38, 0.44, -0.16], [0.55, 0.12, -0.14], [0.52, -0.28, -0.2]], 0.045, 18, 6), C.noodle), onHead(blot(0.14, C.sauce, ENAMEL), 0.35, 0.72, 0.04), onHead(blot(0.14, C.sauce, ENAMEL), Math.PI - 0.2, 0.3, 0.05),
])
export function crown(): Shape {
  const parts: Shape[] = [paint(new THREE.CylinderGeometry(0.37, 0.34, 0.15, 20, 1, true).translate(0, 0.42, -0.02), C.gold, METAL), paint(ring(0.345, 0.035, 22, 6).rotateX(Math.PI / 2).translate(0, 0.35, -0.02), C.gold, METAL)]
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = Math.sin(a) * 0.38, z = Math.cos(a) * 0.38 - 0.02; parts.push(paint(cone(0.015, 0.1, 0.26, 6).translate(x, 0.58, z), C.gold, METAL), paint(ball(0.06, [x, 0.74, z], [1, 1, 1], 8), i % 2 ? C.ruby : '#35c5e8')) }
  return join(parts)
}
export const beads = (): Shape => join(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, low = 0.5 + 0.5 * Math.cos(a), h = 0.71 - low * 0.17, r = torsoAt(h) + 0.035; return paint(ball(0.052, [Math.sin(a) * r, BODY_AT + h, Math.cos(a) * (r * DEEP + 0.03)], [1, 1, 1], 8), ['#ff3f6d', '#ffcc3d', '#35c5e8', '#fffaf0'][i % 4]) }))
export const bubbles = (): Shape => join([[0.72, 0.1, 0.13], [2.5, 0.34, 0.1], [3.9, -0.05, 0.15], [5.2, 0.42, 0.11], [1.7, 0.5, 0.08]].map(([a, y, r]) => paint(ball(r, [Math.sin(a) * 0.74, y, Math.cos(a) * 0.74], [1, 1, 1], 12), '#c4f0ff')))

/** What hangs in a gate and what it leaves on a runner, by name. */
export const HAIR_DONE = { coil, blooms, nest, goo }
export const PUT_ON = { gown, suit, sack, bag }
export const DOWN_THE_FRONT = { jewels: [crown, beads], stars: [starHead, starBody], sauce: [sauceHead, sauceBody], ice: [iceHead, iceBody] } as const
/** Which things to wear go on the head and not on the body. */
export const ON_HEAD: readonly number[] = [0, 5]

// --- limbs --------------------------------------------------------------------

/** An arm hangs from its shoulder at 0, a little bent, in as much of a sleeve as the clothes have. The parrot's are wings. */
export function arm(who: Who, side: number, colour: string, sleeve: string | null, long: boolean): Shape {
  if (who === 'parrot') return join([0, 1, 2].map((i) => paint(ball(0.15, [side * (0.07 + i * 0.04), -0.16 - i * 0.12, -i * 0.05], [0.4, 1.5 - i * 0.2, 0.85], 10), ['#35b558', '#fbc81f', '#2f9fe0'][i], SATIN)))
  const elbow: At = [side * 0.05, -0.27, -0.03], wrist: At = [side * 0.07, -0.45, 0.13]
  const part = (from: At, to: At, r0: number, r1: number, tint: string): Shape => paint(rod(from, to, r0, r1, 10), tint, SATIN)
  // Skin only where it shows, so that no two ends lie in one plane.
  const covered = sleeve !== null && long
  const parts = [...(covered ? [] : [part([0, sleeve === null ? 0 : -0.05, 0], elbow, 0.058, 0.047, colour)]), paint(ball(covered ? 0.058 : 0.048, elbow, [1, 1, 1], 10), covered ? sleeve : colour, SATIN), part(covered ? [side * 0.064, -0.395, 0.08] : elbow, wrist, 0.043, 0.037, colour), paint(ball(0.056, [side * 0.073, -0.485, 0.165], [0.8, 1.1, 1], 12), who === 'child' ? colour : BASE[who].beater, SATIN), paint(ball(0.024, [side * 0.03, -0.47, 0.19], [1, 1.5, 1], 8), who === 'child' ? colour : BASE[who].beater, SATIN)]
  if (sleeve !== null) {
    parts.push(paint(ball(0.076, [0, -0.01, 0], [1, 1, 1], 12), sleeve, SATIN), part([0, 0, 0], long ? elbow : [side * 0.028, -0.15, -0.016], 0.074, long ? 0.058 : 0.076, sleeve))
    if (long) parts.push(part(elbow, [side * 0.066, -0.41, 0.095], 0.057, 0.05, sleeve))
  }
  return join(parts)
}
/** A leg is two halves: the thigh hangs from the hip at 0 and the shin from the knee at 0, with its shoe, hoof or paw. */
export const thigh = (colour: string, covered: boolean): Shape => join([paint(rod([0, 0.03, 0], [0, -THIGH, 0], covered ? 0.095 : 0.085, covered ? 0.074 : 0.06, 12), colour, SATIN), paint(ball(covered ? 0.074 : 0.06, [0, -THIGH, 0], [1, 1, 1], 10), colour, SATIN)])
export function shin(who: Who, colour: string, covered: boolean): Shape {
  const { beater } = BASE[who], parts = [paint(rod([0, 0, 0], [0, -SHIN, 0], covered ? 0.07 : 0.058, covered ? 0.058 : 0.042, 12), colour, SATIN)]
  if (who === 'child') parts.push(paint(rod([0, -SHIN + 0.07, 0], [0, -SHIN, 0], 0.052, 0.05, 12), C.cream, SATIN), paint(ball(0.075, [0, -SHIN - 0.012, 0.045], [0.92, 0.72, 1.75], 14), beater, ENAMEL), paint(ball(0.078, [0, -SHIN - 0.045, 0.045], [0.94, 0.36, 1.78], 14), C.cream, SATIN))
  else if (who === 'parrot') parts.push(...[-0.35, 0, 0.35].map((a) => paint(ball(0.04, [0, 0, 0.09], [0.8, 0.8, 2.4], 8).rotateY(a).translate(0, -SHIN - 0.042, 0), beater, SATIN)))
  else if (who === 'pig') parts.push(paint(cone(0.058, 0.082, 0.13, 14).scale(1, 1, 1.15).translate(0, -SHIN - 0.01, 0.02), beater, ENAMEL))
  else parts.push(paint(ball(0.078, [0, -SHIN - 0.02, 0.04], [0.95, 0.7, 1.6], 14), beater, FELT))
  return join(parts)
}
export function tail(who: Who): Shape | null {
  if (who === 'pig') return paint(pipe(Array.from({ length: 12 }, (_, i): At => [Math.cos(i * 1.05) * 0.1, Math.sin(i * 1.05) * 0.1, -i * 0.028]), 0.032, 34, 6), '#ff8aa0')
  if (who === 'cat') return join([paint(pipe([[0, 0, 0], [0, 0.05, -0.28], [0.05, 0.35, -0.42], [0, 0.75, -0.34], [-0.06, 0.95, -0.44]], 0.065, 22, 8), BASE.cat.head), paint(ball(0.1, [-0.07, 0.98, -0.46], [1, 1.2, 1], 10), C.cream)])
  if (who === 'parrot') return join([-1, 0, 1].map((i) => paint(ball(0.12, [i * 0.1, -0.12, -0.3], [0.7, 0.35, 2.4], 10).rotateY(i * 0.22), ['#e63a34', '#2f9fe0', '#fbc81f'][i + 1], SATIN)))
  return null
}
