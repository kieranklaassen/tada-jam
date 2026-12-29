<!-- template: cartridge/ART.md v3 -->
# Design sheet

## The band and its age rule

Ages 8 to 10. The youngest, eight, governs: no word, letter or numeral is needed or shown, and one new way of being different arrives at a time. The band starts above six, so numerals would be allowed; the game draws none. The band reaches ages 9 to 12, so failure is large, funny and free, and nothing is babyish (pack: game-design, ages-9-to-12.md).

`ctx.childAge` sets only where a first visit starts: nine and older start in the second house, eight and younger, and no age at all, in the first. A saved position wins over it.

## The toy

A tap sends a goat bounding over ledges to butt a closet open. Its ear flicks and it pips when the finger lands. It runs, leaps, backs off a step, lowers its head and hits. The closet lurches and the door bursts into planks that bounce and tumble. A tap on bare floor makes it run there and hop. It is a pleasure without a goal because the goat has weight and wood breaks well.

## The object-by-action grid, and what is new on day 15

| | tap | tap again | the goat bleats | the chase |
| --- | --- | --- | --- | --- |
| Shut closet | butted open: run, thud, planks | the goat turns to it, a hoof scrape | one opens a crack, a growl | none is there |
| Floor | the goat runs there and hops, hooves | hops again | does not apply | the goat jumps, a spring |
| Goat | bleats | bleats another way | does not apply | the goat jumps, a spring |
| Round monster, in its open closet | its pupils grow, a rising pip | they shrink again, a falling pip | shuts its eyes tight, a squeak | bounces after you, a boing at each bounce |
| Long monster, in its open closet | folds itself smaller, an accordion wheeze | unfolds, the wheeze backwards | claps its hands over its ears, a clap | runs on its hands, slaps |
| Soft monster, in its open closet | wobbles, a gurgle | wobbles the other way, a lower gurgle | sings along, a wavering hoot | flops along, squelches |
| Portrait | swings on its nail, a creak | swings again, another creak | does not apply | none is there |

Where a cell says "does not apply" or "none is there" the two never meet: the portrait and the floor have no ears, and the corridor has no closet and no portrait. In the chase a tap anywhere is the goat's jump with its spring, a tap on the monster included. A tap while the goat is too busy to be sent anywhere still gets the ear and the pip.

On day 15 the child finds one closet among thirty-two that has no twin, and knows how to look for it: take one feature at a time. On day 1 the answer was the blue one.

## The representation

No school idea and no claim. The looking is done on real things in the room. A closet has a colour, a crown, a cut-out, a knob on one side, panels, feet, hinges and a drawer. In a portrait, odd or twins room the difference is in one of those. In a pattern room it is in where a closet stands in the row. In a still room it is in whether the closet stirs. The six door colours differ in lightness as well as in hue, yellow and mint least.

## The four mechanic questions

- **Swap.** The closets are what is looked at; with sums on the doors it would be another game.
- **Attention.** What all the others have in common, and which one does not have it.
- **Fun.** The butt is the answer to the looking, and what bursts out says who was right.
- **Guess.** In a room of four a first guess is wrong three times in four, and each wrong one is a run down the corridor that can cost clothes. A child who guesses their way through thirty-two runs a great deal. That is allowed, and looking is quicker. Bleating does not solve a room: at most a quarter of the wrong closets stand open a crack at once, rounded up, and none in a room of two. A broken door is left leaning beside its closet, so what it looked like can still be compared.

## The error as a consequence

A wrong closet lets its monster out and the goat has to run. In the corridor a stumble over something on the floor lets the monster reach it and take the hat, then the coat, then the trousers. A door at the end shuts the monster out. Back in the room its closet stands open with the monster in it, wearing what it took, so the child has one closet fewer to look at. With the third piece gone the goat is caught: it runs off in its underpants, and that level begins again, dressed, with every closet shut and a new one that is different, placed by chance. The rooms before it stay done. There is no cross and no wrong sound.

The monster hurries the goat because the owner asked for a run. It is the one place in the game with pressure, it lasts five to twelve seconds, it starts only from a closet the child broke open, and the first jump of a first visit waits for the finger.

What a stumble costs, what being caught means and how long a run is are named values in `rules.ts`.

## The designed order, and what is stored

A house has five rooms: two, four, eight, sixteen and thirty-two closets. The ways a room asks:

- **portrait**: two closets, and a picture of a monster with its own closet. The other one leads on.
- **odd**: all the same but one.
- **still**: all look the same and stir, because something is in them. One never does. They begin by stirring all at once. After that each shut closet with a monster in it stirs at least once in every five seconds of attended time, at its own moment and large enough to see from across the room.
- **twins**: several looks, each on two closets or more. One has no twin.
- **pattern**: two looks take turns along each floor. One is out of turn.

| house | two | four | eight | sixteen | thirty-two |
| --- | --- | --- | --- | --- | --- |
| `cottage` | portrait, large | odd, large | odd, middling | odd, middling | odd, middling |
| `farmhouse` | portrait, middling | odd, middling | still | pattern, large | odd, small |
| `inn` | portrait, middling | still | twins, large | odd, small | pattern, middling |
| `manor` | portrait, small | odd, small | twins, middling | still | twins, large |
| `castle` | portrait, small | odd, small | twins, small | pattern, small | twins, middling |

Large is colour, crown or cut-out. Middling is the knob, its side, the panels or the feet. Small is the hinges, the drawer's knobs or which way the cut-out faces.

In the garden two houses stand: the one before the house just left, which is easier, and the next, which is bigger. The child picks. After `cottage` the two are a `cottage` and a `farmhouse`, after `castle` a `manor` and a `castle`, so every house can be reached from every other. Each house has its own wall and roof outside, and its rooms and corridor their own colours. Every house is laid out afresh when it is entered, so a house played again never has the same answers. Nothing names the position.

Saved: the version; the house; whether the goat is in a room or in the garden; the room's number, its way of asking, its closets feature by feature, which one leads on; one number that decides which monster lives where; for each closet whether it is shut, a crack open or broken open and which pieces its monster wears; and whether the first showing and the first jump have been. What the goat wears is whatever no monster in the room is wearing. A wrong closet is saved as open when it breaks, and a piece on its monster when it is taken, so a put-away in the corridor is found back in the room with what was lost so far. What comes next (the next room, the garden, the house picked, or that level again) is laid out and saved the moment it is certain: when the right closet breaks, when a house is knocked on, when the third piece is taken. It is shown behind the dark a moment later. The first showing is marked when it starts. The run, planks on the floor, a tilted portrait and where the goat stands are not saved: on load the floor is clear, the portrait hangs straight and the goat stands at the edge of the room.

## The characters and their fixed tastes

- **The goat.** Wants out. Likes a run-up and its own clothes. Dislikes being without them, and looks down at itself.
- **The round monster.** Fur and mostly eyes. Wants to see. Likes a finger near it: its pupils grow. Dislikes a bleat: it shuts its eyes. The hat goes on its head, and the coat over an arm it does not have.
- **The long monster.** Folded up, with arms too long for a closet. Wants to touch. Dislikes being touched: it folds itself smaller. Dislikes a bleat: hands over its ears. Puts on what it takes, and the trousers hang from a hand.
- **The soft monster.** Tentacles and a wobble. Wants company. Likes a bleat and sings along, badly. Wears the hat, and holds the rest by a sleeve.

## The scenes

- **The showing.** Cause: a first visit. A monster waddles in, looks round, squeezes into its closet and pulls the door to; the closet bulges. Then the goat drops in. Four seconds. A touch ends it with everything in place.
- **The way on.** Cause: the right closet is broken open. There is no monster: light pours out, and the goat, which was charging anyway, goes on through. The child's tap on that closet is the cause of all of it. It is over in under two seconds, and a touch only gets the ear and the pip.
- **More closets.** Cause: the goat came through. Half the closets pop up, and then each has another beside it. Under two seconds. A touch ends it with every closet in place, and breaks none.
- **The run.** Cause: a wrong closet. Five seconds in a room of two, twelve in the room of thirty-two, and it is played.
- **The garden.** Cause: the way on in the room of thirty-two. The goat tumbles out on the grass and jumps for joy three times under falling petals. A touch ends the jumping. It stays as long as the child likes. A tap on a house sends the goat in.

## The records

No learning goal, so no record is named and no school skill is claimed.

---

# Art guide

## The look

**Airbrush gradient poster**, the first choice of the look menu. The first stills held on clarity, so no other look was tried.

No line and no steps. Every shape is a sprayed gradient inside a hard masked edge, lit from the upper left, with a second soft light from below and a fine speckle over it. What is metal mirrors a horizon: sky, a dark line, ground. Indoors it is saturated walls, a pool of lamplight, a strip of carpet along each floor.

- **The door is the picture.** It is the largest plain colour in the room and the light falls on it, because it is what the child has to read. The wood around it is always the same.
- **Every feature has one place.** Crown on top, cut-out in the upper half, panels in the lower half, knob on one edge, hinges on the other, drawer under it, feet. A closet of any level is the same drawing at another size. The smallest feature, the drawer's knobs, is 12 px across in the room of thirty-two on an 1180 px screen. Handles stand on a dark plate, so that they read on any door.
- **Rooms change colour, closets do not follow.** Teal, green, plum, blue and violet, beginning with another one in each house, and evening outside in the garden. The wall is plain and matt, and only a door shines.
- **One goat.** White fur, pink coat, lime hat, blue trousers: no monster and no wall has that combination. Under it: spotted underpants.
- **Three outlines.** A ball, a bean with arms to the floor, a bell on tentacles. Each comes in three colours, and none is seen before its door breaks, except in the first showing, on the portrait and as an eye in a crack.
- **Eyes do the acting.** The goat has level pupils and looks at the finger; every monster looks at the goat.
- **The hand** is a large pale hand. It shows only what can always be done: the portrait in a room of two, while both closets glow; the goat itself in larger rooms; both houses in the garden. In a still room it stays away, because the closets are to be watched. It never shows which closet.
- **The want is a picture.** In a room of two the goat thinks of outside: grass, sun and a door with light in it.

A bit like a platform game was the owner's steer. It is in the ledges, the bounce, the run and the bright colours. No character, sound, sign or shape comes from an existing game.

## How it is drawn

`airbrush.ts` is the brush. `closetArt.ts` draws a closet from its features, `goat.ts` and `monsters.ts` the characters from parts, `scenery.ts` the rooms, the corridor and the garden, and `view.ts` stamps them. All of it is painted once for a size of the surface; a house's corridor and garden and a room's closets when they are entered, behind the dark. Only arms, tentacles, eyes, mouths and petals are drawn each frame. `view.test.ts` plays every level of every house against a limit of stamps. A tier changes the pixel ratio and nothing else. Nothing is painted at module load.
