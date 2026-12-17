// What is round in a game is abgeeckt in this app, like the frame round the
// screen: a circle has eight sides, an arch three, and a rounded corner is one
// cut. The games draw with the browser's own pen and know nothing of it, so the
// jam's copy of them stays as it was. A line drawn by hand, a curve that is no
// part of a circle, and what is small (a pupil, a button) keep their shape.

type Pen = Pick<CanvasRenderingContext2D, 'moveTo' | 'lineTo' | 'closePath' | 'arc' | 'ellipse' | 'arcTo' | 'roundRect'> & { getTransform?: () => DOMMatrix }
type Point = readonly [number, number]

const FULL = Math.PI * 2, NEAR = 0.02
/** A radius of this many points on the screen, or fewer, stays round. */
const SMALL = 11

/** A circle of radius 1, cut as the home control is: no two of its cuts alike. Clockwise, as a circle is drawn. */
const CIRCLE: readonly Point[] = [[1, -0.44], [1, 0.44], [0.4, 1], [-0.48, 1], [-1, 0.4], [-1, -0.48], [-0.4, -1], [0.48, -1]]
/** The same area as the circle, and not the square round it. */
const SIZE = 0.97
/** Half of it, from its start to its end: the top of a door. */
const ARCH: readonly Point[] = [[1, 0], [1, 0.42], [0.46, 1], [-0.42, 1], [-1, 0.46], [-1, 0]]
/** How far along each side the two ends of a corner's cut lie, by the corner's radius, from the top left round. */
const CORNERS: readonly Point[] = [[0.85, 1.1], [0.9, 1.15], [0.95, 1.2], [0.9, 1.1]]

/** The points an arc goes through instead, or null where it stays an arc. */
export function cutArc(from: number, to: number, back: boolean): readonly Point[] | null {
  if (Math.abs(to - from) >= FULL - NEAR) return (back ? [...CIRCLE].reverse() : CIRCLE).map(([x, y]) => [x * SIZE, y * SIZE])
  const sweep = ((((back ? from - to : to - from) % FULL) + FULL) % FULL), way = back ? -1 : 1, c = Math.cos(from), s = Math.sin(from)
  // Only a half and a quarter are parts of a shape that was built round. Any other arc is a smile, a shine or a stroke.
  const points = Math.abs(sweep - FULL / 2) < NEAR ? ARCH : Math.abs(sweep - FULL / 4) < NEAR ? [[1, 0], [0, 1]] as const : null
  return points && points.map(([x, y]) => [x * c - y * way * s, x * s + y * way * c])
}

/** The eight points of a rectangle with its corners cut, clockwise from the top left. `radii` are in that order too. */
export function cutRect(x: number, y: number, w: number, h: number, radii: readonly number[]): readonly Point[] {
  const most = Math.min(Math.abs(w), Math.abs(h)) / 2, [a, b, c, d] = radii.map((r, n) => CORNERS[n].map((k) => Math.min(most, r * k)))
  return [[x + a[1], y], [x + w - b[0], y], [x + w, y + b[1]], [x + w, y + h - c[0]], [x + w - c[1], y + h], [x + d[0], y + h], [x, y + h - d[1]], [x, y + a[0]]]
}

function four(radii: number | DOMPointInit | Iterable<number | DOMPointInit> | undefined): number[] {
  const all = (typeof radii === 'object' && Symbol.iterator in radii ? [...radii] : [radii ?? 0]).map((r) => (typeof r === 'number' ? r : r.x ?? 0))
  const [a = 0, b = a, c = a, d = b] = all
  return [a, b, c, d]
}

/** Changes how a kind of pen draws what is round. For the browser's two: the canvas's context, and a kept path. */
export function cutTheCorners(pen: Pen): void {
  const { moveTo, lineTo, closePath, arc, ellipse } = pen
  // Where the pen is, which a canvas does not tell and a rounded corner starts from.
  let atX = 0, atY = 0
  pen.moveTo = function (x, y) { atX = x; atY = y; moveTo.call(this, x, y) }
  pen.lineTo = function (x, y) { atX = x; atY = y; lineTo.call(this, x, y) }

  const through = (to: Pen, points: readonly Point[], whole: boolean) => {
    points.forEach(([x, y], n) => (whole && n === 0 ? pen.moveTo : pen.lineTo).call(to, x, y))
    if (whole) closePath.call(to)
  }
  const small = (one: Pen, r: number): boolean => {
    // A kept path does not know yet how large it will be drawn. One of radius 1 is there to be scaled up.
    if (!one.getTransform) return r > 2 && r <= SMALL
    const m = one.getTransform()
    return r * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) <= SMALL * (window.devicePixelRatio || 1)
  }

  pen.ellipse = function (x, y, rx, ry, turn, from, to, back = false) {
    const points = cutArc(from, to, back)
    if (!points || small(this, Math.max(rx, ry))) return ellipse.call(this, x, y, rx, ry, turn, from, to, back)
    const c = Math.cos(turn), s = Math.sin(turn)
    through(this, points.map(([u, v]) => [x + u * rx * c - v * ry * s, y + u * rx * s + v * ry * c]), points.length === CIRCLE.length)
  }
  pen.arc = function (x, y, r, from, to, back = false) {
    const points = cutArc(from, to, back)
    if (!points || small(this, r)) return arc.call(this, x, y, r, from, to, back)
    through(this, points.map(([u, v]) => [x + u * r, y + v * r]), points.length === CIRCLE.length)
  }
  pen.arcTo = function (x1, y1, x2, y2, r) {
    const ax = atX - x1, ay = atY - y1, bx = x2 - x1, by = y2 - y1, a = Math.hypot(ax, ay), b = Math.hypot(bx, by)
    const cos = (ax * bx + ay * by) / (a * b)
    // No corner there: the two sides are one line, or one of them has no length.
    if (!(Math.abs(cos) < 0.999)) return pen.lineTo.call(this, x1, y1)
    const reach = r / Math.tan(Math.acos(cos) / 2)
    through(this, [[x1 + (ax / a) * reach, y1 + (ay / a) * reach], [x1 + (bx / b) * reach, y1 + (by / b) * reach]], false)
  }
  pen.roundRect = function (x, y, w, h, radii) { through(this, cutRect(x, y, w, h, four(radii)), true) }
}
