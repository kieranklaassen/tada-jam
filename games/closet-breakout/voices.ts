import type { Note } from './audio'
import type { Event } from './play'

// Every sound, as notes. A small bright band: wood, springs, a goat and three
// monsters. Nothing here is borrowed from another game.

const tone = (frequency: number, peak: number, decay: number, more: Partial<Note> = {}): Note => ({ kind: 'tone', frequency, peak, attack: 0.004, decay, ...more })
const noise = (frequency: number, peak: number, decay: number, more: Partial<Note> = {}): Note => ({ kind: 'noise', frequency, peak, attack: 0.002, decay, ...more })

/** D major with a sharp fourth: a scale that likes to climb. */
const SCALE = [294, 330, 370, 415, 440, 494, 554, 587, 659, 740, 831, 880]
const bleat = (from: number, delay = 0, peak = 0.13): Note[] => Array.from({ length: 5 }, (_, i) => tone(from * (1 - i * 0.03) * (i % 2 ? 1.05 : 1), peak * (1 - i * 0.12), 0.07, { wave: 'sawtooth', delay: delay + i * 0.055, glideTo: from * 0.94 }))

/** `turn` counts sounds, so that the same thing is never heard twice the same. `kind` is which monster it is about. */
export function voiceOfEvent(e: Event, turn: number, kind: number, size: number): Note[] {
  const v = turn % 3
  switch (e.type) {
    case 'perk': return [tone(880 + v * 60, 0.07, 0.07, { wave: 'triangle' }), tone(1180 + v * 60, 0.06, 0.09, { wave: 'triangle', delay: 0.05 })]
    case 'step': return [noise(900 + v * 260, 0.09, 0.035, { q: 3 }), tone(190 + v * 22, 0.07, 0.04)]
    case 'jump': return [tone(260 + v * 24, 0.12, 0.2, { wave: 'triangle', glideTo: 640 + v * 40 })]
    case 'land': return [tone(e.hard ? 120 : 160, e.hard ? 0.2 : 0.1, 0.11, { glideTo: 70 }), noise(500, e.hard ? 0.1 : 0.05, 0.05)]
    case 'scrape': return [noise(1500, 0.07, 0.07, { q: 2, glideTo: 700 }), noise(1500, 0.08, 0.08, { q: 2, glideTo: 700, delay: 0.1 })]
    case 'burst': return [tone(110, 0.3, 0.2, { glideTo: 48 }), noise(700, 0.28, 0.16, { glideTo: 200 }), ...[0, 1, 2, 3].map((i) => tone([420, 560, 350, 480][(i + v) % 4], 0.09, 0.06, { wave: 'triangle', delay: 0.1 + i * 0.075 })), ...(e.way ? [] : growl(kind, 0.12))]
    case 'through': return [0, 2, 4, 7, 9].map((s, i) => tone(SCALE[s], 0.1, 0.5 + i * 0.1, { wave: 'triangle', delay: 0.05 + i * 0.07 }))
    case 'bleat': return bleat([420, 470, 390][v])
    case 'crack': return [tone(300, 0.05, 0.28, { wave: 'sawtooth', glideTo: 520 }), ...growl(kind, 0.25).map((n) => ({ ...n, peak: n.peak * 0.6 }))]
    case 'squirm': return poke(kind, e.odd)
    case 'pop': return [tone(SCALE[Math.min(11, Math.floor((e.closet / Math.max(2, size)) * 12))] * (e.closet % 2 ? 1.5 : 1), 0.075, 0.11, { wave: 'triangle' }), noise(1800, 0.03, 0.02)]
    case 'flee': return [...bleat(560), noise(600, 0.1, 0.4, { glideTo: 1800 })]
    case 'hush': return [tone(660, 0.06, 0.5), tone(990, 0.04, 0.6, { delay: 0.12 })]
    case 'bounce': return step(kind, v)
    case 'trip': return [[noise(400, 0.22, 0.12), tone(180, 0.2, 0.16, { glideTo: 80 })], [tone(140, 0.24, 0.2, { glideTo: 60 }), noise(300, 0.12, 0.1)], [tone(1240, 0.12, 0.5), tone(1870, 0.07, 0.4), tone(700, 0.1, 0.2, { delay: 0.12 })], [noise(2400, 0.14, 0.06), ...bleat(700, 0.05, 0.1)], [0, 1, 2, 3].map((i) => noise(500 + i * 120, 0.13, 0.06, { delay: i * 0.06 }))][e.thing].map((n) => ({ ...n }))
    case 'fall': return [tone(620 + v * 40, 0.13, 0.26, { wave: 'triangle', glideTo: 150 }), ...bleat(600, 0.04, 0.09), tone(100, 0.26, 0.2, { delay: 0.24, glideTo: 50 }), noise(300, 0.14, 0.12, { delay: 0.24 })]
    case 'bonk': return [tone(980 + v * 70, 0.15, 0.6), tone(1470 + v * 70, 0.08, 0.5), tone(210, 0.18, 0.12, { glideTo: 110 }), ...[1, 2, 3].map((i) => tone(1960, 0.05 / i, 0.1, { delay: i * 0.13 }))]
    case 'dress': return [noise(1600, 0.08, 0.24, { glideTo: 3600 }), ...[2, 4, 7].map((s, i) => tone(SCALE[s] * (1 + e.piece * 0.12), 0.09, 0.22, { wave: 'triangle', delay: 0.34 + i * 0.07 }))]
    case 'beaten': return [...[7, 6, 4, 1].map((s, i) => tone(SCALE[s] / 2, 0.12, i === 3 ? 0.9 : 0.3, { wave: 'triangle', delay: 0.5 + i * 0.26, glideTo: (SCALE[s] / 2) * (i === 3 ? 0.9 : 0.98) })), ...growl(kind, 1.7)]
    case 'take': return [tone(500 + e.piece * 90, 0.14, 0.16, { wave: 'triangle', glideTo: 1100 }), noise(2600, 0.08, 0.12, { glideTo: 900 }), ...growl(kind, 0.16)]
    case 'caught': return [...bleat(640), ...[7, 5, 3, 1].map((s, i) => tone(SCALE[s] / 2, 0.11, 0.18, { wave: 'triangle', delay: 0.3 + i * 0.14 }))]
    case 'slam': return [tone(90, 0.32, 0.28, { glideTo: 42 }), noise(320, 0.26, 0.16), tone(200, 0.16, 0.14, { delay: 0.3, glideTo: 90 }), ...growl(kind, 0.42)]
    case 'stir': return [tone(170 + (e.closet % 5) * 18, 0.05, 0.05), tone(150 + (e.closet % 5) * 18, 0.05, 0.05, { delay: 0.1 }), tone(180 + (e.closet % 5) * 18, 0.04, 0.05, { delay: 0.2 })]
    case 'tilt': return [tone(720 + v * 80, 0.05, 0.2, { wave: 'sawtooth', glideTo: 560 })]
    case 'waddle': return step(kind, v)
    case 'squeeze': return [tone(240, 0.12, 0.3, { wave: 'triangle', glideTo: 520 }), tone(120, 0.24, 0.16, { delay: 0.35, glideTo: 60 }), noise(500, 0.14, 0.08, { delay: 0.35 })]
    case 'outside': return [0, 4, 7, 9, 11].flatMap((s, i) => [tone(SCALE[s], 0.09, 1.1, { wave: 'triangle', delay: i * 0.12 }), tone(SCALE[s] / 2, 0.06, 1.1, { delay: i * 0.12 })])
    case 'cheer': return [...bleat([520, 600, 680][v], 0, 0.11), ...[0, 2, 4].map((s, i) => tone(SCALE[s + v * 2], 0.08, 0.3, { wave: 'triangle', delay: 0.06 + i * 0.05 }))]
    case 'knock': return [tone(130, 0.24, 0.14, { glideTo: 60 }), tone(440, 0.08, 0.4, { wave: 'triangle', delay: 0.1 }), tone(660, 0.08, 0.5, { wave: 'triangle', delay: 0.2 })]
  }
}
function growl(kind: number, delay: number): Note[] {
  if (kind === 0) return [tone(330, 0.13, 0.12, { wave: 'square', glideTo: 520, delay }), tone(520, 0.11, 0.2, { wave: 'square', glideTo: 300, delay: delay + 0.13 })]
  if (kind === 1) return Array.from({ length: 6 }, (_, i) => tone(150 + i * 34, 0.08, 0.07, { wave: 'sawtooth', delay: delay + i * 0.05 }))
  return [tone(210, 0.16, 0.5, { glideTo: 95, delay }), tone(320, 0.08, 0.5, { glideTo: 140, delay: delay + 0.04 })]
}
function step(kind: number, v: number): Note[] {
  if (kind === 0) return [tone(150 + v * 20, 0.13, 0.2, { wave: 'triangle', glideTo: 380 })]
  if (kind === 1) return [noise(1100 + v * 200, 0.12, 0.05, { q: 1.5 }), noise(900 + v * 150, 0.1, 0.05, { q: 1.5, delay: 0.16 })]
  return [noise(420 + v * 80, 0.12, 0.12, { q: 3, glideTo: 220 }), tone(120, 0.09, 0.1, { glideTo: 180, delay: 0.05 })]
}
function poke(kind: number, odd: boolean): Note[] {
  if (kind === 0) return [tone(odd ? 600 : 900, 0.1, 0.18, { glideTo: odd ? 980 : 560 })]
  if (kind === 1) return Array.from({ length: 5 }, (_, i) => tone(odd ? 520 - i * 60 : 260 + i * 60, 0.06, 0.07, { wave: 'sawtooth', delay: i * 0.05 }))
  return Array.from({ length: 4 }, (_, i) => tone((odd ? 240 : 190) + (i % 2) * 60, 0.09, 0.09, { delay: i * 0.08 }))
}
/** What an open closet says to a bleat. */
export function heard(kind: number, delay: number): Note[] {
  if (kind === 0) return [tone(1400, 0.05, 0.12, { delay, glideTo: 1100 })]
  if (kind === 1) return [noise(1300, 0.12, 0.04, { delay })]
  return [0, 1, 2, 3].map((i) => tone(330 + (i % 2) * 26, 0.07, 0.12, { delay: delay + i * 0.1 }))
}

/** The tune under the run: a bass that trots and a line that climbs over it. One call for each half step of the goat. */
export function tuneOf(beat: number): Note[] {
  const bar = Math.floor(beat / 8) % 4, i = beat % 8, root = [147, 165, 123, 110][bar]
  const line = [[7, -1, 9, 7, -1, 4, 5, -1], [8, -1, 9, 10, -1, 8, 5, -1], [7, 6, -1, 4, -1, 2, 4, -1], [4, -1, 5, 6, 7, -1, 3, -1]][bar][i]
  return [
    ...(i % 2 === 0 ? [tone(i % 4 === 0 ? root : root * 1.5, 0.12, 0.13, { wave: 'triangle' })] : [noise(5200, 0.022, 0.03)]),
    ...(line >= 0 ? [tone(SCALE[line], 0.05, 0.12, { wave: 'square' })] : []),
  ]
}
export const BEAT = 0.155
