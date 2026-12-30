// Makes sounds.mp3 from what the two Kkfonie files beside it play. Run by hand when a sound changes; what it writes is
// committed. README.md says what has to be there first.
//
//   node games/sing-and-play/sound/make-sounds.mjs <kkf>
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { FRIENDS, LEAD, PIANO_KEYS, PIANO_SECONDS, layOut } from './clips.ts'

const [kkf] = process.argv.slice(2)
const here = import.meta.dirname
const RATE = 44100
const APART = 3

function play(name, seconds) {
  execFileSync(kkf, ['render', join(here, `${name}.kkf`), String(seconds)], { cwd: here, stdio: ['ignore', 'ignore', 'inherit'] })
  const bytes = execFileSync('ffmpeg', ['-v', 'error', '-i', join(here, 'build', name, 'render.wav'), '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 })
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4)
}

/** One sound cut out from `from` for `seconds`, brought to a loudness, faded at its end. */
function cut(samples, from, seconds, loudness, start = 0) {
  const out = samples.slice(Math.round(from * RATE) + start, Math.round((from + seconds) * RATE) + start)
  const heard = out.subarray(0, Math.round(0.35 * RATE))
  const level = Math.sqrt(heard.reduce((sum, x) => sum + x * x, 0) / heard.length)
  const peak = out.reduce((most, x) => Math.max(most, Math.abs(x)), 0)
  const gain = Math.min(loudness / level, 0.85 / peak), fade = Math.min(0.3, seconds / 3) * RATE
  return out.map((x, i) => x * gain * Math.min(1, (out.length - i) / fade))
}

const piano = play('piano', PIANO_KEYS.length * APART), friends = play('friends', 14)
const whole = new Float32Array(Math.ceil(layOut().seconds * RATE))
let at = 0
const put = (clip, seconds) => { whole.set(clip, Math.round((at + LEAD) * RATE)); at += LEAD + seconds }
PIANO_KEYS.forEach((_, i) => {
  const slot = piano.subarray(Math.round(i * APART * RATE), Math.round((i + 1) * APART * RATE))
  const peak = slot.reduce((most, x) => Math.max(most, Math.abs(x)), 0)
  // A key answers the finger: what comes before the hammer lands is left out.
  const strike = Math.max(0, slot.findIndex((x) => Math.abs(x) > peak * 0.03) - Math.round(0.003 * RATE))
  put(cut(piano, i * APART, PIANO_SECONDS, 0.14, strike), PIANO_SECONDS)
})
for (const { from, seconds } of Object.values(FRIENDS)) put(cut(friends, from, seconds, 0.1), seconds)
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '56k', join(here, 'sounds.mp3')], { input: Buffer.from(whole.buffer) })
