import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { hint, laneSpot, openingBeats, slideOf } from './guide'
import { Hands } from './hands'
import { OVER } from './judging'
import { Race } from './race'
import { OpeningRound } from './round'
import { freshSave } from './save'
import { Stage } from './view/stage3d'

// What a frame submits, counted and never timed: the scene with no renderer.
// And the round the game plays by itself, through the real fingers and the
// real scene, since where a thing is on the glass is what it presses.

const DRAWS = 78, TRIANGLES = 280000
const W = 1180, H = 820

function submitted(stage: Stage): { draws: number; triangles: number } {
  let draws = 0, triangles = 0
  stage.scene.traverseVisible((o) => {
    if (o instanceof THREE.Sprite) { draws++; return }
    if (!(o instanceof THREE.Mesh)) return
    const g = o.geometry as THREE.BufferGeometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3
    draws++
    triangles += n * (o instanceof THREE.InstancedMesh ? o.count : 1)
  })
  return { draws, triangles }
}

describe('a frame', () => {
  it.each([[5, false], [5, true], [2, true], [8, true], [13, true], [21, true], [49, true]] as const)('stays inside its budget through a whole round (round %i, two children: %s)', (seed, two) => {
    const stage = new Stage(), race = new Race({ ...freshSave(seed), look: { face: 1, hair: 5, clothes: 5, worn: 4 }, look2: { face: 2, hair: 4, clothes: 4, worn: 5 }, two, shown: true })
    stage.resize(W, H)
    let draws = 0, triangles = 0
    race.press({ what: 'hair', of: 'me' }, 'me', 0)
    for (let i = 0; i < 1100; i++) {
      if (i === 40) race.press({ what: 'bell' }, 'me', 0)
      if (race.phase === 'run' && i % 50 === 0) for (const side of ['me', 'rival'] as const) race.press({ what: 'track' }, side, (i / 50) % 2 ? 1 : -1)
      race.advance(1 / 20)
      const next = hint(race, 0)
      stage.update(race, { targets: next ? [next.target] : [], glow: 1, hand: { x: 300, y: 300, press: 0, opacity: 1 } }, 1 / 20)
      const now = submitted(stage)
      draws = Math.max(draws, now.draws); triangles = Math.max(triangles, now.triangles)
    }
    expect(race.over).toBe(true)
    expect(draws).toBeLessThanOrEqual(DRAWS)
    expect(triangles).toBeLessThanOrEqual(TRIANGLES)
    stage.dispose()
  })
})

describe('the round the game plays by itself', () => {
  const seen = (width: number, height: number) => {
    const stage = new Stage(), hands = new Hands(), race = new Race(freshSave(5), true)
    stage.resize(width, height)
    hands.width = width
    const round = new OpeningRound(openingBeats(race, (target) => { const at = stage.where(race, target); return at ? stage.toPixels(at.at) : { x: width / 2, y: height * 0.8 } }, (x) => laneSpot(width, height, x)), {
      down: (id, p) => hands.down(race, id, p, (at) => stage.pick(race, at)), move: (id, p) => hands.move(race, id, p), up: (id) => hands.up(race, id), cancel: (id) => hands.up(race, id),
    })
    return { stage, hands, race, round }
  }
  it.each([[1180, 820], [820, 1180], [844, 390]])('dresses, rings, steers both ways, wins the wreath and comes home at %ix%i', (width, height) => {
    const { stage, race, round } = seen(width, height), before = JSON.stringify(race.saved.look), phases = new Set<string>()
    let look = before, wreath: string | undefined, seconds = 0, left = 0, right = 0
    for (; seconds < 60 && !(!round.active && race.phase === 'dress'); seconds += 1 / 30) {
      round.advance(1 / 30, seconds * 1000)
      race.advance(1 / 30)
      stage.update(race, null, 1 / 30)
      phases.add(race.phase)
      if (race.phase === 'run') { left = Math.min(left, race.me.x); right = Math.max(right, race.me.x) }
      look = JSON.stringify(race.saved.look)
      if (race.phase === 'judge' && race.t >= OVER) wreath = race.verdict!.wreath
    }
    expect(look).not.toBe(before)
    expect([...phases]).toEqual(['dress', 'run', 'judge', 'rewind'])
    expect(left).toBeLessThan(-0.8); expect(right).toBeGreaterThan(0.8)
    expect(wreath).toBe('me')
    expect(seconds).toBeLessThan(30)
    stage.dispose()
  })
})

describe('what an idle child is shown', () => {
  const stage = new Stage(), race = new Race({ ...freshSave(5), shown: true })
  it('is on the glass, and a finger there does it', () => {
    for (const [width, height] of [[1180, 820], [820, 1180], [844, 390]]) for (const two of [false, true]) {
      race.saved.two = two
      stage.resize(width, height)
      for (let i = 0; i < 40; i++) { race.advance(1 / 20); stage.update(race, null, 1 / 20) }
      const wants = [hint(race, 0)!.target, hint(race, 1)!.target, { what: 'bell' } as const, { what: 'solo' } as const, ...(['hair', 'face', 'clothes', 'worn'] as const).flatMap((what) => [{ what, of: 'me' as const }, ...(two ? [{ what, of: 'rival' as const }] : [])])]
      for (const want of wants) {
        const p = stage.toPixels(stage.where(race, want)!.at)
        expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(width); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(height)
        expect(stage.pick(race, p)).toEqual(want)
      }
    }
  })
  it('slides from side to side over the child\'s own run', () => {
    const xs = Array.from({ length: 21 }, (_, i) => slideOf(W, H, i / 20).x)
    expect(Math.min(...xs)).toBeGreaterThan(W * 0.05); expect(Math.max(...xs)).toBeLessThan(W * 0.5)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(W * 0.2)
  })
})
