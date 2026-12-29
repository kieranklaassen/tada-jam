// template: cartridge/game.tsx v3
import { useEffect, useRef } from 'react'
import type { Cartridge, CartridgeContext } from '../types'
import { AttendedClock, Attention } from './attention'
import { GameAudio, voiceOf } from './audio'
import { BACKDROP } from './config'
import { hint, openingBeats, slideOf } from './guide'
import { IdleLadder, handPose, type Guidance, type HandPose } from './guidance'
import { Hands } from './hands'
import type { Point } from './input'
import { spickAndSplatManifest } from './manifest'
import { Overlay } from './overlay'
import { installJamPerf } from './perf'
import { PerfRing, TierGovernor, startingTier, tierOverride } from './quality'
import { Race, type Target } from './race'
import { seedOf } from './rng'
import { OpeningRound } from './round'
import { deserialize, freshSave, serialize } from './save'
import { SaveCadence } from './saveCadence'
import type { Guide } from './view/stage3d'
import { View } from './view/view'

// The Mount: the surface, the fingers, the loop and the save round the race.
// What a finger does is decided in hands.ts and race.ts, which know no browser.

function Mount({ ctx }: { ctx: CartridgeContext }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef(ctx)
  ctxRef.current = ctx
  const attendRef = useRef<(attended: boolean) => void>(() => {})

  useEffect(() => {
    const root = rootRef.current!, canvas = canvasRef.current!
    const audio = new GameAudio(), hands = new Hands(), clock = new AttendedClock(), ladder = new IdleLadder(0)
    const pinned = tierOverride(window.location.search)
    const governor = new TierGovernor(pinned ?? startingTier(window.matchMedia('(pointer: coarse)').matches), pinned !== null)
    const work = new PerfRing()
    // Grown-ups only: a finger that rests a second in the top right corner and lifts there, then three taps
    // there, or fps=1 in the address (overlay.ts).
    const overlay = new Overlay(root, window.location.search)
    const drawn = { drawCalls: 0, triangles: 0 }
    const uninstallPerf = installJamPerf(work, () => ({ tier: governor.tier, ...drawn }))
    const view = new View(canvas), stage = view.stage
    // `race` is the child's. While the opening round plays, `shown` is what is on the glass.
    let race: Race | null = null, shown: Race | null = null, round: OpeningRound | null = null
    let disposed = false, frame = 0, width = 0, height = 0, dpr = 0, lastWork = 0
    /** The finger the grown-up's gesture follows. */
    let first: number | null = null
    const pose: HandPose = { travel: 0, press: 0, opacity: 0 }
    const playing = { step: 0, guidance: null as Guidance | null }

    // Nothing is saved until the slot has been read, so an early put-away cannot overwrite it.
    const cadence = new SaveCadence(() => { if (race) ctxRef.current.storage.save(serialize(race.saved)) })
    const applyTier = () => { canvas.dataset.tier = String(governor.tier) }
    const spot = (target: Target): Point => {
      const at = shown && stage.where(shown, target)
      return at ? stage.toPixels(at.at) : { x: width / 2, y: height * 0.8 }
    }

    const guide = (): Guide | null => {
      const g = playing.guidance
      if (round?.active) return { targets: [], glow: 0, hand: round.hand }
      if (!race || !g) return null
      const next = hint(race, g.demoIndex)
      if (!next) return null
      if (g.demo === null) return { targets: [next.target], glow: g.glow, hand: null }
      handPose(g.demo, next.slide, pose)
      const at = next.slide ? slideOf(width, height, pose.travel) : spot(next.target)
      return { targets: [next.target], glow: g.glow, hand: { ...at, press: pose.press, opacity: pose.opacity } }
    }
    const draw = () => {
      if (width <= 0) return
      Object.assign(drawn, view.draw(shown, guide(), playing.step))
    }
    // The shell can resize the surface without a window resize event, so the surface watches itself.
    // Returns whether it sized the surface, and so drew it.
    const resize = (): boolean => {
      const w = root.clientWidth, h = root.clientHeight
      // A parked surface measures 0×0; keep the last good size.
      if (w <= 0 || h <= 0) return false
      const ratio = Math.min(window.devicePixelRatio || 1, governor.settings.dpr)
      if (w === width && h === height && ratio === dpr) return false
      width = hands.width = w; height = h; dpr = ratio
      view.resize(w, h, ratio)
      // Sizing the backing store wipes the surface, so it is redrawn at once.
      draw()
      return true
    }
    const observer = new ResizeObserver(resize)
    observer.observe(root)

    // What the race queued: heard inside the handler, so that the first sound of a visit falls inside the touch, felt
    // when it was the child's doing, and saved. Nothing the opening round does is felt or saved.
    const settle = () => {
      if (!shown) return
      const own = shown === race
      if (shown.cues.length > 0) audio.play(voiceOf(shown.cues.flat()))
      shown.cues.length = 0
      if (own && shown.feels.length > 0) ctxRef.current.haptics?.play(shown.feels[shown.feels.length - 1])
      shown.feels.length = 0
      if (own && shown.dirty) cadence.change(performance.now(), shown.dirty === 'now')
      shown.dirty = null
    }
    /** The opening round is over or was touched: the child stands at the start. */
    const begin = () => {
      round?.stop()
      round = null
      hands.clear()
      shown = race
      ladder.touch(clock.seconds)
    }
    const at = (event: PointerEvent): Point => {
      const box = root.getBoundingClientRect()
      return { x: event.clientX - box.left, y: event.clientY - box.top }
    }
    const onDown = (event: PointerEvent) => {
      if (!attention.awake) return
      audio.touchDown()
      ladder.touch(clock.seconds)
      const where = at(event)
      if (first === null) first = event.pointerId
      if (first === event.pointerId) overlay.press(where.x, where.y, width, event.timeStamp)
      if (round) { begin(); draw() }
      if (race) hands.down(race, event.pointerId, where, (p) => stage.pick(race!, p))
      settle()
      // Captured, so the lift is reported even when the finger has slid off the surface.
      root.setPointerCapture(event.pointerId)
    }
    const onMove = (event: PointerEvent) => {
      const where = at(event)
      if (first === event.pointerId) overlay.move(where.x, where.y, width)
      if (race) hands.move(race, event.pointerId, where)
      settle()
    }
    const onUp = (event: PointerEvent) => {
      const where = at(event)
      if (first === event.pointerId) { overlay.lift(where.x, where.y, width, event.timeStamp); first = null }
      hands.up(race, event.pointerId)
      settle()
      audio.touchUp()
    }
    // The browser took the finger away: the runner goes on where it was heading, as after a lift.
    const onCancel = (event: PointerEvent) => {
      if (first === event.pointerId) { overlay.forget(); first = null }
      hands.up(race, event.pointerId)
      settle()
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
      playing.step = clock.advance(now)
      const start = performance.now()
      round?.advance(playing.step, now)
      // The opening round ends as every round does, back at the start.
      if (round && !round.active && shown?.phase === 'dress') begin()
      if (shown) {
        shown.advance(playing.step)
        settle()
        // A finger on the glass is not idleness, and neither is a run or a scene.
        if (hands.busy || shown !== race || (shown.phase === 'run' && !shown.resting) || shown.phase === 'rewind' || (shown.phase === 'judge' && !shown.over)) ladder.touch(clock.seconds)
      }
      playing.guidance = ladder.update(clock.seconds)
      // A tier change is applied ahead of the draw. The interval just measured belongs to the frame before, so it is
      // judged with that frame's work.
      const stepped = clock.intervalMs > 0 && governor.sample(clock.intervalMs, lastWork)
      if (stepped) applyTier()
      const sized = stepped && resize()
      if (!sized) draw()
      // The step has been drawn: a draw that comes outside a frame plays no time.
      playing.step = 0
      lastWork = performance.now() - start
      work.push(lastWork)
      overlay.frame(now, clock.intervalMs, lastWork, governor.tier, drawn.drawCalls, drawn.triangles)
      frame = requestAnimationFrame(loop)
    }

    // Everything stops while unattended or hidden: the loop, the clock and sound. Fingers are let go, since their lifts
    // will never arrive, a run waits where it is, and the newest state is handed to storage.
    const rest = () => {
      if (round) begin()
      hands.clear()
      first = null
      race?.rest()
      settle()
      cadence.settle(performance.now())
    }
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
      rest()
    })
    attendRef.current = (attended) => attention.set(attended)

    ctxRef.current.storage.load<unknown>().catch(() => null).then((value) => {
      if (disposed) return
      const seed = seedOf(window.location.search)
      race = shown = new Race(deserialize(value, seed))
      ladder.touch(clock.seconds)
      if (!race.saved.shown) {
        // Seen once it has begun, and nothing else it does is kept.
        race.saved.shown = true
        race.dirty = 'now'
        settle()
        const demo = (shown = new Race(freshSave(seed), true)), pick = (p: Point): Target => stage.pick(demo, p)
        round = new OpeningRound(openingBeats(demo, spot, (x) => ({ x: width * (0.5 + x * 0.2), y: height * 0.8 })), {
          down: (id, p) => hands.down(demo, id, p, pick), move: (id, p) => hands.move(demo, id, p), up: (id) => hands.up(demo, id), cancel: (id) => hands.up(demo, id),
        })
      }
      // The load draws the first frame itself: a game that is resting when the slot comes back has no frame coming.
      draw()
    })
    applyTier()
    resize()
    attention.set(ctxRef.current.attention.attended)

    return () => {
      disposed = true
      rest()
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
      view.dispose()
    }
  }, [])

  useEffect(() => { attendRef.current(ctx.attention.attended) }, [ctx.attention.attended])

  return (
    <div ref={rootRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: BACKDROP, touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <canvas ref={canvasRef} aria-label={spickAndSplatManifest.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}

export const spickAndSplatCartridge: Cartridge = {
  manifest: spickAndSplatManifest,
  Mount,
}
