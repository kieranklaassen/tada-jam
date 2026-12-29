<!-- template: cartridge/ART.md v3 -->
# Design sheet

Written before any game code, and checked by someone who did not write it. The look follows the sheet at the end of this file.

Spick and Splat is a race and a makeover in one, for one child against the iPad or two children on one iPad. Each dresses a runner. Somebody rings the start bell, and both run side by side, each down its own track of ringing bars, under the same gates, some of which make a runner grander and some filthier. At the end a judge compares the two, pair by pair, and a wreath slides along its cord to the better groomed one. You can lose. It has no learning goal. The words used below: a **bar** is one note of the track, a **row** is two gates side by side, a **spot** is one of the four places the judge looks at: hair, face, clothes, front.

## What the owner settled, and where it wins

After the first sheet, which was for ages 4 to 8, the owner said three things: it is for 8 and up; it is played against the computer or by two children on one iPad; and you must really be able to lose, or it is no fun. They win over two lines of the packs, and this is on purpose:

- `ages-9-to-12.md` advises against competition. Here two children do compete, and one of them loses.
- `ages-4-to-6.md` no longer governs. The game got faster, throws things, and has gates that swap places.

What still holds: no number, tally, star, praise, prize, timer or unlock. No count of wins is kept. The one thing a win changes is which animal waits at the start, and a touch on it changes that.

One line of the packs is set aside by the builder and not by the owner: `ordered-challenges-high-success.md` and `liveliness-from-causing-and-comedy.md` say difficulty never comes from speed. The pace rises by about a third within a round, the same for both runners, and the next round starts slow again. After playing, the owner found the running much too fast and asked for a little slower: it is about a fifth slower at the start and a quarter at the end. The numbers are `PACE` and `FAST` in `course.ts`.

## The band and its age rule

- The manifest band is 8 to 12, so age 8 governs. A reader of signs could be shown numerals from this age; the game needs none and has no `symbols.ts`.
- A gate is shown by the thing itself hanging on it (a shower rose that drips, a bucket of mud that tips), and by its frame: fine is a round green arch in flower, foul is crooked red sticks with thorns, a sling is a square blue frame with a yellow beam. So nobody needs to see red from green.
- Age 8 falls in the cue table's row for 7 and up: no written word or letter, no symbol standing alone, no timers, points or verdict chrome, no long hint chains. The pack's rule is `ages-9-to-12.md`. `ctx.childAge` sets nothing, and `null` gives the same game.

## The toy

Running on the bars. The runner's feet are beaters. Every footfall strikes the bar under it: the bar rings its own note, dips and springs back, and lights up. The bars are laid so that running plays a tune, and the other runner's feet play a third above it, softer. The finger owns the runner sideways: from the frame it lands the runner leans and swings over to it, body first and head after and arms out. Running goes on by itself; what the finger does is swerve. A landing finger gets a whoosh that rises or falls with the way the runner goes, and a drag after it is answered by the body, over the ringing bars. A runner takes the gate on the side its middle is on, and beside a post it is held clear of the post. With no gate and nobody next to it it is still a pleasure: a small bell galloping over a rainbow that sings, faster and faster.

## What each gate does, and what is new on day 15

| Gate | On whoever runs through | What stays on them | What the judge does on finding it |
| --- | --- | --- | --- |
| **Shower** (green) | water drums on the head like rain on a tin roof, foam flies up, a squeaky rub | a high shine, rosy cheeks, two soap bubbles that circle | sees himself in the shine and curls his moustache, a rising squeak |
| **Mud** (red) | a fat glop, the runner skids and its feet slap | brown splats on face, back and feet; wet slaps with every step | pinches his nose, leans away, a sinking honk |
| **Fine clothes** (green) | cloth whirls round it with a swish and a harp-like run up | a wide gown of three tiers with a gold hem that swings | bows so low that he bongs his own rim on the ground |
| **Rag sack** (red) | a dry flump and a cough of dust | a patched sack tied with string, a fly | his moustache drops and hangs, a wooden clonk |
| **Hair done** (green) | snip snip snip and a rising zip | a tall coil of hair with pearls on pins that nod | stretches up on tiptoe to see the top, a long upward slide |
| **Hair in a mess** (red) | a crackle and a pop | hair on end like a nest, with a small bird sitting in it | the bird pecks his nose, a toot |
| **Jewels** (green) | a cascade of small bells | a crown and a string of big beads that click | his eyes go round, one ting per bead |
| **Sauce** (red) | a wet splurt and a plop | red and yellow sauce down the front and back, a noodle over one ear | tastes it, and his moustache shoots straight up: a spluttering raspberry |
| **Face paint** (green) | a brush tickles from side to side | petals round the eyes, dots and small stars on the cheeks | sees himself in the shine and curls his moustache |
| **Cream pie** (red) | a flat smack, and cream flies up | dollops of cream all round the face, and the pie on top with its cherry | pinches his nose, as at mud |
| **Fine suit** (green) | a swish of cloth and a small fanfare | a dark blue tailcoat with gold lace and shoulder pieces | bows, as to a gown |
| **Rubbish bag** (red) | thin plastic crackles, a tin clatters | a bag knotted round the neck, with a banana and a tin stuck to it | his moustache drops, as at a sack |
| **Flowers in the hair** (green) | small pops, one for each flower | a heap of six big flowers | stretches up to see the top |
| **Slime** (red) | a long wet stretch that lets go | green drips all round the head, three points, and two eyes that somebody left in it | a toot, as at a nest |
| **Stars** (green) | two springs boing, then two high notes | two stars on springs, and a sash with a star before and behind | his eyes go round, as at jewels |
| **Ice cream** (red) | a cold splat and a drip | the cone upside down on the head, two colours down the front | tastes it, as sauce |
| **Sling** (blue) | the beam knocks, a whistle slides up and down, and a clod of mud, or of cream where the round has pies, flies over to the other run | nothing on whoever ran through it; on the other, a splat if it is hit, or a puddle on the bars with a dull plop if it is not | nothing of its own: he finds the mud on whoever was hit, as in the Mud row |
| **Nothing there** | | as it was dressed at the start | hums and passes on |

**A round has eight of these sixteen.** For each of the four places the seed deals one fine thing out of two and one foul thing out of two, so there are 256 sets, and two rounds in a row rarely look alike. What is slung, the puddles, and what sticks to the judge take the colours of the round. The owner asked for this after playing: more choice, more things, more variation. Within a round it is still only eight things, so a child reads a gate at a glance, and each of a pair does the same for the judge. One difference is worth knowing: a shower also takes off what was spilt down the front, and paint does not.

At the start, the things to change: face (five colours, a pop of the cheek), hair (pigtails, a cloud of curls, a crest, a plait, two buns, long and loose with a band: a springy boing, each at its own pitch), clothes (dots, stripes, petals, a coat with buttons, dungarees, a green hoodie with a star: a flap of cloth, each at its own pitch), something to wear (round glasses, a bow, a scarf, a pair of wings, a hero's cape, headphones: a click, a flump, a whisk, a flutter, a billow, two thumps). Each combines with each, and all of them with all sixteen things: wings stick out of a rag sack, glasses get sauce on them.

The wrong use works and is the better joke: every red gate on purpose gives a runner with a bird in its hair, a noodle over its ear and a sack full of dust, who shakes itself over the judge at the end.

**On day 15** the child reads two rows at once: sauce just before a shower costs nothing, jewels just before sauce are gone. It looks at the two foul gates of a row and takes the mess that a gate further on can mend, or the one on a place that is a mess already. It listens for the swap that rings, which is the last, and swerves on it. It takes the sling only when the other one has a clean face to lose. It knows that the parrot goes where the child goes, unless she sees that it is a mess, and that the cat keeps dry whenever that costs her nothing. And it plays somebody in the same room, who knows all of this too.

## The representation

None. There is no learning goal and no school idea.

## The four mechanic questions

- **Swap.** Nothing to swap: what a gate does to a character is the whole content.
- **Attention.** The next row, what the runner already has on, what the other has on, and what is in the air.
- **Fun.** The swerve, which is the toy, and doing it to somebody.
- **Guess.** Partly. Measured over sixty dealt rounds against each animal: a child who steers at random, and gets out of no mud's way, loses 52 rounds in 100 to the pig, 80 to the parrot and 87 to the cat. One who plays well but not perfectly (nine right in ten where the gates stand still, two in three where they turn, every other clod dodged; a guess at a child, not a measurement) loses 33, 53 and 69 and wins 44, 21 and 13. One who always takes the better gate and dodges everything wins 83, 48 and 37 and loses 2, 0 and 10. So playing every gate right is not always enough against the cat: in a row of two foul gates the cheaper one now can be the dearer one later, and whoever looks a row ahead does better.

## The error as a consequence

A foul gate does what its thing does to the runner, at once, where it can be seen, and the run goes on at the same pace. It stays on until the round is over or until a gate for the same spot changes it; a shower also takes off sauce. At the end it costs: the judge finds it and the wreath slides toward the other one. Whoever ends behind hangs its head while the other is lifted up on its stand wearing the wreath; equals share it. Whoever has the most messes, if that is two or more, then shakes them off over the judge, winner or not, and two who are level both do.

## The designed order, and what is stored

A round is nine rows, and each asks one kind of question. There are four orders (`ROUNDS` in `gates.ts`), and the seed deals one. Each starts with something easy, has its first sling by the fourth row, turning gates from the second row on at the earliest, and ends turning, sling. The last clod comes down just before the stands, so nobody has won before the end.

- **Plain.** Something fine or something foul.
- **Two.** Two fine things for two spots. Which one is still missing?
- **Woe.** Two foul things for two spots. Which one costs me least?
- **Sling.** Something fine for me, or mud for you? The clod comes down where the other one was, a second later, and a ring on the bars shows where. Whoever moves is not hit.
- **Turning.** A fine and a foul gate on one axle that swap places every three bars, three times or four as the seed deals, the last time half a second before the runners are there. So where they hung when first seen does not say where they will be.

Which things hang there, on which side, and in which of the four orders is dealt from the seed, so a round can be read and not learnt by heart. Both runners always have the same gates over them. The pace goes up from the first row to the last by about a third.

Against the iPad the pig comes first, then the parrot, then the cat. When the child wins, the next one comes; whoever beat the child stays for another go. A touch on the animal at the start changes who it is, at any time, so nothing is locked.

On a first visit the game plays one short round by itself (below, "The scenes"). A visit after that opens as it was left.

Saved: the version; one child or two; each child's four choices; which animal; the round's seed; the phase; how far the runners are; the side each is on; the four spots of each; whether the first showing has been seen. The wreath, who shook and the splashes on the judge are worked out from the spots. What is in the air, puddles, drops and dust are short-lived and gone on load.

A choice is saved when it is made, a gate when it is passed, the outcome when the runners reach the end. Put away in mid-run, both stand jogging on the bar where they were, and go on at a touch.

## The characters and their fixed tastes

- **A child's runner.** It wants to be off: it jogs on the spot and looks from the trays to the bell. It turns its head right round to show its face after each gate: chin up in a gown, cross-eyed at a noodle, shut tight in mud. A ring in its own colour, orange or blue, runs along under it.
- **The pig.** Loves a puddle or a pie more than the wreath, and slinging most of all. Dodges about half. Sturdy, rolls a little from side to side.
- **The parrot.** Goes where the child goes, unless she sees that it is a mess, and wears what the child wears. Dodges three in four. Hops with both feet, her head jerking.
- **The cat.** Wants to be admired and misses very little, but hates water: beside a shower she takes whatever will not dirty her, another fine thing or the sling, and gets wet only when the other gate would spoil her. Dodges nearly everything. Runs on tiptoe, tail up.
- **The judge.** A great old brass bell with a moustache, brows and a reading glass. Wants things spotless. Likes a shine, a gown, tall hair and beads; dislikes mud, sacks, birds and sauce. He stands tall at the end of the track, and his wreath hangs from a cord between two posts.
- **The lookers-on.** Drums with faces beside the track, who turn to watch the runners pass and hop on the beat.

All three animals see only what the child sees, and make up their minds a few steps before a row. None is given a better start, pace or deal.

## The start, and two ways to play

Under the bell are two round knobs: a robot's face, and two children's heads. The one that is on is large and stands out. With the heads on, a second child stands where the animal was and a second set of trays comes up beside it. Each has its own look, kept from visit to visit. A finger on a tray or on the runner itself changes that one thing, round and round. Only the bell starts the run.

In a run against the iPad either half of the glass steers the child, and the hand that shows it moves over the child's own run. With two, the left half is the left runner's and the right half the right one's, and a finger that strays over the middle still belongs to whoever put it down. No finger has to reach: the middle two thirds of a half go from edge to edge.

## The scenes

- **The first showing.** On a first visit a ghost hand plays one short round with two rows: it taps the hair and the clothes, rings the bell, takes the gown while the pig runs into the mud, and slings mud at the pig, who has just washed. The judge looks them over and the wreath is the child's. About 26 seconds. Any touch ends it, and the child stands at the start, clean. It is marked as seen when it starts, and nothing else it does is saved.
- **Looked over.** Both land on the last bar together, hop on to two stands and turn round. The judge holds his glass to one runner's hair and then the other's, then to both faces, both clothes and both fronts, with the reaction from the grid. After each pair the wreath slides toward the finer one. Then it drops round a neck and that stand goes up, or it comes apart in two when they are equal. Then somebody may shake. About 8 seconds. A touch jumps to the wreath and not past it: the two seconds after it are who won and why, and a child who drums on the glass to hurry would otherwise never see them.
- **Back to the start.** Caused by a touch, once the scene is over; a touch on the judge or on a runner is answered by that one instead. The track runs backwards under them, all its bars in one long glissando, and they stand at the start, clean, with the next round dealt.

A round ends with the wreath on, and stays so as long as anybody likes. If no finger has touched for nine seconds during a run, both runners stop and jog on the spot until one does.

## The records

None: no learning goal, and no school skill is claimed.

## The look

**Glockenspiel bars, built in 3D.** Everything around the runners is a bar, a bell, a drum or a beater. The menu's row was written for 2D and is open; no row was reserved for this game by the lead.

- **Two tracks** of enamelled metal bars in the eight colours of the scale, one colour for each note, with a steel screw at each end, on felt strips in a plain wooden frame. The tune moves by neighbours, so the colours run down the track in waves. A low bar is longer than a high one.
- **Runners** are built as a child is, which the owner asked for after seeing them as wide hand bells: slim, about three and a half heads tall, with a neck, a waist, bent elbows and legs with knees that reach for the bar they land on. Skin and hair have natural colours. The animals have the same body, a little broader or narrower, with hooves, claws or paws. Clothes are clothes: a dotted dress, a striped shirt with shorts, a petal skirt over tights, a coat with trousers. Skirts end above the knee so that a running thigh stays under them. Arms are folded in between the posts of a gate.
- **What hangs on a gate** is as large as a runner. It is the same thing that ends up on the runner.
- **The meadow** is flat green with round hills, trees that are stacks of cymbals, flowers that are small bells, and drums with faces. Paler with distance, so the gates stand out against it.
- **The judge** is a brass bell as tall as two runners, with a moustache, brows, a red nose and a wooden handle for a topknot.
- **Flags** of felt with small bells between them hang over the start and behind the judge.

One material draws all of it: a colour and a shine for each triangle, lit by a small painted ball made when the game opens (a matcap), so there are no lights and no shadow maps. The shine has three levels: enamel, felt and metal. Shadows are soft round blobs. There is no post pass.

It stays apart from Kite Tower (sanded wood) and Claw Machine (studs) by metal sheen, screws and the absence of grain, and from Lane Runner by the bars.

Weak points, known: a runner is seen from behind for most of a run, which is why hair, wings and bow are large and why it looks round after each gate.
