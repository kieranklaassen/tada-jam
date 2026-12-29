---
title: Spick and Splat - Plan
type: feat
date: 2026-12-29
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Spick and Splat - Plan

## Goal Capsule

- **Objective:** Two runners, a child's and the iPad's or two children's, race down ringing rainbow tracks through gates that make them grander or filthier, and a very particular judge gives the wreath to the better groomed one. You can lose.
- **Means:** A jam cartridge in raw three.js in the Glockenspiel bars look (KTD1, KTD2), with a pure model behind it (KTD3).
- **Authority:** `AGENTS.md`, then `docs/solutions/conventions/building-a-jam-game.md` and the game-design pack, then this plan. `games/spick-and-splat/ART.md` owns the design detail.
- **Stop conditions:** The look fails on clarity or frame work and so does a second open row, or the owner rejects the look.
- **Execution profile:** One pull request. It is merged only on the owner's word, and nothing is deployed.

---

## Product Contract

### Summary

A race and a makeover in one, for ages 8 and up, against the iPad or against somebody on the same iPad. Dress a runner, ring the bell, slide a finger left and right to choose between gates. Fine gates wash, dress, do hair and hang jewels. Foul gates are mud, a rag sack, a bird's nest of hair and spilt sauce. A sling throws mud at the other runner. At the end a judge looks at both, spot by spot, and the better groomed one gets the wreath.

### Problem Frame

No game on main is a race against somebody, and none lets a child change how a character looks by where it runs. Children of eight find a game dull when it cannot be lost, and what to do still has to be clear without a word.

### Key Decisions

- **Two ways to play, and you can lose.** Settled by the owner while this was being built: ages 8 and up, against the computer or two children on one iPad, and losing has to be possible. The first version of this plan was for ages 4 to 8 and hid the losing. The game-design pack advises against competition for ages 9 to 12; the owner's word wins. Governs R2, R6, R7.
- **The win shows in the world and is kept nowhere.** `AGENTS.md` bans scores. So the judge compares the two pair by pair, one wreath slides along a cord after each pair, and the winner's stand goes up. No number, star, tally or praise, and nothing depends on it. Governs R7.
- **Losing has the last laugh.** Whoever is filthiest shakes it off over the judge. Governs R7.
- **The track rings.** Each bar is a note and the runners' feet are beaters, so running plays a tune. This is the toy under the race. Governs R3.

### Requirements

- R1. At the start the child makes its runner: face, hair, clothes and something to wear each change by a tap on the thing itself or on the tray that holds the next one. The choice is kept from visit to visit.
- R2. Two knobs under the bell choose the iPad's animal or a second child, who has a look and trays of its own. Only the bell starts the run. Both runners go at once and at one pace, side by side, each on its own track under the same gates.
- R3. The runner follows the finger left and right. With two children each half of the glass steers its own runner. Every footfall rings the bar under it, and the bar dips.
- R4. Gates stand two abreast in rows. Green ones: shower, fine clothes, hair done, jewels. Red ones: mud, rag sack, hair in a mess, sauce. A sling throws mud at the other runner, who can move out of the way. Some pairs swap places as the runners come. Green and red differ in shape and in what hangs on them, and not in colour alone.
- R5. What a gate does is seen at once on whoever runs through it, stays on until the next round, and is changed only by a gate for the same spot; a shower also takes off sauce.
- R6. Three animals of rising skill: a pig who likes mud and slinging, a parrot who copies the child, a cat who misses little but will not get wet. Whoever the child beats makes room for the next; whoever beats the child stays. A touch changes the animal at any time.
- R7. The judge looks at the hair of both, then both faces, clothes and fronts, and reacts to what is there. The better groomed gets the wreath, equal ones share it, and whoever has the most messes, and at least two, shakes them off over the judge; equals both shake.
- R8. A round closes: after the wreath and the shake, a touch runs it backwards to the start, clean, with the next round dealt. Nothing new starts without a touch.
- R9. On a first visit the game plays one short round by itself, a fine gate and then a sling, with a ghost hand; any touch ends it. After that one glow and one hand show the next step only when the child is idle.
- R10. Found as left at any instant: mid-run both stand jogging where they were, waiting for a touch; no scene replays.
- R11. No word, letter, numeral or sign; no score, timer, count, praise or unlock.
- R12. The touch rules in `docs/solutions/conventions/touch-rules-that-keep-a-small-childs-finger-in-charge.md`, and with no finger for a while during the run both runners stop and jog on the spot.
- R13. Every line of the quality bar in `docs/art-direction.md`, with measured frame work and a plain statement of what was not measured.

### Scope Boundaries

- No learning goal, so no records and no claim.
- No edit to the template, the look menu's rows, other games, or the harness apart from one shelf line and one cover.
- No live-mix music: it is limited to two games until the owner widens it.
- Considered and not built: runners that bump, slow or trip each other. It would make the race about speed; the request makes it about looks.
- Considered and not built: more gates, tracks or judges. Two runs that feel the same to a child would change the call.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Look: Glockenspiel bars, built in 3D.** The row is open and written as 2D, and no row was reserved for this game by the lead, which the pull request says; its material rule (enamel metal bars, screws, felt, a plain wooden frame, round beaters, everything a bar or a bell) carries over and gives the coloured track the request asks for. Bodies are bells, feet are beaters. It stays apart from Kite Tower (sanded wood) and Claw Machine (studs) by metal sheen and no wood grain on anything that works.
- KTD2. **Raw three.js, one enamel material with vertex colours** lit by a small procedural matcap made at mount; bars instanced; each character part one merged mesh. Nothing of three.js is made at module load, which would shift Pebble Table's audit.
- KTD3. **A pure model** (`race.ts`) takes gestures in track terms and seconds, and the Mount, the opening round and the tests all call it. It returns cues; the view and the sounds read them.
- KTD4. **No physics.** Two parallel tracks and one distance for both, so the runners never overlap, nobody is in front, and both land on the last bar together.
- KTD5. **A round is a fixed order of kinds of question; the seed deals the things and the sides.** The iPad's choices come from the same seed, so a round taken up again goes on as it would have. It sees what the child sees and gets no better start.
- KTD6. **The judge's outcome is fixed and saved when the runners reach the end**; the scene is a view of it. A touch during the scene jumps to the wreath, never past it.
- KTD7. **Age band 8 to 12.** The owner said 8 and up; the contract allows a band of at most five years.

### High-Level Technical Design

```mermaid
stateDiagram-v2
  [*] --> Dress
  Dress --> Run: bell tapped
  Run --> Rest: no finger for a while, or put away
  Rest --> Run: any touch
  Run --> Judge: end of the track (outcome saved)
  Judge --> Done: scene ends or a touch
  Done --> Rewind: touch
  Rewind --> Dress: next rival, both clean
```

```mermaid
flowchart LR
  P[pointers] --> I[input] --> R[race model]
  O[opening round] --> R
  R -->|cues| V[voices]
  R --> G[gait and poses] --> W[three.js view]
  R --> S[save]
```

### Assumptions

- The repository, title, key and look were left open and are chosen here.
- `childAge` changes nothing.
- The "best groomed wins" of the request is read as: fine spots minus messy spots; equal counts share. The count is never shown.

### Risks

- Runners are seen from behind while running, so faces are lost: the head swivels to the child after each gate, and the biggest changes sit on hair and back.
- A glossy rainbow swallows the gates: bars are kept to one value band and gates stand above them against pale ground.
- The headless container has no GPU: draw calls, triangles and script time are measured; real frame rate is not.

---

## Implementation Units

### U1. Sheet and model

- **Goal:** The design sheet and the whole game with no picture.
- **Requirements:** R1 to R8, R10 to R12
- **Files:** `games/spick-and-splat/` from the generator; `ART.md`, `looks.ts`, `gates.ts`, `rival.ts`, `race.ts`, `save.ts`, with `race.test.ts`
- **Test scenarios:**
  - each gate sets its own spot on whoever passes it, and shower clears sauce;
  - a shot hits whoever stays and misses whoever moves; turning gates end as they are run through;
  - over sixty dealt rounds good play mostly beats the pig, the cat is hard, and careless play loses to all three; equal looks share;
  - no runner crosses a post with a fast random finger;
  - a finger lifted, cancelled, doubled or resting; no finger for a while rests the run;
  - put away in every phase and loaded: same phase, nothing replays; damaged saves are repaired field by field; largest save under half the cap;
  - nothing starts after the wreath without a touch.
- **Verification:** `npx vitest run games/spick-and-splat`

### U2. The toy and the look

The repo's order is toy and look before rules. Here the rules were written while the sheet was being checked, so the look is spiked before any gate, dressing or judge is drawn.

- **Goal:** Running on ringing bars, in the finished look, with both runners.
- **Requirements:** R3, R13
- **Dependencies:** U1
- **Files:** `gait.ts`, `tune.ts`, `voices.ts`, `view/*`, `spick-and-splat.tsx`, with `gait.test.ts`, `voices.test.ts`
- **Test scenarios:** no two runners share a gait; one foot meets one bar; every pitch, peak and length in range; frame budget counted.
- **Verification:** Stills at 1180 by 820.

### U3. Gates, dressing, judge, opening round

- **Goal:** The whole loop, clear without words.
- **Requirements:** R1, R4 to R9
- **Dependencies:** U1, U2
- **Files:** `judging.ts`, `hands.ts`, `guide.ts`, `round.ts`, `view/*`, with `hands.test.ts`, `frameBudget.test.ts`
- **Test scenarios:** every kind of mark gives the judge a different reaction; two fingers steer two runners; the opening round reaches the wreath and saves only that it was seen; any touch ends it into a fresh start; one glow at a time.
- **Verification:** A cold playtest proxy, logged in `REFINEMENT.md`.

### U4. Gates of the repo and shared rows

- **Goal:** The game is listed, audited and green.
- **Requirements:** R11, R13
- **Dependencies:** U3
- **Files:** `scripts/intersections/games/spick-and-splat.ts`; one row each in `README.md`, `docs/art-direction.md` section 3 and `harness/shelves.ts`; `harness/covers/spick-and-splat.webp`
- **Test expectation:** none -- the repo's own checks cover it.
- **Verification:** the Verification Contract.

---

## Verification Contract

- `npm run check`, `npm run build`, `npm run egress:built`, `npm run education:built`.
- `npm run check:intersections -- spick-and-splat --ci`, repeated, and Pebble Table's once.
- `npm run perf:jam -- spick-and-splat chrome 6 full`, with the renderer named.

## Definition of Done

- Every requirement has a test or a logged still.
- Someone who did not write the sheet has checked it.
- The pull request says what was not measured and that no child has tried it.
