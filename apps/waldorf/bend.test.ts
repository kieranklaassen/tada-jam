import { describe, expect, it } from 'vitest'
import { corner, drawnAt, type Point } from './bend'

/** The top left and the bottom right corner of a picture of 1000 by 700, with cuts that are not 45 degrees. */
const TOP = corner([0, 0], 90, 60), LOW = corner([1000, 700], -100, -70)
const at = (...p: Point) => drawnAt([TOP, LOW], p)
const between = ([a, b]: readonly [Point, Point], t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

describe('a bent corner', () => {
  it('brings the picture\'s edge round to the cut: all that lay beyond it is seen along it', () => {
    for (const { cut, at: tip } of [TOP, LOW]) {
      const [half, end] = [at(...between(cut, 0.5))!, at(...between(cut, 0))!]
      expect(half[0]).toBeCloseTo(tip[0])
      expect(half[1]).toBeCloseTo(tip[1])
      expect(end[0]).toBeCloseTo(cut[0][0])
      expect(end[1]).toBeCloseTo(cut[0][1])
    }
    const quarter = at(...between(TOP.cut, 0.25))!
    expect(quarter[0]).toBeCloseTo(45)
    expect(quarter[1]).toBeCloseTo(0)
  })

  it('keeps a frame about as wide on the cut as on the sides', () => {
    const [a, b] = TOP.cut, long = Math.hypot(b[0] - a[0], b[1] - a[1]), [mx, my] = between(TOP.cut, 0.25)
    // Twelve points in from the cut, square to it, is what lies about twelve from the top.
    const inner = at(mx + ((b[1] - a[1]) / long) * 12, my + ((a[0] - b[0]) / long) * 12)!
    expect(inner[1]).toBeGreaterThan(8)
    expect(inner[1]).toBeLessThan(14)
  })

  it('leaves the rest of the picture where it was, and has no tear at its border', () => {
    expect(at(500, 350)).toBeNull()
    expect(at(900, 40)).toBeNull()
    for (const { box: [x, y, w, h] } of [TOP, LOW]) {
      let moved = 0
      for (let u = x + 0.5; u < x + w - 1; u += 1) for (let v = y + 0.5; v < y + h; v += 1) {
        const here = at(u, v), next = at(u + 1, v)
        if (here) moved += 1
        if (!here !== !next) expect(Math.hypot(...((here ?? next)!.map((n, i) => n - (here ? [u, v] : [u + 1, v])[i]) as [number, number]))).toBeLessThan(2)
      }
      expect(moved).toBeGreaterThan(5000)
    }
  })

  it('never folds: every piece is turned the way it was', () => {
    for (const { pieces } of [TOP, LOW]) for (const { bend: [a, b, c, d] } of pieces) expect(a * d - b * c).toBeGreaterThan(0.3)
  })

  it('takes a finger on the black for the nearest place that is not, so one that slides over the cut does not jump', () => {
    const [x, y] = between(TOP.cut, 0.4), inside = at(x + 0.3, y + 0.4)!, black = at(x - 0.3, y - 0.4)!
    expect(Math.hypot(black[0] - inside[0], black[1] - inside[1])).toBeLessThan(2)
    expect(at(0, 0)!.every((n) => n >= 0)).toBe(true)
  })
})
