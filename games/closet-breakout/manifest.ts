// template: cartridge/manifest.ts v3
import type { CartridgeManifest } from '../types'

export const closetBreakoutManifest = {
  key: 'closet-breakout',
  name: 'Closet Breakout',
  ageBand: [8, 10],
  permissions: ['storage'],
  iconIdentity: { family: 'learn', contrast: 'paper' },
  windowShape: 'full',
} as const satisfies CartridgeManifest
