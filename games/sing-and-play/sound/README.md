# The sounds

Every sound in this game is written in Kkfonie (`kieranklaassen/kkfonie-lang`), a language for sound, and rendered to the one file `sounds.mp3`.

- `piano.kkf` plays seven keys of the Felt Upright from `kieranklaassen/kkfonie-instruments`, each three semitones from the next. The keys in between are played a semitone up or down.
- `friends.kkf` holds the game's own instruments: the bird, the wooden ticks of the lever and the speaker that opens and shuts.
- `clips.ts` says what stands where in the file.

## Making them again

Both repositories are private, so this needs access to them. The game itself needs neither.

1. Put `kkfonie-instruments` beside this repository.
2. Get `kkf` from the releases of `kkfonie-lang`. It needs `clang` on the path, and `ffmpeg` for the last step.
3. `node games/sing-and-play/sound/make-sounds.mjs path/to/kkf`

`build/` is what `kkf` leaves behind. Do not commit it.

## Why a file, and not Kkfonie in the page

Kkfonie also compiles to WebAssembly. Tada's content policy does not allow that, and an audio worklet does not exist on the http address an iPad is tested on. A small file plays everywhere.
