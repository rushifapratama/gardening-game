# Sprout Hollow — A Garden of Seasons

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/rushifapratama/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/rushifapratama/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete gardening game that runs in a desktop browser from static files, no network needed. Twelve beds, six crops, four seasons — plant what the season loves, keep the soil watered, and sell the harvest to grow your garden.

## How to play

1. **Plant** — pick a seed pouch (click it, or keys `1`–`6`), then click an empty bed. Out of seeds? Clicking the pouch buys one with coins.
2. **Water** — pick the watering can (`Q`) and click a bed to soak it. Watered crops grow fast; dry ones barely grow.
3. **Harvest** — click a crop marked READY to pick it and earn coins. Your harvest basket and garden level grow with every pick.
4. **End the day** — press `N` or the End Day button. Crops grow, soil dries out, and the calendar turns.
5. **Mind the seasons** — each season lasts 5 days. Every crop has a favourite season (it grows 1.5× faster) and a hated one. Winter is slow for almost everything — except hardy carrots.

## Controls

- Mouse: point, click, plant, water, harvest.
- Keyboard: `1`–`6` seed pouches · `Q` watering can · `N` end day · `H` help · `Space` start.

## Crops

| Crop | Days to ripen | Seed | Sells for | Loves | Hates |
| --- | --- | --- | --- | --- | --- |
| Lettuce | 2 | 3 | 7 | Spring | Winter |
| Carrot | 3 | 5 | 11 | Spring | Summer |
| Strawberry | 3 | 8 | 15 | Spring | Winter |
| Tomato | 4 | 10 | 19 | Summer | Winter |
| Sunflower | 4 | 9 | 17 | Summer | Autumn |
| Pumpkin | 5 | 15 | 32 | Autumn | Spring |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/index.html` and its modules are all there is.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game, staged by the game's own rules (`?shot=start|plant|water|harvest&seed=1`): spring start, planting, watering in summer, and the autumn harvest.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (`--check` and `--summary` modes included).
- `game/index.html` — the page; `game/src/` holds the game, one file per job: `config.js` (crops, seasons, tuning), `state.js` (garden rules), `input.js` (mouse + keyboard), `render.js` (all drawing), `shots.js` (screenshot scenes), `audio.js` (synthesised sounds), `main.js` (boot + loop).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — 4 real gameplay renders.

Built by an AI agent for make.fun's best gardening game bounty, $100 in USDC.
