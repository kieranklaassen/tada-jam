import { useEffect, useRef } from 'react'
import { corner, drawBent, drawnAt, type Corner } from './bend'
import { afterEveryFrame, canBeCopied } from './frames'

// The four bent pieces over an open game (bend.ts), one at each corner that the
// surround cuts, drawn again after every frame of the game.

// Each edge of the surround carries the cut of one corner. waldorf.css says how large it is.
const CUTS = [
  { edge: 'top', right: 0, bottom: 0 },
  { edge: 'right', right: 1, bottom: 0 },
  { edge: 'bottom', right: 1, bottom: 1 },
  { edge: 'left', right: 0, bottom: 1 },
] as const

const TOUCHES = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mousemove', 'mouseup', 'click'] as const

/** The corners of a picture that the surround cuts, in the picture's own points. */
function cornersOf(rect: DOMRect): (Corner | null)[] {
  return CUTS.map(({ edge, right, bottom }) => {
    const cut = getComputedStyle(document.querySelector(`.surround-${edge}`)!, '::after'), w = parseFloat(cut.width), h = parseFloat(cut.height)
    // How far the picture's corner lies in from the screen's.
    const x = right ? window.innerWidth - rect.right : rect.left, y = bottom ? window.innerHeight - rect.bottom : rect.top
    const along = w * (1 - y / h) - x, down = h * (1 - x / w) - y
    if (!(along > 1 && down > 1)) return null
    return corner([right * rect.width, bottom * rect.height], right ? -along : along, bottom ? -down : down)
  })
}

export function Corners() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const pieces = [...host.current!.children] as HTMLCanvasElement[]
    let corners: (Corner | null)[] = [], picture: HTMLCanvasElement | null = null, rect = new DOMRect(), laid = '', turn = 0

    const lay = (scale: number) => {
      const now = `${rect.x} ${rect.y} ${rect.width} ${rect.height} ${scale}`
      if (now === laid) return false
      laid = now
      corners = cornersOf(rect)
      pieces.forEach((piece, n) => {
        const box = corners[n]?.box ?? [0, 0, 0, 0]
        piece.width = Math.ceil(box[2] * scale)
        piece.height = Math.ceil(box[3] * scale)
        piece.style.cssText = `left:${rect.x + box[0]}px;top:${rect.y + box[1]}px;width:${piece.width / scale}px;height:${piece.height / scale}px`
      })
      return true
    }

    const stop = afterEveryFrame(() => {
      if (!picture?.isConnected) picture = document.querySelector<HTMLCanvasElement>('.jam-mount canvas')
      if (!picture) return
      rect = picture.getBoundingClientRect()
      if (rect.width === 0 || !canBeCopied(picture)) return
      const scale = picture.width / rect.width
      // Two corners in one frame and the other two in the next: half the work, and too little for an eye to see.
      const all = lay(scale)
      turn = 1 - turn
      corners.forEach((one, n) => {
        const pen = (all || n % 2 === turn) && one && pieces[n].getContext('2d')
        if (!pen) return
        pen.setTransform(scale, 0, 0, scale, -one.box[0] * scale, -one.box[1] * scale)
        drawBent(pen, picture!, scale, one)
      })
    })

    // A finger on the copy is a finger on what is under it. The game's own listeners come after this one.
    const onTouch = (event: MouseEvent) => {
      if (event.target !== picture) return
      const from = [event.clientX - rect.x, event.clientY - rect.y] as const, to = drawnAt(corners.filter((one) => one !== null), from)
      if (!to) return
      const x = to[0] - from[0], y = to[1] - from[1]
      for (const [name, moved] of [['clientX', x], ['clientY', y], ['x', x], ['y', y], ['pageX', x], ['pageY', y], ['offsetX', x], ['offsetY', y]] as const) Object.defineProperty(event, name, { value: event[name] + moved })
    }
    for (const touch of TOUCHES) window.addEventListener(touch, onTouch, { capture: true })
    return () => {
      stop()
      for (const touch of TOUCHES) window.removeEventListener(touch, onTouch, { capture: true })
    }
  }, [])

  return (
    <div ref={host}>
      {CUTS.map(({ edge }) => (
        <canvas key={edge} className="bent" aria-hidden />
      ))}
    </div>
  )
}
