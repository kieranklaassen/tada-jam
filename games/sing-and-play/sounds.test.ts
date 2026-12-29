import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { KEYS } from './keys'
import { birdNote, friend, pianoKey } from './sounds'
import { FRIENDS, LEAD, layOut, type Friend } from './sound/clips'

const read = (name: string) => readFileSync(join(import.meta.dirname, 'sound', name))

describe('the sounds', () => {
  it('stand one after the other in a file as long as all of them', () => {
    const { piano, friends, seconds } = layOut()
    const clips = [...piano, ...Object.values(friends)].sort((a, b) => a.from - b.from)
    clips.forEach((clip, i) => { if (i) expect(clip.from).toBeCloseTo(clips[i - 1].from + clips[i - 1].seconds + LEAD) })
    // 56 kbit a second, and what an mp3 adds at its ends.
    expect(read('sounds.mp3').length / 7000).toBeGreaterThan(seconds - 0.1)
    expect(read('sounds.mp3').length / 7000).toBeLessThan(seconds + 0.6)
  })
  it('play every key from one that was made, at most a semitone away', () => {
    const pitches = Array.from({ length: KEYS }, (_, key) => pianoKey(key))
    for (const { rate } of pitches) expect(Math.abs(12 * Math.log2(rate))).toBeLessThan(1.001)
    expect(new Set(pitches.map((p) => `${p.clip.from} ${p.rate}`)).size).toBe(KEYS)
  })
  it('sing every note of the bird, and have all the friends', () => {
    for (let key = 0; key <= 12; key++) expect(Math.abs(12 * Math.log2(birdNote(key, 0.4).rate))).toBeLessThan(5)
    for (const name of Object.keys(FRIENDS) as Friend[]) expect(friend(name).seconds).toBeGreaterThan(0.3)
  })
  it('are all written in Kkfonie, without a comment', () => {
    for (const file of ['piano.kkf', 'friends.kkf']) expect(read(file).toString()).not.toMatch(/\/\/|\/\*/)
  })
})
