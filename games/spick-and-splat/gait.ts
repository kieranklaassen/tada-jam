import { BAR } from './course'
import type { Who } from './looks'

// How each of the four runs. Every one has a way of its own: the child's
// runner bounds, the pig rolls, the parrot hops with both feet, the cat goes
// on tiptoe. A foot is down on a bar exactly when the bar is struck, because
// both come from the same place on the track.

export type Pose = {
  /** Up from the ground, and how squashed: above 1 is tall. */
  up: number; tall: number
  roll: number; pitch: number; yaw: number
  left: { y: number; z: number }; right: { y: number; z: number }
  /** The arms' swing back and forth, and out from the body. */
  armL: number; armR: number; out: number
  headRoll: number; headPitch: number; headYaw: number
  tail: number
}

type Gait = {
  bound: number; stride: number; lift: number; lean: number; roll: number; yaw: number; swing: number; out: number; tiptoe: number; squash: number
  both: boolean
}
export const GAITS: Readonly<Record<Who, Gait>> = {
  child: { bound: 0.17, stride: 0.36, lift: 0.3, lean: 0.16, roll: 0.07, yaw: 0.1, swing: 1.1, out: 0.35, tiptoe: 0, squash: 0.07, both: false },
  pig: { bound: 0.05, stride: 0.26, lift: 0.16, lean: 0.05, roll: 0.14, yaw: 0.04, swing: 0.5, out: 0.45, tiptoe: 0, squash: 0.11, both: false },
  parrot: { bound: 0.4, stride: 0.16, lift: 0.1, lean: 0.26, roll: 0.02, yaw: 0, swing: 0.1, out: 1.1, tiptoe: 0, squash: 0.14, both: true },
  cat: { bound: 0.04, stride: 0.4, lift: 0.22, lean: -0.07, roll: 0.03, yaw: 0.26, swing: 0.3, out: 0.12, tiptoe: 0.05, squash: 0.02, both: false },
}

export const still = (): Pose => ({ up: 0, tall: 1, roll: 0, pitch: 0, yaw: 0, left: { y: 0, z: 0 }, right: { y: 0, z: 0 }, armL: 0, armR: 0, out: 0.2, headRoll: 0, headPitch: 0, headYaw: 0, tail: 0 })

/** `step` is footfalls so far: a whole number is a foot landing. `far` is how much of a stride it takes, 0 on the spot. */
export function gait(who: Who, step: number, far: number, out: Pose): Pose {
  const g = GAITS[who], part = step - Math.floor(step), odd = Math.floor(step) % 2 !== 0
  // From one landing to the next the body goes up and over once.
  const arc = Math.sin(part * Math.PI), land = Math.max(0, 1 - part * 5) + Math.max(0, part * 5 - 4)
  const side = Math.cos(step * Math.PI)
  out.up = g.bound * arc + g.tiptoe
  out.tall = 1 + g.squash * (arc - land)
  out.roll = g.roll * side
  out.yaw = g.yaw * side
  out.pitch = g.lean * (0.4 + 0.6 * far)
  // The foot that lands at this step's end is in the air; the other one is on its bar and slides back.
  const air = { y: g.lift * arc, z: g.stride * far * (g.both ? Math.sin(part * Math.PI * 2) : Math.cos((1 - part) * Math.PI)) }, down = { y: 0, z: -g.stride * far * Math.cos((1 - part) * Math.PI) }
  const l = g.both ? air : odd ? air : down, r = g.both ? air : odd ? down : air
  out.left.y = l.y; out.left.z = l.z; out.right.y = r.y; out.right.z = r.z
  out.armL = -side * g.swing; out.armR = side * g.swing
  out.out = g.out + (g.both ? 0.9 * Math.cos(part * Math.PI * 2) : 0)
  // The parrot's head holds still and jerks, as a bird's does.
  out.headPitch = who === 'parrot' ? (part < 0.3 ? 0.25 : -0.12) : -out.pitch * 0.7
  out.headRoll = -out.roll * 0.7
  out.headYaw = -out.yaw * 0.8
  out.tail = Math.sin(step * Math.PI) * 0.5
  return out
}

/** Footfalls at a place on the track, and for somebody jogging on the spot. */
export const stepAt = (d: number): number => d / BAR
export const jog = (who: Who, time: number): number => time * (who === 'pig' ? 2.6 : who === 'cat' ? 3 : who === 'parrot' ? 2.2 : 3.4)
