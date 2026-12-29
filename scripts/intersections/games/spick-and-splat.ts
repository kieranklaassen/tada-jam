import type { Driver, Frac, GameAudit } from '../types.ts'

// Spick and Splat: two runners on two glockenspiels, the gates over them, a
// start bell with trays of clothes, and a judge. The moments start from saved
// rounds: everything there is to put on, both ways to play, a run steered
// through every kind of gate on each side, what is slung, and the judge with
// each way a round can end.

const SLOT = 'tada-jam:slot:spick-and-splat'
type Marks = { hair: number; face: number; clothes: number; front: number }
type Look = { face: number; hair: number; clothes: number; worn: number }
const marks = (hair = 0, face = 0, clothes = 0, front = 0): Marks => ({ hair, face, clothes, front })
const look = (n: number): Look => ({ face: n % 5, hair: n, clothes: n, worn: n })
/** A round in which every thing on a gate is the second of its two. */
const ALL_NEW = 49
const END = 17 + 16 * 8 + 14

async function open(d: Driver, over: Record<string, unknown>): Promise<void> {
  await d.reload()
  await d.reload({ [SLOT]: { v: 1, two: false, look: look(0), look2: look(3), rival: 0, seed: 11, phase: 'dress', d: 0, x: 0, rx: 0, me: marks(), other: marks(), shown: true, ...over } })
  await d.wait(600)
}
const L: Frac = [0.32, 0.85], R: Frac = [0.68, 0.85]
const dressed = (n: number, two: boolean) => async (d: Driver): Promise<void> => {
  await open(d, { look: look(n), look2: look((n + 1) % 6), rival: n % 3, two })
  await d.wait(900)
  for (const part of ['hair', 'face', 'clothes', 'worn']) { const at = await d.find(`^tray-me-${part}`); if (at) await d.tap(at); await d.wait(400) }
}
/** A stretch of a run: from side to side, a row at a time. */
const run = (from: number, first: Frac, over: Record<string, unknown>) => async (d: Driver): Promise<void> => {
  await open(d, { phase: 'run', d: from, ...over })
  let side = first
  await d.press(side)
  for (let i = 0; i < 5; i++) { await d.wait(1500); side = side === L ? R : L; await d.move(side, 250) }
  await d.release()
}
const judged = (me: Marks, other: Marks, over: Record<string, unknown> = {}) => async (d: Driver): Promise<void> => {
  await open(d, { phase: 'run', d: END - 3, me, other, ...over })
  await d.tap(L)
  await d.wait(9200)
  await d.tap([0.5, 0.95])
  await d.wait(3200)
}

const audit: GameAudit = {
  enforce: true,
  query: 'tier=0&seed=11',
  childAge: 8,
  sampleMs: 400,
  ignore: [
    // Soft contact shadows, the ring under a child's runner and the ring where mud comes down: flat decals with depth writing off.
    '^shadow-blobs', '^player-rings', '^landing-rings',
    // Screen-facing sprites drawn without a depth test, and the clear pane of the reading glass.
    '^glow', '^ghost-hand', 'glass-pane',
    // Drops and bits in the air for a moment, a clod on its way, and mud that lies where it fell.
    '^bits', '^drops', '^blobs', '^puddles',
    // Screws are half sunk into their bars by design, two to a bar.
    '^screws',
    // The meadow and what is planted in it, out of everybody's reach.
    '^meadow', '^hills', '^bell-flowers',
  ],
  allow: [
    // Thighs swing inside skirts, and a mouth opens in its face.
    { a: '-thigh-|-tail', b: '-body', kind: 'pose', upTo: 1.9, reason: 'a thigh starts inside the hips and swings under the skirt, and a tail comes out from under it' },
    { a: '-mouth', b: '-head', kind: 'pose', upTo: 1.6, reason: 'a mouth is set into its face and opens there' },
    // One runner is a body with a head, limbs, hair, clothes, finery and mess put on it, which press into each other as it leans, squashes and looks round.
    { a: '^me>', b: '^me>', kind: 'pose', upTo: 1.45, reason: 'a runner is one soft puppet: what it wears is set into its own head and body and moves with them' },
    { a: '^rival>', b: '^rival>', kind: 'pose', upTo: 1.45, reason: 'a runner is one soft puppet: what it wears is set into its own head and body and moves with them' },
    { a: '^judge|^moustache', b: '^judge|^moustache', upTo: 0.6, reason: 'the face of the judge is set into his bell, and what is shaken over him sticks to it' },
    { a: '^(me|rival)>.*-eyes', b: '^(me|rival)>.*-front-head', kind: 'pose', upTo: 1.8, reason: 'sauce hangs over an eye that looks about and blinks under it' },
    { a: '^(me|rival)>.*-worn', b: '^(me|rival)>.*-tail', kind: 'pose', upTo: 1.65, reason: 'a tail swings under the cape that hangs over it' },
    // The gates.
    { a: '^gates-', b: '^bars-', upTo: 0.2, reason: 'the posts of a gate are let into the bar they stand on' },
    { a: '^axles', b: '^bars-', upTo: 0.2, reason: 'the axle of a turning pair is let into the bar it stands on' },
    { a: '^gates-', b: '^sign-', upTo: 0.25, reason: 'what hangs on a gate is stuck on to it, and nods on it' },
    { a: '^bars-', b: '^bed', upTo: 0.35, reason: 'a struck bar dips into the felt it lies on' },
    { a: '^gates-', b: '^axles', upTo: 0.2, reason: 'the two gates of a turning pair hang on their axle' },
    { a: '^sign-', b: '^axles', upTo: 0.15, reason: 'what hangs on a turning gate brushes past the axle' },
    { a: '^gates-|^sign-(jewels|stars)', b: '-front-head', upTo: 1.1, reason: 'a crown or a band with stars comes down off its gate on to a head, past the top of that gate and of the one beside it' },
    { a: '^gates-|^sign-', b: '^(me|rival)>', upTo: 0.2, reason: 'an arm thrown out or a tall head brushes the gate it runs through' },
    { a: '^bars-', b: '-foot-', upTo: 0.2, reason: 'a struck bar springs back against the beater' },
    // The start and the end.
    { a: '^wreath-me', b: '^wreath-rival', upTo: 1.1, reason: 'a shared wreath comes apart into two out of one' },
    { a: '^wreath-', b: '^(me|rival)>', upTo: 0.3, reason: 'the wreath is laid round a neck and rests on it' },
    { a: '^wreath-', b: '^(me|rival)>.*-body', upTo: 0.8, reason: 'the leaves of the wreath lie over the gold shoulders of the suit' },
    { a: '^rack-', b: '-hair', upTo: 0.12, reason: 'a pigtail swings over the edge of a tray' },
    { a: '^judge', b: '^deck', upTo: 0.15, reason: 'the judge rocks on his rim' },
    { a: '^stand-', b: '^deck', upTo: 0.9, reason: 'the stands come up out of the deck' },
    { a: '^cord', b: '^deck', upTo: 0.3, reason: 'the two posts of the cord are let into the deck' },
    { a: '^start-post', b: '^start-bell', upTo: 0.15, reason: 'the bell hangs in the hook of its post' },
  ],
  moments: [
    { name: 'first-visit', run: async (d) => { await d.reload(); await d.reload({ [SLOT]: null }); await d.wait(27000) } },
    ...[1, 2, 4].map((n) => ({ name: `trying-on-${n}`, run: dressed(n, false) })),
    ...[0, 2].map((n) => ({ name: `two-trying-on-${n}`, run: dressed(n, true) })),
    { name: 'run-start', run: async (d) => { await open(d, { look: look(1) }); const bell = await d.find('^start-bell'); if (bell) await d.tap(bell); await d.wait(4500) } },
    { name: 'run-pig-left', run: run(12, L, { look: look(1) }) },
    { name: 'run-parrot-right', run: run(12, R, { look: look(5), rival: 1, seed: ALL_NEW }) },
    { name: 'run-cat-late', run: run(76, L, { look: look(3), rival: 2, seed: 77 }) },
    { name: 'run-two', run: run(40, R, { look: look(4), look2: look(1), two: true, seed: 5 }) },
    { name: 'won-over-the-pig', run: judged(marks(1, 1, 1, 1), marks(-1, -1, -1, -1), { seed: 2 }) },
    { name: 'lost-to-the-parrot', run: judged(marks(-1, -1, -1, -1), marks(1, 1, 1, 1), { rival: 1, look: look(4), seed: ALL_NEW }) },
    { name: 'shared-with-the-cat', run: judged(marks(1, -1, 1, -1), marks(-1, 1, -1, 1), { rival: 2, look: look(5), seed: ALL_NEW }) },
    { name: 'two-judged-plain', run: judged(marks(0, 0, 1, 0), marks(0, 0, 0, 0), { two: true, look: look(3), look2: look(2) }) },
  ],
}

export default audit
