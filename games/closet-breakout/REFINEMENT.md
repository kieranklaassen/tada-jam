<!-- template: cartridge/REFINEMENT.md v3 -->
# Refinement log

## Status

- Stage: gates. The sheet was checked twice by someone who did not write it. Round 1 found nine faults and round 2 fourteen, with twelve findings in the code; all are fixed in the sheet or the code. The fixed sheet has not had a third round.
- Look in use: Airbrush gradient poster, the first choice. No other look was tried.
- Second round, 2026-12-29, on the owner's words: harder, a house can really be lost, rooms laid out by chance, holes. Pass 5.
- Open: never played by a child. Not seen on an iPad, not heard by a person, not run in WebKit.

### Template notes

- `input.ts` and its test are not in this game: every act is one tap, taken from the pointer events in the Mount. The type `Point` moved to `stage.ts`.
- `scene.ts`, `state.ts` and `symbols.ts` are not in this game either. `play.ts` holds the rules and what plays by itself, and `save.ts` the saved state. The band allows numerals and the game draws none.
- **For the template:** a second finger is ignored while any finger is down, so a resting hand blocks the game. Here a finger that has rested half a second no longer counts.

### For the owner to decide

- The third stumble loses the house: it starts again at two closets, or an easier house does. Clothes stay lost from room to room, and each right closet brings one piece back. Speeds, numbers and chances stand in `rules.ts`.
- A hole in a room costs nothing, one in the corridor costs a piece.
- After thirty-two closets the goat is out, and picks an easier or a harder house. There is no room of sixty-four: the closets would be smaller than a finger.

## Pass log

Frame rates: the container's Chromium at 1180×820 and pixel ratio 2, a production build, tier pinned to full, and a software renderer with no graphics chip. An iPad was not measured.

| Pass | Looked at | Critique | Fix set | Frame rate | Still weak |
| --- | --- | --- | --- | --- | --- |
| 1 | First visit, every level, run, garden | The goat flees through the monster. A picture in the corridor is cut in half where two lengths join. The hand hides the goat's face at the first jump. | Flees away from the monster; the corridor joins; a dotted arc shows the jump | 49 in the room of thirty-two, 52 in the run | Clothes on monsters |
| 2 | The three monsters with what they took | A coat over a mouth looks like a tongue. An upside-down hat looks like a mistake. A piece is worn while it is still in the air. | Hats upright, coats beside the body, a piece is worn when it lands | not measured | Is the goal clear? |
| 3 | Cold play of three houses by someone told nothing; the second check | "Nothing shows what I want." The hand tapped the monster's closet first. The goat hid the handles. Small handles. The end was flat. Every house looked the same. Quick taps never broke a closet. The next room was saved a second late. | The goat thinks of outside; the hand starts at the portrait; every closet clear of the goat; handles on dark plates; joy and petals outside; colours for each house; what comes next is saved at once; all the round 2 findings | 45 and 45; Wrap the Cat in the same setup 31 and 31 | A child has to say whether a still room is understood |
| 4 | A code review of the result | The dark ring jumped open when the goat was off the stage. The hand gave the first room away. A resize wiped the flying planks. The goat's thought stayed behind when it walked off. | All of them, with tests for the ring and the resize | not measured again | As above |
| 5 | Twenty-four rooms by chance, a run with nobody jumping, the lost house | A window stood behind the goat where it comes in. The goat smiled in its underpants. The monster outside turned its back and reached off the screen. | All three | 38 in the room of thirty-two and 38 in the run, with other work running on the same machine | Whether a lamp is understood before the first bang |

## For the pull request

### How the game meets the quality bar

- **Alive at idle.** The goat breathes, blinks and follows the finger with its eyes, monsters in open closets watch the goat, still rooms stir.
- **Motion and sound on every touch.** Also while the goat is busy: an ear and a pip.
- **Weight.** Run-up, hit, planks that bounce, a landing squash, a stumble.
- **Clear shapes.** Three monster outlines, one goat, and one place on a closet for each feature. Closets are at least 109 by 143 units.
- **Wordless.** No word, letter or numeral is drawn, although the band allows numerals.
- **Guidance.** Glow, then a hand, on what can always be done and never on the answer alone.
- **Frame rate.** See the pass log. Under 190 stamps a frame, held by a test that plays every level of every house.
- **Assets.** All drawn and synthesized in code.

### The learning claim

No learning goal and no claim.

### Defaults taken for the owner

Those in "For the owner to decide", and: a first visit at nine or older starts in the second house; bleating opens some wrong closets a crack as help; the first jump of all waits for the finger.

### What the next builder should know

In a game about small differences, everything else that varies is a false clue: a settling spring that was stopped a moment early left closets a few pixels apart, and a tester read it as the answer. And what stands in front of a clue hides it: check where the hero comes to rest.
