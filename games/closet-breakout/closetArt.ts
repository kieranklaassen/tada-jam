import { chrome, deep, mist, mix, oval, pale, poly, slab, solid, speckle, type Box, type Ctx, type PathOf } from './airbrush'
import type { Look } from './closets'

// A closet, 200 wide and 262 high, standing on its origin. Every feature of
// closets.ts is drawn here and nowhere else.

export const CLOSET_BOX: Box = [-128, -276, 256, 282]
/** The door's colours, apart in lightness as well as in hue. */
export const DOORS = ['#d92b3f', '#ffd23c', '#58bdf5', '#5a2fb4', '#b7f2d4', '#f5791f'] as const
const WOOD = '#b5652c'
const DARK = '#1c0d38'

const DOOR: Box = [-74, -216, 148, 156]

const CROWNS: readonly PathOf[] = [
  slab(-104, -246, 208, 28, 8),
  (c) => { c.moveTo(-104, -218); c.lineTo(-104, -230); c.bezierCurveTo(-60, -286, 60, -286, 104, -230); c.lineTo(104, -218); c.closePath() },
  (c) => { c.moveTo(-104, -218); c.lineTo(-104, -240); for (let i = 0; i < 3; i++) c.arc(-69 + i * 69, -240, 34.5, Math.PI, 0); c.lineTo(104, -218); c.closePath() },
  poly(-108, -218, -108, -230, 0, -274, 108, -230, 108, -218),
]

const HOLES: readonly (PathOf | null)[] = [
  null,
  oval(0, 0, 19),
  (c) => { c.moveTo(8, -21); c.bezierCurveTo(-30, -20, -30, 20, 8, 21); c.bezierCurveTo(-10, 10, -10, -10, 8, -21); c.closePath() },
  (c) => { c.moveTo(-27, 0); c.bezierCurveTo(-14, -20, 8, -18, 14, -3); c.lineTo(28, -15); c.lineTo(28, 15); c.lineTo(14, 3); c.bezierCurveTo(8, 18, -14, 20, -27, 0); c.closePath() },
  (c) => { c.moveTo(-20, 20); c.bezierCurveTo(-24, -12, 0, -24, 24, -20); c.bezierCurveTo(24, 6, 6, 24, -14, 18); c.lineTo(-24, 28); c.lineTo(-28, 25); c.closePath() },
]

function feet(c: Ctx, kind: number): void {
  for (const x of [-80, 80]) {
    if (kind === 0) solid(c, oval(x, -10, 13, 11), [x - 13, -21, 26, 22], deep(WOOD, 0.15), { round: true })
    else if (kind === 1) solid(c, slab(x - 14, -18, 28, 18, 2), [x - 14, -18, 28, 18], deep(WOOD, 0.2))
    else solid(c, poly(x - 17, -18, x + 17, -18, x + 5, 0, x - 5, 0), [x - 17, -18, 34, 18], deep(WOOD, 0.2))
  }
}

function frame(c: Ctx, look: Look): void {
  feet(c, look.feet)
  solid(c, slab(-96, -230, 192, 216, 10), [-96, -230, 192, 216], WOOD, { shade: 0.55 })
  // The drawer.
  solid(c, slab(-80, -54, 160, 34, 6), [-80, -54, 160, 34], mix(WOOD, '#ffb35c', 0.45), { shade: 0.35 })
  for (const x of look.drawer === 0 ? [0] : [-40, 40]) chrome(c, oval(x, -37, 11, 10), [x - 11, -47, 22, 20])
  solid(c, CROWNS[look.crown], [-108, -274, 216, 56], mix(WOOD, '#ff9d4a', 0.35), { shine: 0.5 })
  c.save(); c.globalAlpha = 0.4; c.fillStyle = DARK; c.fillRect(-96, -219, 192, 4); c.restore()
}

/** The door alone, with everything on it, in the closet's own place. */
function door(c: Ctx, look: Look): void {
  const color = DOORS[look.door], [x, y, w, h] = DOOR
  solid(c, slab(x, y, w, h, 7), DOOR, color, { shade: 0.45 })
  c.save(); c.beginPath(); slab(x, y, w, h, 7)(c); c.clip(); mist(c, x + 34, y + 26, 90, '#ffffff', 0.42); c.restore()
  // Panels under the cut-out: one, two or three, side by side, sunk in.
  const n = look.panels + 1, room = 112, gap = 8, each = (room - gap * (n - 1)) / n
  for (let i = 0; i < n; i++) {
    const px = -room / 2 + i * (each + gap), py = -132, ph = 60
    c.fillStyle = deep(color, 0.55); c.beginPath(); slab(px, py, each, ph, 5)(c); c.fill()
    solid(c, slab(px + 3, py + 4, each - 5, ph - 6, 4), [px + 3, py + 4, each - 5, ph - 6], mix(color, deep(color), 0.22), { shade: 0.3 })
  }
  const hole = HOLES[look.hole]
  if (hole) {
    c.save(); c.translate(0, -173); if (look.turn) c.scale(-1, 1)
    c.save(); c.translate(0, 2.5); c.fillStyle = pale(color, 0.6); c.beginPath(); hole(c); c.fill(); c.restore()
    c.fillStyle = DARK; c.beginPath(); hole(c); c.fill()
    c.restore()
  }
  const side = look.side === 0 ? 1 : -1, kx = side * 64
  // Each on its own dark plate, so that it can be told from the others on any colour and at any size.
  c.fillStyle = deep(color, 0.75); c.beginPath()
  if (look.knob === 0) { oval(kx, -142, 16)(c); c.fill(); chrome(c, oval(kx, -142, 12), [kx - 12, -154, 24, 24], true) }
  else if (look.knob === 1) { oval(kx, -136, 15, 21)(c); oval(kx, -136, 5, 10)(c); c.fill('evenodd'); c.lineWidth = 5; c.strokeStyle = '#ffd96a'; c.beginPath(); oval(kx, -136, 9.5, 15)(c); c.stroke() }
  else { slab(kx - 10, -174, 20, 66, 9)(c); c.fill(); chrome(c, slab(kx - 6, -169, 12, 56, 6), [kx - 6, -169, 12, 56], true) }
  // Hinges on the other side: two or three.
  const hx = -side * 74
  for (const hy of look.hinges === 0 ? [-198, -80] : [-198, -139, -80]) chrome(c, slab(hx - 7, hy - 11, 14, 22, 4), [hx - 7, hy - 11, 14, 22])
}

export function paintShut(c: Ctx, look: Look): void { frame(c, look); door(c, look) }

function inside(c: Ctx, light: boolean): void {
  const [x, y, w, h] = DOOR
  c.save(); c.beginPath(); slab(x, y, w, h, 7)(c); c.clip()
  if (light) {
    const g = c.createRadialGradient(0, -120, 4, 0, -120, 120)
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#fff6b0'); g.addColorStop(0.8, '#ffb84a'); g.addColorStop(1, '#f07f3c')
    c.fillStyle = g; c.fillRect(x, y, w, h)
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.35
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(0, -120); c.lineTo(Math.cos(a) * 150, -120 + Math.sin(a) * 150); c.lineTo(Math.cos(a + 0.2) * 150, -120 + Math.sin(a + 0.2) * 150); c.fill() }
  } else {
    const g = c.createLinearGradient(0, y, 0, y + h)
    g.addColorStop(0, '#120726'); g.addColorStop(1, '#3a2068')
    c.fillStyle = g; c.fillRect(x, y, w, h)
    chrome(c, slab(-74, -203, 148, 6, 3), [-74, -203, 148, 6])
  }
  speckle(c, DOOR)
  c.restore()
}
/** Broken open: a few splinters at the hinges, and the door itself leaning at the side, so that what it looked like can still be compared. */
export function paintOpen(c: Ctx, look: Look, light: boolean): void {
  frame(c, look)
  inside(c, light)
  const side = look.side === 0 ? -1 : 1, color = DOORS[look.door]
  c.save(); c.scale(side, 1)
  solid(c, poly(76, -214, 48, -210, 58, -190, 44, -176, 62, -162, 76, -166), [44, -214, 32, 52], color)
  solid(c, poly(76, -112, 60, -104, 66, -92, 50, -80, 60, -62, 76, -62), [50, -112, 26, 50], color)
  c.restore()
  c.save(); c.translate(side * 96, 214); c.rotate(side * 0.05); c.scale(0.3, 1); c.translate(0, -214 + 58)
  door(c, look)
  c.restore()
}
/** Open a crack, on the side of the knob. */
export function paintAjar(c: Ctx, look: Look): void {
  frame(c, look)
  inside(c, false)
  const side = look.side === 0 ? -1 : 1
  c.save()
  c.translate(side * 74, 0); c.transform(0.7, side * -0.035, 0, 1, 0, 0); c.translate(-side * 74, 0)
  door(c, look)
  c.restore()
}
/** Where the crack is, for the eye that looks out of it. */
export const crackAt = (look: Look): number => (look.side === 0 ? 52 : -52)

/** One broken plank. */
export const PLANK_BOX: Box = [-34, -9, 68, 18]
export function paintPlank(c: Ctx, color: string): void {
  solid(c, poly(-33, -6, -20, -8, 26, -7, 33, -2, 24, 2, 32, 7, -14, 8, -24, 3, -33, 5), PLANK_BOX, color)
}
/** A soft shadow under whatever stands. */
export const SHADE_BOX: Box = [-60, -14, 120, 28]
export const paintShade = (c: Ctx): void => mist(c, 0, 0, 58, '#1a0838', 0.62, 0.22)
