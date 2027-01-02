# Song Creatures: where this stands (saved 1 January 2027, 9:30 PM)

Read this first. Julian is a beginner at code, so explain things plainly, and ask before putting anything live.

- `main` is the live page: https://julianm2414.github.io/visualizer/ . Pushing to it updates the page in a minute or two.
- `swirl` is the branch the old-music-player swirls were made on. Julian said to put them live on 1 January 2027, so `main` has them too.

## What he wants
His own Windows Media Player for his own Spotify, mainly on his TV, and a really cool one. The creature stays the star. He wants to flip through the swirls and change them himself.

## How he uses it (works, he says it is really on beat)
Windows laptop, Chrome, cast to a Roku TV with Windows+K. Spotify's web player is in one tab and this page in another. He clicks "hear this computer" and shares the Spotify tab with its sound. Refreshing the page means sharing again.

## The swirl
MilkDrop swirls from Butterchurn (MIT licence, credits are at the top of `milk.js`, keep them) play behind the creature.

Written, and seen working in a few still pictures:
- A new look called "swirl". `src/e2_milk.js` runs it, `OUT` in `src/b_gpu.js` puts it behind the creature.
- `milk.js` holds 219 swirls. All 395 were played for 7 seconds with music, and the ones that flash hard, go black or white, stand still, or need outside pictures were left out (`tools/swirls/results.json`).
- Controls: another, back, keep it (for that artist), its own colours or the record's, with or without the creature. Keys: right, left, K. F fills the screen.
- On auto, each part of a song gets its own swirl and gets it back when that part returns.

Checked on the real laptop (1 January 2027, Intel Arc 140T, 1920x1200), in the Claude app's browser:
1. The creature stands out, even in front of nearly white swirls.
2. Without the creature works. It was about 40% too dim, so now the swirl keeps its own light when it is alone.
3. Speed: a steady 60 frames a second, also while swirls change. No swirl needed to be smaller. If a test shows gaps of exactly one second, the window was covered, and the browser slowed it down.
4. All 12 older looks still draw, in a phone-sized window. A phone never fetches `milk.js` unless "swirl" is picked.
5. If `milk.js` does not load, it goes back to auto and now says why. Before, "it picks." covered the message.
6. Flashing, on the finished picture, for the 20 swirls that flash most: at most 1.2 a second with the creature (12 tried), 2.8 without. The usual safe limit is 3.

Not checked:
- Hearing Spotify from its tab with the swirl on, and the TV. Only Julian can share the tab.
- A real iPhone. The tests in `tests/` were not run, because this laptop has no Node or Python.
- Flashing with more than one song.

To try it: `powershell -ExecutionPolicy Bypass -File tools\laptop.ps1`, or on Linux `python3 src/build.py` and then `python3 -m http.server`. Open http://localhost:8000 in Chrome. Spotify login only works at the real address.

## Chrome's "Sharing" bar: the add-on
Chrome shows a bar while a tab is shared from the page. The add-on in `addon/` gets the tab's sound without it: click it on the tab with the music, and that sound goes to the visualizer. `given` in `src/e_ears.js` is the page's side. Chrome mutes the music tab meanwhile, so the page plays the sound out loud.

Tested on the laptop (1 January 2027, Chrome 159) in a separate Chrome profile with a made-up song: no bar on either tab, locked on at 92 bpm, and stopping, starting again, closing the music, and a page that was open before the add-on all work. Sharing the old way in the same test did show the bar.

Julian said to put it live the same day. Not checked by Claude: Spotify itself, and the TV.

- If the page was never clicked, Chrome keeps it silent. It asks for one click.
- It only works in Chrome, on the web player. For the Spotify app, "hear this computer" with the entire screen is still the way.
- It is added by hand with "Load unpacked", so the `addon` folder has to stay where it is. After changing it, press the round arrow on its card in chrome://extensions.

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
