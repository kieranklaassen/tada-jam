import { describe, expect, it, vi } from 'vitest'
import { Mic, type AskFor } from './mic'
import { WINDOW } from './pitch'

function stream() {
  const track = { stop: vi.fn(), readyState: 'live' }
  return { track, stream: { getTracks: () => [track] } as unknown as MediaStream }
}
function sound() {
  const node = () => ({ connect: vi.fn((to: unknown) => to), disconnect: vi.fn(), gain: { value: 1 }, context: context })
  const context = {
    currentTime: 1, sampleRate: 48000, destination: {},
    createMediaStreamSource: vi.fn(node), createGain: vi.fn(node),
    createAnalyser: vi.fn(() => ({ ...node(), fftSize: 0, context, getFloatTimeDomainData: (out: Float32Array) => { for (let i = 0; i < out.length; i++) out[i] = 0.3 * Math.sin((2 * Math.PI * 440 * i) / 48000) } })),
  }
  return context
}
const asContext = (context: unknown) => context as AudioContext

describe('the microphone', () => {
  it('is not asked for until it is to listen, and then for sound alone, as it is', async () => {
    const { stream: s } = stream(), ask = vi.fn<AskFor>(async () => s), mic = new Mic(ask), context = sound()
    expect(ask).not.toHaveBeenCalled()
    expect(await mic.listen(() => asContext(context))).toBe(true)
    expect(ask.mock.calls[0][0]).toEqual({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false })
    const heard = mic.read()!
    expect(heard.midi).toBeCloseTo(69, 1)
    // The same moment is not heard twice.
    expect(mic.read()).toBeNull()
    expect(WINDOW).toBe(2048)
  })
  it('is let go of when it shuts', async () => {
    const { track, stream: s } = stream(), mic = new Mic(async () => s)
    await mic.listen(() => asContext(sound()))
    mic.shut()
    expect(track.stop).toHaveBeenCalledTimes(1)
    expect(mic.open).toBe(false)
    expect(mic.read()).toBeNull()
  })
  it('is let go of when the answer comes after it was shut', async () => {
    const { track, stream: s } = stream()
    let answer = (_: MediaStream) => {}
    const mic = new Mic(() => new Promise((resolve) => { answer = resolve })), listening = mic.listen(() => asContext(sound()))
    mic.shut()
    answer(s)
    expect(await listening).toBeNull()
    expect(track.stop).toHaveBeenCalledTimes(1)
    expect(mic.open).toBe(false)
  })
  it('comes in through the sound there is when the answer comes', async () => {
    let now = sound(), answer = (_: MediaStream) => {}
    const fresh = sound(), mic = new Mic(() => new Promise((resolve) => { answer = resolve })), listening = mic.listen(() => asContext(now))
    now = fresh
    answer(stream().stream)
    expect(await listening).toBe(true)
    expect(fresh.createMediaStreamSource).toHaveBeenCalledTimes(1)
  })
  it('knows when the device took it away', async () => {
    const { track, stream: s } = stream(), mic = new Mic(async () => s)
    expect(mic.lost).toBe(false)
    await mic.listen(() => asContext(sound()))
    expect(mic.lost).toBe(false)
    track.readyState = 'ended'
    expect(mic.lost).toBe(true)
  })
  it('moves along when sound is built anew, and its clock goes on', async () => {
    const { track, stream: s } = stream(), mic = new Mic(async () => s), old = sound(), fresh = { ...sound(), currentTime: 0.1, state: 'running' }
    fresh.createAnalyser = vi.fn(() => ({ ...sound().createAnalyser(), context: fresh })) as never
    old.currentTime = 7
    await mic.listen(() => asContext(old))
    expect(mic.read()!.at).toBe(7)
    mic.follow(asContext(fresh))
    fresh.currentTime = 0.2
    expect(mic.read()!.at).toBeCloseTo(7.1)
    expect(track.stop).not.toHaveBeenCalled()
  })
  it('says so when there is none, when somebody says no, and when the sound card will not', async () => {
    expect(await new Mic(null).listen(() => asContext(sound()))).toBe(false)
    expect(await new Mic(async () => { throw new Error('no') }).listen(() => asContext(sound()))).toBe(false)
    expect(await new Mic(async () => stream().stream).listen(() => null)).toBe(false)
    const { track, stream: s } = stream(), broken = { ...sound(), createMediaStreamSource: () => { throw new Error('no') } }
    expect(await new Mic(async () => s).listen(() => asContext(broken))).toBe(false)
    expect(track.stop).toHaveBeenCalledTimes(1)
  })
})
