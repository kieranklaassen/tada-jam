// Makes the app's instruments: the files beside this one, each a row of single
// notes. Five are played by Live Mix, and the lyre is a harp that somebody
// recorded (CREDITS.md). It is run by hand when an instrument changes, and what
// it writes is committed:
//
//   node apps/waldorf/sound/make-notes.mjs <live-mix> <folder of the harp's recordings>
//
// <live-mix> is the program (github.com/kieranklaassen/live-mix, `node_modules/.bin/live-mix`
// where it was installed), the recordings are those of the npm package
// tonejs-instrument-harp-mp3. ffmpeg has to be there too.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { INSTRUMENTS, LEAD, RATE } from './notes.ts'

const [liveMix, harp] = process.argv.slice(2)
const here = import.meta.dirname
const work = mkdtempSync(join(tmpdir(), 'notes-'))

/** What each plays, and for how many beats of a second it holds a note. */
const SOUNDS = {
  kalimba: { part: { sound: 'modal-bells', preset: 'Kalimba' }, hold: 1 },
  bells: { part: { sound: 'felted-glockenspiel' }, hold: 1 },
  wood: { part: { sound: 'yarn-marimba' }, hold: 1 },
  flute: { part: { sound: 'flute', preset: 'Soft recorder' }, hold: 2.5 },
  pad: { part: { sound: 'ember', preset: 'Warm pad' }, hold: 5 },
}

const decode = (file) => {
  const bytes = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', RATE, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 })
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4)
}

/** One note, from its first sound on: as loud as every other, and let go at the end. */
function note(samples, seconds) {
  const peak = samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0)
  const from = samples.findIndex((x) => Math.abs(x) > peak * 0.02)
  const cut = samples.slice(from, from + seconds * RATE)
  const start = cut.subarray(0, 0.4 * RATE)
  const loud = Math.min(0.16 / Math.sqrt(start.reduce((sum, x) => sum + x * x, 0) / start.length), 0.9 / peak)
  const out = new Float32Array((LEAD + seconds) * RATE)
  cut.forEach((x, i) => { out[LEAD * RATE + i] = x * loud * Math.min(1, (seconds * RATE - i) / (0.4 * RATE)) })
  return out
}

for (const [name, { notes, seconds }] of Object.entries(INSTRUMENTS)) {
  let rows
  if (name === 'lyre') rows = Object.keys(notes).map((pitch) => decode(join(harp, `${pitch}.mp3`)))
  else {
    const { part, hold } = SOUNDS[name], slot = 8
    const piece = { title: name, tempo: 60, parts: { [name]: part }, sections: { A: { bars: (Object.keys(notes).length * slot) / 4, play: { [name]: Object.keys(notes).map((pitch) => `${pitch}:${hold} r:${slot - hold}`).join(' ') } } }, form: 'A', mix: { loudness: -22 } }
    writeFileSync(join(work, `${name}.json`), JSON.stringify({ piece }))
    execFileSync(liveMix, ['make-music', join(work, `${name}.json`), '--out', work])
    const all = decode(join(work, name, `${name}@1.wav`))
    rows = Object.keys(notes).map((_, i) => all.slice(i * slot * RATE, (i + 1) * slot * RATE))
  }
  const whole = rows.flatMap((row) => [...note(row, seconds)])
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', RATE, '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '64k', join(here, `${name}.mp3`)], { input: Buffer.from(new Float32Array(whole).buffer) })
}
rmSync(work, { recursive: true })
