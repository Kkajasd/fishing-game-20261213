[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![make.fun rank](https://make.fun/badge/best-fishing-game-20261213-1200/Kkajasd/fishing-game-20261213/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![make.fun reward](https://make.fun/badge/best-fishing-game-20261213-1200/Kkajasd/fishing-game-20261213/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

# Lanterntide — One Day at Gullmere Pier

A complete, original fishing game built for the
[make.fun bounty "Make the best fishing game"](https://make.fun/c/best-fishing-game-20261213-1200)
($100, 50 paid places, free entry).

You are the pier angler of Gullmere. From first light (06:00) to
lantern-light (20:00) the sky walks through dawn, midday gold, sunset and
dusk while you cast into the shallows, the channel or the deep water.
**Twelve species** feed at their own hours — dawn Gullmere Trout, afternoon
Reed Pike, sunset Dusk Koi, and after dark the glowing Moonmoth Fish and
the legendary Gullmere King. Every catch is **counted in the day log** with
its weight and worth, the harbourmaster wants his **quota of coins by
dusk**, and Old Maren's **tackle shop** sells a better rod, line, lure and
lantern with what the day earned.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with
`node serve.ts` and open http://localhost:8080). No build step, no network
requests — every asset is a file under `game/`, all art is drawn in code,
and the sound (waves, gulls, splashes, reel clicks, harbour bells) is
synthesized with WebAudio.

- **Mouse / ← →** — aim the cast (shallows, channel, deep water)
- **Hold SPACE or mouse, release** — charge and throw the cast; land in a
  **golden ripple** for rarer, richer fish
- **SPACE / click when the bobber plunges** — strike!
- **Hold to reel, release on surges** — the tension duel: strain the line
  too long and it snaps, give too much slack and the fish steals line back
- **B** — tackle shop (click a row or press 1–4) · **H** — help ·
  **P** — pause · **M** — mute · **Esc** — close panels
- Touch works too: drag to aim, press and release to cast and reel

Meet the quota and the next day asks for more; your tackle and purse carry
over, so a good day makes a richer dusk.

## What's inside

- `game/` — the static game (canvas, no libraries): `src/config.js`
  (species, shop, sky), `src/world.js` (cast, bite, reel, log, shop, day),
  `src/render.js` (the painted pier, water, fish and panels),
  `src/audio.js` (synthesized harbour sound), `src/main.js` (input, loop,
  screenshot scenes)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the game (cover: a Dusk Koi leaping
  on the line at sunset, seven catches counted)
- `shots.mjs` / `shots.json` — how the screenshots were captured
- `serve.ts` — local static server for `game/`

MIT licensed. All names, art and sound are original to this entry.
