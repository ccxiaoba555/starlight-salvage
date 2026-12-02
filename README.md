# Starlight Salvage

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ccxiaoba555/starlight-salvage/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ccxiaoba555/starlight-salvage/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game built for make.fun's "Best Arcade Game" bounty:
pilot a salvage drone through an asteroid field, scoop glowing salvage,
chain pickups into a combo, and risk near misses for bonus points.

## How to play

- **Move:** WASD / arrow keys, or hold the mouse to steer toward the cursor;
  on touch screens, drag to steer and tap to launch
- **Dash:** Space or right-click — a burst of speed with a moment of
  invulnerability, on a short cooldown
- **Goal:** collect the wave's salvage quota to clear the wave; each wave is
  faster and denser, and every fifth wave is a debris storm
- **Score:** salvage +10, golden salvage +50, near miss +25 — all multiplied
  by your combo (up to x5). A hit resets the combo and costs a life; 3 lives
- **Power-ups:** shield (one free hit), magnet (salvage flies to you),
  slow-time (the rocks crawl)
- **Keys:** P pause, M mute, R instant restart

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. The game is plain static files under
`game/` — no build step, no network request, all sound synthesized with
WebAudio at run time.

## Layout

- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded random, so a seed replays the same sky
- `game/src/audio.js` — synthesized sound effects and music
- `game/src/input.js` — keyboard and pointer (mouse and touch)
- `game/src/entities.js` — drone, asteroids, orbs, power-ups, particles
- `game/src/waves.js` — the wave director: spawns, quotas, debris storms
- `game/src/world.js` — the rules: movement, collisions, scoring, combo
- `game/src/render.js` — everything the eye sees, HUD included
- `game/src/shots.js` — the staged scenes behind the screenshots
- `game/src/main.js` — boot and the one game loop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
