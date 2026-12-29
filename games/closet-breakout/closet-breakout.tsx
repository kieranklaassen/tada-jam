// template: cartridge/game.tsx v3
import { useEffect, useRef } from 'react'
import type { Cartridge, CartridgeContext } from '../types'
import { AttendedClock, Attention } from './attention'
import { GameAudio, voiceOf, type Note } from './audio'
import { BACKDROP, TIERS } from './config'
import { IdleLadder, type Guidance } from './guidance'
import { closetBreakoutManifest } from './manifest'
import { Overlay, inCorner } from './overlay'
import { installJamPerf } from './perf'
import { OPEN, Play, lodger, type Event } from './play'
import { PerfRing, TierGovernor, startingTier, tierOverride } from './quality'
import { makeRng, seedOf } from './rng'
import { deserialize, serialize } from './save'
import { SaveCadence } from './saveCadence'
import { fit, toStage, type Fit, type Point } from './stage'
import { View } from './view'
import { BEAT, heard, tuneOf, voiceOfEvent } from './voices'

// The Mount: the surface, attention, the attended clock, sound, quality and the
// save around the game (play.ts) and the drawing (view.ts).

function Mount({ ctx }: { ctx: CartridgeContext }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef(ctx)
  ctxRef.current = ctx
  const attendRef = useRef<(attended: boolean) => void>(() => {})

  useEffect(() => {
    const root = rootRef.current!, canvas = canvasRef.current!
    const audio = new GameAudio(), clock = new AttendedClock(), ladder = new IdleLadder(0)
    const pinned = tierOverride(window.location.search)
    const governor = new TierGovernor(pinned ?? startingTier(window.matchMedia('(pointer: coarse)').matches), pinned !== null)
    const work = new PerfRing()
    // Grown-ups only: a finger that rests a second in the top right corner and lifts there, then three taps
    // there, or fps=1 in the address (overlay.ts).
    const overlay = new Overlay(root, window.location.search)
    const drawn = { drawCalls: 0, triangles: 0 }
    const uninstallPerf = installJamPerf(work, () => ({ tier: governor.tier, ...drawn }))
    let play: Play | null = null, disposed = false, frame = 0, width = 0, height = 0, dpr = 0, lastWork = 0, turn = 0, beat = -1, painted = ''
    let by: Fit = fit(0, 0)
    const pen = canvas.getContext('2d')!
    const view = new View(), fingers = new Map<number, number>()
    let guidance: Guidance | null = null

    // Nothing is saved until the slot has been read, so an early put-away cannot overwrite it.
    const cadence = new SaveCadence(() => { if (play) ctxRef.current.storage.save(serialize(play.toSave)) })

    const applyTier = () => { canvas.dataset.tier = String(governor.tier) }

    const draw = () => {
      if (width <= 0) return
      const scale = dpr * by.scale
      // The still room and the sprites are painted once for a size of the surface. A tier changes only the surface
      // they are drawn to, so a change of tier paints nothing.
      const full = Math.min(window.devicePixelRatio || 1, TIERS[0].dpr), key = `${width} ${height} ${full}`
      if (key !== painted) {
        painted = key
        view.sized(full * by.scale, -by.x / by.scale, -by.y / by.scale, width / by.scale, height / by.scale)
      }
      pen.setTransform(scale, 0, 0, scale, dpr * by.x, dpr * by.y)
      view.draw(pen, play, guidance)
      drawn.drawCalls = view.stamps.stamped
    }

    // The shell can resize the surface without a window resize event, so the surface watches itself.
    // Returns whether it sized the surface, and so drew it.
    const resize = (): boolean => {
      const w = root.clientWidth, h = root.clientHeight
      // A parked surface measures 0×0; keep the last good size.
      if (w <= 0 || h <= 0) return false
      const ratio = Math.min(window.devicePixelRatio || 1, governor.settings.dpr)
      if (w === width && h === height && ratio === dpr) return false
      width = w; height = h; dpr = ratio
      by = fit(w, h)
      // Sizing the backing store wipes the surface, so it is redrawn at once: a resize lands after the frame's
      // own draw, or while the game rests and no frame is coming, and either would leave the surface blank.
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio)
      draw()
      return true
    }
    const observer = new ResizeObserver(resize)
    observer.observe(root)

    // What happened, shown and heard. Everything one touch sets off is one voice, so that the first touch of a
    // visit is heard whole when the browser lets sound start.
    const kindOf = (e: Event): number => {
      // Out in the night the one that caught the goat lives in the first closet.
      if (e.type === 'beaten') return lodger(play!.world, 0).kind
      const closet = 'closet' in e ? e.closet : play!.chase ? play!.chase.closet : play!.world.room.way === 0 ? 1 : 0
      return lodger(play!.world, closet).kind
    }
    const tell = () => {
      if (!play) return
      const notes: Note[] = []
      for (const e of play.events.splice(0)) {
        view.notice(e, play)
        notes.push(...voiceOfEvent(e, turn++, kindOf(e), play.world.room.looks.length))
        if (e.type === 'bleat' && play.world.place === 'room') {
          const home = play.world.status.findIndex((s) => s === OPEN)
          if (home >= 0) notes.push(...heard(lodger(play.world, home).kind, 0.35))
        }
        if (e.type === 'burst') ctxRef.current.haptics?.play('burst')
        else if (e.type === 'trip' || e.type === 'fall' || e.type === 'bonk' || e.type === 'slam') ctxRef.current.haptics?.play('bump')
        else if (e.type === 'land' && e.hard) ctxRef.current.haptics?.play('settle')
      }
      // The tune is the run's own: it starts with it, holds its breath with the goat, and stops at the door.
      const run = play.chase
      if (run && run.phase === 'run' && !run.waiting) { const now = Math.floor(run.time / BEAT); if (now !== beat) { beat = now; notes.push(...tuneOf(now)) } } else beat = -1
      if (notes.length) audio.play(voiceOf(notes))
      if (play.changed) { play.changed = false; cadence.change(performance.now(), true) }
    }
    const at = (event: PointerEvent): Point => {
      const box = root.getBoundingClientRect()
      return { x: event.clientX - box.left, y: event.clientY - box.top }
    }
    const onDown = (event: PointerEvent) => {
      if (!attention.awake) return
      audio.touchDown()
      ladder.touch(clock.seconds)
      const where = at(event), first = fingers.size === 0
      // A hand that has been resting on the glass does not count as a finger that is asking.
      const asked = [...fingers.values()].every((since) => event.timeStamp - since > 500)
      fingers.set(event.pointerId, event.timeStamp)
      if (play) {
        // Every act is a tap, answered as the finger lands. A second finger landing with the first asks for nothing, except in the run, where any tap is a jump.
        const point = toStage(where, by)
        if (first) overlay.press(where.x, where.y, width, event.timeStamp)
        if ((asked && !inCorner(where.x, where.y, width)) || play.chase) { view.look(point); play.press(point) }
        tell()
      }
      root.setPointerCapture(event.pointerId)
    }
    const onMove = (event: PointerEvent) => {
      const where = at(event)
      if (fingers.has(event.pointerId) && fingers.size === 1) overlay.move(where.x, where.y, width)
      view.look(toStage(where, by))
    }
    const onUp = (event: PointerEvent) => {
      const where = at(event)
      if (fingers.delete(event.pointerId) && fingers.size === 0) overlay.lift(where.x, where.y, width, event.timeStamp)
      audio.touchUp()
    }
    const onCancel = (event: PointerEvent) => {
      fingers.delete(event.pointerId)
      overlay.forget()
      audio.touchUp()
    }
    root.addEventListener('pointerdown', onDown)
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerup', onUp)
    root.addEventListener('pointercancel', onCancel)

    const loop = (now: number) => {
      frame = 0
      if (!attention.awake || disposed) return
      frame = requestAnimationFrame(loop)
      // Advances the attended clock. It returns the step to play, in seconds: the rules, a scene and every animation advance by it.
      const step = clock.advance(now)
      const start = performance.now()
      if (play) {
        play.advance(step)
        view.advance(step)
        tell()
        // A goat on its way is not idleness.
        if (play.busy) ladder.touch(clock.seconds)
      }
      guidance = ladder.update(clock.seconds)
      const stepped = clock.intervalMs > 0 && governor.sample(clock.intervalMs, lastWork)
      if (stepped) applyTier()
      const sized = stepped && resize()
      if (!sized) draw()
      lastWork = performance.now() - start
      work.push(lastWork)
      overlay.frame(now, clock.intervalMs, lastWork, governor.tier, drawn.drawCalls, drawn.triangles)
    }

    // Everything stops while unattended or hidden: the loop, the clock and sound. A touch in progress is
    // ended, since its lift will never arrive.
    // Then the newest state is handed to storage.
    const attention = new Attention(document, (awake) => {
      audio.setActive(awake)
      if (awake) {
        if (!frame) frame = requestAnimationFrame(loop)
        return
      }
      cancelAnimationFrame(frame)
      frame = 0
      clock.rest()
      overlay.forget()
      fingers.clear()
      tell()
      cadence.settle(performance.now())
    })
    attendRef.current = (attended) => attention.set(attended)

    ctxRef.current.storage.load<unknown>().catch(() => null).then((value) => {
      if (disposed) return
      const rng = makeRng(seedOf(window.location.search)), { world, found, anew } = deserialize(value, ctxRef.current.childAge, rng)
      play = new Play(world, rng, found)
      if (play.changed || anew) { play.changed = false; cadence.change(performance.now(), true) }
      // A game that is resting or parked when the slot comes back has no frame coming.
      draw()
    })
    applyTier()
    resize()
    attention.set(ctxRef.current.attention.attended)

    return () => {
      disposed = true
      cadence.settle(performance.now())
      cancelAnimationFrame(frame)
      observer.disconnect()
      attention.dispose()
      root.removeEventListener('pointerdown', onDown)
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerup', onUp)
      root.removeEventListener('pointercancel', onCancel)
      uninstallPerf()
      overlay.dispose()
      audio.dispose()
    }
  }, [])

  useEffect(() => { attendRef.current(ctx.attention.attended) }, [ctx.attention.attended])

  return (
    <div ref={rootRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: BACKDROP, touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <canvas ref={canvasRef} aria-label={closetBreakoutManifest.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}

export const closetBreakoutCartridge: Cartridge = {
  manifest: closetBreakoutManifest,
  Mount,
}
