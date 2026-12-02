[![Make the best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/fayxy/arcade-game-20261201-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/fayxy/arcade-game-20261201-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Lumen Reef — Light the Deep

A complete, original arcade game for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty. You are Lumi, a little lanternfish in a dark reef: gather the glowing plankton, dodge the shadow eels, and spend your light wisely — every pulse costs one light, and every orb gives it back.

## How to play

Open `game/index.html` in a desktop browser. No build step, no network.

- **Move:** WASD / arrow keys, or hold the mouse — the fish swims toward the pointer.
- **Fire a light pulse:** SPACE or click. Costs 1 light (the pips along the bottom).
- **Collect:** glowing orbs (+10 × combo), stars (+50), hearts (+1 life). Chain orbs within a few seconds to raise the combo to ×8.
- **Survive:** 3 lives. Eels hunt you — drifters chase, darts telegraph a lunge, splitters break in two, and the Gloom Maw arrives from wave 5. Clear a wave for a bonus and the next one swims in faster.
- **Keys:** P pause, R instant restart, M mute, ENTER start.

The HUD shows the score at the top, lives as hearts in the top-right corner, and the wave number at the top-left. Game over shows the final score, the wave reached, and the best dive.

## Layout

- `game/` — the playable game as static files: `index.html` plus `src/` modules, one clear job each (`config`, `random`, `input`, `audio`, `entities`, `world`, `render`, `shots`, `main`).
- `screenshots/` — four real renders of the game's own code: mid-game (cover), title, a later wave, game over.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

Sounds are synthesized with WebAudio — no audio files, nothing to load.
