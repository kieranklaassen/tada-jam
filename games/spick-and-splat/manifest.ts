// template: cartridge/manifest.ts v3
import type { CartridgeManifest } from '../types'

export const spickAndSplatManifest = {
  key: 'spick-and-splat',
  name: 'Spick and Splat',
  ageBand: [8, 12],
  permissions: ['storage'],
  iconIdentity: { family: 'learn', contrast: 'paper' },
  windowShape: 'full',
} as const satisfies CartridgeManifest
