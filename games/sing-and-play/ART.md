<!-- template: cartridge/ART.md v3 -->
# Design sheet

## The band and its age rule

Ages 4 to 9. The youngest, four, governs: no word, letter or numeral anywhere, one thing to touch at a time, and one whole round shown before anything is asked. A four-year-old sings, and can follow one lit key. A nine-year-old sings a longer song and plays along with the lights.

`ctx.childAge` is not used. The lever does what an age would: the child sets the pace.

## The toy

A piano whose teeth are its keys. A key sinks under the finger and sounds as it lands, coloured scraps jump out of it, and the big eyes look at the finger. Sliding over the keys plays each one. It can be played for as long as a child likes with nothing sung.

## The object-by-action grid, and what is new on day 15

| | tap | hold or pull | while it listens |
| --- | --- | --- | --- |
| Key | sounds and throws scraps of its colour | a slide plays each key it comes to | sounds, and is heard like a voice |
| Speaker | opens like a flower, then listens | does not apply | shuts, and the piano thinks |
| Song in the row | the lights go by once more | does not apply | is not there |
| Lever | clicks to where the finger is | hare at the top, snail at the bottom | moves without a sound, which the piano would hear |
| Bird | hops and sings a note | does not apply | opens and shuts its beak: sing. Tapped, it hops without a sound |
| Face, and the row with no song on it | blinks, and jumps | does not apply | looks at the speaker, and blinks without a sound |

On day 15 the child sings a song of their own on purpose, and pulls the lever up because they can keep up with it.

## The representation

A note is a key, its colour is the same in every octave, and in the row above the keys a high note hangs high. No note names and no staff.

## The four mechanic questions

- **Swap.** The song is the child's own. With songs from a list it would be another game.
- **Attention.** Which key is next, and that it sounds like what was just sung.
- **Fun.** Hearing your own voice come back out of a piano.
- **Guess.** A wrong key sounds and nothing else happens. The lit key keeps waiting. Guessing costs nothing and gets nobody further than looking.

## The error as a consequence

A wrong key is a note, like every key. The lit one stays lit. There is no cross, no wrong sound and no way to lose. When nothing was heard the piano shakes its head with one brow up, and the song from before is still there.

## The designed order, and what is stored

There is no order of levels. A round is: sing, think, the whole song goes by in lights, then one key at a time waits for the finger. The lights show the song in the rhythm it was sung in, one to three times slower, as the lever stands. Who plays along with every light has played the song and is not asked again.

Saved: the version; the song as keys with their timing, at most 32; which key waits; whether it was played to the end; the lever; whether the first showing has been; which tune the bird sings next. Nothing of the voice is saved. A put-away while the speaker is open keeps what was sung until then.

## The characters and their fixed tastes

- **The piano.** All eyes and teeth. Wants to hear something. Looks at whatever is making a sound, closes its eyes with joy when its song is played.
- **The bird.** Sings when nobody else can, and moves its beak to the child's turn.
- **The hare and the snail.** Whoever the lever is nearer to moves.

## The scenes

- **The showing.** Cause: a first visit. A hand taps the speaker, the bird sings three notes, the hand taps again, the piano thinks, the lights go by, the hand plays them. Under twenty seconds. Any touch ends it, and that touch counts. It is marked as seen when it starts. The touch that opened the game lets it be heard where the browser allows that; where it does not, it is seen and not heard, so the papers that fly from the bird to the speaker and the keys that light up tell it by themselves.
- **Thinking.** Cause: the speaker shut. Two seconds, with papers that circle over its head.
- **Joy.** Cause: the last key. The piano shuts its eyes and the bird sings the end of the child's song back. Under three seconds; the keys play all the while. No fanfare and nothing thrown: the answer is the song itself (pack: game-design, no-rewards-for-playing.md).

## The records

No learning goal, so no record is named and no school skill is claimed.

---

# Art guide

## The look

**Gummed-paper shapes on black**, the first choice of the look menu. The first still held, so no other look was tried.

Black sugar paper with a coarse grain, and glossy machine-cut paper stuck on it: circles, squares, triangles, half rounds and strips, a little crooked, with a thin lighter edge. No brush, no torn edge, no gradient, no shadow.

- **Seven colours, and cream and ink.** Each of the seven belongs to notes. Cream is what is alive or asks for a finger: eyes, keys, hand, the ring on a lit key.
- **The piano fills the frame.** Lid, face, speaker, lever and mouth are one creature. The keys are its teeth, 90 by 274 units, black ones 60 wide.
- **A lit key** is wholly its colour, with a cream target where the finger goes. It is the only coloured key at rest.
- **The speaker** is a shut green lid with two dots, and open a flower with a loud middle that grows with the voice. What is sung flies into it as papers, high or low as it was sung.
- **Everything moves on its own spring**, and nothing moves in a straight line at one speed but what falls.

## The sound

Every sound is written in Kkfonie, see [`sound/README.md`](sound/README.md). The piano is a soft felt one, so that a small finger that hits hard never hurts an ear.

## The ear

`pitch.ts` reads the pitch of one window, `ear.ts` turns a whole song into notes, and `keys.ts` lays them on the piano. A song that fits stays where it was sung; another moves by whole octaves. What is wider than the piano is folded in. A child who sings between two keys is heard as singing on them.
