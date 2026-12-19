# Emberwing Grand Tour

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Gyokuen01/emberwing-grand-tour/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Gyokuen01/emberwing-grand-tour/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

A complete, original flight game that runs offline in a desktop browser from
static files — no network requests, no libraries, just hand-written canvas code.

![Emberwing Grand Tour cover](screenshots/1-cover.jpg)

## The tour

You fly the Emberwing EW-9 from Ember Bay Airfield. Take off north on
Runway 36, thread twelve golden rings over the patchwork fields, the village,
the lake with its sailboats, the alpine ridge and the lighthouse coast, then
come back and grease the landing on the centreline. Your landing is graded on
touchdown sink, centreline and speed; the tour is scored on rings, centre
accuracy, time and difficulty.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
npx serve game
```

- Mouse steers pitch and roll; arrow keys do the same
- A / D rudder, Shift / Ctrl throttle, Space wheel brake
- C camera (chase, close chase, cockpit), P pause, R restart, M mute
- Three difficulties: Calm morning, Lake breeze, Ridge gale
- Stall, wind gusts, sink-rate warnings, lit instrument panel, heading /
  speed / altitude tapes, minimap and a guide arrow to the next ring

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/*.js`)
- `screenshots/` — real renders of the game
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

Entered in the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).
MIT licensed.
