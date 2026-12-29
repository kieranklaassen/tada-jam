<!-- template: cartridge/REFINEMENT.md v3 -->
# Refinement log

## Status

- Stage: gates.
- Look in use: Glockenspiel bars, built in 3D. The first look tried; no second was needed.
- Sheet: round 1, one fresh checker, not passed, 12 findings, all but two applied (the build order below, and the look row, which only the lead can reserve). Then the owner's word changed the game (ages 8 and up, two ways to play, you can lose) and the sheet was rewritten for it. Round 2, a second fresh checker on the rewritten sheet: not passed, 10 findings, eight applied (one of them a fault in the rules: turning gates always ended where they were first seen). Two are left as they are, with the reason in the sheet: the pace that rises within a round, and the two seconds after the wreath that a touch does not skip. **No checker has read the sheet since.**
- Open: the look's row in the menu is left as it is for the lead. No iPad, no WebKit, nobody has listened to it, and no child has played it.

The rules were written before the look was spiked, which is the wrong way round. The look was then tried before any gate or judge was drawn.

### Template notes

- `guidance.ts` changed: the glow comes after 1.5 s and the hand after 3.5 s, and the number of showings is no longer in `config.ts`.
- `round.ts` is taken from another game in the jam: it plays the opening round. **For the template.**
- `hands.ts` stands in for the gestures of `input.ts`, of which only the tap distance is used: this game steers from the frame a finger lands, and two fingers steer two runners.
- `scene.ts` and `stage.ts` are not used and were removed.

### For the owner to decide

- The look and the toy, seen for the first time with the whole game.
- Whether the pace may still rise within a round, now by a third. The packs say difficulty never comes from speed; `FAST` in `course.ts` is the one number.
- Whether it is hard enough now, or too hard. The numbers are in `rival.ts` and `course.ts`.

## Pass log

Frame rates: none. The builder's machine draws in software (SwiftShader), which says nothing about a tablet.

| Pass | Looked at | Critique | Fix set | Still weak |
| --- | --- | --- | --- | --- |
| 1 | First stills at 1180 by 820 | Reads at once as a glockenspiel; the characters are funny. A white ball and a drum in the middle of the track, the trays cut off at the left | Every hidden instance starts hidden; wider framing | Much bare sky |
| 2 | The run, the judge and two children, moment by moment on a stepped clock | The judge is flat and has corners. Winning does not show from across a room. Losing shows nowhere | A rounder, darker brass judge; the winner's stand goes up; the winner jumps, the loser hangs its head | The start is still bare at the top |
| 3 | The start and the opening round | The runners are small and the sky is empty | The camera closer; felt flags and bells over the start and behind the judge; a smaller glow | |
| 4 | The opening round in a test | The mud slung in it missed, because the pig was on its way to the middle by then, so the round ended equal | Nobody is moved out of the way of what is coming down | |
| 5 | What a frame submits | 434,000 triangles and 84 draws | Rows, drums and the far end are drawn only within the haze; rounder things than anybody sees made plainer: 270,000 and 71 | Heavy for an old iPad; it is not measured there |
| 6 | The intersection audit | Trees through drums, the judge standing in the bars, the start post in the track, trays through their pole, a shower through a cog, screws and felt in one plane | Each moved or resized; the bars leave off where a wooden deck begins | |
| 7 | Losing, on the finished build | The stands stuck out of the front of the deck | A deeper deck | |
| 8 | A cold look at stills only, by a reader told nothing | Start, good and bad gates and who won are read. The hand that shows the steering pointed at the pig. Not read from stills: what the sling does, that two can play beyond the two-faces knob, why the winner won in detail | Either half of the glass now steers, as with two children, and the hand moves over the child's own run | The sling is learnt only by seeing the mud fly; nobody has watched a child meet it |
| 9 | Code review by five fresh readers | A finger still down after a newer one lifted was dead; so was one held into the next round; a run put away coasted on when it woke, and lost the mud in the air; a new geometry every frame at the start | All fixed, the first four each with a test | |
| 10 | The intersection audit in CI, sampled at other moments than before, and then three times as densely | The parrot's wing went through a gate post; a tipped pig sank into its bar | Arms fold in between the posts, a runner keeps a little further from them, and a tipped body rolls on its rim: `clearance.test.ts` holds both, wherever a runner is in its lane | |
| 11 | The owner's word on the first picture: too fat, a bit odd, make them normal and more real | Every runner was a wide bell with a head of nearly half its height | A child's proportions, with waist, neck, elbows and knees; legs that reach for the bar; natural skin and hair; clothes that are clothes; faces and sleeves on the trays. Looked at from the front, the side and behind, standing, running, dressed up and dirty | Skirts are stiff; the pig keeps its hoofs and curls |
| 12 | The owner's word after playing: the running is much too fast, make it a little slower, and I want to be able to lose | Slower alone would make it easier, and the pig dodged one clod in four | A fifth to a quarter slower; all three animals choose and dodge better; the last two rows are a turning pair and a sling, so a lead can still go; a sling is worth most when it dirties a clean face. A test plays a child who is good but not perfect and holds that it loses to each animal and still wins some | How often a real child slips is a guess |
| 13 | The intersection audit at the new pace | The string of jewels went through the cog of a turning pair | A smaller cog and a slightly smaller string; `clearance.test.ts` holds it for every sign | |
| 14 | The owner asked for more choice, more things and more variation | Eight things on the gates every round, always in the same order of rows; four of each thing to wear | A second thing for each of the eight, dealt by the seed; four orders of rows and a row with two foul gates; two more hairstyles, outfits and extras. Seen on sheets and in play: gold stars were too dark in metal (enamel now), the cape cut into the back (moved and widened), the skin on the rubbish bag read as a letter (a whole banana now). New shapes were too heavy for the budget and lost triangles until every tested round passed | not measured |

## For the pull request

### How the game meets the quality bar

- **Alive at idle.** The runners jog, look about and blink, the bell sways when something has been tried on, the drums watch, the gates nod and drip.
- **Motion and sound on every touch.** Everything a finger lands on answers in the same frame. A finger in a run is heard and seen in the lean.
- **Weight, squash, follow-through.** Bars dip and spring back; bodies lean before heads; gowns, pigtails and wings follow. Each of the four kinds of runner has its own gait, held apart by a test.
- **Kid-clear silhouettes.** Fine, foul and sling gates differ in shape as well as colour. Nothing to press is smaller than about 50 px at 1180 by 820.
- **Wordless.** No word, letter, numeral or sign. A first visit plays one whole round by itself, and any touch ends it.
- **60 fps on an iPad: not measured.** Counted instead: at most 78 draws and 280,000 triangles a frame (`frameBudget.test.ts`), one material, no lights, no shadow maps, no post pass, pixel ratio at most 2 with four quality steps.
- **Procedural.** No asset is loaded.

### The learning claim

None. The game has no learning goal and is designed from no record.

### Defaults taken for the owner

- The title, the key, the look, three animals and their order.
- Two children sit side by side and each has half of the glass.
- Equal runners share the wreath.
- Whoever beat the child stays; the next animal comes only when the child wins. A touch changes it at any time.
- Nothing is kept about who won.

### What the next builder should know

- A run with everything over it twice draws a great deal. Draw what is inside the haze and nothing else, from the first day.
- Drive the pictures with a stepped clock. In software drawing a second of play takes ten, and a screenshot on the wall clock misses every moment that matters.
