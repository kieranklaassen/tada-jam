---
title: Closet Breakout - Plan
type: feat
date: 2026-12-29
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Closet Breakout - Plan

## Goal Capsule

- **Objective:** A child of 8 to 10 looks closely at a room of closets, breaks open the one that is a little different and goes through it to a room with twice as many. A wrong closet lets a monster out and they have to run. What to do is seen in the first minute, with no word on screen.
- **Means:** A new canvas 2D jam game from the cartridge template: a pure room maker whose answer is checked, a pure game over attended time, and an airbrushed platform-game view (KTD1 to KTD3).
- **Authority:** Kieran's request and answers, then `AGENTS.md`, then this plan, then `games/closet-breakout/ART.md`.
- **Profile:** one pull request, merged when every check is green (Kieran: "Merge", 2026-12-29). No deploy.
- **Stop when:** the game cannot meet a rule of `AGENTS.md`, or a room cannot be guaranteed to have one answer that can be seen.

## Product Contract

### Summary

A goat in a hat, a coat and trousers is in a house of closets. A tap sends it bounding over the ledges to butt a closet open. One closet in the room is slightly different, and that one is the way on, to twice as many closets: two, four, eight, sixteen, thirty-two, and then the garden. Behind every other door is a monster, and the goat runs down a corridor with it at its heels while the child taps to jump.

### Problem Frame

The request: break closets open, monsters in some, a door out in another, for 8 to 10, a bit like Mario. Then the answers: the right door has to be a little different and you have to look, a wrong one means running away, the right one leads to double the closets, and the puzzles get harder with each level. Earlier games here were found hard to understand, so there is one rule and it is shown before it is needed.

### Key Decisions

- **Closets are broken open; a monster in the wrong ones** (session-settled: user-directed). Governs R1, R4.
- **The right door is slightly different, found by looking** (session-settled: user-directed, chosen over sounds, footprints or a riddle on the door). Governs R2, R3.
- **You have to run from the monster** (session-settled: user-directed, chosen over being out at once). Governs R4, R5.
- **The right closet leads to a room with double the closets, and it gets harder** (session-settled: user-directed, chosen over winning at the first door). Governs R3, R6.
- **Being caught means that level again** (session-settled: user-directed, chosen over starting from the beginning). Governs R5.
- **Ages 8 to 10; like a bright platform game** (session-settled: user-directed; original characters, art, sound and names are the reading). Governs R9.

### Requirements

- R1. A tap on a shut closet sends the goat there over the ledges; it lowers its head, butts, and the closet breaks open. A tap on another closet on the way changes where it goes.
- R2. One closet in a room is different and leads on. Every other closet is what its room says a monster's closet is. There is one answer, and it can be seen before anything is opened.
- R3. The rooms ask it in more than one way, one at a time: one unlike all the others; one that never stirs; one without a twin; one that breaks the pattern. The difference gets smaller from room to room and from house to house.
- R4. A wrong closet lets its monster out. The goat flees along a corridor, a tap makes it jump what lies there, and a door at the end shuts the monster out. Back in the room that closet stands open with its monster in it, so what was learned stays.
- R5. A stumble costs the hat, then the coat, then the trousers, which the monster wears from then on. After the third the goat is caught: it runs off in its underpants, and the same level begins again with every closet shut and the difference somewhere new. Earlier rooms stay done and there is no verdict.
- R6. The right closet takes the goat into the next room with twice as many. After thirty-two comes the garden, where two houses stand: one like the last, and a bigger one that is harder. The child picks.
- R7. On a first visit a monster is seen walking into its closet, and its portrait with that closet hangs over the room of two. The first jump waits for the child's first tap, however long it takes.
- R8. A child who is stuck taps the goat. It bleats, and one wrong closet opens a crack with eyes in it, up to a quarter of the wrong ones in a room.
- R9. The game meets the quality bar, the wordless rule and its registered look.
- R10. Put away at any moment, the room opens as it was left; nothing replays.
- R11. How many rooms and closets, how different the right one is, what a stumble costs, and what being caught means sit in one module of named values.

### Acceptance Examples

- AE1. Two closets and a portrait of a monster by a red one: the blue one leads on. Covers R2, R7.
- AE2. Four closets, one with its knob on the other side: that one leads on, to eight. Covers R2, R6.
- AE3. A wrong closet, a clean run: back in the room, fully dressed, that closet open. Covers R4.
- AE4. Three stumbles in one room of eight: eight shut closets again, a new one the odd one. Covers R5.
- AE5. Put away in the middle of the corridor: on return the goat is in the room and the closet is open. Covers R10.

### Scope Boundaries

No joystick, no score, no level numbers, no clock, no speech, no learning claim. Not in the Waldorf app.

### Outstanding Questions

- Deferred, with defaults kept in R11's module: whether the game ends (R6) and whether "riddles" was meant literally (R3 reads it as harder looking).

## Planning Contract

### Key Technical Decisions

- KTD1. Canvas 2D from `templates/cartridge`, in the ledger row "Airbrush gradient poster": the round, lit solidity of a platform game at the cost of stamping sprites.
- KTD2. `closets.ts` makes a room from a seed and says which closet stands out by the room's own rule. Tests compare the two for every kind of room, so R2 is proved.
- KTD3. `play.ts` is the whole game over attended time with no drawing, shared by the Mount and the tests. `rules.ts` holds R11.
- KTD4. The save holds the closets and not the seed, so a later change to the maker does not change a room in progress. A monster's outcome is saved when its closet breaks.

### Risks

- A difference too small to see at thirty-two closets. Each feature is drawn at the smallest size it is asked at and looked at in a still.
- The chase makes the wrong closet the fun one. It is meant to be fun; what it costs is clothes and, at worst, this room again.

## Implementation Units

- U1. Design sheet, checked by someone who did not write it. `games/closet-breakout/ART.md`.
- U2. Rooms with tests (R2, R3, R6, R11). `rules.ts`, `closets.ts`, `layout.ts`, `config.ts`.
- U3. Play and save with tests (R1, R4 to R8, R10). `play.ts`, `save.ts`.
- U4. Look, motion, sound, guidance (R7, R9). `airbrush.ts`, `closetArt.ts`, `goat.ts`, `monsters.ts`, `scenery.ts`, `view.ts`, `voices.ts`, `closet-breakout.tsx`.
- U5. Refinement in logged passes, cold playtest, ledger row, shelf line, cover, README. `REFINEMENT.md`, `docs/art-direction.md`, `harness/shelves.ts`, `README.md`.

Test scenarios: each AE; every room of every house over many seeds has exactly one answer; a wrong or damaged save opens a room; each obstacle can be cleared; each frame stays inside the stamp budget and paints nothing late.

## Verification Contract

`npm run check`, `npm run build`, `npm run egress:built`, `npm run education:built`, `npm run perf:jam -- closet-breakout`, and play in a browser with touch.

## Definition of Done

Every R is shown by a test or a still, the gates pass, the sheet has passed, abandoned code is gone, and the pull request is merged on green.
