// template: cartridge/index.ts v3
import type { JamGame } from '../types'
import { singAndPlayCartridge } from './sing-and-play'

export const game: JamGame = { cartridge: singAndPlayCartridge, emoji: '🎹' }
