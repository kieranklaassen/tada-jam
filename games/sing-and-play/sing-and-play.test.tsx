// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CartridgeContext } from '../types'
import { HORN } from './layout'
import { singAndPlayCartridge } from './sing-and-play'

// The whole game in a page of its own, with a sound card and a microphone made here: what the parts do to each other.

/** Takes every call and gives back something that takes every call. */
const anything = (own: Record<string, unknown> = {}): never => new Proxy(own, { get: (o, k: string) => (k in o ? o[k] : k === 'then' ? undefined : () => anything()), set: (o, k: string, v) => { o[k] = v; return true } }) as never

const { Mount } = singAndPlayCartridge
let contexts: FakeContext[] = []
/** What is being sung, in hertz, or null. */
let singing: number | null = null
class FakeContext {
  state = 'running'
  sampleRate = 48000
  currentTime = 0
  destination = {}
  constructor() { contexts.push(this) }
  private node(own: object = {}) {
    const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} })
    return { context: this, gain: param(), threshold: param(), playbackRate: param(), connect: (to: unknown) => to, disconnect() {}, start() {}, stop() {}, ...own }
  }
  createGain() { return this.node() }
  createDynamicsCompressor() { return this.node() }
  createBufferSource() { return this.node() }
  createMediaStreamSource() { return this.node() }
  createAnalyser() {
    return this.node({ getFloatTimeDomainData: (out: Float32Array) => { for (let i = 0; i < out.length; i++) out[i] = singing === null ? 0 : 0.2 * Math.sin((2 * Math.PI * singing * i) / 48000) } })
  }
  resume() { this.state = 'running'; return Promise.resolve() }
  suspend() { this.state = 'suspended'; return Promise.resolve() }
  close() { this.state = 'closed'; return Promise.resolve() }
}

let root: Root, box: HTMLElement, frames: FrameRequestCallback[], now: number, saved: { tune: unknown[]; shown: boolean } | null
let track: { stop: ReturnType<typeof vi.fn>; readyState: string }, answer: (yes: boolean) => void
const context = (attended = true): CartridgeContext => ({
  childNickname: '', childAge: null, language: 'en', theme: '', status: 'ready', attention: { attended },
  storage: { load: async () => ({ v: 1, tune: [], shown: true }) as never, save: (state) => { saved = JSON.parse(JSON.stringify(state)) }, flush: async () => {} },
})
const settle = () => act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve() })
async function run(seconds: number) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    now += 1000 / 60
    for (const c of contexts) if (c.state === 'running') c.currentTime += 1 / 60
    const due = frames.splice(0)
    for (const frame of due) frame(now)
  }
  await settle()
}
const finger = (type: string, id = 1) => box.firstElementChild!.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX: HORN.x, clientY: HORN.y }), { pointerId: id }))
const tapHorn = async () => { finger('pointerdown'); finger('pointerup'); await settle() }

beforeEach(async () => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  contexts = []; frames = []; now = 1000; saved = null; singing = null
  track = { stop: vi.fn(() => { track.readyState = 'ended' }), readyState: 'live' }
  vi.stubGlobal('AudioContext', FakeContext)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f))
  vi.stubGlobal('cancelAnimationFrame', () => { frames = [] })
  window.matchMedia = (() => ({ matches: true })) as never
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => anything()) as never)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1180)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(820)
  Element.prototype.setPointerCapture = () => {}
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: () => new Promise((yes, no) => { answer = (ok) => (ok ? yes({ getTracks: () => [track] }) : no(new Error('no'))) }) } })
  box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  await act(async () => { root.render(<Mount ctx={context()} />) })
  await settle()
  await run(0.1)
})
afterEach(async () => {
  await act(async () => { root.unmount() })
  box.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
async function sing(...hertz: number[]) {
  for (const hz of hertz) { singing = hz; await run(0.4); singing = null; await run(0.12) }
}

describe('the game in its page', () => {
  it('keeps what was sung when the child goes home in the middle of it, and lets go of the microphone', async () => {
    await tapHorn(); answer(true); await settle(); await run(0.5)
    await sing(262, 330)
    await act(async () => { root.unmount() })
    root = createRoot(box)
    expect(saved?.tune).toHaveLength(2)
    expect(track.stop).toHaveBeenCalled()
  })
  it('goes on listening when sound was interrupted and built anew', async () => {
    await tapHorn(); answer(true); await settle(); await run(0.5)
    await sing(262, 330)
    contexts[contexts.length - 1].state = 'interrupted'
    await run(0.1)
    expect(contexts[contexts.length - 1].state).toBe('running')
    await sing(392)
    await tapHorn()
    expect(saved?.tune).toHaveLength(3)
  })
  it('lets go of a microphone that is given after the game was put away', async () => {
    await tapHorn()
    await act(async () => { root.render(<Mount ctx={context(false)} />) })
    answer(true)
    await settle()
    expect(track.stop).toHaveBeenCalledTimes(1)
  })
  it('keeps the song so far when the device takes the microphone away', async () => {
    await tapHorn(); answer(true); await settle(); await run(0.5)
    await sing(262, 330)
    track.readyState = 'ended'
    await run(0.1)
    expect(saved?.tune).toHaveLength(2)
  })
  it('is opened once by two fingers', async () => {
    finger('pointerdown', 1); finger('pointerdown', 2); await settle()
    answer(true); await settle(); await run(0.5)
    expect(track.stop).not.toHaveBeenCalled()
    await sing(262)
    await tapHorn()
    expect(saved?.tune).toHaveLength(1)
  })
  it('has the bird sing when somebody says no', async () => {
    await tapHorn(); answer(false); await settle(); await run(8)
    expect(saved?.tune.length).toBeGreaterThan(2)
  })
})
