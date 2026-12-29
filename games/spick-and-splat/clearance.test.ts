import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { LANE, NEAREST, REACH, RUN_X, rowAt } from './course'
import { GATE_KINDS } from './gates'
import { RIVALS } from './looks'
import { Race } from './race'
import { freshSave } from './save'
import { Stage } from './view/stage3d'
import { cog, sign } from './view/things'

// Nobody's arms go through the posts of a gate, wherever in its lane a runner
// goes and whatever its gait is doing at that moment.
const POST = 1.04, THICK = 0.1

describe('between the posts', () => {
  it.each(RIVALS.map((who, rival) => [who, rival] as const))('arms stay clear beside the %s', (_, rival) => {
    const stage = new Stage(), v = new THREE.Vector3()
    let nearest = 9, where = ''
    for (const seed of [3, 11]) for (const x of [-REACH, -NEAREST, NEAREST, REACH]) {
      const race = new Race({ ...freshSave(seed), rival, shown: true, phase: 'run', d: rowAt(0) - 4, x })
      for (let i = 0; i < 400 && race.d < rowAt(2) + 1.5; i++) {
        race.press({ what: 'track' }, 'me', x)
        race.advance(1 / 30); race.me.to = x; race.other.x = x; stage.update(race, null, 1 / 30)
        const row = race.rows.findIndex((r, n) => !r.turning && Math.abs(rowAt(n) - race.d) < 1.2)
        if (row < 0) continue
        stage.scene.updateMatrixWorld(true)
        for (const [side, s] of [['me', -1], ['rival', 1]] as const) for (const arm of ['arm-left', 'arm-right']) {
          const mesh = stage.scene.getObjectByName(`${side}-${arm}`) as THREE.Mesh, at = mesh.geometry.attributes.position
          for (let i = 0; i < at.count; i += 3) {
            v.fromBufferAttribute(at as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld)
            if (v.y > 2.35) continue
            for (const lane of [-1, 1]) for (const post of [-1, 1]) {
              const far = Math.hypot(v.x - (s * RUN_X + lane * LANE + post * POST), v.z + rowAt(row)) - THICK
              if (far < nearest) { nearest = far; where = `${side} ${arm} x ${x} gap ${(rowAt(row) - race.d).toFixed(2)} y ${v.y.toFixed(2)}` }
            }
          }
        }
      }
    }
    stage.dispose()
    expect(nearest, where).toBeGreaterThan(0)
  })
})

// A body tips and squashes as it runs, and rolls on its rim when it does.
describe('on the bars', () => {
  it.each(RIVALS.map((who, rival) => [who, rival] as const))('nobody sinks in beside the %s', (_, rival) => {
    const v = new THREE.Vector3()
    let lowest = 9, where = ''
    for (const seed of [3, 11]) {
      const stage = new Stage(), race = new Race({ ...freshSave(seed), rival, shown: true, phase: 'run', d: 12 })
      for (let i = 0; i < 1500 && race.d < rowAt(7); i++) {
        race.press({ what: 'track' }, 'me', i % 200 < 100 ? 1 : -1)
        race.advance(1 / 30); stage.update(race, null, 1 / 30); stage.scene.updateMatrixWorld(true)
        for (const side of ['me', 'rival'] as const) for (const part of ['body', 'foot-left', 'foot-right']) {
          const mesh = stage.scene.getObjectByName(`${side}-${part}`) as THREE.Mesh, at = mesh.geometry.attributes.position
          for (let k = 0; k < at.count; k += 2) {
            const { y } = v.fromBufferAttribute(at as THREE.BufferAttribute, k).applyMatrix4(mesh.matrixWorld)
            if (y < lowest) { lowest = y; where = `${side} ${part} at ${race.d.toFixed(1)}` }
          }
        }
      }
      stage.dispose()
    }
    expect(lowest, where).toBeGreaterThan(-0.03)
  })
})

// Both signs of a turning pair swing a little and nod as they go round, and pass the cog between them.
describe('on the axle', () => {
  it.each(GATE_KINDS)('the %s clears the cog', (kind) => {
    const SWING = 0.22, NOD = 0.17, v = new THREE.Vector3(), wheel = cog().attributes.position, thing = sign(kind).attributes.position
    let wide = 0, low = 9, high = 0
    for (let i = 0; i < wheel.count; i++) {
      v.fromBufferAttribute(wheel as THREE.BufferAttribute, i)
      if (v.y < 3.5) continue
      wide = Math.max(wide, Math.hypot(v.x, v.z)); low = Math.min(low, v.y); high = Math.max(high, v.y)
    }
    let nearest = 9
    for (let i = 0; i < thing.count; i++) for (const swing of [-SWING, 0, SWING]) for (const lane of [-1, 1]) {
      v.fromBufferAttribute(thing as THREE.BufferAttribute, i)
      if (v.y + 4 + NOD < low || v.y + 4 - NOD > high) continue
      v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, swing)
      nearest = Math.min(nearest, Math.hypot(v.x + lane * LANE, v.z))
    }
    expect(nearest).toBeGreaterThan(wide)
  })
})
