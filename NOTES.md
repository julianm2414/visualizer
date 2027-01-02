# Song Creatures: where this stands (saved 1 January 2027, 9:30 PM)

Read this first. Julian is a beginner at code, so explain things plainly, and ask before putting anything live.

- `main` is the live page: https://julianm2414.github.io/visualizer/ . Pushing to it updates the page in a minute or two.
- `swirl` (this branch) is unfinished and **not live**. It has everything in `main` plus the old-music-player swirls.

## What he wants
His own Windows Media Player for his own Spotify, mainly on his TV, and a really cool one. The creature stays the star. He wants to flip through the swirls and change them himself.

## How he uses it (works, he says it is really on beat)
Windows laptop, Chrome, cast to a Roku TV with Windows+K. Spotify's web player is in one tab and this page in another. He clicks "hear this computer" and shares the Spotify tab with its sound. Refreshing the page means sharing again.

## Unfinished here: the swirl
MilkDrop swirls from Butterchurn (MIT licence, credits are at the top of `milk.js`, keep them) play behind the creature.

Written, and seen working in a few still pictures:
- A new look called "swirl". `src/e2_milk.js` runs it, `OUT` in `src/b_gpu.js` puts it behind the creature.
- `milk.js` holds 219 swirls. All 395 were played for 7 seconds with music, and the ones that flash hard, go black or white, stand still, or need outside pictures were left out (`tools/swirls/results.json`).
- Controls: another, back, keep it (for that artist), its own colours or the record's, with or without the creature. Keys: right, left, K. F fills the screen.
- On auto, each part of a song gets its own swirl and gets it back when that part returns.

Not done or not checked:
1. The last change was never looked at: the swirl goes darker around the creature, and the creature is brighter. Before it, the creature got lost in front of bright red.
2. Without the creature was never seen. The test ran out of time.
3. Speed. Two things are drawn at once. Try it on the real laptop, watch for a hiccup when the swirl changes, and make the swirl smaller if it is slow (`big` in `pour`).
4. No tests have been run again on the older parts since this was added, including the phone.
5. If `milk.js` does not load, it should fall back to auto. Not tested.
6. README needs a line about Butterchurn and the laptop.
7. Flashing was only judged on the swirl alone, with one song.

To try it: run `python3 src/build.py`, then `python3 -m http.server` in this folder, and open http://localhost:8000 in Chrome. Spotify login only works at the real address.

## Parked: Chrome's "Sharing" banner
Chrome shows a banner while a tab is shared, even in full screen and in windows the page opens (tested). Julian said leave it for another time. `drafts/banner-addon` is an idea that has never been run: a small Chrome add-on that hands the tab's sound over without the share box. `p48.py` is the change the page needs for it.

## Later ideas
- `drafts/round-two`: three more looks (silk, room, rays). Silk was too faint. Needs `anybody.woff2` from `src/` beside it to build.
- More animals, and Xbox 360 style looks.
- Songs learned on the laptop shared with the phone, so headphones work too. Only talked about.

## Rules
- Never put the Spotify client secret in here. The client ID is public and fine. Never add Julian's email address.
- Album covers stay whole, with a link to Spotify. Do not use Spotify's song position to time the picture.
- Ask for the shared picture at normal speed first and slow it down later. Asking for 1 frame a second at the start makes Chrome jump to the other tab (see `desk` in `src/e_ears.js`).

## Tests
`tests/` came from a Linux machine with Playwright. Paths may need changing: they expect `index.html` beside them and the sounds in `ears/`. `tests/sounds` has one made-up song, clean and as heard in a room. The scripts in `tools/swirls` expect the two npm packages unpacked in `/tmp/bc`.
