[![Make the best two-player fighting game](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?ref=brisk-lark-63-4025)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/3840633835/emberclash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?ref=brisk-lark-63-4025)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/3840633835/emberclash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?ref=brisk-lark-63-4025)

# Emberclash — Lantern Bridge Duel

A complete, original two-player fighting game on one screen: Ash the
Ember Fox versus Wren the Storm Heron, duelling on a lantern bridge at
dusk. Best of three rounds, 60-second timer, health bars, super meters
and a round that always ends with a winner. Everything runs offline in
a desktop browser from static files: no build step, no network request,
no library.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any
static server). Two humans share one keyboard, or one human fights the
CPU.

- **Player 1 (Ash)** — A/D move · W jump · S crouch · F jab · G heavy ·
  H sweep · R uppercut · T special (Ember Bolt fireball; Super when the
  meter is full)
- **Player 2 (Wren)** — Arrow keys move · `,` jab · `.` heavy · `/`
  sweep · N uppercut · M special (Storm Orb fireball; Super when the
  meter is full)
- Hold **away** from your opponent to block (crouch-block beats lows,
  stand-block beats highs, nothing blocks a Super). Double-tap a
  direction to dash. Jump in with an air kick.
- **Mouse** — click through the title and character-select screens,
  toggle the CPU opponent and its skill, pause with P, mute with U,
  rematch with R.

## The fight

- **Six moves each, with distinct reach and recovery:** a 5-frame jab,
  a long heavy, a knockdown sweep, a launching anti-air uppercut, a
  fireball, and a full-meter Super — plus a jumping air kick.
- **Meter** builds when you hit, block or get hit; a full meter turns
  your special into an overhead Super.
- **Feel:** hitstop freezes the action on every clean hit, hits spark
  and shake the screen, blocked hits chip and clang, combos count up,
  and a knockout slows into a K.O. banner.
- **Rounds:** first to 2 rounds takes the match; the timer decides a
  round on health when it runs out, and a draw replays the round.
- **CPU opponent** (Easy / Normal / Hard) reads range, blocks
  telegraphed attacks, throws fireballs from distance and jumps in —
  the same autopilot that staged the screenshots.

## How it works

- `game/src/world.js` — the match: rounds, timer, hit resolution,
  projectiles, particles, the CPU autopilot. No drawing, no browser.
- `game/src/fighter.js` — one fighter's state machine, moves and boxes.
- `game/src/render.js` — the lantern-bridge stage, the fighters, HUD,
  effects and every screen, drawn from the live state.
- `game/src/config.js` — every tuning number, colour and move.
- `game/src/audio.js` — all sound synthesized in WebAudio (hits,
  blocks, fireballs, the bell, a lantern-bridge music loop); no audio
  files.
- `game/src/input.js` — two players on one keyboard plus mouse menus.
- `game/src/shots.js` — the four screenshot scenes, played forward
  from the real rules with a fixed seed.
- `game/src/random.js` — a seeded RNG (mulberry32).

## Screenshots

`screenshots/` holds four renders of the game's own code: the title
screen, Ash's jab landing with a hit spark, Wren's Storm Orb in flight
as Ash jumps in, and the K.O. finish. Each is staged by
`game/src/shots.js` (`?shot=title|fight|special|ko&seed=1`) and played
forward from a fixed seed.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored `vendor/makefun-game.ts`. Run it locally with
`MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see LICENSE.
