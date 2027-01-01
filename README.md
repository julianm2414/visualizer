# Song creatures

A full-screen music visualizer, made for a phone mirrored to a TV. Every song hatches its own creature out of a hundred thousand particles, in the colours of the record: a phoenix, an octopus, a serpent, a jellyfish and more. They dance to the kick, the snare, the hats and the voice, they remember the chorus, they grow older the more you play the song, and they all live on in a garden you can walk through.

Open it here: https://julianm2414.github.io/visualizer/

It follows Spotify (what is playing, nothing else), a microphone, a music file, or beats you tap in. It runs entirely in the browser. Logins and the garden stay on your own phone. Nothing the microphone hears or the camera sees is kept or sent.

## On a TV

1. Open the page, tap "it doesn't know what song this is" to connect Spotify, then tap "it can't hear anything yet" so it can listen.
2. Mirror the phone to the TV, turn it sideways, and play the song out loud.
3. Tap "it's on this phone" so it says "it's on a tv", then "line it up".

## How it is put together

`index.html` is the whole site. It is built from the pieces in `src/` by running `python3 src/build.py`.

- `a_page.html`: the page and the words on it
- `b_gpu.js`: everything drawn and simulated on the graphics chip
- `c_bodies.js`: the fifteen creatures
- `d_engine.js`: growing them, the looks, songs, and the garden
- `core.js`: the part that listens and remembers the song
- `e_ears.js`: turning what it hears into movement
- `f_screen.js`: Spotify, the menu, touch, the camera, and every frame

The lettering is Anybody, by Tyler Finck / ETC, under the SIL Open Font License (`src/anybody-LICENSE.txt`).
