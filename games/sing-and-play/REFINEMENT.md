<!-- template: cartridge/REFINEMENT.md v3 -->
# Refinement log

## Status

- Stage: gates. The sheet and the code were read once by someone who did not write them. Fifteen findings; all are fixed. The fixed sheet has not had a second round.
- Look in use: Gummed-paper shapes on black, the first choice. No other look was tried.
- Open: never played by a child, and never sung into by one. Not seen on an iPad, not heard by a person, not run in WebKit. Whether the iPad app's own address gets a microphone is not checked on a device.

### Template notes

- `audio.ts`: the building blocks for synthesized sound are gone, since every sound is a clip. Added: `wake` (sound before the first touch, where the browser allows it), `hush` (everything that rings dies away before the piano listens), `running` (the microphone comes in through the same context).
- `game.tsx`, `scene.ts`, `state.ts`, `symbols.ts` and `input.ts` are not in this game. `play.ts` holds the rules and what plays by itself, `save.ts` the saved state.
- **For the template:** `dispose` in the Mount hands on what was pending, and not what the put-away itself just changed. A game whose put-away changes something loses it when the child goes home.

### For the owner to decide

- A new permission, `microphone` (Δ6 in `AGENTS.md`), and with it one question from iOS or the browser to a grown-up.
- The lights always run through the whole song first, and then each key waits.
- There is no fanfare at the end. The bird sings the last notes back.

## Pass log

Frame rates: the container's Chromium at 1180×820 and pixel ratio 2, a production build, and a software renderer with no graphics chip. An iPad was not measured.

| Pass | Looked at | Critique | Fix set | Frame rate | Still weak |
| --- | --- | --- | --- | --- | --- |
| 1 | The first showing, six moments | The bird sang low and the far right of the piano lit up. The bird sat behind the lever. The song's circles were small. | A song that fits stays where it was sung; the bird moved; a larger row | not measured | Is it right about a real voice? |
| 2 | One round with a tune of six notes from a voice that was not made for this game, through a fake microphone | Two of six notes were lit an octave too high: on "ah" a voice can be louder in its octave than in itself. | The pitch reader looks once more at twice the length; tests over two octaves | not measured | Fast singing |
| 3 | The second reader's fifteen findings | Going home while singing lost the song. The piano heard its own bells. A double tap shut the speaker. Quick joined notes were lost. Confetti at the end is a reward. | All of them, with a test that plays the whole page | 50 with the tier pinned to full, 59 when it picks its own; Closet Breakout in the same setup 46 | A child has to sing into it |

## For the pull request

### How the game meets the quality bar

- **Alive at idle.** Eyes wander and blink, the bird bobs, the hare or the snail moves.
- **Motion and sound on every touch.** While the speaker is open the answer is motion alone, because the piano would hear it.
- **Weight.** Keys, eyes, lever, beak and lid each have a spring of their own.
- **Clear shapes.** White keys 90 units wide, black ones 60, the lever's knob 80.
- **Wordless.** No word, letter or numeral.
- **Guidance.** One whole round is shown first. Then a glow at 1.5 seconds and a hand at 3.5, on the speaker or on the key that waits.
- **Frame rate.** See the pass log. About 120 flat pieces a frame, held by a test.
- **Assets.** Drawn in code. Every sound is written in Kkfonie and rendered to one file of 170 KB.

### The learning claim

No learning goal and no claim.

### Defaults taken for the owner

The three in "For the owner to decide", and: the lever starts a third of the way down; the speaker shuts by itself six seconds after the last note, or after fifteen seconds of nothing; a song keeps at most 32 notes.

### What the next builder should know

[`docs/solutions/conventions/listening-to-a-child-through-the-microphone.md`](../../docs/solutions/conventions/listening-to-a-child-through-the-microphone.md)
