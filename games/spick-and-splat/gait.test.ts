import { describe, expect, it } from 'vitest'
import { BAR } from './course'
import { gait, still, stepAt, type Pose } from './gait'
import type { Who } from './looks'
import { SHIN, THIGH } from './view/parts'
import { legTo } from './view/runner3d'

const ALL: Who[] = ['child', 'pig', 'parrot', 'cat']
const cycle = (who: Who): Pose[] => Array.from({ length: 40 }, (_, i) => structuredClone(gait(who, i / 20, 1, still())))

describe('the way each one runs', () => {
  it('is its own: no two share a motion', () => {
    const range = (who: Who, of: (p: Pose) => number): number => { const all = cycle(who).map(of); return Math.max(...all) - Math.min(...all) }
    for (const a of ALL) for (const b of ALL) if (a < b) {
      const apart = ([(p) => p.up, (p) => p.roll, (p) => p.yaw, (p) => p.left.z, (p) => p.out] as ((p: Pose) => number)[]).filter((of) => Math.abs(range(a, of) - range(b, of)) > 0.05)
      expect(apart.length, `${a} ${b}`).toBeGreaterThanOrEqual(2)
    }
  })
  it('puts a foot down on each bar as it rings', () => {
    for (const who of ALL) for (let bar = 0; bar < 6; bar++) {
      const pose = gait(who, stepAt(bar * BAR + 1e-6), 1, still())
      expect(Math.min(pose.left.y, pose.right.y)).toBeCloseTo(0, 3)
      const between = gait(who, stepAt((bar + 0.5) * BAR), 1, still())
      expect(Math.max(between.left.y, between.right.y), who).toBeGreaterThan(0.05)
    }
  })
  it('never jumps between one frame and the next', () => {
    for (const who of ALL) {
      let last = structuredClone(gait(who, 0, 1, still()))
      for (let i = 1; i < 400; i++) {
        const now = gait(who, i / 100, 1, still())
        for (const k of ['up', 'roll', 'yaw', 'pitch', 'tall'] as const) expect(Math.abs(now[k] - last[k])).toBeLessThan(0.06)
        for (const f of ['left', 'right'] as const) expect(Math.abs(now[f].z - last[f].z)).toBeLessThan(0.06)
        last = structuredClone(now)
      }
    }
  })
})

describe('a leg', () => {
  it('reaches its foot with the knee to the front, and never stretches', () => {
    for (let down = 0.3; down < 1.1; down += 0.05) for (let ahead = -0.4; ahead <= 0.4; ahead += 0.1) {
      const leg = legTo(down, ahead), z = -Math.sin(leg.thigh) * THIGH - Math.sin(leg.shin) * SHIN, y = Math.cos(leg.thigh) * THIGH + Math.cos(leg.shin) * SHIN
      const far = Math.hypot(down, ahead), k = Math.min(1, (THIGH + SHIN - 0.004) / far)
      expect(z).toBeCloseTo(ahead * k, 4); expect(y).toBeCloseTo(down * k, 4)
      expect(-leg.thigh).toBeGreaterThanOrEqual(-leg.shin)
    }
  })
})
