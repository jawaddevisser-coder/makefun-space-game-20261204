# Veyl Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jawaddevisser-coder/makefun-space-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jawaddevisser-coder/makefun-space-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Entry for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

**Veyl Survey** is a 2D top-down space exploration game. You fly the survey ship
SV Kestrel through a procedurally generated star system — the Ondun system, a G-type
yellow star with 9 planets (lava, ice, forest, desert, gas, ocean, barren), 2 derelict
stations, and a wormhole anomaly.

- **Scan (E)** a body to chart it and earn DATA.
- **Harvest (F)** to collect ORE.
- **Fuel is the mission clock**: thrust burns fuel, and refuelling at the star's corona
  costs hull — or trade 10 ORE for +45 FUEL at a derelict station.
- Solar flares push the ship off course; the wormhole throws it to the Far Reaches.
- The mission ends when fuel or hull runs out, all 11 bodies are charted, or the
  survey is complete. The farther you travel, the richer the rewards.

## Controls

- Thrust / steer: arrow keys or WASD
- E: scan — F: harvest — M: minimap — P: pause

## Run it

Serve the `game/` folder (for example `node serve.ts`) and open `index.html`.
No network access is needed; the game is pure HTML5 canvas + JavaScript.

## Structure

- `main.ts` — entrypoint: builds the judge dossier into `/output` (Node 22, stdlib only)
- `game/src/` — one module per job: config, random, map, planets, ship, scan,
  resources, log, render, audio, input, game, shots, main
- `game/index.html` — the game page
- `screenshots/` — 4 headless screenshots (cover, title, scan, far reaches)

## License

MIT — see `LICENSE`.
