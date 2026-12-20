# The jam on iPhone and iPad

A small Swift app with no dependencies. It holds the jam's production build and shows it full screen. Everything plays with the network off, from the first launch.

The project makes two apps from the same Swift files: the whole jam (scheme `TadaJam`), and [the Waldorf games on an iPad](#the-waldorf-games) (scheme `Waldorf`).

## Run it

```sh
npm ci && npm run build      # in the repo; the app is built from dist/
open ios/TadaJam.xcodeproj   # Xcode 16 or later
```

Pick a simulator and press Run. For your own phone, choose your team under Signing & Capabilities (a free Apple ID works for seven days at a time) and pick the phone. After a change to a game, run `npm run build` and press Run again. `-route "#/play/mama-boot"` as a launch argument opens a game in a debug build.

Haptics need a real iPhone: a simulator and an iPad have no haptic motor.

## The Waldorf games

```sh
npm ci && npm run waldorf:build   # built from dist-waldorf/
open ios/TadaJam.xcodeproj        # pick the scheme Waldorf and an iPad
```

It is iPad only and sits beside the jam's app with saves of its own (`computer.tada.waldorf`). To call it something else, change the one line in `Config/Waldorf.xcconfig`. To add or drop a game, see `apps/waldorf/games.ts`. Its icon and its black launch colour are in `Waldorf/Assets.xcassets`. It has no haptics switch in Settings, since an iPad has no haptic motor.

## What is in it

| File | Job |
|---|---|
| `BundleSchemeHandler.swift` | serves `dist/` (or `dist-waldorf/`) at `tada-jam://app/` |
| `SaveMirror.swift`, `shim.js` | copy `localStorage` into Application Support as it changes, and put back what the web view lost |
| `Haptics.swift` | a soft tap when a finger lands in a game, and the four feels a game can ask for with `ctx.haptics` (Δ5 in `AGENTS.md`) |
| `JamViewController.swift` | landscape, edge to edge, edge swipes deferred while a game is open (on the home page iOS's own swipes work), every request and navigation out refused, home page back when iOS ends the page |

The jam's app opens on a home of its own, `harness/AppHome.tsx`: one screen, the games in a row that turns sideways, a dock of shelves, and the child's age behind a held button. A browser shows it with `?app` in the address, and so does the jam opened from an iPad's home screen.

A grown-up turns haptics off in the Settings app, under Tada Jam. The showcases are left out, since they need a keyboard.

## Left out on purpose

Push, badges, purchases, accounts, analytics and crash reports (Tada R15 and R20). Syncing saves between devices is not here either. InstantRecord would do that through Tada, and its Swift package links to this project.

## Before the App Store

A signing team, the Kids Category questions, screenshots, and an icon someone has drawn (the one here is the wordmark's symbol on paper).
