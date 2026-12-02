[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/WeiAn77/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/WeiAn77/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
# 🌻 Sunpetal Acres — a gardening game

An original gardening game for the make.fun bounty
[best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200).
You are the gardener of Sunpetal Acres: till 24 beds, plant six crops that
grow through five stages, water them with the can in your hand, chase the
aphids off, and harvest before the Harvest Festival ends day 28.

## What the game does

- **24 garden beds, six crops** — sunflower, tomato, carrot, pumpkin,
  strawberry and corn — each with its own seed price, growth pace, yield
  and sell price, drawn at five growth stages from seed to ripe.
- **Four seasons, 28 days** — each season lasts 7 days and has its own
  palette, weather and favourite crops, which grow twice as fast in season
  (and everything grows half as fast in winter). A 28-day calendar across
  the top bar always shows where the season stands.
- **Water and soil that carry between days** — beds dry out in the sun,
  rain waters them for free, and a crop only grows while its bed is wet.
- **Pests and weeds** — aphids settle on growing crops and stall them until
  sprayed; weeds sprout on empty beds until hoed out.
- **An economy and quests** — harvests sell at once for coins, seeds cost
  coins, experience levels pay bonuses, and three daily quests pay coins
  and XP. Day 28 ends at the Harvest Festival with a grade from D to S.
- **Keyboard and mouse** — click a bed to use the tool in hand, or walk the
  gardener with WASD; 1–6 pick seeds, Q/W/E/R/T pick tools, Space uses the
  tool, Enter ends the day, H opens help, P pauses, M mutes.
- **Original art and sound** — every sprite is drawn in code on a canvas
  and every sound is a small WebAudio synth. No libraries, no assets, no
  network request: the game is plain static files under `game/`.

## How to play and run it

Play it locally with no build step:

```sh
node serve.ts
# then open http://localhost:8080
```

Node 22 or later and a desktop browser such as Chrome are all it needs.
The screenshots in `screenshots/` are real renders of the game's own code,
staged by `game/src/shots.js` (`?shot=garden|planting|harvest|seasons`
with a fixed seed); the first by name is the cover.

The entry program is `main.ts` at the root: it copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored make.fun library (`vendor/makefun-game.ts`, copied from the kit
unchanged). Outside the grader, `MAKEFUN_OUTPUT_DIR` stands in for
`/output`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only)
- `serve.ts` — a tiny static server for local play
- `shots.json` — the four staged screenshots and their `?shot=` scenes
- `game/index.html` — the page; `game/src/` holds the game itself:
  `config.js` (tuning, crops, seasons, tools), `random.js` (seeded RNG),
  `world.js` (state, rules and days), `input.js` (keyboard and mouse),
  `render.js` (all drawing, plus the clickable rectangles), `sound.js`
  (WebAudio chimes), `shots.js` (staged screenshot scenes),
  `main.js` (loop, screens and wiring)
- `screenshots/` — four PNG renders of the game
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see [LICENSE](LICENSE).
