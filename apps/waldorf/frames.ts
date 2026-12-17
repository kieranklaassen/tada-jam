// Tells the app when every game's code of a frame has run and nothing of it is
// on the screen yet: the one moment at which a WebGL picture can be copied.

let waiting = new Map<number, FrameRequestCallback>()
let running = new Map<number, FrameRequestCallback>()
let last = 0, frame = 0
let after: () => void = () => {}
const drawn = new WeakMap<object, number>()

export function afterEveryFrame(run: () => void): () => void {
  after = run
  return () => void (after = () => {})
}

/** False only for a WebGL canvas that was not drawn in this frame: it has nothing in it to copy. */
export const canBeCopied = (picture: HTMLCanvasElement): boolean => (drawn.get(picture) ?? frame) === frame

/** Before anything asks for a frame: puts all that is asked of one frame behind a single request. */
export function gatherFrames(page: Window & typeof globalThis): void {
  const ask = page.requestAnimationFrame.bind(page)
  const run = (now: number) => {
    frame += 1
    running = waiting
    waiting = new Map()
    for (const [id, call] of running) {
      // One that was called off by another of the same frame is gone from the map by now.
      if (!running.has(id)) continue
      try {
        call(now)
      } catch (error) {
        page.reportError(error)
      }
    }
    running = new Map()
    after()
  }
  page.requestAnimationFrame = (call) => {
    if (waiting.size === 0) ask(run)
    waiting.set((last += 1), call)
    return last
  }
  page.cancelAnimationFrame = (id) => {
    running.delete(id)
    // It keeps its place, or the next to ask would find none waiting and ask for a second frame.
    if (waiting.has(id)) waiting.set(id, () => {})
  }
  for (const kind of [page.WebGLRenderingContext, page.WebGL2RenderingContext]) {
    if (!kind) continue
    const { clear } = kind.prototype
    kind.prototype.clear = function (mask) {
      drawn.set(this.canvas, frame)
      clear.call(this, mask)
    }
  }
}
