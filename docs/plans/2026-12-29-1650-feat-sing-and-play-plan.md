---
title: Sing It, Play It - Plan
type: feat
date: 2026-12-29
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Sing It, Play It - Plan

## Goal Capsule

- **Objective:** A child sings something of their own, and a moment later plays that same tune on a piano by tapping the keys that light up. What to do is seen in the first half minute, with no word on screen.
- **Means:** A new canvas 2D jam game from the cartridge template. A pure ear turns the pitch of a voice into keys; a pure game over attended time holds the piano, the horn, the lights and the lever; the piano's sound is made in Kkfonie (KTD1 to KTD5).
- **Authority:** Kieran's request and the addition about the lever, then `AGENTS.md`, then this plan, then `games/sing-and-play/ART.md`.
- **Profile:** one draft pull request. No merge and no deploy without Kieran's word.
- **Stop when:** a sung tune cannot be read well enough to be recognised when played back, or the voice would have to leave the device.

## Product Contract

### Problem Frame

The request: a picture of a piano; press a little speaker, sing, close it again; it thinks for a moment; then it slowly lights the keys to tap, so that you can play what you just sang. Added: a little lever you can pull to show the lights more slowly, so that it is easier. Earlier games here were found hard to understand, so the loop is shown once and one thing is asked at a time.

### Key Decisions

- **Sing first, then the keys light and the child plays it** (session-settled: user-directed). Governs R1 to R4.
- **The speaker is opened to sing and closed again by the child** (session-settled: user-directed). Governs R1, R2.
- **A lever makes the lights slower** (session-settled: user-directed). Governs R5.
- **Kkfonie for the sound** (session-settled: user-directed, "the following programming language", then its two repositories). Kkfonie describes sound and has no screen, touch or microphone input in a browser page of our own, so it makes every sound and TypeScript makes the rest. Governs R7.

### Requirements

- R1. A tap on the speaker opens it and starts listening, on that tap and never before. While it is open the child sees that they are heard.
- R2. A tap on the open speaker closes it. The microphone is off from that moment, and also whenever the game is put away, hidden or closed.
- R3. After a short think, the sung notes light up one after the other on the keys, in the rhythm they were sung, slowed down.
- R4. Then the next key to play is lit and waits for the child for as long as it takes. Another key simply sounds. After the last key the piano is delighted, and the same tune can be played again.
- R5. A lever sets how slowly the lights go, from about as sung to about three times slower. It can be moved at any moment.
- R6. The voice stays on the device: nothing is recorded, saved or sent. Only the list of keys is saved.
- R7. The piano and every other sound are written in Kkfonie, and their source is in the repository.
- R8. The keys always play, several fingers at once, with nothing sung.
- R9. Without a microphone, or when it is refused, the game still plays: the bird on the piano sings a tune instead.
- R10. Every rule of `AGENTS.md` holds; ages 4 to 9; no words, no scores.

### Acceptance Examples

- AE1. A tune sung at any height, a little out of tune, with vibrato or slides, lights the keys of that tune. (R3)
- AE2. "la la la" on one pitch lights that key three times. (R3)
- AE3. Silence, a hiss or a knock lights nothing: the piano is puzzled, and the tune from before is still there. (R2, R3)
- AE4. The game is put away while listening: the microphone goes off, and on return what was heard is not lost. (R2)

### Scope Boundaries

Not in this change: chords or more than one voice at once, saving several songs, playing along with a recording, a port to Tada (it needs the `microphone` permission there too), and the Waldorf app.

## Planning Contract

### Key Technical Decisions

- KTD1. **Pitch by YIN on an AnalyserNode, read once a frame.** No worklet and no library: an AudioWorklet does not exist on an http page, and the arithmetic is small. The reading is a pure function of samples, tested on synthetic voices.
- KTD2. **Notes by the cheapest path through semitones** (Viterbi) instead of rounding each reading, so vibrato and slides do not become extra keys. The tune's own tuning is measured first and taken off, so a child who sings a third of a semitone flat all through still gets the right keys. Repeated notes are split where the loudness dips.
- KTD3. **The tune is moved by whole octaves to fit the keys, and by semitones only when no octave fits.** Twelve white keys, C4 to G5, so a key is about 90 px wide.
- KTD4. **Sounds are rendered from Kkfonie into one small committed file**, inlined in the bundle and decoded on the first touch. Kkfonie can build WebAssembly, but Tada's content policy refuses it and it needs a worklet. The piano is Felt Upright from kkfonie-instruments; the others are written for this game.
- KTD5. **`microphone` joins the closed permission set** as proposed delta Δ6, as `camera` did in Tada. A test fails a game that asks for a stream without declaring it. The iPad app lets the microphone through for its own pages and still refuses the camera.

### Assumptions

- Playing means: the lights first show the whole tune once at the lever's speed, then each key waits for the finger. The request can be read as either of the two; together they cover both, and the lever has something to slow down.
- Pulling the lever while the child is playing shows the rest of the tune again at the new speed.
- The look is "Gummed-paper shapes on black", an open row, because a lit key reads best on black.

### Implementation Units

- U1. `sound/`: `piano.kkf`, `friends.kkf`, `make-sounds.mjs`, `clips.ts`, `sounds.mp3`, `README.md`. (R7)
- U2. `pitch.ts`, `ear.ts` with tests on synthetic voices: vibrato, slides, noise, octave, tuning, repeated notes. (R3, AE1 to AE3)
- U3. `keys.ts`, `play.ts`, `save.ts` with tests: the phases, the lever, wrong keys, putting away. (R1 to R5, R8, R9, AE3, AE4)
- U4. `mic.ts` with tests: asked for only on a tap, refused, late, stopped. (R1, R2, R6, R9)
- U5. `view.ts` and parts, `audio.ts`, `sing-and-play.tsx`, `ART.md`, `REFINEMENT.md`. (R1, R3 to R5, R8, R10)
- U6. `harness/contract.ts`, `AGENTS.md`, `test/games.test.ts`, `ios/`, shelves, README, cover, look ledger. (KTD5)

### Verification Contract

`npm run check`; `npm run build` with `egress:built` and `education:built`; `npm run waldorf:build` with `egress:waldorf`; the intersection audit for this key; in Chromium with a recorded voice as its microphone, the whole loop played by touch; stills at 1180×820 and phone size. A real iPad, a real child's voice and the sound by ear are not checked here and are said to be open.

### Definition of Done

Every requirement has a passing check or is named as open in the pull request, the checks above are green, and a draft pull request is open.
