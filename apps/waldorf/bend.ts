// A game's picture goes round the screen's cut corners instead of being sliced
// by them. Near a corner it is bent as cloth would be: a frame or a garland
// along the top runs on down the cut as wide as it was, what stood in the
// corner moves in beside it, and further in the pull dies away. The game draws
// its whole rectangle and knows nothing of it, so the bent piece is a copy of
// its own canvas laid over each corner, and a finger that lands on the copy is
// told to the game where the game drew what is under it.

export type Point = readonly [number, number]
/** What a canvas calls a transform: x' = a x + c y + e, y' = b x + d y + f. */
type Turn = readonly [a: number, b: number, c: number, d: number, e: number, f: number]

// The net the picture is bent on. Everything is counted in the cut's own two
// sides, so a net fits a corner whatever its angle. Its threads start on the
// picture's edge, from one side round the corner to the other.
const THREADS: readonly Point[] = [[1.8, 0], [1, 0], [0.5, 0], [0, 0], [0, 0.5], [0, 1], [0, 1.8]]
/** How far in each knot lies, how close the threads have come, and how far each thread is pulled: 1 is from the corner to the middle of the cut. */
const KNOTS: readonly { deep: number; close: number; pull: readonly number[] }[] = [
  { deep: 0, close: 1, pull: [0, 0, 0.5, 1, 0.5, 0, 0] },
  { deep: 0.3, close: 0.95, pull: [0, 0.02, 0.28, 0.76, 0.28, 0.02, 0] },
  { deep: 1.1, close: 0.8, pull: [0, 0.08, 0.2, 0.3, 0.2, 0.08, 0] },
  { deep: 2.3, close: 0.6, pull: [0, 0, 0, 0, 0, 0, 0] },
]

/** A three-cornered piece of the picture: where it is seen, how it gets there, and the way back. */
interface Piece {
  to: readonly [Point, Point, Point]
  bend: Turn
  back: Turn
}

export interface Corner {
  pieces: readonly Piece[]
  /** The two ends of the cut. */
  cut: readonly [Point, Point]
  at: Point
  /** The box round all that moves. */
  box: readonly [x: number, y: number, w: number, h: number]
}

const over = ([a, b, c, d, e, f]: Turn, [x, y]: Point): Point => [a * x + c * y + e, b * x + d * y + f]
/** Which side of the line from a to b a point is on, as twice the area between them. */
const side = (a: Point, b: Point, p: Point) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

/** The one transform that takes three points to three others. */
function turn(from: readonly Point[], to: readonly Point[]): Turn {
  const [[x0, y0], [x1, y1], [x2, y2]] = from, ux = x1 - x0, uy = y1 - y0, vx = x2 - x0, vy = y2 - y0, size = ux * vy - vx * uy
  const along = (n: 0 | 1): readonly [number, number, number] => {
    const p = to[1][n] - to[0][n], q = to[2][n] - to[0][n], x = (p * vy - q * uy) / size, y = (q * ux - p * vx) / size
    return [x, y, to[0][n] - x * x0 - y * y0]
  }
  const [a, c, e] = along(0), [b, d, f] = along(1)
  return [a, b, c, d, e, f]
}

/** How the picture bends at one corner. `at` is the picture's corner, `along` and `down` how far from it the cut meets its two sides. */
export function corner(at: Point, along: number, down: number): Corner {
  const place = (x: number, y: number): Point => [at[0] + x * along, at[1] + y * down]
  const net = KNOTS.map(({ deep, close, pull }) => THREADS.map(([x, y], n) => {
    const u = deep + x * close, v = deep + y * close
    return { from: place(u, v), to: place(u + pull[n] / 2, v + pull[n] / 2), still: pull[n] === 0 }
  }))
  const pieces = net.slice(1).flatMap((inner, k) => THREADS.slice(1).flatMap((_, n) => {
    const [a, b, c, d] = [net[k][n], net[k][n + 1], inner[n], inner[n + 1]]
    // Each mesh is halved from the outside in, away from the corner, so the two sides of it bend alike.
    const halves = n < 3 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]
    return halves.filter((three) => three.some(({ still }) => !still)).map((three): Piece => {
      const from = three.map((knot) => knot.from), to = three.map((knot) => knot.to)
      return { to: [to[0], to[1], to[2]], bend: turn(from, to), back: turn(to, from) }
    })
  }))
  const all = pieces.flatMap(({ to }) => to).concat([at]), xs = all.map(([x]) => x), ys = all.map(([, y]) => y), x = Math.min(...xs), y = Math.min(...ys)
  return { pieces, cut: [place(1, 0), place(0, 1)], at, box: [x, y, Math.max(...xs) - x, Math.max(...ys) - y] }
}

/** Where the game drew what is seen at this place, or null where nothing was moved. */
export function drawnAt(corners: readonly Corner[], p: Point): Point | null {
  for (const { pieces, cut: [a, b], at, box: [x, y, w, h] } of corners) {
    if (p[0] < x || p[1] < y || p[0] > x + w || p[1] > y + h) continue
    // On the black, the nearest place that is not: a finger that slides over the cut jumps nowhere.
    let seen = p
    if (side(a, b, p) * side(a, b, at) > 0) {
      const ux = b[0] - a[0], uy = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy)))
      seen = [a[0] + ux * t, a[1] + uy * t]
    }
    const near = 1e-6 * Math.abs(side(a, b, at))
    const piece = pieces.find(({ to: [i, j, k] }) => {
      const way = Math.sign(side(i, j, k))
      return side(i, j, seen) * way >= -near && side(j, k, seen) * way >= -near && side(k, i, seen) * way >= -near
    })
    if (piece) return over(piece.back, seen)
  }
  return null
}

/** How far each piece lies over the ones beside it, in pixels, so that no seam shows between them. */
const LAP = 0.75

/** Draws the bent piece of the picture at one corner. The pen is in the picture's own points; `scale` is its pixels to a point. */
export function drawBent(pen: CanvasRenderingContext2D, picture: HTMLCanvasElement, scale: number, { pieces, box: [x, y, w, h] }: Corner): void {
  const lap = LAP / scale
  // Between two pieces a hair of what is under them shows. That is the game as it is now, and not the last picture of it.
  pen.clearRect(x, y, w + 1, h + 1)
  for (const { to, bend } of pieces) {
    const mx = (to[0][0] + to[1][0] + to[2][0]) / 3, my = (to[0][1] + to[1][1] + to[2][1]) / 3
    pen.save()
    pen.beginPath()
    to.forEach(([px, py], n) => {
      const far = Math.hypot(px - mx, py - my), out = 1 + (2 * lap) / far
      pen[n === 0 ? 'moveTo' : 'lineTo'](mx + (px - mx) * out, my + (py - my) * out)
    })
    pen.closePath()
    pen.clip()
    pen.transform(...bend)
    // A little more than the box: what is bent reaches back to the picture's edge.
    pen.drawImage(picture, x * scale, y * scale, w * scale, h * scale, x, y, w, h)
    pen.restore()
  }
}
