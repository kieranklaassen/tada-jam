// The brush: glossy gummed paper on black. A shape is a flat fill with a thin
// lighter edge, laid down a little crooked. Only circles, half circles,
// squares, triangles and strips are cut.

export type Pen = CanvasRenderingContext2D

export const RED = '#e8412f', ORANGE = '#f7921e', YELLOW = '#ffd21f', GREEN = '#1fa85c', BLUE = '#2b6fdf', PINK = '#f0609e', PURPLE = '#8b4fd0'
export const CREAM = '#fff6e2', INK = '#17161d', NIGHT = '#24349c'

/** Each paper's own lighter edge. */
const EDGES: Record<string, string> = {
  [RED]: '#ff8a78', [ORANGE]: '#ffc27a', [YELLOW]: '#fff0a0', [GREEN]: '#6fd89c', [BLUE]: '#86b2ff', [PINK]: '#ffa9cd', [PURPLE]: '#c39cf5', [CREAM]: '#ffffff', [INK]: '#5a5768', [NIGHT]: '#5468d8',
}

/** A colour for each white key, and its neighbour's for a black one: the same papers show the song in the row. */
const OF_KEY = [RED, RED, ORANGE, ORANGE, YELLOW, GREEN, GREEN, BLUE, BLUE, PURPLE, PURPLE, PINK]
export const colorOf = (key: number): string => OF_KEY[((key % 12) + 12) % 12]

function lay(pen: Pen, color: string, edge: number): void {
  pen.fillStyle = color
  pen.fill()
  if (edge <= 0) return
  pen.strokeStyle = EDGES[color]
  pen.lineWidth = edge
  pen.stroke()
}

export function disc(pen: Pen, x: number, y: number, r: number, color: string, edge = 2): void {
  if (r <= 0) return
  pen.beginPath()
  pen.arc(x, y, r, 0, Math.PI * 2)
  lay(pen, color, edge)
}

/** Half a circle. `turn` is where its round side points, in radians: 0 is to the right. */
export function half(pen: Pen, x: number, y: number, r: number, turn: number, color: string, edge = 2): void {
  if (r <= 0) return
  pen.beginPath()
  pen.arc(x, y, r, turn - Math.PI / 2, turn + Math.PI / 2)
  pen.closePath()
  lay(pen, color, edge)
}

export function sheet(pen: Pen, x: number, y: number, w: number, h: number, r: number, color: string, edge = 2): void {
  pen.beginPath()
  pen.roundRect(x, y, Math.max(0, w), Math.max(0, h), r)
  lay(pen, color, edge)
}

export function shape(pen: Pen, points: readonly number[], color: string, edge = 2): void {
  pen.beginPath()
  pen.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) pen.lineTo(points[i], points[i + 1])
  pen.closePath()
  lay(pen, color, edge)
}

/** A strip of paper from one point to another. */
export function strip(pen: Pen, x1: number, y1: number, x2: number, y2: number, w: number, color: string, edge = 2): void {
  const long = Math.hypot(x2 - x1, y2 - y1)
  if (long === 0) return
  const nx = (-(y2 - y1) / long) * (w / 2), ny = ((x2 - x1) / long) * (w / 2)
  shape(pen, [x1 + nx, y1 + ny, x2 + nx, y2 + ny, x2 - nx, y2 - ny, x1 - nx, y1 - ny], color, edge)
}

export function ring(pen: Pen, x: number, y: number, r: number, w: number, color: string): void {
  if (r <= 0) return
  pen.beginPath()
  pen.arc(x, y, r, 0, Math.PI * 2)
  pen.strokeStyle = color
  pen.lineWidth = w
  pen.stroke()
}

/** One of the small cut shapes, by number: a circle, a square, a triangle or half a circle. */
export function scrap(pen: Pen, kind: number, x: number, y: number, r: number, turn: number, color: string): void {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  if (kind === 0) disc(pen, 0, 0, r, color, 1.5)
  else if (kind === 1) sheet(pen, -r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 1, color, 1.5)
  else if (kind === 2) shape(pen, [0, -r * 1.1, r, r * 0.8, -r, r * 0.8], color, 1.5)
  else half(pen, 0, r * 0.4, r, -Math.PI / 2, color, 1.5)
  pen.restore()
}

/** Where canvases to paint on ahead come from; a test gives its own. */
export const surface = {
  make(width: number, height: number): { canvas: HTMLCanvasElement; pen: Pen } {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width))
    canvas.height = Math.max(1, Math.round(height))
    return { canvas, pen: canvas.getContext('2d')! }
  },
}
