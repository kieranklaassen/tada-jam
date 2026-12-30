// template: cartridge/game.tsx v3
import { useEffect, useRef } from 'react'
import type { Cartridge, CartridgeContext } from '../types'
import { AttendedClock, Attention } from './attention'
import { GameAudio } from './audio'
import { BACKDROP, TIERS } from './config'
import { IdleLadder, type Guidance } from './guidance'
import { keyAt, placeAt, pulledAt } from './layout'
import { singAndPlayManifest } from './manifest'
import { Mic } from './mic'
import { Overlay, inCorner } from './overlay'
import { installJamPerf } from './perf'
import { Play, type Event } from './play'
import { PerfRing, TierGovernor, startingTier, tierOverride } from './quality'
import { deserialize, serialize } from './save'
import { SaveCadence } from './saveCadence'
import { birdNote, friend, loadSounds, pianoKey, voiceOfSounds, type Sound } from './sounds'
import { fit, toStage, type Fit, type Point } from './stage'
import { View } from './view'

// The Mount: the surface, attention, the attended clock, sound, the microphone,
// quality and the save around the game (play.ts) and the drawing (view.ts).

function soundOf(e: Event): Sound[] {
  switch (e.type) {
    case 'key': return [pianoKey(e.key, e.by === 'light' ? 0.7 : 1)]
    case 'bird': return [birdNote(e.key, e.long + 0.15)]
    case 'open': return [friend('open')]
    case 'shut': return [friend('shut')]
    case 'think': return [{ ...friend('think'), delay: 0.25 }]
    case 'puzzled': return [{ ...friend('puzzled'), delay: 0.3 }]
    case 'click': return [friend('lever', 0.6)]
    default: return []
  }
}

/** What a finger that is down is doing: holding a key, pulling the lever, or nothing that lasts. */
type Finger = { key: number | null; lever: boolean }

function Mount({ ctx }: { ctx: CartridgeContext }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef(ctx)
  ctxRef.current = ctx
  const attendRef = useRef<(attended: boolean) => void>(() => {})

  useEffect(() => {
    const root = rootRef.current!, canvas = canvasRef.current!
    const audio = new GameAudio(), mic = new Mic(), clock = new AttendedClock(), ladder = new IdleLadder(0)
    const pinned = tierOverride(window.location.search)
    const governor = new TierGovernor(pinned ?? startingTier(window.matchMedia('(pointer: coarse)').matches), pinned !== null)
    const work = new PerfRing()
    // Grown-ups only: a finger that rests a second in the top right corner and lifts there, then three taps
    // there, or fps=1 in the address (overlay.ts).
    const overlay = new Overlay(root, window.location.search)
    const drawn = { drawCalls: 0, triangles: 0 }
    const uninstallPerf = installJamPerf(work, () => ({ tier: governor.tier, ...drawn }))
    let play: Play | null = null, buffer: AudioBuffer | null = null, disposed = false, frame = 0, width = 0, height = 0, dpr = 0, lastWork = 0, painted = ''
    let by: Fit = fit(0, 0)
    const pen = canvas.getContext('2d')!
    const view = new View(), fingers = new Map<number, Finger>(), held = new Set<number>()
    let guidance: Guidance | null = null

    // Nothing is saved until the slot has been read, so an early put-away cannot overwrite it.
    const cadence = new SaveCadence(() => { if (play) ctxRef.current.storage.save(serialize(play.kept)) })

    const applyTier = () => { canvas.dataset.tier = String(governor.tier) }

    const draw = () => {
      if (width <= 0) return
      const scale = dpr * by.scale
      // What stands still is painted once for a size of the surface, and not again for a change of tier.
      const full = Math.min(window.devicePixelRatio || 1, TIERS[0].dpr), key = `${width} ${height} ${full}`
      if (key !== painted) {
        painted = key
        view.sized(full * by.scale, -by.x / by.scale, -by.y / by.scale, width / by.scale, height / by.scale)
      }
      pen.setTransform(scale, 0, 0, scale, dpr * by.x, dpr * by.y)
      view.draw(pen, play, guidance)
      drawn.drawCalls = view.drawn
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
      // Sizing the backing store wipes the surface, so it is redrawn at once.
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio)
      draw()
      return true
    }
    const observer = new ResizeObserver(resize)
    observer.observe(root)

    // The horn asks for the microphone inside the child's own touch. The answer can take as long as a grown-up needs.
    const ask = () => {
      void mic.listen(() => audio.running).then((yes) => {
        if (disposed || yes === null || !play) return
        if (yes) play.listen()
        else play.birdSings()
      })
    }

    // What happened, shown and heard. Everything one touch sets off is one voice, so that the first touch of a
    // visit is heard whole when the browser lets sound start.
    const tell = () => {
      if (!play) return
      const sounds: Sound[] = []
      for (const e of play.events.splice(0)) {
        view.notice(e, play)
        // What still sounds is not part of the song.
        if (e.type === 'open') audio.hush()
        if (e.type === 'ask') ask()
        else if (e.type === 'hush') mic.shut()
        // The open horn hears the lever too, so it moves without a sound.
        if (e.type !== 'click' || !mic.open) sounds.push(...soundOf(e))
        if (e.type === 'key' && e.by === 'right') ctxRef.current.haptics?.play('settle')
      }
      if (sounds.length && buffer) audio.play(voiceOfSounds(buffer, sounds))
      if (play.changed) { play.changed = false; cadence.change(performance.now(), ![...fingers.values()].some((f) => f.lever)) }
    }
    const at = (event: PointerEvent): Point => {
      const box = root.getBoundingClientRect()
      return { x: event.clientX - box.left, y: event.clientY - box.top }
    }
    const hold = () => {
      held.clear()
      for (const finger of fingers.values()) if (finger.key !== null) held.add(finger.key)
    }
    const onDown = (event: PointerEvent) => {
      if (!attention.awake) return
      audio.touchDown()
      ladder.touch(clock.seconds)
      const where = at(event), point = toStage(where, by), finger: Finger = { key: null, lever: false }
      if (fingers.size === 0) overlay.press(where.x, where.y, width, event.timeStamp)
      fingers.set(event.pointerId, finger)
      if (play && !inCorner(where.x, where.y, width)) {
        play.touch()
        const key = keyAt(point), place = key === null ? placeAt(point) : null
        view.look(point)
        if (key !== null) { finger.key = key; play.press(key) }
        else if (place === 'horn') { view.tickle('horn'); play.tapHorn() }
        else if (place === 'lever') { finger.lever = true; play.grabLever(); play.pullLever(pulledAt(point.y)) }
        else if (place && !(place === 'row' && play.replay())) {
          view.tickle(place === 'bird' ? 'bird' : 'face')
          // The horn is open: it is answered without a sound, which would be heard as singing.
          if (buffer && !mic.open) audio.play(voiceOfSounds(buffer, [place === 'bird' ? birdNote(7, 0.3) : friend('lever', 0.5)]))
        }
        hold()
        tell()
      }
      root.setPointerCapture(event.pointerId)
    }
    const onMove = (event: PointerEvent) => {
      const finger = fingers.get(event.pointerId)
      if (!finger) return
      const where = at(event), point = toStage(where, by)
      if (fingers.size === 1) overlay.move(where.x, where.y, width)
      if (!play) return
      if (finger.lever) play.pullLever(pulledAt(point.y))
      else if (finger.key !== null) {
        // A finger that slides over the keys plays each one it comes to.
        const key = keyAt(point)
        if (key !== null && key !== finger.key) { finger.key = key; play.press(key) }
        hold()
      }
      ladder.touch(clock.seconds)
      tell()
    }
    const end = (event: PointerEvent, lifted: boolean) => {
      const finger = fingers.get(event.pointerId), where = at(event)
      fingers.delete(event.pointerId)
      if (lifted && fingers.size === 0) overlay.lift(where.x, where.y, width, event.timeStamp)
      if (!lifted) overlay.forget()
      if (finger?.lever) play?.dropLever()
      hold()
      tell()
      cadence.settle(performance.now())
      audio.touchUp()
    }
    const onUp = (event: PointerEvent) => end(event, true)
    const onCancel = (event: PointerEvent) => end(event, false)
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
        if (mic.open) {
          // An interruption can leave sound asleep, or rebuilt, or take the microphone away for good.
          audio.wake()
          mic.follow(audio.running)
          if (mic.lost) play.putAway()
        }
        const heard = mic.read()
        if (heard) play.hear(heard)
        play.advance(step)
        view.advance(step, play, held)
        tell()
        // A piano that is busy, and a child who sings, are not idle.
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

    // Everything stops while unattended or hidden: the loop, the clock, sound and the microphone. A touch in progress
    // is ended, since its lift will never arrive.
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
      held.clear()
      play?.putAway()
      tell()
      mic.shut()
      cadence.settle(performance.now())
    })
    attendRef.current = (attended) => attention.set(attended)

    void loadSounds().then((loaded) => { buffer = loaded })
    // The touch that opened the game may let the first showing be heard. Where it may not, the first touch here does.
    audio.wake()
    ctxRef.current.storage.load<unknown>().catch(() => null).then((value) => {
      if (disposed) return
      play = new Play(deserialize(value))
      // A game that is resting or parked when the slot comes back has no frame coming.
      draw()
    })
    applyTier()
    resize()
    attention.set(ctxRef.current.attention.attended)

    return () => {
      disposed = true
      play?.putAway()
      if (play?.changed) cadence.change(performance.now(), true)
      mic.shut()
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
      <canvas ref={canvasRef} aria-label={singAndPlayManifest.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}

export const singAndPlayCartridge: Cartridge = {
  manifest: singAndPlayManifest,
  Mount,
}
