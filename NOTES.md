# Where this stands (1 January 2027)

The live page is the `main` branch. This `next` branch is work in progress and is not live.

## Done here, not live yet
- By heart: on the phone, while the music plays on the page, it writes down each song as numbers (30 bands, kick, snare, hat, voice, beat, parts). On the TV the microphone stays off and it dances from that. Tested on a made-up song: 71 of 71 kicks and 44 of 45 snares, about 10 ms early.
- Freezing: one bad frame no longer stops the picture, the last source tapped wins, stuck fingers are let go, the sound wakes up after an interruption, the garden and the egg no longer fight.

## Next
1. Tap every control at random for a few minutes (pretend Spotify, pretend microphone) and fix whatever freezes.
2. Change the wording in the README: it now keeps numbers about each song on the phone, never the sound.
3. Put it live, then try it on a real iPhone and TV.
4. Songs it has never heard: still only "tap the beat". Spotify's own beat maps are closed to new apps.

## Why the microphone cannot be used on the TV
Safari puts an iPhone in video-call mode whenever a page uses the microphone, and that does not last while the sound goes to a TV. A page cannot change it.

## Drafts
`drafts/round-two` has three new looks (silk, room, rays) on top of the same code. It needs `anybody.woff2` from `src/` beside it to build.
