---
title: Listen to a child through the microphone in a jam game, and test the ear with a voice the game did not make
date: 2026-12-29
category: conventions
module: sing-and-play
problem_type: convention
component: development_workflow
severity: medium
applies_when:
  - A game asks for the microphone with getUserMedia
  - Turning singing or humming into notes with a pitch reader
  - A game has to hear something while it can also make sound itself
  - Testing a microphone game in a container with no microphone
tags: [microphone, getusermedia, pitch-detection, yin, audio-context, webkit, permissions, kids-games]
---

# Listen to a child through the microphone in a jam game, and test the ear with a voice the game did not make

## Context

Sing It, Play It is the first game in the jam that listens. Its pitch reader passed every test on the voice written for those tests, and then lit two of six notes an octave too high for a voice from elsewhere. A second reader found that going home while singing lost the song, and that the game heard its own bells as notes. The rules for the permission are Δ6 in `AGENTS.md`.

## Guidance

- **Test with a voice from elsewhere.** A synthesizer written beside the reader shares its blind spots. Render a tune with another instrument, or record one.
- **Look once more at twice the length.** On an open vowel a voice can be louder in its octave than in itself, and half a wave then passes for a whole one. Take the double length when it fits several times better, and only when the first fit was not already near perfect.
- **Judge repeated notes by the newest sixtieth of a second.** "La la la" on one note is told apart by short dips in loudness, which a pitch window of 43 ms smooths away.
- **Ask for the sound as it is**: `echoCancellation`, `noiseSuppression` and `autoGainControl` off. A browser's call clean-up treats a held note as noise.
- **Then silence yourself.** With echo cancellation off, the game hears itself. Let everything that rings die away before it listens, and answer touches with motion alone while it does.
- **Follow the sound card.** WebKit can leave the audio context interrupted, and the usual unlock builds a new one. An analyser on the old one hears nothing and says nothing about it. Move it along.
- **An answer can come late.** Take the context as it is when the permission is given, and stop the stream if the child has shut it or left by then.
- **The home control unmounts at once.** What a put-away changes has to be handed to `ctx.storage` in the cleanup itself.
- **Have something to do without a microphone.** An http address such as `serve:lan` has none to give.

## Why This Matters

A microphone that is silently deaf looks the same to a child as singing badly.

## Examples

Chromium plays a file as the microphone, with nothing to click:

```
--use-fake-ui-for-media-stream
--use-fake-device-for-media-stream
--use-file-for-fake-audio-capture=/path/to/sung.wav%noloop
```

`games/sing-and-play/sing-and-play.test.tsx` mounts the whole game with a sound card and a microphone made in the test. That is where the parts are tested against each other.
