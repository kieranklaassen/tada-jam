// template: cartridge/audio.test.ts v3
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameAudio, type Voice } from './audio'

/** Any sound: one source. */
const tick: Voice = (context, out, at) => {
  const source = context.createBufferSource()
  source.connect(out)
  source.start(at)
}

type Answer = 'refuse' | 'wait' | 'run'

/**
 * A stubbed AudioContext. Each context answers `resume()` from its own script,
 * in order: 'refuse' rejects and stays suspended, 'wait' leaves the promise
 * open until the context starts, 'run' starts it. Past the end of the script
 * it runs. As in a browser, `suspend()` leaves the state at 'running' until
 * its promise settles. `attempts` counts every context the game tried to
 * build, including the ones that threw. `nodes` holds every node any context
 * made, in order, each with what it was connected to and whether it has been
 * disconnected, and a source with when it was started; a parameter keeps the
 * last value it was set to.
 */
function fakeAudio(scripts: Answer[][] = [], options: { broken?: boolean } = {}) {
  const made = { contexts: [] as { state: string }[], attempts: 0, closed: 0, voices: 0, nodes: [] as FakeNode[], noises: [] as Float32Array[] }
  const param = () => {
    const self = { value: 1, rampedTo: null as number | null, setValueAtTime: (value: number) => void (self.value = value), linearRampToValueAtTime: (value: number) => void (self.rampedTo = value), exponentialRampToValueAtTime: (value: number) => void (self.rampedTo = value) }
    return self
  }
  const node = () => {
    const self = {
      gain: param(), frequency: param(), threshold: param(), Q: param(), type: '', buffer: null as unknown, loop: false, onended: null as unknown,
      to: null as unknown, disconnected: false, startedAt: null as number | null,
      connect: (next: unknown) => (self.to = next),
      disconnect: () => void (self.disconnected = true),
      start: (at?: number) => {
        self.startedAt = at ?? null
        return made.voices++
      },
      stop: () => {},
    }
    made.nodes.push(self)
    return self
  }
  type FakeNode = ReturnType<typeof node>
  class FakeContext {
    readonly destination = node()
    readonly currentTime = 0
    readonly sampleRate = 8000
    state = 'suspended'
    private readonly script: Answer[]
    private readonly waiting: (() => void)[] = []
    constructor() {
      made.attempts += 1
      if (options.broken) throw new Error('no audio here')
      this.script = scripts[made.contexts.length] ?? []
      made.contexts.push(this)
    }
    createGain = node
    createDynamicsCompressor = node
    createOscillator = node
    createBufferSource = node
    createBiquadFilter = node
    createBuffer(_channels: number, length: number) {
      const data = new Float32Array(length)
      made.noises.push(data)
      return { getChannelData: () => data }
    }
    resume() {
      const answer = this.script.shift()
      if (answer === 'refuse') return Promise.reject(new Error('not allowed yet'))
      if (answer === 'wait') return new Promise<void>((resolve) => this.waiting.push(resolve))
      this.state = 'running'
      for (const resolve of this.waiting.splice(0)) resolve()
      return Promise.resolve()
    }
    suspend() {
      return Promise.resolve().then(() => {
        if (this.state === 'running') this.state = 'suspended'
      })
    }
    close() {
      made.closed += 1
      this.state = 'closed'
      return Promise.resolve()
    }
  }
  vi.stubGlobal('window', { AudioContext: FakeContext })
  return made
}

/** Lets the stubbed context's promises settle. */
const answered = async (): Promise<void> => {
  for (let i = 0; i < 4; i++) await Promise.resolve()
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the unlock', () => {
  it('that fails on touch-down succeeds on the lift, and the touch is heard once', async () => {
    fakeAudio([['refuse', 'run']])
    const audio = new GameAudio()
    let played = 0
    audio.touchDown()
    audio.play(() => played++)
    await answered()
    expect(played).toBe(0)
    audio.touchUp()
    await answered()
    expect(played).toBe(1)
    audio.touchDown()
    audio.touchUp()
    await answered()
    expect(played).toBe(1)
  })

  it('keeps the first finger\'s sound when a second finger or a palm lands inside the touch', async () => {
    fakeAudio([['refuse', 'refuse', 'run']])
    const audio = new GameAudio()
    let played = 0
    audio.touchDown()
    audio.play(() => played++)
    audio.touchDown()
    await answered()
    expect(played).toBe(0)
    audio.touchUp()
    await answered()
    expect(played).toBe(1)
  })

  it('keeps holding the first finger\'s sounds when a second finger or a palm lifts inside the touch', async () => {
    fakeAudio([['refuse', 'refuse', 'refuse', 'run']])
    const audio = new GameAudio()
    const heard: string[] = []
    audio.touchDown()
    audio.touchDown()
    audio.touchUp()
    await answered()
    audio.play(() => heard.push('rub'))
    audio.touchUp()
    await answered()
    expect(heard).toEqual(['rub'])
  })

  it('ends its touch when the game rests, so a sound made after the wake and outside a touch is not held', async () => {
    fakeAudio([['refuse', 'refuse', 'run']])
    const audio = new GameAudio()
    let played = 0
    audio.touchDown()
    await answered()
    audio.setActive(false)
    audio.setActive(true)
    await answered()
    audio.play(() => played++)
    // The old touch's lift arrives late, or never: either way it has nothing to release.
    audio.touchUp()
    await answered()
    expect(played).toBe(0)
  })

  it('that is left unanswered on touch-down and lands on the lift plays the touch once, not twice', async () => {
    fakeAudio([['wait', 'run']])
    const audio = new GameAudio()
    let played = 0
    audio.touchDown()
    audio.play(() => played++)
    await answered()
    expect(played).toBe(0)
    audio.touchUp()
    await answered()
    expect(played).toBe(1)
  })

  it('plays the lift\'s own sound when the game plays it just before the lift is reported', async () => {
    fakeAudio([['refuse', 'run']])
    const audio = new GameAudio()
    const heard: string[] = []
    audio.touchDown()
    audio.play(() => heard.push('press'))
    audio.play(() => heard.push('tap'))
    audio.touchUp()
    await answered()
    expect(heard).toEqual(['tap'])
  })

  it('that lands on touch-down plays that touch at once, and later sounds as they come', async () => {
    fakeAudio()
    const audio = new GameAudio()
    let played = 0
    audio.touchDown()
    audio.play(() => played++)
    await answered()
    expect(played).toBe(1)
    audio.touchUp()
    await answered()
    audio.play(() => played++)
    expect(played).toBe(2)
  })

  it('that is refused on the lift too drops the sound, so it is never heard late', async () => {
    fakeAudio([['refuse', 'refuse', 'run']])
    const audio = new GameAudio()
    let played = 0
    audio.touchDown()
    audio.play(() => played++)
    audio.touchUp()
    await answered()
    audio.touchDown()
    await answered()
    expect(played).toBe(0)
  })

  it('never holds a sound made outside a touch before the first one', async () => {
    fakeAudio()
    const audio = new GameAudio()
    let played = 0
    audio.play(() => played++)
    audio.touchDown()
    await answered()
    expect(played).toBe(0)
  })
})

describe('the context', () => {
  it('is rebuilt on the next touch when WebKit left it interrupted', async () => {
    const made = fakeAudio()
    const audio = new GameAudio()
    audio.touchDown()
    audio.touchUp()
    await answered()
    made.contexts[0].state = 'interrupted'
    let played = 0
    audio.touchDown()
    audio.play(() => played++)
    await answered()
    expect(made.contexts).toHaveLength(2)
    expect(made.closed).toBe(1)
    expect(played).toBe(1)
  })

  it('that cannot be built never stops the touch, and is not retried on every tap', () => {
    const made = fakeAudio([], { broken: true })
    const audio = new GameAudio()
    expect(() => audio.touchDown()).not.toThrow()
    expect(() => audio.play(tick)).not.toThrow()
    expect(() => audio.touchUp()).not.toThrow()
    audio.touchDown()
    audio.touchUp()
    expect(made.attempts).toBe(1)
    expect(made.contexts).toHaveLength(0)
  })

  it('is silent from the moment the game rests, and sounds again when it wakes', async () => {
    const made = fakeAudio()
    const audio = new GameAudio()
    audio.touchDown()
    audio.touchUp()
    await answered()
    audio.setActive(false)
    // The browser has not suspended the context yet; a sound the game plays as it goes to rest is still not heard.
    expect(made.contexts[0].state).toBe('running')
    audio.play(tick)
    expect(made.voices).toBe(0)
    await answered()
    expect(made.contexts[0].state).toBe('suspended')
    audio.play(tick)
    expect(made.voices).toBe(0)
    audio.setActive(true)
    await answered()
    audio.play(tick)
    expect(made.voices).toBe(1)
  })

  it('forgets a sound held from a refused touch-down when the game rests, so a lift after the rest plays nothing', async () => {
    fakeAudio([['refuse', 'refuse', 'run']])
    const audio = new GameAudio()
    let played = 0
    audio.touchDown()
    audio.play(() => played++)
    await answered()
    audio.setActive(false)
    audio.setActive(true)
    await answered()
    audio.touchUp()
    await answered()
    expect(played).toBe(0)
    // The context did start on that lift: a sound played now is heard.
    audio.play(() => played++)
    expect(played).toBe(1)
  })

  it('falls silent at once when the piano is to listen, and what comes after is heard', async () => {
    const made = fakeAudio(), audio = new GameAudio()
    audio.touchDown()
    await answered()
    let first: unknown, second: unknown
    audio.play((_, out) => { first = out })
    audio.hush()
    audio.play((_, out) => { second = out })
    expect((first as { gain: { rampedTo: number } }).gain.rampedTo).toBe(0)
    expect(second).not.toBe(first)
    expect((second as { gain: { rampedTo: number | null } }).gain.rampedTo).toBeNull()
    expect(made.contexts).toHaveLength(1)
  })

  it('wakes without a touch where the browser allows it, and asks only once at a time', async () => {
    const made = fakeAudio([['wait', 'run']]), audio = new GameAudio()
    audio.wake(); audio.wake()
    expect(made.contexts).toHaveLength(1)
    let played = 0
    audio.touchDown()
    audio.play(() => played++)
    await answered()
    expect(played).toBe(1)
  })

  it('is closed on dispose', async () => {
    const made = fakeAudio()
    const audio = new GameAudio()
    audio.touchDown()
    await answered()
    audio.dispose()
    expect(made.closed).toBe(1)
  })
})
