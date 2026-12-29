import { alpha, blob, chrome, deep, furry, limb, mist, oval, poly, slab, solid, type Box, type Ctx, type Stamps } from './airbrush'

// The goat: up on its hind legs, in a hat, a coat and trousers it is proud of.
// Drawn facing right, standing on its origin, about 112 high at size 1.

const FUR = '#f4ead9', COAT = '#e5336f', HAT = '#8fd41f', TROUSERS = '#2b4fc4', HOOF = '#3a2350', PANTS = '#fff5f0'

const PARTS: Record<string, { box: Box; paint: (c: Ctx) => void }> = {
  leg: { box: [-12, -4, 26, 42], paint: (c) => { solid(c, slab(-8, -2, 16, 30, 7), [-8, -2, 16, 30], FUR); hoof(c) } },
  trouser: { box: [-12, -4, 26, 42], paint: (c) => {
    solid(c, poly(-9, -3, 9, -3, 11, 26, -10, 26), [-10, -3, 21, 29], TROUSERS)
    solid(c, slab(-11.5, 21, 24, 7, 3), [-11.5, 21, 24, 7], '#7fa6ff')
    hoof(c)
  } },
  body: { box: [-30, -34, 62, 66], paint: (c) => {
    solid(c, furry(0, 0, 23, 27, 22, 5), [-26, -30, 52, 60], FUR, { round: true })
    // Underpants, with spots.
    c.save(); c.beginPath(); furry(0, 0, 23, 27, 22, 4)(c); c.clip()
    solid(c, slab(-30, 8, 60, 26, 4), [-30, 8, 60, 26], PANTS, { shade: 0.3 })
    c.fillStyle = '#f0467c'
    for (const [x, y] of [[-15, 15], [-4, 21], [8, 14], [17, 21]]) { c.beginPath(); oval(x, y, 3.2)(c); c.fill() }
    c.fillStyle = '#4aa8ee'; c.fillRect(-30, 7, 60, 4)
    c.restore()
  } },
  bodyTrousers: { box: [-30, -34, 62, 66], paint: (c) => {
    solid(c, furry(0, 0, 23, 27, 22, 5), [-26, -30, 52, 60], FUR, { round: true })
    c.save(); c.beginPath(); oval(0, 1, 25, 28)(c); c.clip(); solid(c, slab(-30, 6, 60, 26, 3), [-30, 6, 60, 26], TROUSERS); c.restore()
    for (const x of [-10, 12]) { c.fillStyle = TROUSERS; c.fillRect(x - 3, -22, 6, 30) }
    chrome(c, oval(-10, 8, 3.4), [-14, 4, 7, 7], true); chrome(c, oval(12, 8, 3.4), [8, 4, 7, 7], true)
  } },
  bodyCoat: { box: [-34, -36, 70, 70], paint: (c) => {
    solid(c, blob(-20, -28, 14, -30, 24, -8, 30, 24, 8, 27, -14, 27, -31, 23, -25, -6), [-31, -30, 61, 57], COAT, { round: true })
    solid(c, slab(-30, 19, 60, 9, 5), [-30, 19, 60, 9], '#fff0d8', { shade: 0.3 })
    c.fillStyle = alpha(deep(COAT), 0.7); c.fillRect(8, -20, 2.5, 40)
    for (const y of [-12, 1]) chrome(c, oval(16, y, 4), [12, y - 4, 8, 8], true)
    solid(c, furry(2, -26, 20, 7, 18, 3), [-20, -34, 44, 16], '#fff0d8', { shade: 0.3 })
  } },
  head: { box: [-42, -48, 92, 92], paint: (c) => {
    // The horns, curling back.
    for (const [x, y, s] of [[-6, -16, 0.86], [4, -18, 1]] as const) {
      c.save(); c.translate(x, y); c.scale(s, s)
      chrome(c, (p) => { p.moveTo(-2, 4); p.bezierCurveTo(-6, -28, -34, -32, -34, -8); p.bezierCurveTo(-34, 0, -28, 4, -24, 0); p.bezierCurveTo(-30, -14, -14, -18, 10, 4); p.closePath() }, [-34, -28, 44, 34], true)
      c.restore()
    }
    // Beard, muzzle, skull.
    solid(c, poly(14, 18, 34, 18, 26, 40, 20, 32), [14, 18, 20, 22], FUR)
    solid(c, blob(-20, -14, 0, -22, 20, -16, 34, -2, 44, 8, 40, 22, 22, 26, 2, 22, -16, 16, -24, 2), [-24, -22, 68, 48], FUR, { round: true, shade: 0.34 })
    mist(c, 36, 12, 13, '#f7a5a8', 0.75)
    c.fillStyle = '#5b2a55'; c.beginPath(); oval(41, 6, 2.6, 2)(c); oval(35, 4, 2.2, 1.7)(c); c.fill()
  } },
  ear: { box: [-26, -8, 32, 22], paint: (c) => { solid(c, blob(2, -4, -12, -6, -24, 4, -14, 11, 0, 6), [-24, -6, 26, 17], FUR); c.fillStyle = '#f3a3ab'; c.beginPath(); oval(-11, 3, 7, 3, 0.15)(c); c.fill() } },
  hat: { box: [-30, -38, 58, 48], paint: (c) => {
    solid(c, (p) => { p.moveTo(-20, 0); p.bezierCurveTo(-20, -28, 18, -28, 19, 0); p.closePath() }, [-20, -24, 39, 24], HAT, { round: true })
    solid(c, slab(-23, -6, 46, 12, 6), [-23, -6, 46, 12], '#fff0d8', { shade: 0.3 })
    solid(c, furry(-2, -26, 9, 9, 14, 3), [-12, -36, 20, 20], '#ff9d1f', { round: true })
  } },
  sleeve: { box: [-9, -5, 18, 36], paint: (c) => { solid(c, slab(-7, -4, 14, 25, 7), [-7, -4, 14, 25], '#c9225b'); solid(c, slab(-7.5, 16, 15, 7, 3), [-7.5, 16, 15, 7], '#fff0d8', { shade: 0.3 }); solid(c, oval(0, 25, 5.5), [-6, 19, 12, 12], HOOF, { round: true }) } },
  arm: { box: [-9, -5, 18, 36], paint: (c) => { solid(c, slab(-5.5, -4, 11, 28, 6), [-6, -4, 12, 28], FUR); solid(c, oval(0, 25, 5.5), [-6, 19, 12, 12], HOOF, { round: true }) } },
  // Clothes on their own, as a monster holds or wears them.
  coat: { box: [-34, -36, 70, 70], paint: (c) => PARTS.bodyCoat.paint(c) },
  trousers: { box: [-22, -6, 44, 46], paint: (c) => { solid(c, poly(-17, -4, 17, -4, 20, 34, 4, 34, 0, 12, -4, 34, -20, 34), [-20, -4, 40, 38], TROUSERS); c.fillStyle = '#7fa6ff'; c.fillRect(-20, 28, 16, 6); c.fillRect(4, 28, 16, 6) } },
}
function hoof(c: Ctx): void { solid(c, poly(-8, 26, 9, 26, 13, 37, -9, 37), [-9, 26, 22, 11], HOOF) }

export const CLOTHES_PART = ['hat', 'coat', 'trousers'] as const
export function makeGoat(stamps: Stamps, size: number, tag: string): void {
  for (const [name, p] of Object.entries(PARTS)) stamps.make(`${tag}goat-${name}`, p.box, size, p.paint)
}

export type GoatPose = {
  /** Raised off its feet, and flattened: 1 is as it is. */
  up: number; squash: number
  /** The whole goat leans forward by this turn. */
  lean: number
  legs: [number, number]
  arms: number
  head: number; nod: number
  ear: number
  /** Where it looks, and how wide its eyes are. */
  look: [number, number]; wide: number
  mouth: 'shut' | 'small' | 'wide'
}

/** `gone` has a bit for each piece the goat is without. */
export function drawGoat(c: Ctx, stamps: Stamps, tag: string, p: GoatPose, gone: number): void {
  const put = (name: string, x: number, y: number, turn = 0) => { c.save(); c.translate(x, y); if (turn) c.rotate(turn); stamps.put(c, `${tag}goat-${name}`); c.restore() }
  const hat = !(gone & 1), coat = !(gone & 2), trousers = !(gone & 4)
  c.save()
  c.translate(0, -p.up)
  c.scale(2 - p.squash, p.squash)
  put(trousers ? 'trouser' : 'leg', -8, -37, p.legs[0])
  put(trousers ? 'trouser' : 'leg', 8, -37, p.legs[1])
  c.translate(0, -34); c.rotate(p.lean); c.translate(0, 34)
  put(coat ? 'sleeve' : 'arm', -10, -72, -p.arms)
  // A tail that says how it feels.
  limb(c, [-20, -44, -30, -50, -33, -58 - p.ear * 6], 9, FUR)
  put(coat ? 'bodyCoat' : trousers ? 'bodyTrousers' : 'body', 0, -58)
  put(coat ? 'sleeve' : 'arm', 6, -74, p.arms)
  c.translate(8, -90 + p.nod); c.rotate(p.head)
  put('head', 0, 0)
  put('ear', -14, -4, -p.ear)
  if (hat) put('hat', 2, -18, 0.1)
  // The eyes: large, and with a goat's level pupils.
  for (const [x, y, r] of [[4, -6, 9.5], [21, -7, 8.5]] as const) {
    c.fillStyle = '#ffffff'; c.beginPath(); oval(x, y, r * 0.9 * (0.9 + p.wide * 0.1), r * p.wide)(c); c.fill()
    c.fillStyle = '#24124a'; c.beginPath(); slab(x + p.look[0] * 3.4 - 4.4, y + p.look[1] * 3.4 - 2.6, 8.8, 5.2, 2.4)(c); c.fill()
    c.fillStyle = '#ffffff'; c.beginPath(); oval(x + p.look[0] * 3.4 - 2, y + p.look[1] * 3.4 - 1.4, 1.2)(c); c.fill()
  }
  c.fillStyle = '#5b1d3e'
  if (p.mouth === 'shut') { c.strokeStyle = '#5b1d3e'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(38, 15); c.quadraticCurveTo(30, 20, 23, 15); c.stroke() }
  else { const big = p.mouth === 'wide' ? 1 : 0.55; c.beginPath(); oval(31, 17, 8 * big, 7 * big)(c); c.fill(); c.fillStyle = '#ff7f93'; c.beginPath(); oval(31, 17 + 3.5 * big, 5 * big, 2.6 * big)(c); c.fill() }
  c.restore()
}
