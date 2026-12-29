# frostline-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/zengxiang21/frostline-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/zengxiang21/frostline-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Frostline Curling** is an original top-down curling game made for make.fun's “Make the best curling game” bounty. Two clubs — the Ember Foxes and the Tide Owls — play eight ends, four stones a side, with a real hammer rule, steals, blank ends and extra ends on a tie.

The game is plain static files in `game/` (no build step, no network): Canvas 2D, ES modules, a 1280 × 480 stage.

## How it plays

- **Aim** — move the mouse over the sheet, or nudge the angle with `A` / `D`. The dashed arc is a ghost stone flown with the rink's own physics, so it shows the weight, the curl and the rest point.
- **Weight** — hold `Space` or the mouse button to load the weight meter, release to deliver. Draw weight sits around 40–50%, take-out weight around 70–95%.
- **Curl** — `Q` curls up the sheet, `E` curls down. Curl bites harder as the stone slows.
- **Sweep** — hold `Shift` or `Space` while the stone is sliding. Sweeping cuts the friction (the stone carries further) and raises the curl (the line visibly bends). Two brooms work the ice and leave a brush trail.
- **Ends** — the team with the shot stone scores one for each of its stones closer than the other team's closest. The team that scores gives up the hammer; a blank end keeps it. Eight ends, then extra ends if the score is level.
- **Opponent** — the 1P mode plays a skip that simulates a grid of draws, take-outs, both curl signs and sweep plans with the same physics, scores the resulting house and picks its shot. Rookie / Club / Champion change how much it trusts its first choice. `M` switches to 2P local.

## What is in the box

| Path | Job |
| --- | --- |
| `game/src/config.js` | tuning constants, sheet dimensions, team identity |
| `game/src/rink.js` | metre ↔ pixel mapping, hog/back line, house distances |
| `game/src/physics.js` | friction, late-biting curl, sweeping, equal-mass collisions |
| `game/src/rules.js` | throw order, end scoring, hammer, steals, extra ends |
| `game/src/ai.js` | the club skip: candidate shots, house evaluation, shot choice |
| `game/src/input.js` | keyboard and pointer state |
| `game/src/draw-sheet.js` | arena backdrop, aurora, ice, house, hack and lines |
| `game/src/draw-stones.js` | stones, frosty trails, brooms, aim guide, shot marker |
| `game/src/draw-hud.js` | scoreboard, skip's card, control strip, overlays |
| `game/src/main.js` | boot, screen flow, fixed-step loop, shot delivery |
| `game/src/shots.js` | deterministic scenes behind `?shot=` for the screenshots |
| `main.ts` | copies `game/` and `screenshots/`, writes `dossier.json` |
| `tools/capture-shots.mjs` | captures the four 1280 × 480 screenshots in headless Chrome |

## Run it

```sh
node serve.ts            # http://localhost:8080 — play in desktop Chrome
node main.ts             # MAKEFUN_OUTPUT_DIR=out node main.ts — hand-in build
node tools/capture-shots.mjs   # re-render screenshots/ from the real game
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
