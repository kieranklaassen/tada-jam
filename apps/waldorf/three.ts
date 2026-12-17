// three, with what is turned on a lathe or blown like glass cut to eight sides:
// the 3D half of pen.ts. vite.config.ts hands it to the games named there, and
// they know nothing of it. A solid keeps its size and its place, so it lies
// within the round one it stands for.
import * as THREE from 'three'

export * from 'three'

/** The same solid with fewer steps round it. `most` is the largest count allowed, by its place in what a game gives. */
function cut<Solid extends new (...given: never[]) => THREE.BufferGeometry>(Round: Solid, most: Record<number, number>): Solid {
  return new Proxy(Round, {
    construct(_, given) {
      for (const [place, sides] of Object.entries(most)) given[Number(place)] = Math.min(sides, given[Number(place)] ?? sides)
      return new Round(...(given as never[]))
    },
  })
}

export const SphereGeometry = cut(THREE.SphereGeometry, { 1: 8, 2: 6 })
export const CylinderGeometry = cut(THREE.CylinderGeometry, { 3: 8 })
export const ConeGeometry = cut(THREE.ConeGeometry, { 2: 8 })
export const LatheGeometry = cut(THREE.LatheGeometry, { 1: 8 })
export const TorusGeometry = cut(THREE.TorusGeometry, { 3: 8 })
export const CircleGeometry = cut(THREE.CircleGeometry, { 1: 8 })
export const RingGeometry = cut(THREE.RingGeometry, { 2: 8 })
