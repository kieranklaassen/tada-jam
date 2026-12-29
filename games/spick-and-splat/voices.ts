import type { Note } from './audio'
import type { Dressing, Mark, Spot } from './gates'
import type { Part, Who } from './looks'
import { pitch } from './tune'

// Every sound as plain numbers. The track is a glockenspiel, so what is good
// is made of bars and bells in the track's own key, and what is a mess is made
// of noise, slides and honks.

type Voice = readonly Note[]
const sine = (frequency: number, peak: number, decay: number, delay = 0, glideTo?: number): Note => ({ kind: 'tone', frequency, peak, attack: 0.004, decay, delay, glideTo })
const wood = (frequency: number, peak: number, decay: number, delay = 0, glideTo?: number): Note => ({ kind: 'tone', wave: 'triangle', frequency, peak, attack: 0.005, decay, delay, glideTo })
const reed = (frequency: number, peak: number, decay: number, delay = 0, glideTo?: number): Note => ({ kind: 'tone', wave: 'sawtooth', frequency, peak, attack: 0.03, decay, delay, glideTo })
const hiss = (frequency: number, q: number, peak: number, attack: number, decay: number, delay = 0, glideTo?: number): Note => ({ kind: 'noise', frequency, q, peak, attack, decay, delay, glideTo })
/** One struck bar: the note, the high partial of metal, and the knock of the beater. */
const struck = (step: number, peak: number, delay = 0, decay = 0.75): Note[] => [sine(pitch(step), peak, decay, delay), sine(pitch(step) * 2.76, peak * 0.22, decay * 0.25, delay), hiss(2600, 1.2, peak * 0.16, 0.002, 0.02, delay)]

export const bar = (step: number, rival: boolean): Voice => struck(step, rival ? 0.045 : 0.15, 0, rival ? 0.45 : 0.75)
export const tick: Voice = [wood(660, 0.1, 0.09)]
export const swerve = (by: number): Voice => [hiss(by >= 0 ? 700 : 1300, 1.4, 0.05 + Math.min(0.06, Math.abs(by) * 0.03), 0.04, 0.16, 0, by >= 0 ? 1300 : 700)]
export const off: Voice = [...struck(4, 0.12), ...struck(7, 0.12, 0.09)]
export const bell: Voice = [sine(784, 0.24, 1.3), sine(784 * 2.4, 0.09, 0.7), sine(784, 0.18, 1.2, 0.2), sine(784 * 2.4, 0.07, 0.6, 0.2), hiss(3000, 1, 0.05, 0.002, 0.03)]

export function dressed(part: Part, which: number): Voice {
  switch (part) {
    case 'face': return [wood(300 + which * 60, 0.16, 0.06, 0, 720 + which * 60), hiss(1500, 2, 0.05, 0.003, 0.03, 0.05)]
    case 'hair': return [wood(pitch(which) / 2, 0.2, 0.16, 0, pitch(which)), wood(pitch(which), 0.12, 0.2, 0.15, pitch(which) * 0.8)]
    case 'clothes': return [hiss(900 + which * 250, 0.8, 0.13, 0.03, 0.12), hiss(700 + which * 200, 0.8, 0.1, 0.02, 0.1, 0.13), wood(pitch(which + 2) / 2, 0.08, 0.2, 0.1)]
    case 'worn': return [
      [wood(1900, 0.12, 0.03), wood(1500, 0.1, 0.03, 0.09)],
      [hiss(500, 1, 0.16, 0.01, 0.1), wood(330, 0.1, 0.1, 0.02)],
      [hiss(1200, 1.5, 0.12, 0.08, 0.14, 0, 2600)],
      [0, 0.07, 0.14, 0.21].map((delay, i) => hiss(1700 + i * 260, 1.6, 0.09, 0.01, 0.045, delay)),
      [hiss(700, 0.8, 0.15, 0.05, 0.2, 0, 1700), reed(330, 0.06, 0.1, 0.1, 440)],
      [wood(500, 0.14, 0.05), wood(400, 0.14, 0.05, 0.09), sine(196, 0.12, 0.12, 0.18), sine(196, 0.12, 0.12, 0.34)],
    ][which]
  }
}

const quieter = (voice: Voice, by: number): Voice => voice.map((note) => ({ ...note, peak: note.peak * by }))
const GATE: Readonly<Record<Dressing, Voice>> = {
  shower: [hiss(3200, 0.6, 0.16, 0.04, 0.55), hiss(5200, 0.9, 0.07, 0.03, 0.4, 0.1), wood(900, 0.1, 0.09, 0.42, 1500), wood(1000, 0.1, 0.1, 0.56, 1750)],
  paint: [hiss(2200, 2.2, 0.09, 0.05, 0.12, 0, 3200), hiss(2600, 2.2, 0.09, 0.05, 0.12, 0.17, 3600), ...struck(8, 0.08, 0.32, 0.4), ...struck(11, 0.08, 0.4, 0.5)],
  mud: [wood(190, 0.3, 0.22, 0, 62), hiss(420, 1.2, 0.26, 0.01, 0.2), wood(240, 0.18, 0.16, 0.2, 80), hiss(300, 1.6, 0.16, 0.01, 0.16, 0.22)],
  pie: [hiss(1500, 0.7, 0.26, 0.004, 0.12, 0, 500), wood(260, 0.24, 0.1, 0, 90), hiss(700, 1.8, 0.13, 0.05, 0.3, 0.16, 330), wood(520, 0.12, 0.07, 0.46, 300)],
  gown: [hiss(900, 0.8, 0.12, 0.12, 0.25, 0, 2600), ...[0, 2, 4, 7, 9].flatMap((step, i) => struck(step, 0.09, 0.06 * i, 0.5))],
  suit: [hiss(1300, 1, 0.11, 0.05, 0.12, 0, 3000), reed(392, 0.05, 0.12, 0.08), reed(523, 0.05, 0.12, 0.2), ...struck(4, 0.09, 0.32, 0.5), ...struck(7, 0.09, 0.32, 0.6), ...struck(9, 0.07, 0.42, 0.6)],
  sack: [hiss(260, 0.8, 0.3, 0.012, 0.16), wood(120, 0.2, 0.14), hiss(900, 1.4, 0.1, 0.02, 0.09, 0.28), hiss(800, 1.4, 0.08, 0.02, 0.08, 0.42)],
  bag: [0, 0.06, 0.11, 0.17].map((delay, i) => hiss(3000 - i * 420, 1.1, 0.13, 0.008, 0.06, delay)).concat([wood(880, 0.12, 0.05, 0.26, 820), wood(1170, 0.1, 0.06, 0.33, 1090), wood(150, 0.18, 0.13, 0.05, 90)]),
  coil: [hiss(4200, 3, 0.12, 0.003, 0.03), hiss(4400, 3, 0.12, 0.003, 0.03, 0.1), hiss(4600, 3, 0.12, 0.003, 0.03, 0.2), wood(330, 0.14, 0.32, 0.26, 1320)],
  blooms: [0, 3, 5, 8, 10].flatMap((step, i) => [wood(pitch(step), 0.11, 0.07, i * 0.075, pitch(step) * 1.3), sine(pitch(step) * 2, 0.045, 0.3, i * 0.075 + 0.03)]),
  goo: [wood(170, 0.26, 0.3, 0, 330), hiss(520, 2.6, 0.17, 0.05, 0.28, 0, 260), wood(300, 0.16, 0.14, 0.32, 120), wood(360, 0.13, 0.12, 0.48, 150)],
  nest: [0, 0.05, 0.09, 0.15, 0.18, 0.24].map((delay, i) => hiss(1900 + ((i * 731) % 1400), 5, 0.13, 0.002, 0.03, delay)).concat([wood(260, 0.24, 0.07, 0.3, 760), sine(2300, 0.07, 0.07, 0.46, 2900), sine(2500, 0.07, 0.07, 0.56, 3000)]),
  jewels: [7, 9, 11, 8, 10, 12].flatMap((step, i) => struck(step, 0.07, i * 0.055, 0.6)),
  stars: [wood(520, 0.12, 0.1, 0, 1040), wood(620, 0.12, 0.12, 0.12, 1240), ...struck(9, 0.08, 0.22, 0.7), ...struck(13, 0.07, 0.3, 0.8)],
  ice: [wood(740, 0.2, 0.12, 0, 220), hiss(900, 1, 0.22, 0.008, 0.12, 0.1, 400), ...[0.26, 0.38, 0.5].map((delay, i) => wood(880 - i * 130, 0.1, 0.05, delay, 1180 - i * 130))],
  sauce: [hiss(700, 1.1, 0.24, 0.02, 0.14, 0, 260), reed(150, 0.07, 0.16, 0.03, 90), wood(420, 0.2, 0.09, 0.26, 130)],
}
export const gate = (kind: Dressing, rival: boolean): Voice => (rival ? quieter(GATE[kind], 0.4) : GATE[kind])

/** What the judge says to what he finds: a voice for each thing, and a hum for nothing. */
const FOUND: Readonly<Record<Spot, readonly [mess: Voice, nothing: Voice, fine: Voice]>> = {
  hair: [[reed(523, 0.09, 0.07), wood(700, 0.14, 0.08, 0.02), reed(494, 0.09, 0.12, 0.14)], [wood(196, 0.11, 0.2)], [wood(262, 0.16, 0.42, 0, 1047)]],
  face: [[reed(233, 0.12, 0.42, 0, 98)], [wood(208, 0.11, 0.2)], [wood(620, 0.13, 0.14, 0, 1100), wood(760, 0.13, 0.18, 0.16, 1500)]],
  clothes: [[wood(170, 0.26, 0.09), wood(128, 0.26, 0.14, 0.14)], [wood(185, 0.11, 0.2)], [sine(196, 0.26, 0.9), sine(196 * 2.4, 0.09, 0.5), sine(196 * 5.2, 0.04, 0.2)]],
  front: [[wood(420, 0.14, 0.09, 0, 700), ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => [reed(118 - i * 5, 0.09, 0.035, 0.16 + i * 0.055), hiss(420, 1.4, 0.1, 0.004, 0.035, 0.16 + i * 0.055)])], [wood(220, 0.11, 0.2)], [9, 11, 12, 14].flatMap((step, i) => struck(step, 0.08, i * 0.07, 0.4))],
}
export const found = (spot: Spot, mark: Mark): Voice => FOUND[spot][mark + 1]

export const arrived: Voice = [...struck(0, 0.14), ...struck(2, 0.14, 0.1), ...struck(4, 0.14, 0.2)]
export const wreath: Voice = [sine(392, 0.2, 1.2, 0.5), sine(392 * 2.4, 0.08, 0.6, 0.5), hiss(2200, 0.8, 0.08, 0.2, 0.3), ...struck(4, 0.08, 0.6), ...struck(7, 0.08, 0.68)]
export const shake: Voice = Array.from({ length: 9 }, (_, i) => hiss(i % 2 ? 620 : 900, 1.3, 0.16, 0.012, 0.06, i * 0.1)).concat([wood(300, 0.16, 0.12, 0.5, 110), sine(147, 0.2, 0.8, 0.6)])
export const judgePoked: Voice = [sine(147, 0.26, 1.1), sine(147 * 2.4, 0.1, 0.6), sine(147 * 5.2, 0.04, 0.25)]
/** All the bars, from the far end home. */
export const runBack = (seconds: number): Voice => Array.from({ length: 22 }, (_, i) => sine(pitch(21 - i) / 2, 0.07, 0.3, (i / 22) * seconds * 0.9))

export function poked(who: Who): Voice {
  switch (who) {
    case 'child': return [...struck(7, 0.12), wood(600, 0.12, 0.14, 0.05, 900)]
    case 'pig': return [reed(130, 0.12, 0.1, 0, 170), reed(150, 0.12, 0.16, 0.13, 110)]
    case 'parrot': return [reed(740, 0.07, 0.08, 0, 990), reed(830, 0.07, 0.16, 0.1, 620)]
    case 'cat': return [reed(420, 0.06, 0.18, 0, 640), reed(640, 0.05, 0.24, 0.17, 360)]
  }
}

/** A second child joins in: two notes, and the two together. */
export const together: Voice = [...struck(0, 0.12), ...struck(2, 0.12, 0.12), ...struck(0, 0.1, 0.26), ...struck(4, 0.1, 0.26)]
/** The spoon lets go, and what was in it whistles over. */
export const sling: Voice = [wood(140, 0.26, 0.12, 0, 420), wood(180, 0.14, 0.3, 0.06, 90), sine(520, 0.06, 0.45, 0.12, 1250), sine(1250, 0.06, 0.45, 0.56, 430)]
export const missed: Voice = [hiss(380, 1.1, 0.16, 0.008, 0.14), wood(160, 0.14, 0.12, 0, 70)]
/** Turning gates tick over, higher each time, so that the last one can be heard coming. */
export const turning = (left: number): Voice => [wood(pitch(6 - left * 2), 0.11, 0.09), hiss(1500, 2, 0.07, 0.01, 0.1), ...(left === 0 ? struck(9, 0.08, 0.06, 0.3) : [])]
