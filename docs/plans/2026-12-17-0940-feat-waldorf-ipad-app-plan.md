---
title: The Waldorf games as an iPad app - Plan
type: feat
date: 2026-12-17
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# The Waldorf games as an iPad app - Plan

## Goal Capsule

- **Objective:** A child picks up the iPad, sees only the Waldorf games, and the screen itself looks like a hand-made Waldorf frame: black, with its corners cut off.
- **Means:** a second web build that holds only these games (KTD1), inside a second target of the Swift app that is already here (KTD2).
- **Authority:** Kieran's words in the thread, then `AGENTS.md`, then this plan.
- **Profile:** one draft pull request. Merging, signing, installing and the App Store stay with Kieran.
- **Stop when:** a second target cannot share the first one's Swift files.

## Product Contract

### Summary

An iPad app called Abgeappt holds the jam's 27 Waldorf games and nothing else. Its home page is all of them at once, as pictures in cut-cornered frames on black. A black surround with cut corners stays around the home page and every game.

### Problem Frame

The jam's app shows more than eighty games and the first versions of most of them. The calm ones made after Waldorf handwork, festivals and tales are spread over six shelves among slicing, stacking and racing. The jam's look is cream with round corners, which is the opposite of Waldorf.

### Key Decisions

- **An app of its own.** (session-settled: user-directed — chosen over a Waldorf shelf in the jam's app: "only packs all the Waldorf games") Governs R1, R2.
- **Black, with corners cut at an angle.** (session-settled: user-directed — chosen over rounded corners, which were offered on a card and passed over: "really waldorf style so make it black and abgeeckt") Governs R4, R5.
- **The name is Abgeappt.** It was Abgeeckt at first, the German word for corners cut off at an angle, with Waldorf Games as the other choice. (changed 2026-12-20, user-directed: "maybe name Abgeappt?") Governs R3.

### Requirements

- R1. The app holds the 27 games of the list in KTD3, and the 24 demos that grew into one of them. No other game, no other demo and no showcase is in its files. (changed 2026-12-17, user-directed: "i want also the old one", "all the games also the old ones")
- R2. The home page shows every one of them at once on an iPad in landscape, with no scrolling, no words and no choice to make first. It works for a child who cannot read.
- R3. The name a person sees comes from one line in one file.
- R4. The surround is pure black, so it runs on into the iPad's own bezel. The corners are cut at an angle, not quite 45 degrees and not all alike. Nothing in the app's own chrome is round.
- R5. The surround is there on the home page, while a game opens, and in every game. It covers nothing a child has to touch or see in any of them.
- R6. The app runs on iPad only. It plays with no network and keeps its saves apart from the jam's app.
- R7. The jam's own build, its app and every game stay as they are.
- R8. What is round inside a game is cut to straight sides like the frame, in this app only. The jam's games stay as they are. (added 2026-12-17, user-directed: "in the games make the rounded stuff look like the iPad") Changed the same day, user-directed: "round is ok, not all have to be abgeeckt". Arches and rounded corners stay cut; full circles and the solids of the 3D games are round again.
- R9. A game's picture goes around the cut corners and is not cut off at them, and a touch there lands on what is seen. (added 2026-12-17, user-directed: "elements in the game should go around the edges, now it's a hard cut")
- R10. Every game sounds soft and pentatonic, on instruments made with live-mix or recorded and free to use, with quiet music under it. The jam's sound stays as it is. (added 2026-12-17, user-directed: "they are too harsh, maybe more soft, pentatonic, use live-mix for all the Waldorf games, soft and maybe some open source samples")

### Scope Boundaries

No new game and no change to a game's look. No App Store submission. Nothing on the deployed jam. No second language on the home page, since it has no words.

## Planning Contract

- KTD1. **`apps/waldorf/` is its own small Vite root that names its games by import, and builds to `dist-waldorf/`.** `harness/games.ts` and `harness/covers.ts` take in every folder with a glob, so filtering at run time would still ship the whole jam (R1). A build of its own needs no switch inside the harness (R7). It uses `JamShell` and `CornerControl` as they are. `useLaunch` gets an optional corner radius, since it opens a game through a rounded window; the jam's own page keeps its default. The app does not import `harness/games.ts`, `harness/covers.ts` or `harness/demos.ts`.
- KTD2. **A second target in `ios/TadaJam.xcodeproj`, compiled from the same Swift files.** It is its own module, `Waldorf`, so the two never write the same module file, and the shared tests know which app they are in from a `WALDORF` compile flag. It has its own scheme, its own icon, its own black launch colour (also named `Paper`), `TARGETED_DEVICE_FAMILY = 2` and bundle id `computer.tada.waldorf`, which a new name does not touch. The haptics switch in Settings is left out, since an iPad has no haptic motor.
- KTD3. **A game is on the list when what is written down about its origin says Waldorf.** For 24 that is `basedOn` in the demo the game grew from: advent-market, bark-boats, block-castle, box-fort, bread-day, dress-for-weather, fairy-house, farm-morning, flower-table, goodnight-teddy, ice-palace, lantern-walk, leaf-creatures, mushroom-village, nature-walk, rainbow-world, sand-kingdom, tape-town (from chalk-town), tea-time, tiny-island, treetop-village, wash-day, wet-paint, wool-picture. The other three are named exceptions, because they never were a demo: dark-garden (the Advent spiral), mother-holle (the Grimm tale) and something-in-the-shoe (the shoe set out on St Nicholas eve). The idea sheet they came from, of 2026-11-24 and not in this repo, marks them Waldorf. The games themselves do not say so. A test reads the demos and fails when one that says Waldorf has a game missing from the list.
- KTD4. **The surround is four thin edges and four small corner pieces laid over the page, not a `clip-path` on the game.** A clip over a full-screen WebGL canvas is composited again every frame. The game itself is laid out inside the edges and measures its own element, so nothing in a game changes. One CSS variable sets the size of the cut and one the width of the edge.
- KTD5. **The name lives in `ios/Config/Waldorf.xcconfig`.** `Info.plist` reads it as a build setting, so the jam's own target now sets that too. The home page has no words (R2), so no second place holds it (R3).

### Assumptions

- Glow Pegs, a neon light-peg toy in an arcade cabinet, names Waldorf in its origin for its five-note tunes alone. The rule kept it; the owner, told so, answered "only add the Waldorf games", so it is out and `games.test.ts` names it.
- Kieran wants the app ready to install and has not asked for it to be put on the iPad in this run.

### Risks

- A game may keep something a finger needs in a corner. U3 looks at all of them at iPad size, and the cut is made smaller, or the edge wider, until none is touched.
- The Xcode project is written by hand and only the macOS job can compile it.

## Implementation Units

### U1. The Waldorf-only build

- **Goal:** the games in a build of their own.
- **Requirements:** R1, R7, KTD1, KTD3.
- **Files:** `apps/waldorf/index.html`, `apps/waldorf/main.tsx`, `apps/waldorf/games.ts`, `apps/waldorf/games.test.ts`, `apps/waldorf/vite.config.ts`, `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `scripts/egress-check.ts`, `test/egress.test.ts`, `.github/workflows/ci.yml`.
- **Approach:** `waldorf:build` and `waldorf:serve` scripts. CI builds and scans it in the job that builds the jam. The source egress scan takes in `apps/`, and the built scan takes the folder to scan.
- **Test scenarios:** every demo whose `basedOn` says Waldorf has its game in the list, through the catalog's `game` name where it has one; the list has no game twice; each picture on the list exists; an outside address in `apps/` source is found by the scan.
- **Verification:** no asset of a game off the list is in `dist-waldorf/`.

### U2. The home page and the surround

- **Goal:** the look.
- **Requirements:** R2, R4, R5, KTD4.
- **Dependencies:** U1.
- **Files:** `apps/waldorf/Home.tsx`, `apps/waldorf/Home.test.tsx`, `apps/waldorf/Surround.tsx`, `apps/waldorf/waldorf.css`, `harness/useLaunch.ts`.
- **Approach:** each picture's frame has its own slightly different cut, taken from its place in the list, so it is the same on every visit. The home control over a game is cut as well.
- **Test scenarios:** the page shows one button for each game and each is named for a screen reader; no text is drawn; a tap opens that game's address; an address of a game off the list shows the home page.

### U3. Every game looked at inside the surround

- **Goal:** R5 holds in every game.
- **Requirements:** R5.
- **Dependencies:** U2.
- **Approach:** screenshots of the production build at 1180×820 and 1024×768, each corner and the home control looked at.
- **Test expectation:** none. It is a visual check, and its result goes in the pull request.

### U4. The iPad app

- **Goal:** the second target, tested on a simulated iPad.
- **Requirements:** R3, R6, R7, KTD2, KTD5.
- **Dependencies:** U1.
- **Files:** `ios/TadaJam.xcodeproj/project.pbxproj`, `ios/TadaJam.xcodeproj/xcshareddata/xcschemes/Waldorf.xcscheme`, `ios/Config/Info.plist`, `ios/Config/Waldorf.xcconfig`, `ios/Waldorf/Assets.xcassets/`, `ios/TadaJamTests/JamTests.swift`, `.github/workflows/ios.yml`.
- **Approach:** the same tests run in both apps. The jam's app takes its games from the repo's folders, as now. The Waldorf app takes them from the list in `apps/waldorf/games.ts`, checks that its home page shows as many, and has no demo to open. CI runs the two apps side by side.
- **Test scenarios:** every game opens in the iPad app with no error; saves come back; nothing leaves the device; the app's name is the one in the xcconfig; the jam's app passes unchanged.

### U5. The docs

- **Goal:** the next person can build and change it.
- **Requirements:** R3.
- **Files:** `README.md`, `AGENTS.md`, `ios/README.md`.
- **Test expectation:** none, docs only.

## Verification Contract

`npm run check`, `npm run build`, `npm run egress:built`, `npm run waldorf:build`, `npm run egress:waldorf`, and the macOS job for both apps.

## Definition of Done

- R1 to R10 hold, and both CI workflows are green.
- The pull request says what was not checked on a real iPad.
- Nothing tried and dropped is left in the diff.
