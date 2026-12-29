import { alpha, blob, chrome, deep, furry, mist, mix, oval, pale, poly, slab, solid, speckle, type Box, type Ctx } from './airbrush'
import { CORRIDOR, GARDEN, GROUND, PORTRAIT, type Layout } from './layout'
import { makeRng } from './rng'

// The places: five rooms, the corridor and the garden, each filled from edge
// to edge and painted once for a size of the surface.

/** Wall, paper pattern, carpet and window sky of each level. The walls are deep and quiet, so that the closets stand out. */
const ROOMS = [
  { wall: '#2b7f9e', paper: '#3b98b5', carpet: '#f2536b', sky: ['#7fd6ff', '#fff1c4'] },
  { wall: '#4d8f4a', paper: '#63a85d', carpet: '#8a4fd0', sky: ['#8fdcff', '#fdf6d0'] },
  { wall: '#a34d86', paper: '#b9639b', carpet: '#2fb5b0', sky: ['#ffb27a', '#ffe9a8'] },
  { wall: '#35539e', paper: '#4667b6', carpet: '#ff8a2b', sky: ['#5b4bb8', '#ff9d8a'] },
  { wall: '#4b3585', paper: '#5d469b', carpet: '#35b46c', sky: ['#1b1452', '#6a4bc0'] },
] as const

export type View = Box
const inside = (c: Ctx, path: (c: Ctx) => void, then: () => void) => { c.save(); c.beginPath(); path(c); c.clip(); then(); c.restore() }

function wall(c: Ctx, [x, y, w, h]: View, base: string, paper: string, step: number): void {
  const g = c.createRadialGradient(590, 330, 80, 590, 400, 980)
  g.addColorStop(0, pale(base, 0.24)); g.addColorStop(0.45, base); g.addColorStop(1, deep(base, 0.62))
  c.fillStyle = g; c.fillRect(x, y, w, h)
  // Wallpaper: tall soft leaves in rows, low in contrast.
  c.fillStyle = alpha(paper, 0.55)
  for (let r = Math.floor((y - 60) / step); r * step < y + h + 60; r++) for (let i = Math.floor((x - 60) / step); i * step < x + w + 60; i++) {
    const px = i * step + (r % 2 ? step / 2 : 0), py = r * step
    c.beginPath(); oval(px, py - step * 0.16, step * 0.09, step * 0.23)(c); oval(px - step * 0.15, py + step * 0.03, step * 0.06, step * 0.17, -0.7)(c); oval(px + step * 0.15, py + step * 0.03, step * 0.06, step * 0.17, 0.7)(c); c.fill()
  }
  speckle(c, [x, y, w, h], 0.6)
}

/** A ledge or the floor from `x` on, `w` wide: a thick slab under a carpet with a scalloped edge. */
function ledge(c: Ctx, x: number, w: number, top: number, thick: number, carpet: string): void {
  const g = c.createLinearGradient(0, top, 0, top + thick)
  g.addColorStop(0, '#d98a48'); g.addColorStop(0.5, '#a85a2a'); g.addColorStop(1, '#5a2550')
  c.fillStyle = g; c.fillRect(x, top, w, thick)
  const drop = Math.min(20, thick * 0.5), each = drop * 2.1
  const k = c.createLinearGradient(0, top - 6, 0, top + drop * 1.5)
  k.addColorStop(0, pale(carpet, 0.5)); k.addColorStop(0.3, carpet); k.addColorStop(1, deep(carpet, 0.4))
  c.fillStyle = k; c.beginPath()
  c.moveTo(x, top - 6)
  c.lineTo(x + w, top - 6); c.lineTo(x + w, top + drop * 0.7)
  const count = Math.max(1, Math.round(w / each)), step = w / count
  for (let i = count; i > 0; i--) c.arc(x + (i - 0.5) * step, top + drop * 0.7, step / 2, 0, Math.PI)
  c.lineTo(x, top - 6); c.fill()
  speckle(c, [x, top - 6, w, thick + 6], 0.5)
  c.fillStyle = alpha('#1a0838', 0.28); c.fillRect(x, top + thick, w, 10)
}

function windowAt(c: Ctx, x: number, y: number, r: number, sky: readonly string[], night: boolean): void {
  chrome(c, oval(x, y, r + 11), [x - r - 11, y - r - 11, r * 2 + 22, r * 2 + 22], true)
  inside(c, oval(x, y, r), () => {
    const g = c.createLinearGradient(0, y - r, 0, y + r)
    g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1])
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2)
    if (night) { solid(c, oval(x + r * 0.3, y - r * 0.3, r * 0.26), [x + r * 0.04, y - r * 0.56, r * 0.52, r * 0.52], '#fff3b0', { round: true }); for (let i = 0; i < 9; i++) mist(c, x + Math.cos(i * 2.4) * r * 0.7, y + Math.sin(i * 3.9) * r * 0.5, 4, '#ffffff', 0.9) }
    else for (const [cx, cy, s] of [[-0.3, 0.05, 1], [0.4, -0.25, 0.7]] as const) solid(c, blob(x + (cx - 0.35 * s) * r, y + (cy + 0.1) * r, x + (cx - 0.18 * s) * r, y + (cy - 0.16 * s) * r, x + (cx + 0.12 * s) * r, y + (cy - 0.22 * s) * r, x + (cx + 0.38 * s) * r, y + (cy + 0.02) * r, x + (cx + 0.2 * s) * r, y + (cy + 0.14) * r), [x + (cx - 0.35) * r, y + (cy - 0.25) * r, r * 0.8, r * 0.45], '#ffffff', { shade: 0.2 })
    solid(c, oval(x - r * 0.4, y + r * 1.05, r * 0.8, r * 0.5), [x - r * 1.2, y + r * 0.5, r * 1.6, r], night ? '#2d5a6e' : '#59c24a', { round: true })
    solid(c, oval(x + r * 0.55, y + r * 1.1, r * 0.8, r * 0.45), [x - r * 0.25, y + r * 0.6, r * 1.6, r], night ? '#254a68' : '#3fa94e', { round: true })
  })
  c.strokeStyle = '#f3b23c'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x, y + r); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke()
}

function lamp(c: Ctx, x: number, length: number, color: string, s = 1): void {
  c.strokeStyle = '#2a1650'; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(x, -400); c.lineTo(x, length); c.stroke()
  mist(c, x, length + 60 * s, 250 * s, '#fff0a0', 0.5)
  solid(c, (p) => { p.moveTo(x - 46 * s, length + 34 * s); p.quadraticCurveTo(x - 36 * s, length - 14 * s, x, length - 16 * s); p.quadraticCurveTo(x + 36 * s, length - 14 * s, x + 46 * s, length + 34 * s); p.closePath() }, [x - 46 * s, length - 16 * s, 92 * s, 50 * s], color, { round: true })
  solid(c, oval(x, length + 38 * s, 17 * s), [x - 17 * s, length + 21 * s, 34 * s, 34 * s], '#fff3a8', { round: true, shade: 0.12 })
}

function plant(c: Ctx, x: number, y: number, s: number, pot: string): void {
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.36, l = (120 + (i % 2) * 36) * s; c.save(); c.translate(x, y - 58 * s); c.rotate(a + Math.PI / 2); solid(c, blob(-13 * s, -l * 0.3, 0, -l, 13 * s, -l * 0.3, 0, 0), [-13 * s, -l, 26 * s, l], i % 2 ? '#2fae5c' : '#53cf5a'); c.restore() }
  solid(c, poly(x - 40 * s, y - 62 * s, x + 40 * s, y - 62 * s, x + 28 * s, y, x - 28 * s, y), [x - 40 * s, y - 62 * s, 80 * s, 62 * s], pot)
  solid(c, slab(x - 46 * s, y - 70 * s, 92 * s, 18 * s, 7), [x - 46 * s, y - 70 * s, 92 * s, 18 * s], pale(pot, 0.2))
}

/** Windows and plants where a row leaves the wall free. A plant never stands where the goat comes in. */
function furnish(c: Ctx, l: Layout, sky: readonly string[], night: boolean): void {
  l.ledges.forEach((at, r) => {
    const row = l.places.filter((p) => p.ledge === r), h = row[0].h, last = r === l.ledges.length - 1
    let from = last ? 92 * l.goat : 0
    for (let i = 0; i <= row.length; i++) {
      const to = i < row.length ? row[i].x - row[i].w / 2 : 1180, space = to - from, mid = (from + to) / 2, holed = l.holes.some((k) => k.ledge === r && k.x > from && k.x < to)
      const pot = space / 170, size = Math.min(0.95, pot, h / 210)
      if (space > h * 0.62 && (i + r) % 2 === 0) windowAt(c, mid, at.y - h * 0.62, Math.min(84, space * 0.34, h * 0.32), sky, night)
      else if (size > 0.5 && !holed && !(last && i === 0)) plant(c, mid, at.y, size, ['#e8485a', '#3d7be8', '#ffb02e'][(i + r) % 3])
      if (i < row.length) from = row[i].x + row[i].w / 2
    }
  })
}

/** Each house begins with another of the five colours. */
export function paintRoom(c: Ctx, v: View, level: number, house: number, l: Layout): void {
  const which = (level + house * 2) % ROOMS.length, look = ROOMS[which], [x, y, w, h] = v, night = which >= 3
  wall(c, v, look.wall, look.paper, [170, 140, 124, 104, 88][level])
  if (level === 0) {
    windowAt(c, 170, 200, 84, look.sky, night); windowAt(c, 1010, 200, 84, look.sky, night)
    lamp(c, 388, 40, '#ff8a2b'); lamp(c, 792, 40, '#ff8a2b')
    plant(c, 1106, GROUND, 1.1, '#5a63e0')
  } else if (level === 1) lamp(c, 660, 34, '#ffd23c')
  else if (level === 2) {
    for (const lx of [58, 1128]) lamp(c, lx, 52, '#40c9c0', 0.8)
  } else for (const lx of [36, 1144]) lamp(c, lx, 40, '#ff9d3c', 0.6)
  for (const at of l.ledges) {
    // The light on the wall behind each row, and the shade under its ledge.
    mist(c, 590, at.y - 40, 660, pale(look.wall, 0.4), 0.3, 0.16)
  }
  if (level > 0) furnish(c, l, look.sky, night)
  l.ledges.forEach((at, r) => {
    const last = r === l.ledges.length - 1, thick = last ? Math.max(l.thick, y + h - at.y + 2) : l.thick
    let from = x
    for (const hole of l.holes.filter((k) => k.ledge === r)) {
      const left = hole.x - hole.w / 2
      // Through a hole in the floor the cellar shows. Through one in a ledge, the wall.
      if (last) { const g = c.createLinearGradient(0, at.y, 0, at.y + thick); g.addColorStop(0, '#2a1048'); g.addColorStop(1, '#0e0424'); c.fillStyle = g; c.fillRect(left, at.y - 6, hole.w, thick + 6) }
      ledge(c, from, left - from, at.y, thick, look.carpet)
      // The broken edges: the end of a board on either side.
      for (const [bx, k] of [[left, 1], [left + hole.w, -1]] as const) solid(c, poly(bx - 4 * k, at.y + 2, bx + 12 * k, at.y + 5, bx + 5 * k, at.y + 9, bx + 16 * k, at.y + 13, bx - 4 * k, at.y + 16), [Math.min(bx - 4 * k, bx + 16 * k), at.y, 20, 16], '#ffb35c')
      from = left + hole.w
    }
    ledge(c, from, x + w - from, at.y, thick, look.carpet)
  })
  // The skirting of the ceiling.
  c.fillStyle = alpha('#1a0838', 0.35); c.fillRect(x, y, w, Math.max(0, 14 - y)); mist(c, 590, 0, 760, '#1a0838', 0.35, 0.12)
}

export const FRAME_BOX: Box = [-PORTRAIT.w / 2 - 8, -PORTRAIT.h / 2 - 8, PORTRAIT.w + 16, PORTRAIT.h + 16]
export function paintFrame(c: Ctx): void {
  const { w, h } = PORTRAIT
  chrome(c, slab(-w / 2, -h / 2, w, h, 16), [-w / 2, -h / 2, w, h], true)
  inside(c, slab(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 8), () => {
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2)
    g.addColorStop(0, '#ffe3a1'); g.addColorStop(1, '#f59a6b')
    c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h)
    c.fillStyle = '#c4574f'; c.fillRect(-w / 2, h / 2 - 34, w, 34)
    speckle(c, [-w / 2, -h / 2, w, h])
  })
}

/** What lies in the corridor: a stool, boots, a bucket, a cactus and a pile of books. About 90 wide and 80 high. */
export const THING_BOX: Box = [-62, -100, 124, 106]
export function paintThing(c: Ctx, kind: number): void {
  if (kind === 0) {
    for (const x of [-30, 30]) solid(c, poly(x * 0.7 - 6, -46, x * 0.7 + 6, -46, x + 6, 0, x - 6, 0), [x - 10, -46, 20, 46], '#c96a2a')
    solid(c, slab(-46, -66, 92, 24, 12), [-46, -66, 92, 24], '#ffd23c', { round: true })
  } else if (kind === 1) for (const [x, k] of [[-22, '#e8485a'], [24, '#c9304a']] as const) {
    solid(c, blob(x - 15, -78, x + 12, -80, x + 14, -34, x + 38, -22, x + 38, 0, x - 18, 0), [x - 18, -80, 56, 80], k, { round: true })
    solid(c, slab(x - 17, -80, 32, 12, 6), [x - 17, -80, 32, 12], '#fff0d8')
  } else if (kind === 2) {
    c.strokeStyle = '#dfe8ff'; c.lineWidth = 5; c.beginPath(); c.arc(0, -62, 36, Math.PI, 0); c.stroke()
    chrome(c, poly(-42, -62, 42, -62, 31, 0, -31, 0), [-42, -62, 84, 62])
    solid(c, oval(0, -62, 42, 9), [-42, -71, 84, 18], '#45b7f0', { round: true })
  } else if (kind === 3) {
    solid(c, slab(-15, -92, 30, 62, 15), [-15, -92, 30, 62], '#3fbf5a', { round: true })
    solid(c, slab(-42, -70, 22, 30, 11), [-42, -70, 22, 30], '#3fbf5a', { round: true }); solid(c, slab(20, -80, 22, 32, 11), [20, -80, 22, 32], '#3fbf5a', { round: true })
    solid(c, slab(-36, -50, 30, 11, 5), [-36, -50, 30, 11], '#36ab50'); solid(c, slab(8, -58, 30, 11, 5), [8, -58, 30, 11], '#36ab50')
    c.strokeStyle = '#eaffd8'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(-5 + (i % 2) * 10, -84 + i * 8); c.lineTo(-9 + (i % 2) * 18, -88 + i * 8) } c.stroke()
    solid(c, furry(0, -94, 9, 7, 10, 4), [-12, -104, 24, 18], '#ff5fa0', { round: true })
    solid(c, poly(-30, -34, 30, -34, 22, 0, -22, 0), [-30, -34, 60, 34], '#e8743c')
  } else {
    const books = [['#5a63e0', 0, 88], ['#ff8a2b', 6, 78], ['#35b46c', -5, 82], ['#e5336f', 3, 66]] as const
    books.forEach(([k, x, w], i) => { const y = -20 - i * 19; solid(c, slab(x - w / 2, y, w, 19, 5), [x - w / 2, y, w, 19], k); c.fillStyle = '#fff6df'; c.fillRect(x + w / 2 - 14, y + 4, 12, 11) })
  }
}

/** A hole in the corridor's floor, painted once and drawn as wide as it is. Something lives down there too. */
export const HOLE_W = 200
export const holeBox = (low: number): Box => [-HOLE_W / 2 - 16, -14, HOLE_W + 32, low + 14]
export function paintHole(c: Ctx, low: number): void {
  const w = HOLE_W, g = c.createLinearGradient(0, 0, 0, low)
  g.addColorStop(0, '#4a1a5e'); g.addColorStop(0.5, '#1c0838'); g.addColorStop(1, '#0a0220')
  c.fillStyle = g; c.fillRect(-w / 2, -8, w, low + 8)
  for (const [x, y] of [[-34, 104], [40, 122]] as const) for (const e of [-9, 9]) { c.fillStyle = '#ffe58a'; c.beginPath(); oval(x + e, y, 6, 7)(c); c.fill(); c.fillStyle = '#24124a'; c.beginPath(); oval(x + e, y - 2, 3, 4)(c); c.fill() }
  for (const k of [-1, 1]) {
    const e = (k * w) / 2
    c.fillStyle = alpha('#1a0838', 0.5); c.fillRect(k < 0 ? e : e - 12, 0, 12, low)
    solid(c, poly(e + 14 * k, -8, e - 18 * k, -4, e - 6 * k, 6, e - 24 * k, 14, e - 2 * k, 24, e + 14 * k, 26), [Math.min(e + 14 * k, e - 24 * k), -8, 38, 34], '#ffb35c')
  }
}
/** A lamp that hangs too low, from its hook at the top down to its bulb. */
export const lampBox = (long: number): Box => [-84, 0, 168, long + 60]
export function paintLow(c: Ctx, long: number): void {
  mist(c, 0, long - 20, 80, '#ff9d5c', 0.55)
  c.strokeStyle = '#2a1650'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, long - 80); c.stroke()
  solid(c, oval(0, long - 20, 19), [-19, long - 39, 38, 38], '#fff3a8', { round: true, shade: 0.12 })
  chrome(c, blob(-66, long - 24, -50, long - 74, -14, long - 96, 14, long - 96, 50, long - 74, 66, long - 24), [-66, long - 96, 132, 72], true)
  solid(c, slab(-68, long - 38, 136, 16, 8), [-68, long - 38, 136, 16], '#ff3d5a', { round: true })
}

/** One length of the corridor, laid end to end as the goat runs. */
export const HALL = 1500
const HALLS = [['#3d1f78', '#7a3aa0', '#c2568f'], ['#12405e', '#1f7a8c', '#5fb59a'], ['#5a1f3e', '#a83a4e', '#e08a5a'], ['#1c2a6e', '#3a55b0', '#8a7ad0'], ['#23452e', '#3f7d4a', '#a5a850']] as const
export function paintHall(c: Ctx, y: number, h: number, house: number): void {
  const v: View = [0, y, HALL, h], rng = makeRng(5)
  const g = c.createLinearGradient(0, y, 0, CORRIDOR.y)
  HALLS[house].forEach((k, i) => g.addColorStop([0, 0.6, 1][i], k))
  c.fillStyle = g; c.fillRect(0, y, HALL, h)
  for (let i = 0; i < 15; i++) { c.fillStyle = alpha(i % 2 ? '#ffffff' : '#24124a', 0.07); c.fillRect(i * 100, y, 100, h) }
  for (let i = 0; i < 3; i++) {
    const x = 100 + i * 500
    // Lit once more past the end, so that one length joins the next.
    for (const at of [x, x + HALL]) mist(c, at, 330, 300, '#ffdf8a', 0.5)
    // A lamp on an arm, and between the lamps a picture and a closed door.
    solid(c, slab(x - 8, 330, 16, 60, 6), [x - 8, 330, 16, 60], '#f3b23c'); solid(c, blob(x - 34, 336, x - 22, 280, x + 22, 280, x + 34, 336), [x - 34, 280, 68, 56], '#fff0a8', { round: true, shade: 0.2 })
    const px = x + 250, hue = ['#35a9ee', '#f5791f', '#6fcf2a'][i]
    if (i === 1) {
      solid(c, slab(px - 92, 316, 184, CORRIDOR.y - 316, 12), [px - 92, 316, 184, CORRIDOR.y - 316], '#8a4522'); solid(c, slab(px - 74, 334, 148, CORRIDOR.y - 334, 8), [px - 74, 334, 148, CORRIDOR.y - 334], '#2a9a9e')
      chrome(c, oval(px + 52, 510, 11), [px + 41, 499, 22, 22], true)
    } else {
      chrome(c, slab(px - 76, 300, 152, 176, 12), [px - 76, 300, 152, 176], true); solid(c, slab(px - 60, 316, 120, 144, 6), [px - 60, 316, 120, 144], hue)
      // An ancestor, with eyes that have seen this before.
      solid(c, furry(px, 420, 38, 40, 22, 6), [px - 44, 376, 88, 90], ['#f04fa0', '#ffffff', '#8a5cf0'][i], { round: true })
      for (const e of [-13, 13]) { c.fillStyle = '#fff'; c.beginPath(); oval(px + e, 402, 11)(c); c.fill(); c.fillStyle = '#24124a'; c.beginPath(); oval(px + e - 4, 404, 5)(c); c.fill() }
    }
  }
  c.fillStyle = '#5b2a6e'; c.fillRect(0, CORRIDOR.y - 34, HALL, 34); c.fillStyle = '#ffb35c'; c.fillRect(0, CORRIDOR.y - 40, HALL, 7)
  const f = c.createLinearGradient(0, CORRIDOR.y, 0, y + h)
  f.addColorStop(0, '#ff8f5a'); f.addColorStop(0.25, '#e5336f'); f.addColorStop(1, '#6a1a6a')
  c.fillStyle = f; c.fillRect(0, CORRIDOR.y, HALL, y + h - CORRIDOR.y)
  c.fillStyle = alpha('#ffd98a', 0.85); for (let i = 0; i < 30; i++) { c.beginPath(); poly(i * 50 + 6, CORRIDOR.y + 40, i * 50 + 25, CORRIDOR.y + 26, i * 50 + 44, CORRIDOR.y + 40, i * 50 + 25, CORRIDOR.y + 54)(c); c.fill() }
  for (let i = 0; i < 40; i++) mist(c, 40 + rng.next() * (HALL - 80), CORRIDOR.y + 70 + rng.next() * 90, 40, '#ff9d8a', 0.12, 0.4)
  speckle(c, v, 0.6)
}

/** The door at the end of the corridor, standing on its origin: the frame with light in it, and the door itself. */
export const EXIT_BOX: Box = [-150, -400, 300, 410]
export function paintExit(c: Ctx, shut: boolean): void {
  if (!shut) {
    mist(c, 0, -180, 210, '#fff2a0', 0.8)
    solid(c, slab(-118, -372, 236, 372, 26), [-118, -372, 236, 372], '#ffcf4a')
    const g = c.createLinearGradient(0, -340, 0, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffe27a')
    c.fillStyle = g; c.beginPath(); slab(-92, -344, 184, 344, 14)(c); c.fill()
    return
  }
  solid(c, slab(-94, -346, 188, 346, 14), [-94, -346, 188, 346], '#2fae8e')
  for (const y of [-312, -160]) { c.fillStyle = deep('#2fae8e', 0.5); c.beginPath(); slab(-68, y, 136, 124, 10)(c); c.fill(); solid(c, slab(-63, y + 5, 126, 114, 8), [-63, y + 5, 126, 114], mix('#2fae8e', '#0f5a5a', 0.25)) }
  chrome(c, oval(66, -172, 13), [53, -185, 26, 26], true)
}

function house(c: Ctx, x: number, y: number, w: number, h: number, wall: string, roof: string, floors: number, across: number): void {
  solid(c, slab(x - w / 2, y - h * 0.72, w, h * 0.72, 14), [x - w / 2, y - h * 0.72, w, h * 0.72], wall)
  solid(c, blob(x - w * 0.62, y - h * 0.66, x - w * 0.4, y - h * 0.86, x - w * 0.12, y - h * 1.02, x + w * 0.16, y - h * 1.02, x + w * 0.42, y - h * 0.84, x + w * 0.62, y - h * 0.66, x, y - h * 0.6), [x - w * 0.62, y - h * 1.02, w * 1.24, h * 0.42], roof, { round: true })
  solid(c, slab(x + w * 0.2, y - h * 1.08, w * 0.12, h * 0.22, 5), [x + w * 0.2, y - h * 1.08, w * 0.12, h * 0.22], deep(wall, 0.3))
  // The lodgers at the windows: more of them in the bigger house.
  const dw = w * 0.24, dh = h * 0.27
  for (let f = 0; f < floors; f++) for (let i = 0; i < across; i++) {
    const wx = x + (i - (across - 1) / 2) * (w * 0.84 / across), wy = y - h * 0.58 + f * (h * 0.5 / floors), r = Math.min(w * 0.3 / across, h * 0.2 / floors)
    if (Math.abs(wx - x) < dw && wy + r > y - dh * 1.15) continue
    chrome(c, slab(wx - r - 5, wy - r - 5, r * 2 + 10, r * 2 + 10, 9), [wx - r - 5, wy - r - 5, r * 2 + 10, r * 2 + 10], true)
    c.fillStyle = (f + i) % 3 ? '#2b1458' : '#ffe58a'; c.beginPath(); slab(wx - r, wy - r, r * 2, r * 2, 6)(c); c.fill()
    if ((f + i) % 3) for (const e of [-0.36, 0.36]) { c.fillStyle = '#fff'; c.beginPath(); oval(wx + e * r, wy, r * 0.3)(c); c.fill(); c.fillStyle = '#24124a'; c.beginPath(); oval(wx + e * r + r * 0.05, wy + r * 0.1, r * 0.14)(c); c.fill() }
  }
  solid(c, slab(x - dw / 2 - 8, y - dh - 8, dw + 16, dh + 8, 14), [x - dw / 2 - 8, y - dh - 8, dw + 16, dh + 8], '#fff0c8')
  solid(c, slab(x - dw / 2, y - dh, dw, dh, 10), [x - dw / 2, y - dh, dw, dh], '#e5336f')
  chrome(c, oval(x + dw * 0.3, y - dh * 0.48, 7), [x + dw * 0.3 - 7, y - dh * 0.48 - 7, 14, 14], true)
}

/** The houses as they stand outside, in the order of rules.ts: wall, roof, floors of windows and windows across. */
const FRONTS = [['#4fb8e8', '#ff8a2b', 2, 3], ['#b16be0', '#2fae8e', 3, 4], ['#f0b63c', '#d8395c', 3, 5], ['#3fb58a', '#6a48c8', 4, 5], ['#e8708f', '#3a6fd8', 4, 6]] as const
/** `night` is how it looks to a goat that lost the house. */
export function paintGarden(c: Ctx, v: View, houses: readonly [number, number], night: boolean): void {
  const [x, y, w, h] = v, g = c.createLinearGradient(0, y, 0, GARDEN.y)
  ;(night ? ['#070722', '#141a4e', '#25407e', '#3f6f9a'] : ['#2b2a8c', '#b04aa8', '#ff8f6b', '#ffe08a']).forEach((k, i) => g.addColorStop([0, 0.4, 0.72, 1][i], k))
  c.fillStyle = g; c.fillRect(x, y, w, h)
  const rng = makeRng(12)
  for (let i = 0; i < 60; i++) mist(c, x + rng.next() * w, y + rng.next() * 260, 2 + rng.next() * 5, '#ffffff', 0.9)
  if (night) { mist(c, 590, 170, 260, '#cfe0ff', 0.6); solid(c, oval(590, 170, 66), [524, 104, 132, 132], '#f4f6ff', { round: true, shade: 0.16 }); for (const [mx, my, r] of [[572, 150, 12], [612, 178, 16], [584, 204, 8]] as const) { c.fillStyle = alpha('#9fb0dc', 0.55); c.beginPath(); oval(mx, my, r)(c); c.fill() } }
  else { mist(c, 590, 520, 330, '#fff6c0', 0.95); solid(c, oval(590, 520, 92), [498, 428, 184, 184], '#fff1a0', { round: true, shade: 0.1 }) }
  for (const [cx, cy, s] of [[150, 150, 1.2], [560, 230, 0.9], [1040, 110, 0.8]] as const) { solid(c, blob(cx - 120 * s, cy + 20 * s, cx - 70 * s, cy - 26 * s, cx - 10 * s, cy - 44 * s, cx + 54 * s, cy - 28 * s, cx + 120 * s, cy + 16 * s, cx, cy + 34 * s), [cx - 120 * s, cy - 50 * s, 240 * s, 86 * s], night ? '#4a5a9a' : '#ffb0b8', { shade: 0.35 }) }
  for (const [hx, hy, r, k] of [[60, 860, 420, '#3f8f9a'], [1100, 900, 470, '#3a7f98'], [560, 960, 420, '#48a08a']] as const) solid(c, oval(hx, hy, r, r * 0.86), [hx - r, hy - r * 0.86, r * 2, r * 1.72], night ? deep(k, 0.55) : k, { round: true, shine: 0.3 })
  GARDEN.doors.forEach((d, i) => { const [wall, roof, floors, across] = FRONTS[houses[i]]; house(c, d.x, GARDEN.y, d.w, d.h, night ? mix(wall, '#1b2260', 0.35) : wall, night ? mix(roof, '#1b2260', 0.35) : roof, floors, across) })
  solid(c, (p) => { p.moveTo(x, GARDEN.y - 6); for (let i = 0; i * 46 < w + 46; i++) p.quadraticCurveTo(x + i * 46 + 11, GARDEN.y - 17, x + i * 46 + 23, GARDEN.y - 5), p.quadraticCurveTo(x + i * 46 + 34, GARDEN.y + 4, x + i * 46 + 46, GARDEN.y - 5); p.lineTo(x + w + 60, y + h); p.lineTo(x, y + h); p.closePath() }, [x, GARDEN.y - 18, w, Math.max(140, y + h - GARDEN.y + 18)], night ? '#1f6a52' : '#57c93e')
  for (const [fx, fy, k] of [[60, 760, '#ff5fa0'], [180, 790, '#ffffff'], [520, 770, '#ffd23c'], [640, 795, '#ff5fa0'], [1120, 768, '#ffffff'], [980, 796, '#ffd23c']] as const) { for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; solid(c, oval(fx + Math.cos(t) * 9, fy + Math.sin(t) * 9, 7.5), [fx + Math.cos(t) * 9 - 8, fy + Math.sin(t) * 9 - 8, 16, 16], k, { shade: 0.2 }) } solid(c, oval(fx, fy, 6), [fx - 6, fy - 6, 12, 12], '#ff9d1f', { round: true }) }
}

/** What the goat is thinking of: outside, and a door with light in it. */
export const WISH_BOX: Box = [-88, -76, 176, 170]
export function paintWish(c: Ctx): void {
  c.fillStyle = '#ffffff'
  const cloud: (p: Ctx) => void = (p) => { for (const [x, y, r] of [[-46, 0, 34], [-22, -30, 36], [24, -32, 36], [50, -2, 32], [26, 24, 34], [-24, 26, 34], [0, 0, 44]] as const) oval(x, y, r)(p) }
  c.beginPath(); cloud(c); oval(-10, 72, 9)(c); oval(-16, 88, 5)(c); c.fill()
  inside(c, slab(-62, -44, 124, 88, 26), () => {
    const g = c.createLinearGradient(0, -44, 0, 40)
    g.addColorStop(0, '#62c8ff'); g.addColorStop(1, '#fff3c0')
    c.fillStyle = g; c.fillRect(-62, -44, 124, 88)
    solid(c, oval(36, -20, 14), [22, -34, 28, 28], '#ffd23c', { round: true, shade: 0.1 })
    solid(c, oval(0, 62, 100, 40), [-100, 22, 200, 80], '#57c93e', { round: true })
    mist(c, -18, 4, 46, '#fff2a0', 1)
    solid(c, slab(-35, -26, 34, 56, 8), [-35, -26, 34, 56], '#ffb02e'); c.fillStyle = '#fffbe0'; c.beginPath(); slab(-30, -21, 24, 51, 5)(c); c.fill()
    for (const [x, y] of [[16, 32], [40, 28], [-50, 34]] as const) solid(c, oval(x, y, 5), [x - 5, y - 5, 10, 10], '#ff5fa0', { round: true })
  })
}

/** A hand that shows a tap. */
export const HAND_BOX: Box = [-12, -8, 66, 84]
export function paintHand(c: Ctx): void {
  c.save(); c.shadowColor = alpha('#1a0838', 0.6); c.shadowBlur = 10
  c.fillStyle = '#fff'; c.beginPath(); slab(-8, -4, 18, 44, 9)(c); slab(-6, 26, 48, 40, 17)(c); c.fill(); c.restore()
  solid(c, slab(-8, -4, 18, 46, 9), [-8, -4, 18, 46], '#ffe3c4', { shade: 0.2 })
  solid(c, slab(-6, 28, 48, 38, 17), [-6, 28, 48, 38], '#ffe3c4', { round: true, shade: 0.2 })
  for (const x of [10, 22, 33]) solid(c, slab(x, 22, 12, 22, 6), [x, 22, 12, 22], '#ffe3c4', { shade: 0.22 })
}
