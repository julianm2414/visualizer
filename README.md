# Song creatures

A full-screen music visualizer, made for a phone mirrored to a TV. Every song hatches its own creature out of a hundred thousand particles, in the colours of the record: a phoenix, an octopus, a serpent, a jellyfish and more. They dance to the kick, the snare, the hats and the voice, they remember the chorus, they grow older the more you play the song, and they all live on in a garden you can walk through.

Open it here: https://julianm2414.github.io/visualizer/

It follows Spotify, a microphone, a music file, or beats you tap in. With Spotify Premium the music can play on the page itself, through Spotify's own web player. It runs entirely in the browser. Logins and the garden stay on your own phone. What it learns about a song is kept on the phone as numbers, never as sound. No sound or picture is kept or sent.

## On a TV

An iPhone will not let a page use the microphone while the sound goes to a TV. So it learns each song first, and then dances from memory.

1. On the phone, not mirrored: play something in the Spotify app, come back, and tap "the music plays in the spotify app" so it says "right here". It listens and learns every song that plays from start to end.
2. On the TV: mirror the phone, turn it sideways, and tap "it's on this phone" so it says "it's on a tv". The microphone goes off. Songs it has learned are danced from memory.
3. For a song it has not learned yet, tap the beat.

## On a laptop, with the swirls

In Chrome, play music in one tab, open this page in another, click "hear this computer", and share the music tab with its sound switched on. F fills the screen, and Windows and K casts it to a TV.

The look called "swirl" plays old music player swirls behind the creature: 219 MilkDrop presets, run by Butterchurn. Right arrow for another, left arrow to go back, K to keep one for that artist. They can wear the record's colours, and the creature can step aside.

### Without Chrome's "Sharing" bar

The small Chrome add-on in `addon/` hands over a tab's sound with one click, so Chrome puts no bar on the picture. To add it, open `chrome://extensions`, switch on Developer mode, press "Load unpacked", and pick the `addon` folder. Then click it on the tab with the music, or press Alt and V there. It only hears the tab you click it on, and nothing is recorded, kept or sent.

## How it is put together

`index.html` is the whole site. It is built from the pieces in `src/` by running `python3 src/build.py`. On Windows, `tools/laptop.ps1` builds it and shows it at http://localhost:8000, with nothing to install.

- `a_page.html`: the page and the words on it
- `b_gpu.js`: everything drawn and simulated on the graphics chip
- `c_bodies.js`: the fifteen creatures
- `d_engine.js`: growing them, the looks, songs, and the garden
- `core.js`: the part that listens and remembers the song
- `e_ears.js`: turning what it hears into movement
- `e2_milk.js`: the swirls. They live in `milk.js`, which is only fetched when a swirl is wanted
- `f_screen.js`: Spotify, the menu, touch, the camera, and every frame

The lettering is Anybody, by Tyler Finck / ETC, under the SIL Open Font License (`src/anybody-LICENSE.txt`).

The swirls are played by Butterchurn, by Jordan Berg, under the MIT License. Each one was made by the person the page names. The full credits are at the top of `milk.js`.
