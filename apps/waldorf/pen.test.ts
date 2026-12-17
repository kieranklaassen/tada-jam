import { describe, expect, it, vi } from 'vitest'
import { cutArc, cutRect, cutTheCorners } from './pen'

/** A pen that writes down what it was told, with the browser's own names. `scale` is how much larger it draws than it is asked. */
function recorder(scale?: number) {
  const told: (string | number)[][] = []
  const note = (name: string) => (...args: unknown[]) => void told.push([name, ...args.filter((arg) => typeof arg === 'number').map((n) => Math.round(n * 100) / 100)])
  const names = ['moveTo', 'lineTo', 'closePath', 'arc', 'ellipse', 'arcTo', 'roundRect'] as const
  const pen = Object.fromEntries(names.map((name) => [name, note(name)])) as unknown as CanvasRenderingContext2D
  if (scale) pen.getTransform = () => ({ a: scale, b: 0, c: 0, d: scale }) as DOMMatrix
  cutTheCorners(pen)
  return { pen, told, names: () => told.map(([name]) => name) }
}
const area = (points: readonly (readonly [number, number])[]) => Math.abs(points.reduce((sum, [x, y], n) => { const [u, v] = points[(n + 1) % points.length]; return sum + x * v - u * y }, 0)) / 2
const EIGHT = ['moveTo', ...Array(7).fill('lineTo'), 'closePath']

describe('what is round', () => {
  it('a circle has eight sides, about as large as it was, and no two cuts alike', () => {
    const points = cutArc(0, Math.PI * 2, false)!
    expect(points).toHaveLength(8)
    expect(area(points) / Math.PI).toBeGreaterThan(0.95)
    expect(area(points) / Math.PI).toBeLessThan(1.08)
    const cuts = [1, 3, 5, 7].map((n) => { const [a, b] = [points[n], points[(n + 1) % 8]]; return (Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) * 180) / Math.PI })
    expect(cuts.every((angle) => Math.abs(angle - 45) > 0.5)).toBe(true)
    expect(new Set(cuts.map((angle) => angle.toFixed(1))).size).toBe(4)
  })

  it('a circle drawn backwards goes backwards, so a hole stays a hole', () => {
    expect(cutArc(0, -Math.PI * 2, true)).toEqual([...cutArc(0, Math.PI * 2, false)!].reverse())
  })

  it('half a circle and a quarter begin and end where the arc did', () => {
    for (const [from, to, back] of [[Math.PI, 0, false], [0, Math.PI, true], [Math.PI, Math.PI * 1.5, false], [0.3, 0.3 - Math.PI / 2, true]] as const) {
      const points = cutArc(from, to, back)!
      const [first, last] = [points[0], points.at(-1)!]
      expect(first[0]).toBeCloseTo(Math.cos(from))
      expect(first[1]).toBeCloseTo(Math.sin(from))
      expect(last[0]).toBeCloseTo(Math.cos(to))
      expect(last[1]).toBeCloseTo(Math.sin(to))
    }
    // Over the top, which is up on a canvas, and not under.
    expect(Math.min(...cutArc(Math.PI, 0, false)!.map(([, y]) => y))).toBe(-1)
  })

  it('a smile or a shine stays the arc it is', () => {
    expect(cutArc(0.2, 1.1, false)).toBeNull()
    expect(cutArc(0.4, Math.PI - 0.4, false)).toBeNull()
  })

  it('a rectangle keeps its sides where they were, also with corners too large for it', () => {
    for (const radii of [[8, 8, 8, 8], [90, 90, 90, 90], [0, 0, 0, 0]]) {
      const points = cutRect(10, 20, 60, 40, radii)
      expect([Math.min(...points.map(([x]) => x)), Math.max(...points.map(([x]) => x)), Math.min(...points.map(([, y]) => y)), Math.max(...points.map(([, y]) => y))]).toEqual([10, 70, 20, 60])
    }
  })
})

describe('the pen', () => {
  it('cuts a circle, and leaves a small one round, by its size on the screen', () => {
    vi.stubGlobal('window', { devicePixelRatio: 2 })
    const [large, small, near] = [recorder(2), recorder(2), recorder(6)]
    large.pen.arc(0, 0, 40, 0, Math.PI * 2)
    small.pen.arc(0, 0, 6, 0, Math.PI * 2)
    near.pen.arc(0, 0, 6, 0, Math.PI * 2)
    expect(large.names()).toEqual(EIGHT)
    expect(small.names()).toEqual(['arc'])
    expect(near.names()).toEqual(EIGHT)
    vi.unstubAllGlobals()
  })

  it('cuts a kept path by its own size, and one of radius 1, which is there to be scaled', () => {
    const [unit, small] = [recorder(), recorder()]
    unit.pen.arc(0, 0, 1, 0, Math.PI * 2)
    small.pen.ellipse(0, 0, 5, 4, 0, 0, Math.PI * 2)
    expect(unit.names()).toEqual(EIGHT)
    expect(small.names()).toEqual(['ellipse'])
  })

  it('turns an ellipse with its cuts', () => {
    const { pen, told } = recorder()
    pen.ellipse(100, 50, 40, 20, Math.PI / 2, 0, Math.PI * 2)
    const points = told.filter(([name]) => name !== 'closePath') as [string, number, number][]
    expect(Math.max(...points.map(([, x]) => x)) - 100).toBeCloseTo(20 * 0.97)
    expect(Math.max(...points.map(([, , y]) => y)) - 50).toBeCloseTo(40 * 0.97)
  })

  it('draws a corner as one cut between where the round one began and ended', () => {
    const { pen, told } = recorder()
    pen.moveTo(0, 0)
    pen.lineTo(50, 0)
    pen.arcTo(100, 0, 100, 80, 10)
    pen.arcTo(100, 80, 0, 80, 20)
    expect(told.slice(2)).toEqual([['lineTo', 90, 0], ['lineTo', 100, 10], ['lineTo', 100, 60], ['lineTo', 80, 80]])
  })

  it('goes to the corner where there is nothing to round', () => {
    const { pen, told } = recorder()
    pen.moveTo(0, 0)
    pen.arcTo(50, 0, 100, 0, 10)
    pen.arcTo(50, 0, 50, 0, 10)
    expect(told.slice(1)).toEqual([['lineTo', 50, 0], ['lineTo', 50, 0]])
  })

  it('cuts a rounded rectangle, whichever way its corners are given', () => {
    for (const radii of [12, [12], [12, 12], { x: 12, y: 12 }]) {
      const { pen, names, told } = recorder()
      pen.roundRect(0, 0, 100, 60, radii)
      expect(names()).toEqual(EIGHT)
      expect(told).not.toContainEqual(['lineTo', 0, 0])
    }
    const { pen, told } = recorder()
    pen.roundRect(0, 0, 100, 60, [0, 0, 12, 12])
    expect(told[0]).toEqual(['moveTo', 0, 0])
  })
})
