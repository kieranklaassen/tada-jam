import { HAPTIC_KINDS, type CartridgeHaptics, type HapticKind } from './contract'

// The iPhone app (ios/) puts `tadaNative` on the window before the page runs.
// Everywhere else it is missing, and a game's `ctx.haptics` is missing with it.

type TadaNative = { haptics: boolean; haptic(kind: string): void; felt(on: boolean): void }

function native(): TadaNative | null {
  const bridge = (globalThis as { tadaNative?: unknown }).tadaNative as TadaNative | undefined
  return bridge && typeof bridge.haptic === 'function' ? bridge : null
}

/** Whether the jam runs inside its own app. */
export const inApp = (): boolean => native() !== null

/** A tap felt for the shell's own doing. Silent where there is nothing to feel it with. */
export function feel(kind: HapticKind): void {
  const bridge = native()
  if (bridge?.haptics) bridge.haptic(kind)
}

/** Says whether a landing finger is felt now: only while a game is open with the child at it. */
export function feelTouches(on: boolean): void {
  native()?.felt(on)
}

/** A game's way to be felt: only while the child is with it. */
export function createHaptics(attended: () => boolean): CartridgeHaptics | undefined {
  if (!native()?.haptics) return undefined
  return {
    play(kind) {
      if ((HAPTIC_KINDS as readonly string[]).includes(kind) && attended() && document.visibilityState !== 'hidden') feel(kind)
    },
  }
}
