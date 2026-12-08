[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/TejashPrakash/rally-pitch-2/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/TejashPrakash/rally-pitch-2/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/reward?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Rally Pitch

An indoor five-a-side football match in plain ES modules. No build step, no library, no network request. Two and a half minute halves.

## How to play

Run the static server and open the game:

```bash
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

### Controls

- WASD or Arrows — move
- SPACE — pass
- CLICK or J — shoot
- SHIFT — sprint
- M — mute
- R — restart

## Under the hood

Each module does one job:

- config.js — constants, colours, teams, formation
- ball.js — ball physics, kick, update, bounds
- player.js — movement, stamina, AI chasing
- ai.js — all non-human decisions
- match.js — state machine, step, kickoff, goals, clock
- pitch.js — stands, boards, grass, markings, goals
- render.js — shadows, players, ball, aim guide, bursts
- hud.js — scoreboard, stamina, controls, commentary, banners, possession
- commentary.js — radio lines and squad names
- input.js — keyboard, mouse, one-shot keys
- audio.js — Web Audio synthesis: whistle, kick, bounce, save, goal, crowd
- main.js — boot, fixed timestep loop, wiring, staging

## Entry hand-in

main.ts writes game/, screenshots/ and dossier.json to /output using vendor/makefun-game.ts.

## Licence

See LICENSE.