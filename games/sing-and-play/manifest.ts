// template: cartridge/manifest.ts v3
import type { CartridgeManifest } from '../types'

export const singAndPlayManifest = {
  key: 'sing-and-play',
  name: 'Sing It, Play It',
  ageBand: [4, 9],
  permissions: ['storage', 'microphone'],
  iconIdentity: { family: 'make', contrast: 'paper' },
  windowShape: 'full',
} as const satisfies CartridgeManifest
