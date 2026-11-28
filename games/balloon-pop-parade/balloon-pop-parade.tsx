// template: cartridge/game.tsx v2
import { useEffect, useRef } from 'react'
import type { Cartridge, CartridgeContext } from '../types'
import { AttendedClock, Attention } from './attention'
import { GameAudio } from './audio'
import { BACKDROP } from './config'
import { feelOf } from './feel'
import { IdleLadder, type Guidance } from './guidance'
import { ForgivingTouch, type Gesture, type Point } from './input'
import { toWorld } from './layout'
import { balloonPopParadeManifest } from './manifest'
import { momentFor, saveOf } from './moments'
import { Overlay } from './overlay'
import { installJamPerf } from './perf'
import { PerfRing, TierGovernor, startingTier, tierOverride } from './quality'
import { SaveCadence } from './saveCadence'
import { deserializeSave, freshSave, serializeSave } from './save'
import { voiceOf } from './sounds'
import { Stage } from './stage'
import { Theatre } from './theatre'

// The Mount, showing a blank surface. Everything a game needs around its
// renderer is wired and running: the saved state, attention, the attended
// clock, touch, sound from the first touch, the idle ladder, adaptive quality,
// the grown-up performance handle and the grown-up overlay. The renderer, the
// rules and the sounds go in where the comments say.

function Mount({ ctx }: { ctx: CartridgeContext }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef(ctx)
  ctxRef.current = ctx
  const attendRef = useRef<(attended: boolean) => void>(() => {})

  useEffect(() => {
    const root = rootRef.current!, canvas = canvasRef.current!
    const audio = new GameAudio(), touch = new ForgivingTouch(), clock = new AttendedClock(), ladder = new IdleLadder(0)
    const stage = new Stage(canvas)
    // The game is built when the slot has been read, not before: until then the surface shows the bare backdrop.
    let theatre: Theatre | null = null
    // Grown-ups only: `look=` opens a made-up moment of a cycle, which is never saved, and `seed=` fixes how a new game is laid out.
    const moment = momentFor(window.location.search)
    const sound = () => {
      if (!theatre) return
      for (const cue of theatre.sounds) {
        audio.play(voiceOf(cue.voice, cue.pitch, cue.gain, cue.after, cue.pace))
        const felt = feelOf(cue)
        if (felt) ctxRef.current.haptics?.play(felt)
      }
      theatre.sounds.length = 0
    }
    // What a touch or a step changed goes to storage at once, never at the throttle: every change this game makes
    // is the outcome of one tap or the start of a scene, and a put-away in the next moment must find it saved.
    const keep = () => {
      if (!theatre || theatre.unsaved === 0) return
      cadence.change(performance.now(), true)
      theatre.unsaved = 0
    }
    const pinned = tierOverride(window.location.search)
    const governor = new TierGovernor(pinned ?? startingTier(window.matchMedia('(pointer: coarse)').matches), pinned !== null)
    const work = new PerfRing()
    // Grown-ups only: a finger held a second in the top right corner, then three taps there, or fps=1 in the address (overlay.ts).
    const overlay = new Overlay(root, window.location.search)
    // What the last draw put on the surface, for the grown-up handle and the overlay. A canvas 2D game counts the
    // sprites and figures it drew as drawCalls; a three.js game copies the renderer's own counts.
    const drawn = { drawCalls: 0, triangles: 0 }
    const uninstallPerf = installJamPerf(work, () => ({ tier: governor.tier, ...drawn }))
    let disposed = false, unread = false, frame = 0, width = 0, height = 0, dpr = 0, lastWork = 0
    // What the idle ladder shows now: kept from the loop for the draw, so the glow and the ghost hand reach the stage.
    let guidance: Guidance | null = null

    // Nothing is saved until the slot has been read, so an early put-away cannot overwrite it.
    // The game hands a change to storage where it makes it, at one of two speeds:
    //   cadence.change(performance.now())        a small change that keeps coming (a dab, a step of a drag, a
    //                                            piece set down): at most once per throttle window
    //   cadence.change(performance.now(), true)  a scene's outcome, a cycle judged, the position moved: at once,
    //                                            since a put-away in the next moment must find it saved
    // Going to rest writes whatever the throttle still holds (`cadence.settle`, below). This game makes only the
    // second kind of change (`keep`, above): a balloon sent, a balloon popped, a scene begun.
    const cadence = new SaveCadence(() => { if (theatre && !moment && !unread) ctxRef.current.storage.save(serializeSave(theatre.save)) })

    // The one place the game applies a quality tier: whatever its tiers set besides the pixel ratio, which
    // `resize` applies. It runs once before the first frame and again each time the governor changes tier, ahead
    // of `resize`, since `resize` does nothing when the size and the pixel ratio stay as they were (on a display
    // of ratio 1 they always do). The blank surface has nothing to switch: it marks the tier it was given on its
    // canvas, where a still or a probe can read which tier is applied.
    const applyTier = () => {
      canvas.dataset.tier = String(governor.tier)
      stage.setLook(governor.settings)
    }

    // The one place the game draws its frame; the blank surface draws nothing. The loop calls it on every frame,
    // `resize` calls it after sizing, which can be before the slot is read and while the game rests, and the
    // load calls it once the slot has been read.
    const draw = () => {
      if (!width) return
      stage.begin(clock.seconds)
      if (theatre) theatre.paint(stage, stage.view, guidance)
      stage.render()
      Object.assign(drawn, stage.drawn)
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
      // Sizing the backing store wipes the surface, so it is redrawn at once: a resize lands after the frame's
      // own draw, or while the game rests and no frame is coming, and either would leave the surface blank.
      stage.resize(w, h, ratio)
      draw()
      return true
    }
    const observer = new ResizeObserver(resize)
    observer.observe(root)

    // What the game does with a gesture. The blank surface only answers a touch with a sound.
    // A game with short scenes ends the one that is playing first thing in every press, before the press is
    // answered (`finish` in scene.ts). A gesture that changes the state hands it to storage here (`cadence`, above).
    const act = (gestures: Gesture[]) => {
      if (!theatre) return
      for (const gesture of gestures) {
        if (gesture.type === 'press') {
          const at = toWorld(gesture.at.x, gesture.at.y, width, height, stage.view)
          theatre.press(at.x, at.y, stage.view)
        } else if (gesture.type === 'tap') theatre.release(stage.view)
        else if (gesture.type === 'dragStart') {
          // A tap that smeared counts as the tap, and the touch is over there: the game has nothing to drag. The touch
          // is forgotten at once, so a finger that lands again a moment later nearby is a new touch and is answered
          // when it lands; left as a drag, it would be taken for the same drag picked up again, and nothing would answer.
          theatre.release(stage.view)
          touch.clear()
        }
        else if (gesture.type === 'pressEnd') theatre.cancel()
      }
      // The sounds are played here, inside the handler, so the first one falls inside the touch that unlocks the audio.
      sound()
      keep()
    }
    const at = (event: PointerEvent): Point => {
      const box = root.getBoundingClientRect()
      return { x: event.clientX - box.left, y: event.clientY - box.top }
    }
    /** The finger whose touch-down the overlay was told of, until it lifts. */
    let overlayFinger = -1
    const onDown = (event: PointerEvent) => {
      if (!attention.awake) return
      audio.touchDown()
      ladder.touch(clock.seconds)
      const where = at(event)
      const gestures = touch.down(event.pointerId, where, event.timeStamp)
      // Only the working finger counts towards the grown-up's hold and three taps: a palm or a second finger that
      // lands in the corner while the child plays does not. Its lift is told to the overlay too (`onUp`).
      if (gestures.some((gesture) => gesture.type === 'press')) {
        overlay.press(where.x, where.y, width, event.timeStamp)
        overlayFinger = event.pointerId
      }
      act(gestures)
      // Captured, so the lift is reported even when the finger has slid off the surface.
      root.setPointerCapture(event.pointerId)
    }
    const onMove = (event: PointerEvent) => act(touch.move(event.pointerId, at(event)))
    const onUp = (event: PointerEvent) => {
      const where = at(event)
      if (event.pointerId === overlayFinger) {
        overlay.lift(where.x, where.y, width, event.timeStamp)
        overlayFinger = -1
      }
      act(touch.up(event.pointerId, where, event.timeStamp))
      audio.touchUp()
    }
    const onCancel = (event: PointerEvent) => {
      // A finger the browser took away did not lift in the corner: no hold.
      if (event.pointerId === overlayFinger) {
        overlay.lift(-1, -1, width, event.timeStamp)
        overlayFinger = -1
      }
      act(touch.cancel(event.pointerId, event.timeStamp))
      audio.touchUp()
    }
    root.addEventListener('pointerdown', onDown)
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerup', onUp)
    root.addEventListener('pointercancel', onCancel)

    const loop = (now: number) => {
      frame = 0
      if (!attention.awake || disposed) return
      // Advances the attended clock. It returns the step to play, in seconds: the rules, a scene and every animation advance by it.
      const step = clock.advance(now)
      const start = performance.now()
      act(touch.advance(now))
      if (theatre) theatre.step(step)
      sound()
      keep()
      // A finger that is working is not idle: a hold or a slow drag keeps the ladder at the bottom.
      // A scene that is playing is not idleness either. A game with short scenes makes the same call for as long
      // as one runs (`if (scene.running) ladder.touch(clock.seconds)`), or the ghost hand comes up over the scene.
      if (touch.active || theatre?.playing) ladder.touch(clock.seconds)
      // What to show an idle child: a glow on what can be touched, then one move.
      guidance = ladder.update(clock.seconds)
      // The game steps its rules and its scene here, and hands what they changed to storage (`cadence`, above).
      // A tier change is applied ahead of the draw: whatever the game's tiers set in `applyTier`, then the pixel
      // ratio in `resize`. The interval just measured belongs to the frame before, so it is judged with that
      // frame's work.
      const stepped = clock.intervalMs > 0 && governor.sample(clock.intervalMs, lastWork)
      if (stepped) applyTier()
      const sized = stepped && resize()
      if (!sized) draw()
      lastWork = performance.now() - start
      work.push(lastWork)
      overlay.frame(now, clock.intervalMs, lastWork, governor.tier, drawn.drawCalls, drawn.triangles)
      frame = requestAnimationFrame(loop)
    }

    // Everything stops while unattended or hidden: the loop, the clock and sound. A touch in progress is
    // ended, since its lift will never arrive (a drag is put down, a press ends without a tap), and the
    // newest state is handed to storage.
    const attention = new Attention(document, (awake) => {
      audio.setActive(awake)
      if (awake) {
        if (!frame) frame = requestAnimationFrame(loop)
        return
      }
      cancelAnimationFrame(frame)
      frame = 0
      clock.rest()
      act(touch.clear())
      cadence.settle(performance.now())
    })
    attendRef.current = (attended) => attention.set(attended)

    // A slot that could not be read may still hold a game. The child plays a new one, and nothing of it is written
    // over the slot: the game that is there is found again the next time it can be read.
    ctxRef.current.storage.load<unknown>().catch(() => { unread = true; return null }).then((value) => {
      if (disposed) return
      // A saved position wins; `childAge` only chooses where a first visit starts. A new game is laid out from
      // `seed=` when the address has one, and otherwise from a seed drawn for this child's first visit.
      const asked = Number(new URLSearchParams(window.location.search).get('seed'))
      const seed = Number.isFinite(asked) && asked > 0 ? asked >>> 0 : (Math.floor(Math.random() * 0xffffffff) >>> 0) || 1
      const age = ctxRef.current.childAge
      const save = moment ? saveOf(moment) : value === null || value === undefined ? freshSave(age, seed) : deserializeSave(value, age)
      // The theatre sets everything up as it was left: nothing eases in and no scene replays.
      theatre = new Theatre(save, seed)
      keep()
      // Then the load draws the first frame itself: a game that is resting or parked when the slot comes back has no frame coming.
      draw()
    })
    applyTier()
    resize()
    // Every program is compiled now, so the first pop does not wait for one.
    stage.warm()
    attention.set(ctxRef.current.attention.attended)

    return () => {
      disposed = true
      // As on going to rest: the touch ends first, so the thing in hand is put down before the last save.
      act(touch.clear())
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
      stage.dispose()
    }
  }, [])

  useEffect(() => { attendRef.current(ctx.attention.attended) }, [ctx.attention.attended])

  return (
    <div ref={rootRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: BACKDROP, touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <canvas ref={canvasRef} aria-label={balloonPopParadeManifest.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}

export const balloonPopParadeCartridge: Cartridge = {
  manifest: balloonPopParadeManifest,
  Mount,
}
