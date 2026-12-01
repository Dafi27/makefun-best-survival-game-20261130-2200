# makefun-best-survival-game-20261130-2200

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Dafi27/makefun-best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Dafi27/makefun-best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberwick Vale** — a small, original top-down survival game. You are Wren, a hooded forager in a wild vale: chop trees for wood, mine rocks for stone, pick berries and mushrooms to stay fed, build a campfire before dark, raise a shelter to rest and heal — and keep the gloomhounds at bay when night falls. A full day/night cycle, health and hunger, a seven-slot inventory, gathering, building, and a threat that hunts after dark. All art is drawn in code and all sounds are synthesized in code; the game runs offline from static files.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## Play

- **WASD / arrows** — move (wading through the pond is slow)
- **Mouse** — aim · **click** — swing the axe: chop trees, mine rocks, fight gloomhounds
- **E (hold)** — gather berries, mushrooms and fiber
- **1–4** — eat berries, mushrooms, gloom meat, cooked meals
- **B** — build a campfire (5 wood + 3 stone); its light repels gloomhounds
- **N** — build a shelter (8 wood + 4 fiber); rest near it to heal
- **C** — cook by a lit campfire (berries or meat become a filling meal)
- **M** — mute · **R** — try again after the vale claims you

Survive as many days as you can. Dawn drives the gloomhounds off and scores you for the day.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
