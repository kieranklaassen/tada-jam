import { afterEach, describe, expect, it, vi } from 'vitest'
import { afterEveryFrame, canBeCopied, gatherFrames } from './frames'

class FakeGl {
  constructor(readonly canvas: object) {}
  clear(_mask: number) {}
}

/** A page whose frames come when told, with one kind of WebGL. */
function fakePage() {
  const asked: FrameRequestCallback[] = [], reported: unknown[] = []
  const page = {
    requestAnimationFrame: (call: FrameRequestCallback) => asked.push(call),
    cancelAnimationFrame: (_: number) => {},
    reportError: (error: unknown) => void reported.push(error),
    WebGL2RenderingContext: FakeGl,
  }
  gatherFrames(page as unknown as Window & typeof globalThis)
  return { page, asked, reported, frame: () => asked.splice(0).forEach((call) => call(16)) }
}

let stop = () => {}
afterEach(() => stop())

describe('the frames of a page', () => {
  it('runs what follows once, after all that was asked of the frame', () => {
    const { page, asked, frame } = fakePage(), told: string[] = []
    stop = afterEveryFrame(() => void told.push('after'))
    page.requestAnimationFrame(() => { told.push('a'); page.requestAnimationFrame(() => void told.push('a again')) })
    page.requestAnimationFrame(() => void told.push('b'))
    expect(asked).toHaveLength(1)
    frame()
    expect(told).toEqual(['a', 'b', 'after'])
    frame()
    expect(told).toEqual(['a', 'b', 'after', 'a again', 'after'])
  })

  it('leaves out what was called off, also by another of the same frame', () => {
    const { page, frame } = fakePage(), told: string[] = []
    page.cancelAnimationFrame(page.requestAnimationFrame(() => void told.push('early')))
    let late = 0
    page.requestAnimationFrame(() => page.cancelAnimationFrame(late))
    late = page.requestAnimationFrame(() => void told.push('late'))
    frame()
    expect(told).toEqual([])
  })

  it('goes on when one of them fails, and says so', () => {
    const { page, frame, reported } = fakePage(), run = vi.fn()
    page.requestAnimationFrame(() => { throw new Error('mine') })
    page.requestAnimationFrame(run)
    frame()
    expect(run).toHaveBeenCalledOnce()
    expect(reported).toHaveLength(1)
  })

  it('knows a WebGL picture that was not drawn in this frame, which is empty by now', () => {
    const { page, frame } = fakePage(), picture = {} as HTMLCanvasElement, gl = new page.WebGL2RenderingContext(picture)
    expect(canBeCopied(picture)).toBe(true)
    page.requestAnimationFrame(() => gl.clear(0))
    frame()
    expect(canBeCopied(picture)).toBe(true)
    page.requestAnimationFrame(() => {})
    frame()
    expect(canBeCopied(picture)).toBe(false)
  })
})
