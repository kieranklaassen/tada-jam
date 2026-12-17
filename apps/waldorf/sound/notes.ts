// The app's instruments. Each is one file with a row of single notes in it,
// `seconds` long and LEAD of silence before each (make-notes.mjs writes them).
// A note is given with the pitch it really has, in Hz: the harp that was
// recorded stands a little flat.

export const RATE = 32000
export const LEAD = 0.1

const D3 = 146.83, A3 = 220, D4 = 293.66, A4 = 440, D5 = 587.33, A5 = 880, D6 = 1174.66

export const INSTRUMENTS = {
  lyre: { seconds: 2.8, notes: { A2: 109.5, E3: 164.1, B3: 244.6, D4: 293.4, A4: 437, E5: 656.3, B5: 982.6 } },
  kalimba: { seconds: 2.4, notes: { D3, A3, D4, A4, D5, A5, D6 } },
  bells: { seconds: 2.8, notes: { D4, A4, D5, A5, D6 } },
  wood: { seconds: 1.4, notes: { D3, A3, D4, A4, D5, A5 } },
  flute: { seconds: 3, notes: { A3, D4, A4, D5, A5 } },
  pad: { seconds: 7, notes: { D3, A3, D4 } },
} satisfies Record<string, { seconds: number; notes: Record<string, number> }>

export type Instrument = keyof typeof INSTRUMENTS
