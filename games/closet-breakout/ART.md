<!-- template: cartridge/ART.md v3 -->
# Design sheet

## The band and its age rule

Ages 8 to 10. The youngest, eight, governs: no word, letter or numeral is needed or shown, and one new way of being different arrives at a time. The band starts above six, so numerals would be allowed; the game draws none. The band reaches ages 9 to 12, so failure is large and funny and really costs something, and nothing is babyish (pack: game-design, ages-9-to-12.md).

`ctx.childAge` sets only where a first visit starts: nine and older start in the second house, eight and younger, and no age at all, in the first. A saved position wins over it.

## The toy

A tap sends a goat bounding over ledges to butt a closet open. Its ear flicks and it pips when the finger lands. It runs, leaps, backs off a step, lowers its head and hits. The closet lurches and the door bursts into planks that bounce and tumble. A tap on bare floor makes it run there and hop. It is a pleasure without a goal because the goat has weight and wood breaks well.

## The object-by-action grid, and what is new on day 15

| | tap | tap again | the goat bleats | the chase |
| --- | --- | --- | --- | --- |
| Shut closet | butted open: run, thud, planks | the goat turns to it, a hoof scrape | one opens a crack, a growl | none is there |
| Floor, with or without a hole | the goat runs there and hops, hooves; it leaps a hole on the way by itself | hops again | does not apply | the goat jumps, a spring |
| Goat | bleats | bleats another way | does not apply | the goat jumps, a spring |
| Round monster, in its open closet | its pupils grow, a rising pip | they shrink again, a falling pip | shuts its eyes tight, a squeak | bounces after you, a boing at each bounce |
| Long monster, in its open closet | folds itself smaller, an accordion wheeze | unfolds, the wheeze backwards | claps its hands over its ears, a clap | runs on its hands, slaps |
| Soft monster, in its open closet | wobbles, a gurgle | wobbles the other way, a lower gurgle | sings along, a wavering hoot | flops along, squelches |
| Portrait | swings on its nail, a creak | swings again, another creak | does not apply | none is there |

Where a cell says "does not apply" or "none is there" the two never meet: the portrait and the floor have no ears, and the corridor has no closet and no portrait. In the chase a tap anywhere is the goat's jump with its spring, a tap on the monster included. A tap while the goat is too busy to be sent anywhere still gets the ear and the pip.

On day 15 no room looks like one from day 1: how many closets stand on a floor, how far apart, where a hole is and often how the room asks are all by chance. The child finds one closet among thirty-two that has no twin, and knows how to look for it: take one feature at a time. On day 1 the answer was the blue one.

## The representation

No school idea and no claim. The looking is done on real things in the room. A closet has a colour, a crown, a cut-out, a knob on one side, panels, feet, hinges and a drawer. In a portrait, odd or twins room the difference is in one of those. In a pattern room it is in where a closet stands in the row. In a still room it is in whether the closet stirs. The six door colours differ in lightness as well as in hue, yellow and mint least.

## The four mechanic questions

- **Swap.** The closets are what is looked at; with sums on the doors it would be another game.
- **Attention.** What all the others have in common, and which one does not have it.
- **Fun.** The butt is the answer to the looking, and what bursts out says who was right.
- **Guess.** In a room of four a first guess is wrong three times in four, and each wrong one is a run down the corridor that can cost clothes, which stay lost in the next room. A child who guesses loses the house. Bleating does not solve a room: at most a quarter of the wrong closets stand open a crack at once, rounded up, and none in a room of two. A broken door is left leaning beside its closet, so what it looked like can still be compared.

## The error as a consequence

A wrong closet lets its monster out and the goat has to run. Three sorts of thing are in the way. What lies on the floor and what is missing from the floor, a hole, are jumped. A lamp that hangs too low is run under, and a goat that jumps there bangs its head. Each mistake lets the monster take a piece: the hat, then the coat, then the trousers. In a hole the goat drops out of sight to its shoulders, loses its piece from the edge and scrambles out on the far side. A door at the end shuts the monster out. Back in the room its closet stands open with the monster in it, wearing what it took, so the child has one closet fewer to look at.

What is lost stays lost in the next room, but each right closet brings one piece back: it drops onto the goat as it lands. With the third piece gone the house is lost. The goat is out on the grass at night in its underpants, without petals or jumping, and the monster that caught it hops beside the house in the hat, the coat and the trousers. Two houses stand there, an easier one and the one just lost (after `cottage`, that one and the next), and whichever the child picks starts at two closets, dressed. There is no cross and no wrong sound, and the way back in is one tap.

The monster hurries the goat because the owner asked for a run. It is the one place in the game with pressure, it lasts six to thirteen seconds, it starts only from a closet the child broke open, and the first jump of a first visit waits for the finger.

The run gets faster in every room and every house. Holes begin in the second room or the second house, lamps one later. The first thing of the first run ever is never one of the two. How many things there are, how far apart, how fast it goes, how often a floor has a hole and how many pieces come back are named values in `rules.ts`. A hole at its fastest still leaves a third of a second in which the jump is right, and a tap just before landing counts as a jump at landing.

## The designed order, and what is stored

A house has five rooms: two, four, eight, sixteen and thirty-two closets. The ways a room asks:

- **portrait**: two closets, and a picture of a monster with its own closet. The other one leads on.
- **odd**: all the same but one.
- **still**: all look the same and stir, because something is in them. One never does. They begin by stirring all at once. After that each shut closet with a monster in it stirs at least once in every five seconds of attended time, at its own moment and large enough to see from across the room.
- **twins**: several looks, each on two closets or more. One has no twin.
- **pattern**: two looks take turns along each floor. One is out of turn.

Every room but the first is laid out by chance. The closets are shared out over the floors in one of three to five ways, the spaces between them differ, and half of the floors with room for it have a hole. A hole keeps clear of every closet and of where the goat comes in, and in a room it costs nothing: the goat leaps it by itself. Two times in five a room asks what the next house would ask there.

| house | two | four | eight | sixteen | thirty-two |
| --- | --- | --- | --- | --- | --- |
| `cottage` | portrait, large | odd, middling | odd, middling | odd, small | odd, small |
| `farmhouse` | portrait, middling | odd, small | still | pattern, middling | odd, small |
| `inn` | portrait, middling | still | twins, middling | odd, small | pattern, middling |
| `manor` | portrait, small | odd, small | twins, small | still | twins, middling |
| `castle` | portrait, small | still | twins, small | pattern, small | twins, small |

Large is colour, crown or cut-out. Middling is the knob, its side, the panels or the feet. Small is the hinges, the drawer's knobs or which way the cut-out faces.

In the garden two houses stand: the one before the house just left, which is easier, and the next, which is bigger. The child picks. After `cottage` the two are a `cottage` and a `farmhouse`, after `castle` a `manor` and a `castle`, so every house can be reached from every other. Each house has its own wall and roof outside, and its rooms and corridor their own colours. Every house is laid out afresh when it is entered, so a house played again never has the same answers. Nothing names the position.

Saved: the version; the house; whether the goat is in a room or in the garden, and whether the house was lost; the pieces lost in rooms before this one; the room's number, its way of asking, the number its layout is made from, its closets feature by feature, which one leads on; one number that decides which monster lives where; for each closet whether it is shut, a crack open or broken open and which pieces its monster wears; and whether the first showing and the first jump have been. What the goat wears is whatever is neither on a monster in the room nor lost before. A wrong closet is saved as open when it breaks, and a piece on its monster when it is taken, so a put-away in the corridor is found back in the room with what was lost so far. What comes next (the next room, the garden, the house picked, or the house lost) is laid out and saved the moment it is certain: when the right closet breaks, when a house is knocked on, when the third piece is taken. It is shown behind the dark a moment later. The first showing is marked when it starts. The run, planks on the floor, a tilted portrait and where the goat stands are not saved: on load the floor is clear, the portrait hangs straight and the goat stands at the edge of the room.

## The characters and their fixed tastes

- **The goat.** Wants out. Likes a run-up and its own clothes. Dislikes being without them, and looks down at itself.
- **The round monster.** Fur and mostly eyes. Wants to see. Likes a finger near it: its pupils grow. Dislikes a bleat: it shuts its eyes. The hat goes on its head, and the coat over an arm it does not have.
- **The long monster.** Folded up, with arms too long for a closet. Wants to touch. Dislikes being touched: it folds itself smaller. Dislikes a bleat: hands over its ears. Puts on what it takes, and the trousers hang from a hand.
- **The soft monster.** Tentacles and a wobble. Wants company. Likes a bleat and sings along, badly. Wears the hat, and holds the rest by a sleeve.

## The scenes

- **The showing.** Cause: a first visit. A monster waddles in, looks round, squeezes into its closet and pulls the door to; the closet bulges. Then the goat drops in. Four seconds. A touch ends it with everything in place.
- **The way on.** Cause: the right closet is broken open. There is no monster: light pours out, and the goat, which was charging anyway, goes on through. The child's tap on that closet is the cause of all of it. It is over in under two seconds, and a touch only gets the ear and the pip.
- **More closets.** Cause: the goat came through. Half the closets pop up, and then each has another beside it. Under two seconds. A touch ends it with every closet in place, and breaks none.
- **The run.** Cause: a wrong closet. Six seconds in a room of two, thirteen in the room of thirty-two, and it is played.
- **The house lost.** Cause: the third piece is taken. The goat runs off in its underpants, and drops onto the grass under the moon. It hides itself with its arms and looks down. It stays until a house is picked.
- **The garden.** Cause: the way on in the room of thirty-two. The goat tumbles out on the grass and jumps for joy three times under falling petals, with everything back on. A touch ends the jumping. It stays as long as the child likes. A tap on a house sends the goat in.

## The records

No learning goal, so no record is named and no school skill is claimed.

---

# Art guide

## The look

**Airbrush gradient poster**, the first choice of the look menu. The first stills held on clarity, so no other look was tried.

No line and no steps. Every shape is a sprayed gradient inside a hard masked edge, lit from the upper left, with a second soft light from below and a fine speckle over it. What is metal mirrors a horizon: sky, a dark line, ground. Indoors it is saturated walls, a pool of lamplight, a strip of carpet along each floor.

- **The door is the picture.** It is the largest plain colour in the room and the light falls on it, because it is what the child has to read. The wood around it is always the same.
- **Every feature has one place.** Crown on top, cut-out in the upper half, panels in the lower half, knob on one edge, hinges on the other, drawer under it, feet. A closet of any level is the same drawing at another size. The smallest feature, the drawer's knobs, is 12 px across in the room of thirty-two on an 1180 px screen. Handles stand on a dark plate, so that they read on any door.
- **Rooms change colour, closets do not follow.** Teal, green, plum, blue and violet, beginning with another one in each house, and evening outside in the garden, or night when the house was lost. The wall is plain and matt, and only a door shines.
- **One goat.** White fur, pink coat, lime hat, blue trousers: no monster and no wall has that combination. Under it: spotted underpants.
- **Three outlines.** A ball, a bean with arms to the floor, a bell on tentacles. Each comes in three colours, and none is seen before its door breaks, except in the first showing, on the portrait and as an eye in a crack.
- **Eyes do the acting.** The goat has level pupils and looks at the finger; every monster looks at the goat.
- **The hand** is a large pale hand. It shows only what can always be done: the portrait in a room of two, while both closets glow; the goat itself in larger rooms; both houses in the garden. In a still room it stays away, because the closets are to be watched. It never shows which closet.
- **The want is a picture.** In a room of two the goat thinks of outside: grass, sun and a door with light in it.

A bit like a platform game was the owner's steer. It is in the ledges, the bounce, the run and the bright colours. No character, sound, sign or shape comes from an existing game.

## How it is drawn

`airbrush.ts` is the brush. `closetArt.ts` draws a closet from its features, `goat.ts` and `monsters.ts` the characters from parts, `scenery.ts` the rooms, the corridor and the garden, and `view.ts` stamps them. All of it is painted once for a size of the surface; a house's corridor and garden and a room's closets when they are entered, behind the dark. Only arms, tentacles, eyes, mouths and petals are drawn each frame. `view.test.ts` plays every level of every house against a limit of stamps. A tier changes the pixel ratio and nothing else. Nothing is painted at module load.
