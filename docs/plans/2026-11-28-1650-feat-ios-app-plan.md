---
title: The jam as an iPhone app - Plan
type: feat
date: 2026-11-28
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# The jam as an iPhone app - Plan

## Goal Capsule

- **Objective:** Every jam game plays on an iPhone or iPad with no network, keeps its saves, and is felt in the hand.
- **Means:** a small Swift app around `WKWebView` that holds the production build (KTD1).
- **Authority:** Kieran's request, then `AGENTS.md`, then this plan.
- **Profile:** one draft pull request. Merging, signing and the App Store stay with Kieran.
- **Stop when:** WebKit cannot run the bundled games from the app's own scheme.

## Product Contract

### Requirements

- R1. The app opens and every game and demo plays with the network off, from the first launch.
- R2. Saves survive the web view losing its own storage. A put-away keeps what the jam's storage has flushed.
- R3. A finger landing in a game is felt. A game can ask for more through `ctx.haptics`, which is absent off the phone.
- R4. Nothing is felt while a game is unattended, parked or hidden. A grown-up can turn it off in the Settings app.
- R5. Nothing leaves the device: no request, no navigation out, no permission prompt, no analytics (Tada R20).
- R6. Landscape, edge to edge, and a swipe at an edge does not throw a child out of the game.
- R7. The web build and the games' contract stay as they are for every other shell.

### Scope Boundaries

No push, badge, purchase or account (Tada R15). No sync between devices. No App Store submission. Showcases, which need a keyboard, are left out of the app. An iPad has no haptic motor.

## Planning Contract

- KTD1. **A dependency-free Swift shell, not Capacitor or Ruby Native.** Three things are needed (files, saves, haptics), and each is under a hundred lines. Ruby Native loads a server's pages, so it does not play offline.
- KTD2. **InstantRecord is not used here.** It makes Rails models local-first, and the jam has no Rails server or models: the games need their files on the device. Its Swift package can be linked to this same shell later, to sync saves through `tada.computer`.
- KTD3. **Saves are mirrored from `localStorage` at the web view's edge**, so games, prefs and demos are covered and `harness/storage.ts` does not change.
- KTD4. **The touch is felt natively, in a gesture recognizer**, ahead of JavaScript and in every game at once. `ctx.haptics` is an optional proposed contract change, Δ5.
- KTD5. **A content rule list blocks http and ws**, so the egress rule holds at run time.

### Assumptions

The app is the jam, not Tada's kid-land. Kieran was asked; the work goes on meanwhile.

## Implementation Units

### U1. The shell
`ios/`: Xcode project, scheme handler, view controller, save mirror, haptics, icon, privacy manifest, Settings switch. Covers R1, R2, R4, R5, R6.

### U2. Haptics in the contract
`harness/haptics.ts`, `harness/contract.ts`, `harness/JamShell.tsx`, `games/types.ts`, with tests. Covers R3, R4, R7.

### U3. Three games that use it
Balloon Pop Parade, Mama Boot and Five in the Bed, each with a `feel.ts` that maps what happened to a feel, and a test. Covers R3.

### U4. CI on a Mac
`.github/workflows/ios.yml` builds, then runs tests in a simulator that open every game from the app. Covers R1, R2, R5.

## Verification Contract

`npm run check`, `npm run build`, `npm run egress:built`; the macOS job; every game looked at in a phone-sized window.

## Definition of Done

Both CI workflows green, `ios/README.md` says how to run it on a phone, and what was not checked on a real phone is listed in the PR.
