---
title: "feat: a home that feels like an app on the iPad"
type: feat
status: active
date: 2026-12-20
---

# A home that feels like an app on the iPad

## What was asked

The owner, 2026-12-20: "a nicer, more fun tada jam ipad homepage, more like an app, do 10 design iterations and make it native, nice Swift stuff maybe?"

## Reading chosen

The home the jam's app shows (`ios/`, scheme `TadaJam`) is the web site's home: a header with a search box and a row of ages, a marketing line, and a long page of shelves. It reads as a web page. The ask is for a home that reads as an app a child opens.

- The new home is a page of its own, `harness/AppHome.tsx`. It is shown inside the app (`inApp()`), when the jam is opened from the iPad's home screen (`display-mode: standalone`), and for `?app` in the address, so it can be looked at in any browser. The web site keeps its home; whether the site takes the new one too is the owner's call after seeing it.
- It is built in the web page, not in SwiftUI: every design pass is screenshotted and judged here, the iPhone app and the iPad get the same thing, and a game still opens the way it does now. The native side changes where it helps an app feel native (see below). The owner was offered the SwiftUI reading on a card.

## The home

- One screen, no page scroll: a sky and a landscape fill it edge to edge, alive at idle.
- The games stand as large picture tiles on pages that turn sideways with a finger, with dots, like the iPad's own home screen. A tile squashes under the finger and springs back, and grows into the game (`useLaunch`).
- A rail of shelves (pictures first, short words under them) jumps the pages to a shelf.
- One big tile asks to be played first, and a die picks one at random.
- The grown-up's things (the child's age and a word to look for) are behind a held button, in a sheet that rises from the bottom. The age keeps working as it does now: games for the age first, none hidden.
- Coming back from a game finds the same page and shelf.
- Every game and every demo of the old home can be reached. The showcases stay out of the app, as now.

## Native

- `JamViewController`: the edges of the screen are held back from iOS only while a game is open, so on the home the iPad's own swipes work as in any app.
- No new permissions, no network: R15 and R20 hold as before.

## Passes

Ten passes, each one screenshot at 1180×820 (iPad landscape), critique, one set of fixes, logged in `docs/solutions` only if a lesson comes out of it. Checked on touch with Playwright's `hasTouch` and on a 852×393 phone.

## Tests

`harness/AppHome.test.tsx`: every game and demo has a tile, a shelf goes to its tiles, the age puts its games first and hides none, the held button opens the grown-up sheet and a tap does not, a picked tile opens its game, and the page and shelf are found as left. `npm run check` and the build stay green.
