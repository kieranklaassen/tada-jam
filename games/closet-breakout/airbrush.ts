import { makeRng } from './rng'

// The airbrush: every shape is a soft sprayed gradient inside a hard masked
// edge, with a highlight, a bounce of light from below and a fine speckle.
// No outline and no steps. Painted once into sprites and stamped.

export type Ctx = CanvasRenderingContext2D
export type PathOf = (c: Ctx) => void
export type Box = readonly [x: number, y: number, w: number, h: number]

export const surface = {
  make(width: number, height: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return { canvas, ctx: canvas.getContext('2d')! }
  },
}

export const oval = (x: number, y: number, rx: number, ry = rx, turn = 0): PathOf => (c) => { c.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn)); c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2) }
export const slab = (x: number, y: number, w: number, h: number, r: number): PathOf => (c) => {
  const k = Math.min(r, w / 2, h / 2)
  c.moveTo(x + k, y); c.arcTo(x + w, y, x + w, y + h, k); c.arcTo(x + w, y + h, x, y + h, k); c.arcTo(x, y + h, x, y, k); c.arcTo(x, y, x + w, y, k); c.closePath()
}
/** A closed smooth line through points. */
export const blob = (...p: number[]): PathOf => (c) => {
  const n = p.length / 2, mx = (i: number) => (p[(i % n) * 2] + p[((i + 1) % n) * 2]) / 2, my = (i: number) => (p[(i % n) * 2 + 1] + p[((i + 1) % n) * 2 + 1]) / 2
  c.moveTo(mx(n - 1), my(n - 1))
  for (let i = 0; i < n; i++) c.quadraticCurveTo(p[i * 2], p[i * 2 + 1], mx(i), my(i))
  c.closePath()
}
export const poly = (...p: number[]): PathOf => (c) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath() }
/** A ball of fur: a circle whose edge is in tufts. */
export const furry = (x: number, y: number, rx: number, ry: number, tufts: number, deep: number): PathOf => (c) => {
  for (let i = 0; i <= tufts; i++) {
    const a = (i / tufts) * Math.PI * 2, b = ((i - 0.5) / tufts) * Math.PI * 2, k = 1 + (deep / rx) * (i % 2 ? 1 : 0.6)
    if (i === 0) c.moveTo(x + rx, y)
    else c.quadraticCurveTo(x + Math.cos(b) * rx * k, y + Math.sin(b) * ry * k, x + Math.cos(a) * rx, y + Math.sin(a) * ry)
  }
  c.closePath()
}

export function mix(a: string, b: string, t: number): string {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16)
  const h = (i: number) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')
  return `#${h(0)}${h(1)}${h(2)}`
}
export const alpha = (color: string, a: number): string => `${color}${Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0')}`
export const NIGHT = '#24124a'
export const deep = (c: string, t = 0.45) => mix(c, NIGHT, t)
export const pale = (c: string, t = 0.5) => mix(c, '#fffbe8', t)

let speck: HTMLCanvasElement | null = null
/** The fine overspray, laid over whatever is clipped. Its tile is made the first time it is needed. */
export function speckle(c: Ctx, [x, y, w, h]: Box, strength = 0.5): void {
  if (!speck) {
    const { canvas, ctx } = surface.make(160, 160), rng = makeRng(77)
    for (let i = 0; i < 1500; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#1a0c3a'; ctx.globalAlpha = 0.05 + rng.next() * 0.16; const r = 0.5 + rng.next() * 0.9; ctx.fillRect(rng.next() * 160, rng.next() * 160, r, r) }
    speck = canvas
  }
  const tile = c.createPattern(speck, 'repeat')
  if (!tile) return
  c.save(); c.globalAlpha *= strength; c.fillStyle = tile; c.fillRect(x, y, w, h); c.restore()
}

/** A soft cloud of one colour, for light, bounce and shade. Called inside a clip or on its own. */
export function mist(c: Ctx, x: number, y: number, r: number, color: string, a: number, flat = 1): void {
  c.save()
  c.translate(x, y); c.scale(1, flat)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, alpha(color, a)); g.addColorStop(0.5, alpha(color, a * 0.42)); g.addColorStop(1, alpha(color, 0))
  c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2)
  c.restore()
}

/** A solid thing in one colour, lit from the upper left. */
export function solid(c: Ctx, path: PathOf, box: Box, color: string, how: { shine?: number; shade?: number; round?: boolean } = {}): void {
  const [x, y, w, h] = box, shine = how.shine ?? 0.6, shade = how.shade ?? 0.5
  c.save()
  c.beginPath(); path(c); c.clip()
  let g: CanvasGradient
  if (how.round) {
    const r = Math.max(w, h)
    g = c.createRadialGradient(x + w * 0.34, y + h * 0.26, r * 0.04, x + w * 0.46, y + h * 0.44, r * 0.72)
    g.addColorStop(0, pale(color, 0.45)); g.addColorStop(0.35, color); g.addColorStop(1, deep(color, shade))
  } else {
    g = c.createLinearGradient(x, y, x + w * 0.35, y + h)
    g.addColorStop(0, pale(color, 0.28)); g.addColorStop(0.4, color); g.addColorStop(1, deep(color, shade * 0.8))
  }
  c.fillStyle = g; c.fillRect(x - 2, y - 2, w + 4, h + 4)
  if (how.round) {
    mist(c, x + w * 0.3, y + h * 0.2, Math.min(w, h) * 0.34, '#ffffff', shine)
    mist(c, x + w * 0.72, y + h * 0.95, Math.min(w, h) * 0.45, pale(color, 0.45), 0.5)
  }
  speckle(c, [x - 2, y - 2, w + 4, h + 4])
  c.restore()
}

/** Chrome that mirrors a horizon: sky, a dark line, ground. */
export function chrome(c: Ctx, path: PathOf, [x, y, , h]: Box, gold = false): void {
  const g = c.createLinearGradient(x, y, x, y + h)
  const s = gold ? ['#fff7cf', '#ffd35a', '#a8620d', '#ffcf66', '#fff3c4'] : ['#ffffff', '#8fc6f2', '#2c2f68', '#d9a978', '#fff0d8']
  g.addColorStop(0, s[0]); g.addColorStop(0.44, s[1]); g.addColorStop(0.52, s[2]); g.addColorStop(0.62, s[3]); g.addColorStop(1, s[4])
  c.fillStyle = g; c.beginPath(); path(c); c.fill()
}

/** A soft bent limb: three strokes, dark, main and lit. Drawn live, since it bends every frame. */
export function limb(c: Ctx, points: readonly number[], width: number, color: string): void {
  c.lineCap = 'round'; c.lineJoin = 'round'
  const stroke = (w: number, s: string, up: number) => {
    c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(points[0], points[1] - up)
    if (points.length === 6) c.quadraticCurveTo(points[2], points[3] - up, points[4], points[5] - up)
    else c.bezierCurveTo(points[2], points[3] - up, points[4], points[5] - up, points[6], points[7] - up)
    c.stroke()
  }
  stroke(width, deep(color, 0.4), 0); stroke(width * 0.68, color, width * 0.08); stroke(width * 0.24, pale(color, 0.45), width * 0.2)
}

/** Sprites by name, each painted once for a size, and the count of what a frame stamps. */
export class Stamps {
  stamped = 0
  painted = 0
  /** Pixels to a stage unit. */
  scale = 1
  private readonly made = new Map<string, { canvas: HTMLCanvasElement; box: Box }>()

  clear(scale: number): void { this.scale = scale; this.made.clear() }
  has(name: string): boolean { return this.made.has(name) }
  /** Drops what no longer stands in the room, so that a long visit keeps to what it shows. */
  drop(prefix: string): void { for (const name of [...this.made.keys()]) if (name.startsWith(prefix)) this.made.delete(name) }

  /** Paints a sprite if it is not there yet. `size` is how large it will be stamped, so that it is painted sharp. */
  make(name: string, box: Box, size: number, paint: (c: Ctx) => void): void {
    if (this.made.has(name)) return
    const k = this.scale * size, { canvas, ctx } = surface.make(Math.max(1, Math.ceil(box[2] * k)), Math.max(1, Math.ceil(box[3] * k)))
    ctx.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k)
    paint(ctx)
    this.made.set(name, { canvas, box })
    this.painted++
  }
  /** Stamps a sprite with its own origin at the pen's. */
  put(c: Ctx, name: string): void {
    const s = this.made.get(name)
    if (!s) return
    this.stamped++
    c.drawImage(s.canvas, s.box[0], s.box[1], s.box[2], s.box[3])
  }
}
