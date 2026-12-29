import { describe, expect, it } from 'vitest'
import type { Frame } from './ear'
import { LOWEST, onKeys } from './keys'
import { JOY, NOTHING_CAME, PACE, POP, PUZZLED, Play, QUIET_AFTER_SONG, THINKS, freshMemory, type Event, type Memory } from './play'
import { deserialize, serialize } from './save'

const TUNE = onKeys([60, 64, 64, 67].map((midi, i) => ({ midi, at: i * 0.5, long: 0.4 })))
const memory = (change: Partial<Memory> = {}): Memory => ({ ...freshMemory(), shown: true, ...change })
const STEP = 1 / 60

function run(play: Play, seconds: number, each: (events: Event[]) => void = () => {}): Event[] {
  const all: Event[] = []
  for (let t = 0; t < seconds; t += STEP) {
    play.advance(STEP)
    const events = play.events.splice(0)
    each(events)
    all.push(...events)
  }
  return all
}
/** Sings into the open horn. */
function sing(play: Play, midis: readonly number[], long = 0.4): void {
  let at = 10
  const frame = (f: Omit<Frame, 'at'>) => { play.hear({ at, ...f }); play.advance(STEP); at += STEP }
  for (const midi of midis) {
    for (let t = 0; t < long; t += STEP) frame({ midi, loud: 0.1, now: 0.1 })
    for (let t = 0; t < 0.1; t += STEP) frame({ midi: null, loud: 0.001, now: 0.001 })
  }
}
const types = (events: readonly Event[]) => events.map((e) => e.type)
const lights = (events: readonly Event[]) => events.flatMap((e) => (e.type === 'key' && e.by === 'light' ? [e.key] : []))
function sang(midis: readonly number[]): Play {
  const play = new Play(memory())
  play.tapHorn()
  play.listen()
  run(play, POP + 0.1)
  sing(play, midis)
  play.tapHorn()
  return play
}

describe('singing', () => {
  it('asks for the microphone on the tap and not before, and lets go of it on the next', () => {
    const play = new Play(memory())
    expect(types(run(play, 5))).toEqual([])
    play.tapHorn()
    expect(types(play.events.splice(0))).toEqual(['open', 'ask'])
    play.listen()
    run(play, POP + 0.1)
    sing(play, [60, 62])
    play.tapHorn()
    expect(types(play.events)).toEqual(['hush', 'shut', 'think'])
    expect(play.phase).toBe('thinking')
    expect(play.changed).toBe(true)
  })
  it('thinks, and then lights what was sung, in its order', () => {
    const play = sang([60, 64, 67, 64])
    expect(play.memory.tune.map((s) => s.key)).toEqual([0, 4, 7, 4])
    expect(lights(run(play, THINKS - 0.1))).toEqual([])
    expect(lights(run(play, 12))).toEqual([0, 4, 7, 4])
    expect(play.phase).toBe('turn')
    expect(play.lit).toBe(0)
  })
  it('leaves the horn\'s own pop out of the song', () => {
    const play = new Play(memory())
    play.tapHorn()
    play.listen()
    play.hear({ at: 1, midi: 70, loud: 0.3, now: 0.3 })
    expect(play.sang).toBe(false)
  })
  it('is puzzled by nothing, and keeps the song from before', () => {
    const play = new Play(memory({ tune: TUNE, step: 1 }))
    play.tapHorn()
    play.listen()
    run(play, 2)
    play.tapHorn()
    expect(types(play.events.splice(0))).toContain('puzzled')
    run(play, PUZZLED + 0.1)
    expect(play.phase).toBe('turn')
    expect(play.lit).toBe(TUNE[1].key)
  })
  it('shuts by itself when the child has forgotten it', () => {
    const quiet = new Play(memory())
    quiet.tapHorn(); quiet.listen()
    run(quiet, NOTHING_CAME + 1)
    expect(quiet.phase).not.toBe('listening')
    const sung = new Play(memory())
    sung.tapHorn(); sung.listen()
    run(sung, POP + 0.1)
    sing(sung, [60, 62])
    run(sung, QUIET_AFTER_SONG - 1)
    expect(sung.phase).toBe('listening')
    run(sung, 1.2)
    expect(sung.phase).toBe('thinking')
  })
  it('takes a second tap for a no while the microphone is still being asked about', () => {
    const play = new Play(memory())
    play.tapHorn()
    run(play, 1)
    play.tapHorn()
    expect(types(play.events)).toContain('hush')
    play.listen()
    expect(play.phase).toBe('rest')
  })
  it('is not shut by a second finger, or by a small one that taps twice', () => {
    const play = new Play(memory())
    play.tapHorn(); play.tapHorn()
    expect(play.phase).toBe('asking')
    play.listen()
    run(play, 0.3)
    play.tapHorn()
    expect(play.phase).toBe('listening')
    run(play, 0.3)
    play.tapHorn()
    expect(play.phase).toBe('puzzled')
  })
  it('lets the bird sing when there is no microphone, another tune each time', () => {
    const play = new Play(memory()), tunes: number[][] = []
    for (let i = 0; i < 2; i++) {
      play.tapHorn()
      play.birdSings()
      const events = run(play, 8)
      tunes.push(events.flatMap((e) => (e.type === 'bird' ? [e.key] : [])))
      expect(play.memory.tune.map((s) => s.key)).toEqual(tunes[i])
      expect(tunes[i].length).toBeGreaterThan(2)
      run(play, 14)
      expect(play.phase).toBe('turn')
    }
    expect(tunes[0]).not.toEqual(tunes[1])
  })
})

describe('the lights and the lever', () => {
  const lasts = (lever: number): number => {
    const play = new Play(memory({ tune: TUNE, lever }))
    play.replay()
    let t = 0
    const lit: number[] = []
    while (play.phase === 'lights') {
      play.advance(STEP)
      t += STEP
      if (play.events.splice(0).some((e) => e.type === 'key')) lit.push(t)
    }
    return lit[lit.length - 1] - lit[0]
  }
  it('go as fast as was sung at the top, and three times as slowly at the bottom', () => {
    expect(PACE).toEqual([1, 3])
    expect(lasts(1) / lasts(0)).toBeCloseTo(3, 1)
    expect(lasts(0.5)).toBeGreaterThan(lasts(0.2))
  })
  it('go dark between two lights on one key', () => {
    const play = new Play(memory({ tune: TUNE })), seen: (number | null)[] = []
    play.replay()
    run(play, 9, () => { if (play.phase === 'lights' && seen[seen.length - 1] !== play.lit) seen.push(play.lit) })
    expect(seen).toEqual([null, 0, 4, null, 4, 7])
  })
  it('show what is left once more when the lever is pulled while a key waits, and not when it was only touched', () => {
    const play = new Play(memory({ tune: TUNE }))
    play.press(0)
    play.grabLever(); play.pullLever(0.37); play.dropLever()
    expect(play.phase).toBe('turn')
    play.grabLever(); play.pullLever(1); play.dropLever()
    expect(play.phase).toBe('lights')
    expect(lights(run(play, 9))).toEqual([4, 4, 7])
    expect(play.lit).toBe(4)
  })
  it('count for who plays along with all of them', () => {
    const play = new Play(memory({ tune: TUNE }))
    play.replay()
    const events = run(play, 9, () => { if (play.phase === 'lights' && play.lit !== null && play.litFor > 0.2 && play.litFor < 0.2 + STEP) play.press(play.lit) })
    expect(types(events)).toContain('hurray')
    expect(play.memory.done).toBe(true)
  })
  it('count until the next one comes on, also in the dark between two on one key', () => {
    const play = new Play(memory({ tune: onKeys([60, 60, 60].map((midi, i) => ({ midi, at: i * 0.5, long: 0.4 }))), lever: 0 }))
    play.replay()
    let since = 9
    const events = run(play, 4, (now) => {
      since = lights(now).length ? 0 : since + STEP
      if (since >= 0.4 && since < 0.4 + STEP) play.press(0)
    })
    expect(types(events)).toContain('hurray')
  })
  it('wait for who misses one', () => {
    const play = new Play(memory({ tune: TUNE }))
    play.replay()
    run(play, 1)
    play.press(play.lit!)
    run(play, 9)
    expect(play.phase).toBe('turn')
    expect(play.lit).toBe(0)
  })
})

describe('the child\'s turn', () => {
  it('waits as long as it takes, sounds a wrong key without a word about it, and moves on at the right one', () => {
    const play = new Play(memory({ tune: TUNE }))
    run(play, 120)
    expect(play.lit).toBe(0)
    play.press(5)
    expect(play.events.splice(0)).toEqual([{ type: 'key', key: 5, by: 'child' }])
    expect(play.lit).toBe(0)
    for (const { key } of TUNE) { expect(play.lit).toBe(key); play.press(key) }
    expect(types(play.events.splice(0))).toEqual(['key', 'key', 'key', 'key', 'hurray'])
    // The bird sings the end of it after the child.
    expect(run(play, JOY + 0.1).flatMap((e) => (e.type === 'bird' ? [e.key] : []))).toEqual([4, 4, 7])
    expect(play.phase).toBe('rest')
    expect(play.lit).toBeNull()
    play.replay()
    expect(play.phase).toBe('lights')
  })
  it('lets the keys play with nothing sung', () => {
    const play = new Play(memory())
    play.press(3); play.press(7)
    expect(play.events).toHaveLength(2)
    expect(play.phase).toBe('rest')
  })
})

describe('put away', () => {
  it('while it listens: the microphone goes off and what was heard is kept', () => {
    const play = new Play(memory())
    play.tapHorn(); play.listen()
    run(play, POP + 0.1)
    sing(play, [60, 65])
    play.events.length = 0
    play.putAway()
    expect(types(play.events)).toContain('hush')
    expect(play.memory.tune.map((s) => s.key)).toEqual([0, 5])
  })
  it('at any moment and opened again: the song and the place in it are there, and no scene plays again', () => {
    const play = new Play(memory({ tune: TUNE }))
    play.press(0)
    const again = new Play(deserialize(JSON.parse(JSON.stringify(serialize(play.memory)))))
    expect(again.memory).toEqual(play.memory)
    expect([again.phase, again.lit]).toEqual(['turn', 4])
  })
  it('reads whatever it is given', () => {
    for (const raw of [null, 3, 'x', [], {}, { v: 1 }, { v: 9, tune: [[1, 0, 1]] }, { v: 1, tune: [[1, 0, 1], [99, 0, 1]], step: 7, lever: 'a', songs: -1 }, { v: 1, tune: [[1, 0, 1]], step: 5 }, { v: 1, tune: 'no', done: true }]) {
      const play = new Play(deserialize(raw))
      run(play, 1)
      play.press(1)
      expect(play.memory.tune.every((s) => s.key < 20)).toBe(true)
    }
    expect(deserialize({ v: 1, tune: [[1, 0, 1]], step: 1 }).done).toBe(true)
  })
})

describe('the first showing', () => {
  it('plays one whole round with the game\'s own rules, saves nothing of it, and is not shown again', () => {
    const play = new Play(freshMemory())
    const events = run(play, 25, () => { expect(play.kept).toEqual({ ...freshMemory(), shown: true }) })
    expect(play.changed).toBe(true)
    expect(types(events)).not.toContain('ask')
    expect(types(events)).toContain('hurray')
    expect(events.filter((e) => e.type === 'key' && e.by === 'right')).toHaveLength(3)
    expect([play.showing, play.phase, play.memory.shown, play.memory.tune.length, play.hand]).toEqual([false, 'rest', true, 0, null])
    expect(new Play(play.memory).showing).toBe(false)
  })
  it('gives way to a finger at any moment, and the finger counts', () => {
    for (let t = 0; t < 16; t += 0.7) {
      const play = new Play(freshMemory())
      run(play, t)
      play.touch()
      play.tapHorn()
      expect(play.phase, `after ${t} s`).toBe('asking')
      expect(play.memory.tune).toEqual([])
      expect(play.changed).toBe(true)
    }
  })
  it('is not shown again to who left in the middle', () => {
    const play = new Play(freshMemory())
    run(play, 9)
    play.putAway()
    const again = new Play(deserialize(serialize(play.kept)))
    expect([again.showing, again.phase, again.memory.tune.length]).toEqual([false, 'rest', 0])
  })
  it('is over before a child has gone', () => {
    const play = new Play(freshMemory())
    let t = 0
    while (play.showing) { play.advance(STEP); t += STEP }
    expect(t).toBeLessThan(20)
  })
})

it('points at the horn, or at the key that waits', () => {
  expect(new Play(memory()).next).not.toBeNull()
  const play = new Play(memory({ tune: TUNE }))
  expect(play.next).not.toEqual(new Play(memory()).next)
  expect(LOWEST).toBe(60)
})
