import { blob, deep, furry, limb, mist, oval, poly, slab, solid, type Box, type Ctx, type Stamps } from './airbrush'
import { CLOTHES_PART } from './goat'

// The three who live in closets, each with a shape, a walk and a temper of its
// own, in three coats. Standing on the origin, about 120 high at size 1.

const COATS: readonly (readonly string[])[] = [
  ['#f04fa0', '#ff8b2e', '#8a5cf0'],
  ['#2f8df0', '#e8485a', '#25b39a'],
  ['#6fcf2a', '#f0c21c', '#38c6e8'],
]

const BODY: readonly { box: Box; paint: (c: Ctx, color: string) => void }[] = [
  // Round: fur, and a mouth all the way across.
  { box: [-60, -118, 120, 120], paint: (c, color) => {
    for (const x of [-20, 20]) solid(c, oval(x, -8, 17, 9), [x - 17, -17, 34, 18], deep(color, 0.25), { round: true })
    solid(c, furry(0, -56, 47, 46, 34, 10), [-52, -108, 104, 104], color, { round: true })
    c.fillStyle = '#3b0f3d'; c.beginPath(); blob(-30, -44, 0, -38, 30, -44, 22, -22, 0, -16, -22, -22)(c); c.fill()
    c.fillStyle = '#fffbe8'
    for (const [x, y, s] of [[-18, -40, 1], [-4, -39, 1], [12, -40, 1]] as const) { c.beginPath(); poly(x - 5, y, x + 5, y, x + 1, y + 9 * s)(c); c.fill() }
    c.fillStyle = '#ff7f93'; c.beginPath(); oval(2, -23, 13, 5)(c); c.fill()
  } },
  // Long: a tall bean with a stripe down it.
  { box: [-40, -134, 80, 136], paint: (c, color) => {
    for (const x of [-11, 11]) solid(c, slab(x - 7, -24, 14, 24, 6), [x - 7, -24, 14, 24], deep(color, 0.3))
    solid(c, blob(-22, -124, 0, -134, 22, -124, 29, -84, 31, -34, 14, -14, -14, -14, -31, -34, -29, -84), [-31, -132, 62, 120], color, { round: true })
    for (let i = 0; i < 4; i++) mist(c, 0, -62 + i * 13, 22, '#ffffff', 0.4, 0.24)
    c.fillStyle = '#2b0f3d'; c.beginPath(); slab(-15, -84, 30, 7, 3.5)(c); c.fill()
    c.fillStyle = '#fffbe8'; c.beginPath(); slab(-11, -84, 6, 6, 1.5)(c); slab(4, -84, 6, 6, 1.5)(c); c.fill()
  } },
  // Soft: a bell of jelly.
  { box: [-56, -112, 112, 92], paint: (c, color) => {
    c.save(); c.globalAlpha = 0.94
    solid(c, (p) => { p.moveTo(-50, -34); p.bezierCurveTo(-54, -130, 54, -130, 50, -34); p.quadraticCurveTo(38, -22, 25, -34); p.quadraticCurveTo(12, -22, 0, -34); p.quadraticCurveTo(-12, -22, -25, -34); p.quadraticCurveTo(-38, -22, -50, -34); p.closePath() }, [-50, -106, 100, 80], color, { round: true, shine: 0.85 })
    c.restore()
    for (const [x, y, r] of [[-30, -78, 6], [30, -58, 5], [18, -90, 4]] as const) mist(c, x, y, r * 1.6, '#ffffff', 0.7)
    c.fillStyle = '#3b0f3d'; c.beginPath(); oval(0, -46, 9, 6)(c); c.fill()
  } },
]

export function makeMonsters(stamps: Stamps, size: number, tag: string, who: Iterable<{ kind: number; coat: number }>): void {
  for (const { kind, coat } of who) stamps.make(`${tag}monster-${kind}-${coat}`, BODY[kind].box, size, (c) => BODY[kind].paint(c, COATS[kind][coat]))
}

export type MonsterPose = {
  /** 0 to 1 of its own step, and whether it is walking at all. */
  gait: number; walking: boolean
  look: [number, number]
  /** Eyes: 1 open, 0 shut. Pupils: 1 is their own size. */
  open: number; pupil: number
  /** Its own small act: folded or wobbling, from 0 to 1, and for the wobble from -1, the other way round. */
  poked: number; heard: number
  /** Reaching out for the goat, 0 to 1. */
  reach: number
  time: number
}

/** `worn` has a bit for each piece it took. */
export function drawMonster(c: Ctx, stamps: Stamps, tag: string, kind: number, coat: number, p: MonsterPose, worn = 0): void {
  const color = COATS[kind][coat], w = p.walking ? 1 : 0, wave = Math.sin(p.gait * Math.PI * 2)
  const eye = (x: number, y: number, r: number) => {
    const open = Math.max(0.08, p.open)
    c.fillStyle = '#ffffff'; c.beginPath(); oval(x, y, r, r * open)(c); c.fill()
    if (p.open < 0.3) return
    c.fillStyle = '#24124a'; c.beginPath(); oval(x + p.look[0] * r * 0.4, y + p.look[1] * r * 0.4 * open, r * 0.46 * p.pupil, r * 0.5 * p.pupil * open)(c); c.fill()
    c.fillStyle = '#ffffff'; c.beginPath(); oval(x + p.look[0] * r * 0.4 - r * 0.16, y + p.look[1] * r * 0.4 - r * 0.18, r * 0.13)(c); c.fill()
  }
  const piece = (i: number, x: number, y: number, turn: number, s = 1) => { if (!(worn & (1 << i))) return; c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s); stamps.put(c, `${tag}goat-${CLOTHES_PART[i]}`); c.restore() }
  c.save()
  if (kind === 0) {
    // It bounces, and squashes where it lands.
    const hop = w * Math.abs(Math.sin(p.gait * Math.PI)), flat = 1 - w * 0.2 * Math.max(0, 1 - hop * 2.4) + p.reach * 0.06 + Math.sin(p.time * 2.1) * 0.012
    c.translate(0, -hop * 46); c.rotate(w * wave * 0.1); c.scale(2 - flat, flat)
    if (p.reach > 0) limb(c, [36, -52, 62, -70, 66 + p.reach * 60, -62], 13, color)
    stamps.put(c, `${tag}monster-0-${coat}`)
    piece(1, -48, -34, 0.35, 1.05)
    piece(2, -34, -106, -0.7, 0.8)
    eye(-16, -84 - p.heard * 3, 19); eye(20, -88, 15)
    piece(0, 0, -106, -0.08, 1.35)
  } else if (kind === 1) {
    // It runs on its hands: long, low swings.
    const fold = p.poked * 0.28, sway = w * wave * 0.16 + Math.sin(p.time * 1.3) * 0.02
    c.rotate(sway); c.scale(1 + fold * 0.5, 1 - fold)
    c.translate(0, -w * Math.abs(wave) * 12)
    const ears = p.heard, hand = (s: number) => {
      const sx = s * 26, sy = -92
      let hx = s * (46 + 5 * Math.sin(p.time * 1.7 + s)), hy = -8
      if (w) { hx = s * 24 + 66 * Math.sin(p.gait * Math.PI * 2 + (s > 0 ? 0 : Math.PI)); hy = Math.min(-2, -34 * Math.max(0, Math.cos(p.gait * Math.PI * 2 + (s > 0 ? 0 : Math.PI)))) }
      hx += (s * 24 - hx) * ears; hy += (-116 - hy) * ears
      if (s > 0 && p.reach > 0) { hx += (150 - hx) * p.reach; hy += (-84 - hy) * p.reach }
      limb(c, [sx, sy, s * 74 + (hx - s * 40) * 0.5, (sy + hy) / 2 - 24, hx, hy], 14, color)
      solid(c, oval(hx, hy, 12, 10), [hx - 12, hy - 10, 24, 20], color, { round: true })
      return [hx, hy]
    }
    hand(-1)
    stamps.put(c, `${tag}monster-1-${coat}`)
    piece(1, 0, -44, 0, 1.05)
    eye(-10, -108, 11); eye(12, -106, 11)
    const [hx, hy] = hand(1)
    piece(2, hx, hy - 2, 0.2, 0.9)
    piece(0, 0, -128, 0.12, 1)
  } else {
    // It flops along on what it has for legs, and wobbles after it has stopped.
    const wob = Math.sin(p.time * 9) * 0.1 * p.poked + Math.sin(p.time * 1.9) * 0.02 + w * wave * 0.12 + p.heard * Math.sin(p.time * 14) * 0.05
    for (let i = 0; i < 4; i++) {
      const x = -33 + i * 22, sw = Math.sin(p.time * (w ? 13 : 1.6) + i * 1.7) * (w ? 15 : 5)
      limb(c, [x, -38, x + sw, -22, x - sw * 0.6 + (i - 1.5) * 7, -4], 13, color)
    }
    if (p.reach > 0) limb(c, [40, -58, 66, -96, 70 + p.reach * 70, -66], 13, color)
    c.translate(0, -30); c.scale(1 + wob, 1 - wob); c.translate(0, 30)
    stamps.put(c, `${tag}monster-2-${coat}`)
        eye(-20, -70, 11); eye(2, -78, 13); eye(24, -68, 10)
    piece(1, -52, -38, 0.3 + wob, 0.95)
    piece(2, 50, -52, -0.35 + wob, 0.9)
    piece(0, 0, -100, -0.12, 1.15)
  }
  c.restore()
}
